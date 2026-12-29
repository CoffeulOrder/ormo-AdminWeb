import { useEffect, useState, type ReactNode } from 'react';
import { Badge, BottomCTA, Button, Callout, Field, Switch, Tabs, Textarea, TextInput } from '../../ds';
import { DetailPanel } from '../../layout/DetailPanel';
import { DRow, DSection } from '../../layout/DetailParts';
import { actions, sel } from '../../data/store';
import { ACCOUNT_STATE, STORE_STATUS, percent } from '../../data/format';
import { hm, md, rel } from '../../data/clock';
import { feeDay, feeDayYear, statusLog, storeFee, useStoreArea, type FeeLog } from '../../data/stores';
import type { BusinessHour, Store } from '../../data/types';
import type { BadgeTone } from '../../ds/Badge';
import { StoreCard } from '../../ds/StoreCard';
import { useGo, withTransition } from '../../lib/transition';

export type StoreTab = 'info' | 'hours' | 'fee' | 'account';
/** 탭 4칸(2.3.2 v3): 기본 정보 · 영업시간 · 수수료(새) · 지점 계정 */
export const TAB_ITEMS: Array<{ value: StoreTab; label: string }> = [
  { value: 'info', label: '기본 정보' },
  { value: 'hours', label: '영업시간' },
  { value: 'fee', label: '수수료' },
  { value: 'account', label: '지점 계정' },
];
export const tabPath = (id: string, tab: StoreTab) => (tab === 'info' ? `/stores/${id}` : `/stores/${id}/${tab}`);

export const campusLabel = (s: Store) => { const c = sel.campus(s.campusId); return c ? `${c.school} ${c.name}` : '-'; };
export const ownerName = (s: Store) => sel.owner(s.ownerId)?.name ?? '-';
/** 고객 앱에 보이는지 — 영업 종료한 매장은 스위치와 상관없이 숨김 */
export const shownInApp = (s: Store) => s.visible && s.status !== 'ended';

/** 고객 앱 Store Card 상태 글: 사장님 웹 '잠시 중지' = 고객 앱 '잠시 쉬어요 · 다시 여는 시각'(영업 상태 기록의 reopenAt) */
export function customerStatus(s: Store) {
  const label = STORE_STATUS[s.status].customer;
  const reopen = s.status === 'paused' ? statusLog(s.id)?.reopenAt : undefined;
  return reopen ? `${label} · ${hm(reopen)}` : label;
}

/** 글자 수(띄어쓰기 포함 — 메뉴 이름·설명 칸과 같은 규칙) */
export const countChars = (v: string) => v.length;
export const filled = (v: string) => v.trim().length > 0;
export const limit = (v: string, max: number) => (countChars(v) > max ? null : v);

/** 상세에서 여는 창 */
export type StoreAction = 'status' | 'edit' | 'fee' | 'fee-cancel' | 'unlock' | 'reset-password' | 'reset-pin';

export interface StoreDetailProps {
  store: Store;
  tab: StoreTab;
  layout: 'panel' | 'overlay' | 'mobile';
  onClose: () => void;
  onSnack: (msg: string) => void;
  onAction: (a: StoreAction) => void;
}

/** 2.3.2~2.3.4 · 2.3.8 매장 상세 — 오른쪽 패널(데스크톱) · 덮는 패널(태블릿) · 새 화면(모바일: 탭 대신 섹션을 이어요) */
export function StoreDetail({ store, tab, layout, onClose, onSnack, onAction }: StoreDetailProps) {
  const go = useGo();
  useStoreArea(); // 수수료·영업 상태 기록이 바뀌면 다시 그려요
  const [hours, setHours] = useState<BusinessHour[]>(store.hours);
  // 다른 매장·탭으로 가면 고치던 영업시간은 버려요
  useEffect(() => { setHours(store.hours); }, [store.id, tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const hoursValid = hours.every(h => !h.open || (TIME.test(h.from) && TIME.test(h.to) && h.from < h.to));
  const saveHours = () => withTransition(() => { actions.saveHours(store.id, hours); onSnack('영업시간을 저장했어요'); });
  const onOwner = () => go(`/owners/${store.ownerId}`);
  const setVisible = (v: boolean) => withTransition(() => actions.setStoreVisible(store.id, v));

  if (layout === 'mobile') {
    return (
      <>
        <div className="m-detail st-mdetail">
          <div className="m-detail__titles">
            <div className="detail-pane__title-row">
              <h2 className="t-body-xl-semibold c-primary hug">{store.name}</h2>
              <StatusBadge store={store} size="m" />
            </div>
            <p className="t-body-md-regular c-secondary">{campusLabel(store)} · 사장님 {ownerName(store)}</p>
          </div>
          {/* 시안(2.3.2 모바일)은 영업 상태 · 매장 정보 · 고객 앱까지 — 수수료 · 지점 계정은 급할 때 폰에서도 처리하도록 이어 붙여요 */}
          <div className="st-mdetail__content">
            <StatusSection store={store} onChange={() => onAction('status')} />
            <InfoSection store={store} onEdit={() => onAction('edit')} onOwner={onOwner} />
            <VisibleSection store={store} onChange={setVisible} />
            <FeeSections store={store} onChange={() => onAction('fee')} onCancel={() => onAction('fee-cancel')} />
            <AccountSections store={store} onAction={onAction} />
          </div>
        </div>
        <BottomCTA className="m-cta st-cta">
          <Button variant="brand-solid" size="xl" fullWidth onClick={() => onAction('status')}>영업 상태 바꾸기</Button>
        </BottomCTA>
      </>
    );
  }

  let body: ReactNode;
  let footer: ReactNode = undefined;
  if (tab === 'info') {
    body = (
      <>
        <StatusSection store={store} onChange={() => onAction('status')} />
        <InfoSection store={store} onEdit={() => onAction('edit')} onOwner={onOwner} />
        <VisibleSection store={store} onChange={setVisible} />
      </>
    );
  } else if (tab === 'hours') {
    body = <HoursTab hours={hours} onChange={setHours} />;
    footer = <Button variant="brand-solid" size="l" fullWidth disabled={!hoursValid} onClick={saveHours}>저장하기</Button>;
  } else if (tab === 'fee') {
    body = <FeeSections store={store} onChange={() => onAction('fee')} onCancel={() => onAction('fee-cancel')} />;
  } else {
    body = <AccountSections store={store} onAction={onAction} />;
  }

  return (
    <DetailPanel
      overlay={layout === 'overlay'}
      onClose={onClose}
      label={`${store.name} 상세`}
      header={<StoreDetailHeader store={store} />}
      tabs={<Tabs className="st-tabs" label="매장 상세" items={TAB_ITEMS} value={tab} onChange={t => go(tabPath(store.id, t), { replace: true })} />}
      footer={footer}
    >
      {body}
    </DetailPanel>
  );
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** 라벨 112 · 배지(M) 줄 — 배지를 글줄 안에 넣으면 줄이 1px 커져서 따로 둬요 */
export function BadgeRow({ label, tone, text }: { label: string; tone: BadgeTone; text: string }) {
  return (
    <div className="d-row">
      <span className="d-row__label t-body-md-regular">{label}</span>
      <Badge tone={tone} size="m">{text}</Badge>
    </div>
  );
}

export function StatusBadge({ store, size = 'l' }: { store: Store; size?: 'm' | 'l' }) {
  const s = STORE_STATUS[store.status];
  return <Badge tone={s.tone} size={size}>{s.label}</Badge>;
}

export function StoreDetailHeader({ store }: { store: Store }) {
  return (
    <>
      <div className="detail-pane__title-row">
        <h2 className="t-display-xs-bold c-primary hug">{store.name}</h2>
        <StatusBadge store={store} />
      </div>
      <p className="t-body-md-regular c-secondary">{campusLabel(store)} · 사장님 {ownerName(store)}</p>
    </>
  );
}

/** 영업 상태(맨 위 섹션) — 상태 · 바꾼 곳 · 다시 여는 시각(잠시 중지) · 사유(관리자가 바꿨을 때) */
function StatusSection({ store, onChange }: { store: Store; onChange: () => void }) {
  const s = STORE_STATUS[store.status];
  const log = statusLog(store.id);
  return (
    <DSection title="영업 상태" action={<Button variant="outline" size="s" onClick={onChange} aria-label="영업 상태 바꾸기">바꾸기</Button>}>
      <BadgeRow label="상태" tone={s.tone} text={s.label} />
      <DRow label="바꾼 곳" value={log ? `${log.place} · ${rel(log.at)}` : '-'} />
      {store.status === 'paused' && log?.reopenAt && <DRow label="다시 여는 시각" value={rel(log.reopenAt)} />}
      {log?.reason && <DRow label="사유" value={log.reason} />}
    </DSection>
  );
}

/** 매장 정보 — [수정하기] → 2.3.13 */
function InfoSection({ store, onEdit, onOwner }: { store: Store; onEdit: () => void; onOwner: () => void }) {
  return (
    <DSection title="매장 정보" action={<Button variant="outline" size="s" onClick={onEdit} aria-label="매장 정보 수정하기">수정하기</Button>}>
      <DRow label="매장 이름" value={store.name} />
      <DRow label="학교" value={campusLabel(store)} />
      <DRow label="위치" value={store.location} />
      <DRow label="사장님" value={ownerName(store)} action={<Button variant="ghost" size="s" onClick={onOwner} aria-label={`사장님 ${ownerName(store)} 보기`}>보기</Button>} />
      <DRow label="지점 아이디" value={store.accountId} />
    </DSection>
  );
}

/** 고객 앱 — 스위치 줄(DS List Item · Trailing Control). 영업 종료한 매장은 끌 수만 있어요 */
function VisibleSection({ store, onChange }: { store: Store; onChange: (v: boolean) => void }) {
  const ended = store.status === 'ended';
  const title = '고객 앱에 매장 정보 보여주기';
  return (
    <DSection title="고객 앱">
      <div className="ds-list-item st-visible__row">
        <span className="ds-list-item__content">
          <span className="ds-list-item__title t-body-lg-bold">{title}</span>
          {ended && <span className="ds-list-item__desc t-body-sm-regular">영업을 종료해서 고객 앱에 보이지 않아요</span>}
        </span>
        <Switch checked={shownInApp(store)} onChange={onChange} label={title} disabled={ended} />
      </div>
    </DSection>
  );
}

/** 2.3.8 수수료 — 지금 수수료율(+ 변경 예약) · 변경 이력 */
function FeeSections({ store, onChange, onCancel }: { store: Store; onChange: () => void; onCancel: () => void }) {
  const fee = storeFee(store.id);
  const s = fee.scheduled;
  return (
    <>
      <DSection title="지금 수수료율" action={<Button variant="outline" size="s" onClick={onChange} aria-label="수수료율 바꾸기">바꾸기</Button>}>
        <DRow label="수수료율" value={percent(fee.rate)} />
        <DRow label="적용" value={fee.from ? `${feeDay(fee.from)}부터` : '-'} />
        {s && (
          <>
            <Callout tone="informative">{`${feeDayYear(s.from)}부터 ${percent(s.rate)}로 바뀌어요. 적용 전까지는 변경 예약을 취소할 수 있어요.`}</Callout>
            <DRow label="변경 예약" value={`${percent(s.rate)} · ${feeDay(s.from)}부터`} action={<Button variant="ghost" size="s" onClick={onCancel} aria-label="수수료율 변경 예약 취소">예약 취소</Button>} />
          </>
        )}
      </DSection>
      <DSection title="변경 이력">
        <div className="st-history" role="list" aria-label="수수료율 변경 이력">
          {s && <FeeLogItem log={s} scheduled />}
          {fee.history.map(l => <FeeLogItem key={l.id} log={l} />)}
        </div>
      </DSection>
    </>
  );
}

/** 이력 한 줄(DS List Item 2줄) — '3.5% → 3.0% · 11월 1일부터' / '사유 · 처리자 · 일시' */
function FeeLogItem({ log, scheduled }: { log: FeeLog; scheduled?: boolean }) {
  const rates = log.prev != null ? `${percent(log.prev)} → ${percent(log.rate)}` : percent(log.rate);
  return (
    <div className="ds-list-item st-history__item" role="listitem">
      <span className="ds-list-item__content">
        <span className="ds-list-item__title t-body-md-medium">{`${rates} · ${feeDay(log.from)}부터${scheduled ? ' (예약)' : ''}`}</span>
        <span className="ds-list-item__desc t-body-sm-regular">{`${log.reason} · ${log.by} · ${md(log.at)} ${hm(log.at)}`}</span>
      </span>
    </div>
  );
}

/** 2.3.4 지점 계정 — 잠겼을 때만 빨간 Callout. 잠금 풀기는 잠겼을 때만 눌러져요(2.3.22) */
function AccountSections({ store, onAction }: { store: Store; onAction: (a: StoreAction) => void }) {
  const a = ACCOUNT_STATE[store.account];
  const locked = store.account === 'locked';
  return (
    <>
      {locked && (
        <Callout tone="critical" title="로그인이 잠겼어요">비밀번호를 {store.failedLogins}번 잘못 입력했어요</Callout>
      )}
      {store.status === 'ended' && <Callout tone="neutral">영업을 종료한 매장이라 지점 계정으로 로그인할 수 없어요.</Callout>}
      <DSection title="계정">
        <DRow label="아이디" value={store.accountId} />
        <BadgeRow label="상태" tone={a.tone} text={a.label} />
        <DRow label="마지막 로그인" value={store.lastLoginAt ? rel(store.lastLoginAt) : '-'} />
        <div className="d-row">
          <span className="d-row__label st-label-hug t-body-md-regular">비밀번호 변경일</span>
          <span className="d-row__value t-body-md-medium">{store.passwordChangedAt ? md(store.passwordChangedAt) : '-'}</span>
        </div>
      </DSection>
      <DSection title="관리">
        <div className="st-buttons">
          <Button variant={locked ? 'brand-weak' : 'neutral-weak'} size="l" fullWidth prefixIcon="unlock" disabled={!locked} onClick={() => onAction('unlock')}>잠금 풀기</Button>
          <Button variant="neutral-weak" size="l" fullWidth prefixIcon="key" onClick={() => onAction('reset-password')}>비밀번호 초기화</Button>
          <Button variant="neutral-weak" size="l" fullWidth prefixIcon="key" onClick={() => onAction('reset-pin')}>2차 비밀번호 초기화</Button>
        </div>
      </DSection>
    </>
  );
}

/** 2.3.3 영업시간 — 요일 8줄, 끄면 '쉬어요' */
function HoursTab({ hours, onChange }: { hours: BusinessHour[]; onChange: (h: BusinessHour[]) => void }) {
  const set = (i: number, patch: Partial<BusinessHour>) => onChange(hours.map((h, j) => (j === i ? { ...h, ...patch } : h)));
  const toggle = (i: number, open: boolean) => {
    if (!open) return set(i, { open });
    const ref = hours.find(h => h.open && h.from && h.to);
    const h = hours[i];
    set(i, { open, from: h.from || ref?.from || '09:00', to: h.to || ref?.to || '18:00' });
  };
  return (
    <div className="st-hours">
      <Callout>사장님 웹에서는 영업시간을 바꿀 수 없어요. 여기서 바꾸면 고객 앱 매장 정보에 바로 보여요.</Callout>
      <div className="st-days" role="list" aria-label="요일별 영업시간">
        {hours.map((h, i) => (
          <div className="st-day" role="listitem" key={h.day}>
            <span className="st-day__name t-body-md-semibold">{h.day}</span>
            {h.open ? (
              <>
                <TextInput
                  wrapClassName="st-time" value={h.from} onChange={v => set(i, { from: timeMask(v) })}
                  invalid={!TIME.test(h.from) || h.from >= h.to} inputMode="numeric" maxLength={5} aria-label={`${h.day} 여는 시각`}
                />
                <span className="st-day__to t-body-md-regular hug" aria-hidden>~</span>
                <TextInput
                  wrapClassName="st-time" value={h.to} onChange={v => set(i, { to: timeMask(v) })}
                  invalid={!TIME.test(h.to) || h.from >= h.to} inputMode="numeric" maxLength={5} aria-label={`${h.day} 닫는 시각`}
                />
              </>
            ) : (
              <span className="st-day__off t-body-md-medium hug">쉬어요</span>
            )}
            <span className="st-day__spacer" />
            <Switch checked={h.open} onChange={v => withTransition(() => toggle(i, v))} label={`${h.day} 영업`} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** 숫자만 쳐도 08:30 꼴로 */
function timeMask(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
}

/** 스위치 줄 + 고객 앱 Store Card 미리보기 — 등록 6/6(2.3.7) */
export function VisibleBlock({ title, checked, onChange, name, address, state, statusText }: {
  title: string; checked: boolean; onChange: (v: boolean) => void; name: string; address: string; state: Store['status']; statusText: string;
}) {
  return (
    <div className="st-visible">
      <div className="ds-list-item st-visible__row">
        <span className="ds-list-item__content"><span className="ds-list-item__title t-body-lg-bold">{title}</span></span>
        <Switch checked={checked} onChange={onChange} label={title} />
      </div>
      <div className="st-preview" aria-label="고객 앱 미리보기" role="group">
        <StoreCard name={name} address={address} state={state === 'open' ? 'open' : state === 'paused' ? 'paused' : 'closed'} statusText={statusText} />
      </div>
    </div>
  );
}

/** 매장 이름 · 위치 · 픽업 안내 — 등록 3단계(2.3.6)와 매장 정보 수정(2.3.13)에서 같이 써요 */
export function StoreFields({ value, onChange, idPrefix, locationHint, className }: {
  value: { name: string; location: string; pickupGuide: string };
  onChange: (v: { name: string; location: string; pickupGuide: string }) => void;
  idPrefix: string;
  /** 위치 칸 아래 안내(2.3.13) */
  locationHint?: string;
  className?: string;
}) {
  const set = (k: keyof typeof value, max?: number) => (v: string) => { const ok = max ? limit(v, max) : v; if (ok !== null) onChange({ ...value, [k]: ok }); };
  return (
    <div className={className ?? 'st-wizard__fields'}>
      <Field label="매장 이름" required counter={`${countChars(value.name)}/20`} htmlFor={`${idPrefix}-name`}>
        <TextInput id={`${idPrefix}-name`} size="l" value={value.name} onChange={set('name', 20)} placeholder="예: 도서관 카페" />
      </Field>
      <Field label="위치" required description={locationHint} htmlFor={`${idPrefix}-location`}>
        <TextInput id={`${idPrefix}-location`} size="l" value={value.location} onChange={set('location', 30)} placeholder="예: 중앙도서관 1층" />
      </Field>
      <Field label="픽업 안내 (선택)" counter={`${countChars(value.pickupGuide)}/40`} htmlFor={`${idPrefix}-pickup`}>
        <Textarea id={`${idPrefix}-pickup`} value={value.pickupGuide} onChange={set('pickupGuide', 40)} placeholder="예: 카운터 왼쪽 픽업대에서 받아 주세요" />
      </Field>
    </div>
  );
}
