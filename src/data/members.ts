// 4.1 회원 — 베타 전 가짜 데이터. 값은 Figma 4.1.x 화면에 적힌 그대로예요(서버가 붙으면 이 파일의 actions만 API로 바꿔요).
// 날짜는 DATA_BASE(12월 1일 14:20) 기준으로 적고 at()으로 옮겨요(src/data/clock.ts). 주문 이력은 공용 주문(db.orders)에서 memberId로 읽어요.
import { createStore } from './createStore';
import { at, kst, nowIso, todayKey } from './clock';
import type { BadgeTone } from '../ds/Badge';

/** 지금 로그인한 관리자(처리자로 남겨요) */
export const MEMBER_ADMIN = '가을';
/** 사유 글자 수(띄어쓰기 포함) */
export const REASON_MAX = 100;
/** 일시 정지 기본 기간 — 시안 4.1.3 '2026년 12월 15일' = 오늘 + 14일 */
export const SUSPEND_DEFAULT_DAYS = 14;

export type MemberStatus = 'normal' | 'suspended' | 'banned' | 'withdrawn';
export const MEMBER_STATUS: Record<MemberStatus, { label: string; tone: BadgeTone }> = {
  normal: { label: '정상', tone: 'neutral' },
  suspended: { label: '일시 정지', tone: 'warning' },
  banned: { label: '영구 정지', tone: 'critical' },
  withdrawn: { label: '탈퇴', tone: 'neutral' },
};

export interface Restriction {
  kind: 'temporary' | 'permanent';
  /** 일시 정지 제한 종료일(YYYY-MM-DD) — 이날이 지나면 자동으로 풀려요 */
  until?: string;
  reason: string;
  by: string;
  at: string; // ISO
}

export interface Member {
  id: string;
  nickname: string;
  /** 원문 — 화면에는 가려서 보여요. 탈퇴하면 지워져요(null) */
  name: string | null;
  email: string | null;
  phone: string | null;
  campusId: string;
  joinedAt: string; // YYYY-MM-DD
  /** 활동 요약(서버 집계 — 가짜 데이터엔 이력보다 많은 주문이 있어요) */
  orders: number;
  cancels: number;
  unclaimed: number;
  status: MemberStatus;
  restriction?: Restriction;
  withdrawal?: { reason: string; by: string; at: string };
}

/** 가짜 데이터 날짜('YYYY-MM-DD')도 앱을 연 날만큼 옮겨요 */
const day = (d: string) => kst(at(d)).ymd;

export const MEMBERS: Member[] = [
  {
    id: 'mb-1024', nickname: '느긋한 라떼', name: '김유진', email: 'kimyujin24@g.eulji.ac.kr', phone: '010-2481-6233',
    campusId: 'c-sn', joinedAt: day('2026-10-24'), orders: 42, cancels: 3, unclaimed: 1, status: 'normal',
  },
  {
    id: 'mb-1025', nickname: '바쁜 아메리카노', name: '이지우', email: 'leejiwoo@g.eulji.ac.kr', phone: '010-3317-0925',
    campusId: 'c-sn', joinedAt: day('2026-10-25'), orders: 18, cancels: 0, unclaimed: 0, status: 'normal',
  },
  {
    // 11월 30일 미수령(24번)으로 세 번째 → 12월 1일 아침 일시 정지
    id: 'mb-1030', nickname: '졸린 콜드브루', name: '박서연', email: 'parksy03@g.eulji.ac.kr', phone: '010-5590-1030',
    campusId: 'c-sn', joinedAt: day('2026-10-30'), orders: 9, cancels: 1, unclaimed: 3, status: 'suspended',
    restriction: { kind: 'temporary', until: day('2026-12-10'), reason: '미수령 3번', by: MEMBER_ADMIN, at: at('2026-12-01T09:10') },
  },
  {
    id: 'mb-1102', nickname: '상큼한 레몬티', name: '최하희', email: 'choihee@g.eulji.ac.kr', phone: '010-7702-1102',
    campusId: 'c-uj', joinedAt: day('2026-11-02'), orders: 27, cancels: 2, unclaimed: 0, status: 'normal',
  },
  {
    id: 'mb-1105', nickname: '조용한 바닐라', name: '정민훈', email: 'jjhun22@g.eulji.ac.kr', phone: '010-8841-1105',
    campusId: 'c-sn', joinedAt: day('2026-11-05'), orders: 4, cancels: 0, unclaimed: 5, status: 'banned',
    restriction: { kind: 'permanent', reason: '미수령 5번 · 매장 신고', by: MEMBER_ADMIN, at: at('2026-11-20T16:40') },
  },
  {
    id: 'mb-1108', nickname: '탈퇴한 회원', name: null, email: null, phone: null,
    campusId: 'c-sn', joinedAt: day('2026-11-08'), orders: 2, cancels: 0, unclaimed: 0, status: 'withdrawn',
    withdrawal: { reason: '본인 요청', by: MEMBER_ADMIN, at: at('2026-11-25T11:20') },
  },
];

export const membersStore = createStore({ members: MEMBERS });
export const useMembers = () => membersStore.use().members;

const patch = (id: string, p: (m: Member) => Partial<Member>) =>
  membersStore.set({ members: membersStore.get().members.map(m => (m.id === id ? { ...m, ...p(m) } : m)) });

/** 지금 상태 — 일시 정지는 종료일이 지나면 자동으로 풀려요(명세 4.1.5) */
export function memberStatus(m: Member, today = todayKey()): MemberStatus {
  if (m.status === 'suspended' && m.restriction?.until && m.restriction.until < today) return 'normal';
  return m.status;
}
/** 회원 하나(주문 화면도 이걸로 이름·이메일을 읽어요) */
export const memberById = (id: string) => membersStore.get().members.find(m => m.id === id);

export const memberActions = {
  /** MEMBER_SUSPEND — 일시 정지(종료일) · 영구 정지 */
  restrict(id: string, kind: Restriction['kind'], reason: string, until?: string) {
    const restriction: Restriction = { kind, reason, by: MEMBER_ADMIN, at: nowIso(), ...(kind === 'temporary' ? { until } : {}) };
    patch(id, () => ({ status: kind === 'temporary' ? 'suspended' : 'banned', restriction }));
  },
  /** MEMBER_RESTORE — 제한 풀기(제한 ↔ 제한 풀기 짝) */
  unrestrict(id: string) { patch(id, () => ({ status: 'normal', restriction: undefined })); },
  /** MEMBER_WITHDRAW — 탈퇴 처리. 개인정보는 지우고 주문·결제 기록은 남겨요 */
  withdraw(id: string, reason: string) {
    patch(id, () => ({
      status: 'withdrawn', nickname: '탈퇴한 회원', name: null, email: null, phone: null, restriction: undefined,
      withdrawal: { reason, by: MEMBER_ADMIN, at: nowIso() },
    }));
  },
};

// ── 가리기(기본 마스킹: 이메일 ki********@ · 이름 김*진 · 닉네임은 그대로) ──
/** kimyujin24@g.eulji.ac.kr → ki********@g.eulji.ac.kr (앞 2자만 남기고 글자 수만큼 *) */
export const maskMemberEmail = (e: string) => { const [id, host] = e.split('@'); return `${id.slice(0, 2)}${'*'.repeat(Math.max(0, id.length - 2))}@${host}`; };
/** 김유진 → 김*진 · 남궁민수 → 남**수 · 이솔 → 이* */
export const maskName = (n: string) => (n.length <= 2 ? `${n[0]}*` : `${n[0]}${'*'.repeat(n.length - 2)}${n[n.length - 1]}`);
/** 2026-10-24 → 2026.10.24 */
export const dotDate = (d: string) => d.replace(/-/g, '.');
/** 2026-12-15 → 12월 15일 */
export const shortDate = (d: string) => { const [, m, dd] = d.split('-').map(Number); return `${m}월 ${dd}일`; };
