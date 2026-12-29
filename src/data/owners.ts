// 2.2 사장님(v3 · 12/01 보완) — 화면이 쓰는 뜻(상태 라벨 · 기본값 · 동작)을 모아요.
// 데이터는 공용 store(db.owners)에 그대로 있고, 바꾸는 건 actions.updateOwner 하나로 해요.
// 서버가 붙으면 아래 ownerActions만 API로 바꾸면 돼요(MERCHANT_UPDATE · PG 검증 · 거래 정지/재개 — 감사 로그는 서버가 남겨요).
import { actions, sel } from './store';
import { STORE_STATUS, percent } from './format';
import { storeFeeRate } from './stores';
import { hm, isToday, md, now, nowIso, rel } from './clock';
import type { BadgeTone } from '../ds/Badge';
import type { Owner, OwnerStatus, Store } from './types';

/** PG는 KG이니시스 하나(포트원 V2, D-13) */
export const PG_LABEL = '포트원 V2 · KG이니시스';

/** 명세 상태값: 정상 / 거래 정지 */
export const OWNER_STATUS: Record<OwnerStatus, { label: string; tone: BadgeTone }> = {
  active: { label: '정상', tone: 'neutral' },
  suspended: { label: '거래 정지', tone: 'critical' },
};

export type Ecom = 'filed' | 'none';
/** 통신판매업: 신고 완료 / 신고 전(고객 앱에도 '신고 전'으로 보여요) */
export const ECOM_STATE: Record<Ecom, { label: string; tone: BadgeTone }> = {
  filed: { label: '신고 완료', tone: 'neutral' },
  none: { label: '신고 전', tone: 'warning' },
};

export const statusOf = (o: Owner): OwnerStatus => o.status ?? 'active';
export const ecomOf = (o: Owner): Ecom => (o.ecommerceNo ? 'filed' : 'none');
/** 사장님 매장들(목록 '매장' 열 · 상세 '매장' 묶음) */
export const storesOf = (o: Owner, stores: Store[]) => stores.filter(s => s.ownerId === o.id);
/** 상호(판매자 정보) — 따로 고치지 않았으면 매장 이름 */
export const bizNameOf = (o: Owner) => o.bizName ?? sel.store(o.storeId)?.name ?? '-';
/** 상세 통신판매업 줄: '2026-성남수정-0123 · 신고 완료' / '신고 전' */
export const ecomLine = (o: Owner) => (o.ecommerceNo ? `${o.ecommerceNo} · ${ECOM_STATE.filed.label}` : ECOM_STATE.none.label);

// ── 날짜 글(clock.ts 기준) ──
const JUST_MS = 60_000;
/** 1분 안이면 '방금'(PG 저장 · 다시 확인 직후) */
const isJustNow = (iso: string) => Math.abs(now().getTime() - Date.parse(iso)) < JUST_MS;
/** PG 마지막 확인: '방금' · '오늘 09:00' · '11월 30일 09:00'(시안은 어제도 날짜로 적어요) — 확인 전이면 '-' */
export const checkedLine = (iso: string | null) => (!iso ? '-' : isJustNow(iso) ? '방금' : isToday(iso) ? rel(iso) : `${md(iso)} ${hm(iso)}`);
/** 날짜 + 시각: '12월 1일 14:20'(거래 정지 Callout) */
export const dayTime = (iso: string) => `${md(iso)} ${hm(iso)}`;

/** 시크릿 키 줄: 원문은 다시 보여주지 않아요(명세 보안) — '등록됨 · 11월 2일' · '등록됨 · 방금' · '확인 실패' · '등록 전' */
export function secretLine(o: Owner) {
  if (o.pg === 'error') return '확인 실패';
  if (o.pg === 'none') return '등록 전';
  const t = o.pgSecretAt ?? o.registeredAt;
  return `등록됨 · ${isJustNow(t) ? '방금' : md(t)}`;
}

/** 상세 매장 줄 설명: '을지대학교 성남캠퍼스 · 영업 중 · 수수료 3.0%'
 *  수수료율은 매장별(12/01 결정) — 매장 구역(src/data/stores.ts)의 지금 요율을 읽어요. owner.feeRate는 더 쓰지 않아요 */
export function storeLine(s: Store) {
  const c = sel.campus(s.campusId);
  return `${c ? `${c.school} ${c.name} · ` : ''}${STORE_STATUS[s.status].label} · 수수료 ${percent(storeFeeRate(s.id))}`;
}

/** 받침에 맞는 조사: josa('범석관 카페', '은', '는') → '범석관 카페는' */
export function josa(word: string, withFinal: string, withoutFinal: string) {
  const c = word.charCodeAt(word.length - 1);
  const hasFinal = c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
  return word + (hasFinal ? withFinal : withoutFinal);
}

/** 휴대폰 번호: 숫자만 넣어도 010-1234-5678로 맞춰요. 틀리면 null */
export function normalizePhone(v: string) {
  const d = v.replace(/\D/g, '');
  if (!/^01[016789]\d{7,8}$/.test(d)) return null;
  return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}

/** 가짜 PG 검증(포트원 V2): 시크릿 키가 20자 이상이고 띄어쓰기가 없으면 맞다고 봐요. 서버는 검증 API 결과로 */
const PG_SECRET_MIN = 20;
const PG_VERIFY_MS = 600;
export const verifyPgSecret = (key: string) =>
  new Promise<boolean>(resolve => setTimeout(() => resolve(key.length >= PG_SECRET_MIN && !/\s/.test(key)), PG_VERIFY_MS));

export interface BizInfo { bizName: string; name: string; phone: string | null; ecommerceNo: string | null; address: string }

export const ownerActions = {
  /** 2.2.7 사업자 정보 수정 — 연락처는 새로 넣었을 때만 바꿔요(MERCHANT_UPDATE, 감사 로그 이전값→이후값) */
  saveBiz(id: string, v: BizInfo) {
    // 주소의 겹친 띄어쓰기는 하나로('산성대로  553' → '산성대로 553') — 고객 앱 판매자 정보와 같은 글이 되게
    const address = v.address.replace(/\s+/g, ' ').trim();
    actions.updateOwner(id, { bizName: v.bizName, name: v.name, ecommerceNo: v.ecommerceNo, address, ...(v.phone ? { phone: v.phone } : {}) });
  },
  /** 2.2.8 [저장하고 확인하기] — 맞으면 연동됨으로 바꾸고 true. 틀리면 아무것도 저장하지 않고 false(창 안에 '키가 맞지 않아요') */
  async savePg(id: string, mid: string, secret: string) {
    const ok = await verifyPgSecret(secret);
    if (ok) { const t = nowIso(); actions.updateOwner(id, { pg: 'linked', pgMid: mid, pgSecretAt: t, pgCheckedAt: t }); }
    return ok;
  },
  /** [다시 확인] — 포트원에 연동 상태를 다시 물어요(가짜: 마지막 확인 시각만 지금으로, 상태는 그대로) */
  recheckPg(id: string) {
    return new Promise<void>(resolve => setTimeout(() => { actions.recheckPg(id, nowIso()); resolve(); }, PG_VERIFY_MS));
  },
  /** 2.2.9 거래 정지 — 사유 필수. 매장 영업 상태는 바꾸지 않아요(명세 '확인 필요') */
  suspend(id: string, reason: string, by: string) {
    actions.updateOwner(id, { status: 'suspended', suspension: { at: nowIso(), reason, by } });
  },
  /** 2.2.11 거래 다시 시작 — 정지 ↔ 재개가 짝 */
  resume(id: string) {
    actions.updateOwner(id, { status: 'active', suspension: undefined });
  },
};
