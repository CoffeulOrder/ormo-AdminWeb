import { Fragment, useState, type ReactNode } from 'react';
import { BottomCTA, Button, Callout, Field, Step, TextInput, type StepState } from '../../ds';
import { FieldError } from '../../ds/FieldError';
import { DetailPanel } from '../../layout/DetailPanel';
import { DRow, DSection } from '../../layout/DetailParts';
import { ADMIN } from '../../layout/AdminLayout';
import { CAMPUS_ADDRESS, PG_NAME } from '../../data/fixtures';
import { actions, getDB, sel, useDB } from '../../data/store';
import { PG_STATE, STORE_STATUS, maskBizNo } from '../../data/format';
import { storeAreaActions } from '../../data/stores';
import { nowIso } from '../../data/clock';
import type { BusinessHour, Owner, PgState, Store } from '../../data/types';
import { useGo, withTransition } from '../../lib/transition';
import { StoreFields, VisibleBlock, filled } from './StoreDetail';
import { makeTempPassword } from './TempPasswordDialog';

/** 매장 등록 6단계 — 1 학교(2.3.15) · 2 사장님(2.3.16 · 새 사장님 2.3.17) · 3 기본 정보(2.3.6) · 4 PG 확인(2.3.18) · 5 지점 계정(2.3.19) · 6 노출(2.3.7) */
const STEPS = [
  { label: '학교', title: '어느 학교에 매장을 열까요?' },
  { label: '사장님', title: '어느 사장님 매장인가요?' },
  { label: '기본 정보', title: '매장 정보를 입력해 주세요' },
  { label: 'PG 확인', title: 'PG 연동을 확인했어요' },
  { label: '지점 계정', title: '지점 계정을 만들어요' },
  { label: '노출', title: '고객 앱에 어떻게 보일지 확인해 주세요' },
] as const;
/** PG(포트원 V2 · D-13) */
const PG_FULL = `포트원 V2 · ${PG_NAME}`;
const PAY_METHODS = '신용·체크카드 · 카카오페이 · 네이버페이 · 삼성페이';

export interface Draft {
  campusId: string;
  /** 고른 사장님(기존) — 새 사장님이면 '' */
  ownerId: string;
  /** 2단계에서 [새 사장님 등록]으로 입력 중 */
  newOwner: boolean;
  bizName: string;
  ownerName: string;
  bizNo: string;
  phone: string;
  ecommerceNo: string;
  pgMid: string;
  pgSecret: string;
  name: string;
  location: string;
  pickupGuide: string;
  /** 4단계 PG 확인 결과(확인 전 null) */
  pg: PgState | null;
  accountId: string;
  visible: boolean;
}
const EMPTY: Draft = {
  campusId: '', ownerId: '', newOwner: false, bizName: '', ownerName: '', bizNo: '', phone: '', ecommerceNo: '', pgMid: '', pgSecret: '',
  name: '', location: '', pickupGuide: '', pg: null, accountId: '', visible: true,
};

const PHONE = /^01\d-\d{3,4}-\d{4}$/;
const BIZ_NO = /^\d{3}-\d{2}-\d{5}$/;
const ACCOUNT_ID = /^[a-z0-9_]{4,20}$/;
const digits = (v: string, max: number) => v.replace(/\D/g, '').slice(0, max);
const phoneMask = (v: string) => { const d = digits(v, 11); return d.length < 4 ? d : d.length < 8 ? `${d.slice(0, 3)}-${d.slice(3)}` : `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`; };
const bizNoMask = (v: string) => { const d = digits(v, 10); return d.length < 4 ? d : d.length < 6 ? `${d.slice(0, 3)}-${d.slice(3)}` : `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`; };

function accountError(id: string) {
  if (!id) return null;
  if (!ACCOUNT_ID.test(id)) return '영문 소문자·숫자·_로 4~20자예요';
  if (getDB().stores.some(s => s.accountId === id)) return '이미 쓰는 아이디예요';
  return null;
}
function bizNoError(v: string) {
  if (!v) return null;
  if (!BIZ_NO.test(v)) return '숫자 10자리를 입력해 주세요';
  if (getDB().owners.some(o => o.bizNo === v)) return '이미 등록한 사업자예요. 목록에서 골라 주세요';
  return null;
}

/** 이 학교에 매장이 있는 사장님(거래 정지는 빼요) — 2.3.16 */
export function ownersFor(campusId: string) {
  const db = getDB();
  const ids = new Set(db.stores.filter(s => s.campusId === campusId).map(s => s.ownerId));
  return db.owners.filter(o => ids.has(o.id) && o.status !== 'suspended');
}
const bizNameOf = (o: Owner) => o.bizName ?? sel.store(o.storeId)?.name ?? o.name;

function stepValid(i: number, d: Draft) {
  switch (i) {
    case 0: return !!d.campusId;
    case 1: return d.newOwner
      ? filled(d.bizName) && filled(d.ownerName) && BIZ_NO.test(d.bizNo) && !bizNoError(d.bizNo) && PHONE.test(d.phone) && filled(d.pgMid) && filled(d.pgSecret)
      : !!d.ownerId;
    case 2: return filled(d.name) && filled(d.location);
    case 3: return d.pg === 'linked';
    case 4: return !!d.accountId && !accountError(d.accountId);
    default: return true;
  }
}

/** 등록할 매장(+ 새 사장님) */
function build(d: Draft): { store: Store; owner: Owner | null } {
  const slug = d.accountId.replace(/^ormo_/, '');
  const storeId = `s-${slug}`;
  const ownerId = d.newOwner ? `o-${slug}` : d.ownerId;
  const address = `${CAMPUS_ADDRESS[d.campusId] ?? sel.campus(d.campusId)?.school ?? ''} ${d.location.trim()}`.trim();
  const closed: BusinessHour[] = ['월', '화', '수', '목', '금', '토', '일', '공휴일'].map(day => ({ day, open: false, from: '', to: '' }));
  const t = nowIso();
  const store: Store = {
    id: storeId, name: d.name.trim(), campusId: d.campusId, ownerId, location: d.location.trim(), address, pickupGuide: d.pickupGuide.trim(),
    status: 'closed', visible: d.visible, account: 'first-login', accountId: d.accountId, lastLoginAt: null, passwordChangedAt: null, failedLogins: 0,
    todayOrders: 0, hours: closed,
  };
  const owner: Owner | null = d.newOwner ? {
    id: ownerId, name: d.ownerName.trim(), storeId, phone: d.phone, bizNo: d.bizNo, ecommerceNo: d.ecommerceNo.trim() || null, address,
    pg: 'linked', pgMid: d.pgMid.trim(), pgCheckedAt: t, registeredAt: t, pgSecretAt: t,
    status: 'active', bizName: d.bizName.trim(),
  } : null;
  return { store, owner };
}

export interface StoreWizardProps {
  layout: 'panel' | 'overlay' | 'mobile';
  /** 학교 상세(2.1.5)에서 오면 그 학교를 골라 둬요 */
  initialCampus?: string | null;
  onClose: () => void;
  /** 등록 끝 — 새 매장 id와 임시 비밀번호 */
  onDone: (storeId: string, tempPassword: string) => void;
}

/** 매장 등록 마법사 */
export function StoreWizard({ layout, initialCampus, onClose, onDone }: StoreWizardProps) {
  const db = useDB();
  const go = useGo();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(() => ({ ...EMPTY, campusId: initialCampus && db.campuses.some(c => c.id === initialCampus) ? initialCampus : '' }));
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const patch = (p: Partial<Draft>) => setD(prev => ({ ...prev, ...p }));
  const touch = (k: string) => setTouched(t => (t[k] ? t : { ...t, [k]: true }));
  const last = step === STEPS.length - 1;
  const valid = stepValid(step, d);
  const mobile = layout === 'mobile';

  /** 4단계 PG 확인 — 포트원에 MID·시크릿 키를 물어봐요(가짜: 새 사장님은 연동됨, 기존 사장님은 그 사장님 PG 상태) */
  const checkPg = (draft: Draft): PgState => (draft.newOwner ? 'linked' : sel.owner(draft.ownerId)?.pg ?? 'none');
  const move = (to: number) => withTransition(() => {
    if (to === 3) patch({ pg: checkPg(d) });
    setStep(to);
  });
  const back = () => {
    if (step === 1 && d.newOwner) return withTransition(() => patch({ newOwner: false }));
    if (step > 0) move(step - 1);
  };
  const next = () => {
    if (!valid) return;
    if (!last) return move(step + 1);
    const { store, owner } = build(d);
    if (owner) actions.registerStore(store, owner); else actions.addStore(store);
    storeAreaActions.registerFee(store.id, ADMIN.name);
    onDone(store.id, makeTempPassword());
  };

  const campus = d.campusId ? sel.campus(d.campusId) : null;
  const owner = !d.newOwner && d.ownerId ? sel.owner(d.ownerId) : undefined;
  const ownerLine = d.newOwner ? `${d.ownerName.trim()} · ${d.bizName.trim()}` : owner ? `${owner.name} · ${bizNameOf(owner)}` : '-';
  const head = (title: string, children: ReactNode, cls = 'st-wsec') => (
    <section className={cls} aria-label={title}>
      {!mobile && <h3 className="st-wsec__title t-body-lg-bold">{title}</h3>}
      {children}
    </section>
  );

  let title: string = STEPS[step].title;
  let body: ReactNode;
  if (step === 0) {
    body = head(STEPS[0].title, (
      <div role="radiogroup" aria-label="학교" className="st-radios">
        {db.campuses.map(c => {
          const n = db.stores.filter(s => s.campusId === c.id).length;
          return <RadioItem key={c.id} title={`${c.school} ${c.name}`} desc={`매장 ${n}곳`} checked={d.campusId === c.id} onPick={() => patch({ campusId: c.id, ownerId: d.campusId === c.id ? d.ownerId : '' })} />;
        })}
      </div>
    ));
  } else if (step === 1 && !d.newOwner) {
    const list = ownersFor(d.campusId);
    body = head(STEPS[1].title, (
      <>
        {list.length > 0 ? (
          <div role="radiogroup" aria-label="사장님" className="st-radios">
            {list.map(o => {
              const n = db.stores.filter(s => s.ownerId === o.id).length;
              return <RadioItem key={o.id} title={`${o.name} · ${bizNameOf(o)}`} desc={`${maskBizNo(o.bizNo)} · 매장 ${n}곳`} checked={d.ownerId === o.id} onPick={() => patch({ ownerId: o.id })} />;
            })}
          </div>
        ) : (
          <p className="st-wempty t-body-md-regular c-tertiary">이 학교에 매장을 연 사장님이 아직 없어요. 새 사장님을 등록해 주세요.</p>
        )}
        <Button variant="neutral-weak" size="l" fullWidth onClick={() => withTransition(() => patch({ newOwner: true, ownerId: '' }))}>새 사장님 등록</Button>
      </>
    ));
  } else if (step === 1) {
    title = '새 사장님 정보를 입력해 주세요';
    const bizErr = touched.bizNo || d.bizNo.length >= 12 ? bizNoError(d.bizNo) : null;
    const phoneErr = touched.phone && d.phone && !PHONE.test(d.phone) ? '010-0000-0000 꼴로 입력해 주세요' : null;
    body = (
      <>
        <section className="st-wsec" aria-label="사업자 정보">
          <h3 className="st-wsec__title t-body-lg-bold">사업자 정보</h3>
          <Field label="상호" required htmlFor="wz-biz"><TextInput id="wz-biz" size="l" value={d.bizName} onChange={v => patch({ bizName: v })} placeholder="예: 도서관 카페" maxLength={30} /></Field>
          <Field label="대표자" required htmlFor="wz-owner"><TextInput id="wz-owner" size="l" value={d.ownerName} onChange={v => patch({ ownerName: v })} placeholder="예: 정민호" autoComplete="off" maxLength={20} /></Field>
          <Field label="사업자등록번호" required htmlFor="wz-bizno" invalid={!!bizErr} description={bizErr ? <FieldError>{bizErr}</FieldError> : '숫자 10자리'}>
            <TextInput id="wz-bizno" size="l" value={d.bizNo} onChange={v => patch({ bizNo: bizNoMask(v) })} onBlur={() => touch('bizNo')} placeholder="000-00-00000" inputMode="numeric" invalid={!!bizErr} />
          </Field>
          <Field label="연락처" required htmlFor="wz-phone" invalid={!!phoneErr} description={phoneErr ? <FieldError>{phoneErr}</FieldError> : undefined}>
            <TextInput id="wz-phone" size="l" value={d.phone} onChange={v => patch({ phone: phoneMask(v) })} onBlur={() => touch('phone')} placeholder="010-0000-0000" inputMode="tel" invalid={!!phoneErr} />
          </Field>
          <Field label="통신판매업 신고번호" htmlFor="wz-ecom"><TextInput id="wz-ecom" size="l" value={d.ecommerceNo} onChange={v => patch({ ecommerceNo: v })} placeholder="아직 신고하지 않았다면 비워 두세요" maxLength={30} /></Field>
        </section>
        <section className="st-wsec" aria-label="PG 연동 정보">
          <h3 className="st-wsec__title t-body-lg-bold">PG 연동 정보</h3>
          <Field label="PG" htmlFor="wz-pg"><TextInput id="wz-pg" size="l" value={PG_FULL} onChange={() => {}} disabled /></Field>
          <Field label="상점 아이디(MID)" required htmlFor="wz-mid"><TextInput id="wz-mid" size="l" value={d.pgMid} onChange={v => patch({ pgMid: v.trim() })} placeholder="예: MOI_ormo_lib05" autoComplete="off" maxLength={40} /></Field>
          <Field label="시크릿 키" required htmlFor="wz-secret" description="저장하면 다시 보여주지 않아요">
            <TextInput id="wz-secret" size="l" type="password" value={d.pgSecret} onChange={v => patch({ pgSecret: v.trim() })} placeholder="시크릿 키를 붙여 넣어 주세요" autoComplete="off" />
          </Field>
        </section>
      </>
    );
  } else if (step === 2) {
    body = <StoreFields value={d} onChange={v => patch(v)} idPrefix="wz" />;
  } else if (step === 3) {
    const ok = d.pg === 'linked';
    title = ok ? STEPS[3].title : 'PG 연동을 확인하지 못했어요';
    const mid = d.newOwner ? d.pgMid : owner?.pgMid ?? '-';
    body = head(title, (
      <>
        {ok
          ? <Callout tone="positive" title="결제를 받을 수 있어요">{PAY_METHODS}</Callout>
          : <Callout tone="critical" title={d.pg === 'none' ? 'PG 연동 전인 사장님이에요' : '결제를 받을 수 없어요'}>사장님 상세에서 PG 연동 정보를 바꾼 뒤 다시 확인해 주세요.</Callout>}
        <DRow label="사장님" value={ownerLine} />
        <DRow label="PG" value={PG_FULL} />
        <DRow label="상점 아이디" value={mid} />
        <DRow label="확인" value="방금" action={<Button variant="ghost" size="s" onClick={() => withTransition(() => patch({ pg: checkPg(d) }))}>다시 확인</Button>} />
        {!ok && owner && <Button variant="neutral-weak" size="l" fullWidth onClick={() => go(`/owners/${owner.id}`)}>사장님 상세에서 고치기</Button>}
      </>
    ));
  } else if (step === 4) {
    const err = accountError(d.accountId);
    body = head(STEPS[4].title, (
      <>
        <Field label="지점 아이디" required htmlFor="wz-account" invalid={!!err} description={err ? <FieldError>{err}</FieldError> : '사장님 앱에 로그인할 때 써요. 매장마다 하나만 만들 수 있어요'}>
          <TextInput id="wz-account" size="l" value={d.accountId} onChange={v => patch({ accountId: v.trim().toLowerCase() })} placeholder="예: ormo_lib05" invalid={!!err} autoComplete="off" />
        </Field>
        <Callout tone="informative">임시 비밀번호는 마지막 단계에서 한 번만 보여요.</Callout>
      </>
    ));
  } else {
    body = (
      <div className="st-stack st-stack--sec4">
        <VisibleBlock
          title="등록하면 바로 고객 앱에 보이기"
          checked={d.visible}
          onChange={v => withTransition(() => patch({ visible: v }))}
          name={d.name.trim()}
          address={`${CAMPUS_ADDRESS[d.campusId] ?? ''} ${d.location.trim()}`.trim()}
          state="closed"
          statusText={STORE_STATUS.closed.customer}
        />
        <Callout tone="informative">사장님 웹에서 영업을 시작하면 ‘영업 중’으로 바뀌어요.</Callout>
        <DSection title="등록 내용">
          <DRow label="학교" value={campus ? `${campus.school} ${campus.name}` : '-'} />
          <DRow label="사장님" value={ownerLine} />
          <DRow label="PG" value={`${PG_NAME} · ${PG_STATE[d.pg ?? 'none'].label}`} />
          <DRow label="지점 계정" value={d.accountId} />
        </DSection>
      </div>
    );
  }

  const nextLabel = last ? '등록하기' : '다음';
  if (mobile) {
    return (
      <>
        <div className="st-mwiz">
          <div className="st-progress">
            <p className="t-body-md-semibold c-brand" aria-live="polite">{step + 1} / {STEPS.length} · {STEPS[step].label}</p>
            <div className="st-progress__track" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label="매장 등록 단계">
              <div className="st-progress__fill" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
            </div>
          </div>
          <h2 className="t-display-xs-bold c-primary">{title}</h2>
          <div className="st-mwiz__body">{body}</div>
        </div>
        <BottomCTA className="m-cta st-cta">
          {step > 0 && <Button variant="neutral-weak" size="xl" onClick={back}>이전</Button>}
          <Button variant="brand-solid" size="xl" fullWidth={step === 0} disabled={!valid} onClick={next}>{nextLabel}</Button>
        </BottomCTA>
      </>
    );
  }
  return (
    <DetailPanel
      overlay={layout === 'overlay'}
      onClose={onClose}
      label="매장 등록"
      header={
        <>
          <div className="detail-pane__title-row"><h2 className="t-display-xs-bold c-primary hug">매장 등록</h2></div>
          {last && <p className="t-body-md-regular c-secondary">{STEPS[step].title}</p>}
        </>
      }
      tabs={<Stepper current={step} />}
      footer={
        <div className="st-wizard__foot">
          <Button variant="neutral-weak" size="l" disabled={step === 0} onClick={back}>이전</Button>
          <Button variant="brand-solid" size="l" disabled={!valid} onClick={next}>{nextLabel}</Button>
        </div>
      }
    >
      {body}
    </DetailPanel>
  );
}

/** 고르는 줄(DS List Item 2줄 + 오른쪽 Radio L) — 줄 전체가 radio 하나예요(←→·스페이스는 브라우저 기본 버튼 동작) */
function RadioItem({ title, desc, checked, onPick }: { title: string; desc: string; checked: boolean; onPick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={checked} className="ds-list-item st-radio-item" onClick={onPick}>
      <span className="ds-list-item__content">
        <span className="ds-list-item__title t-body-md-medium">{title}</span>
        <span className="ds-list-item__desc t-body-sm-regular">{desc}</span>
      </span>
      <span className={`ds-radio${checked ? ' ds-radio--on' : ''}`} aria-hidden><span className="ds-radio__control" /></span>
    </button>
  );
}

/** 단계 표시 — 지난 단계 ✓, 지금 단계만 이름, 사이 선(지난·지금까지 파랑) */
function Stepper({ current }: { current: number }) {
  return (
    <div className="st-steps" role="list" aria-label={`매장 등록 ${current + 1}/${STEPS.length}단계`}>
      {STEPS.map((s, i) => {
        const state: StepState = i < current ? 'done' : i === current ? 'current' : 'upcoming';
        return (
          <Fragment key={s.label}>
            {i > 0 && <span className={`st-steps__line${i <= current ? ' st-steps__line--on' : ''}`} aria-hidden />}
            <span role="listitem" className="st-steps__item"><Step state={state} number={i + 1} label={s.label} /></span>
          </Fragment>
        );
      })}
    </div>
  );
}
