import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Callout, DatePicker, Field, SegmentedControl, Textarea, TextInput, addDaysKey } from '../../ds';
import { FieldError } from '../../ds/FieldError';
import { Dialog } from '../../layout/Dialog';
import { STORE_STATUS, percent } from '../../data/format';
import { feeDay, nextMonthFirstDay, storeFee } from '../../data/stores';
import { todayKey } from '../../data/clock';
import type { Store, StoreStatus } from '../../data/types';
import { StoreFields, countChars, filled, limit } from './StoreDetail';

const REASON_MAX = 100;

/** 창 아래 버튼 2개 — 모바일은 [닫기] 96 고정 */
function Buttons({ mobile, children }: { mobile?: boolean; children: ReactNode }) {
  return <div className={`dialog__buttons${mobile ? ' dialog__buttons--m' : ''}`}>{children}</div>;
}

/** 0.1 단위 수수료율만 받아요(예: 2.5) */
const RATE = /^\d{1,2}(\.\d)?$/;
const cleanRate = (v: string) => {
  const [int = '', ...rest] = v.replace(/[^\d.]/g, '').split('.');
  return rest.length ? `${int.slice(0, 2)}.${rest.join('').slice(0, 1)}` : int.slice(0, 2);
};

/** 2.3.10 수수료율 바꾸기(COMMISSION_RATE_CHANGE) — 새 수수료율 · 적용 시작일 · 변경 사유 → 변경 예약 */
export function FeeChangeDialog({ store, mobile, onClose, onConfirm }: {
  store: Store; mobile?: boolean; onClose: () => void; onConfirm: (rate: number, from: string, reason: string) => void;
}) {
  const fee = storeFee(store.id);
  // 적용 시작일: 내일부터 고를 수 있어요(오늘 · 지난날은 Disabled)
  const tomorrow = addDaysKey(todayKey(), 1);
  const [rate, setRate] = useState(fee.scheduled ? String(fee.scheduled.rate) : '');
  const [from, setFrom] = useState(fee.scheduled?.from ?? nextMonthFirstDay());
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const rateRef = useRef<HTMLInputElement>(null);
  useEffect(() => { const id = requestAnimationFrame(() => rateRef.current?.focus()); return () => cancelAnimationFrame(id); }, []);

  const n = Number(rate);
  const rateError = !rate ? (tried ? '새 수수료율을 입력해 주세요' : null)
    : !RATE.test(rate) || n <= 0 || n >= 100 ? '0.1 ~ 99.9 사이로 입력해 주세요'
    : n === fee.rate ? '지금 수수료율과 같아요' : null;
  // 직접 친 날짜가 오늘 이전이면 Date Field가 Error로 바뀌고 이 문구가 보여요
  const dateError = from < tomorrow ? '내일 이후 날짜를 골라 주세요' : null;
  const reasonError = tried && !filled(reason) ? '변경 사유를 입력해 주세요' : null;
  const valid = !!rate && !rateError && !dateError && filled(reason);
  const submit = (e: FormEvent) => { e.preventDefault(); setTried(true); if (valid) onConfirm(n, from, reason.trim()); };

  return (
    <Dialog label="수수료율 바꾸기" onClose={onClose}>
      <form className="st-form" onSubmit={submit} noValidate>
        <div className="dialog__text">
          <h2 className="dialog__title t-display-xs-bold">수수료율 바꾸기</h2>
          <p className="dialog__desc t-body-lg-regular">{`${store.name} · 지금 ${percent(fee.rate)}${fee.from ? ` (${feeDay(fee.from)}부터)` : ''}`}</p>
        </div>
        <div className="st-pair">
          <Field label="새 수수료율" required htmlFor="store-fee-rate" invalid={!!rateError} description={rateError ? <FieldError>{rateError}</FieldError> : undefined}>
            <TextInput
              ref={rateRef} id="store-fee-rate" size="l" inputMode="decimal" autoComplete="off" value={rate} invalid={!!rateError}
              onChange={v => setRate(cleanRate(v))} suffixText="%"
            />
          </Field>
          <Field label="적용 시작일" required htmlFor="store-fee-from" invalid={!!dateError} description={dateError ? <FieldError>{dateError}</FieldError> : undefined}>
            <DatePicker id="store-fee-from" label="적용 시작일" size="l" value={from} min={tomorrow} invalid={!!dateError} onChange={setFrom} />
          </Field>
        </div>
        <Field label="변경 사유" required htmlFor="store-fee-reason" counter={`${countChars(reason)}/${REASON_MAX}`} invalid={!!reasonError} description={reasonError ? <FieldError>{reasonError}</FieldError> : undefined}>
          <Textarea id="store-fee-reason" value={reason} invalid={!!reasonError} onChange={v => { const ok = limit(v, REASON_MAX); if (ok !== null) setReason(ok); }} />
        </Field>
        <Callout tone="informative">적용 시작일 전까지는 예약 상태예요. 이번 달 주문은 지금 수수료율로 정산해요.</Callout>
        <Buttons mobile={mobile}>
          <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
          <Button type="submit" variant="brand-solid" size="xl" disabled={tried && !valid}>변경 예약하기</Button>
        </Buttons>
      </form>
    </Dialog>
  );
}

/** 2.3.12 변경 예약 취소 — 예약 ↔ 예약 취소가 짝 */
export function FeeCancelDialog({ store, mobile, onClose, onConfirm }: { store: Store; mobile?: boolean; onClose: () => void; onConfirm: () => void }) {
  const fee = storeFee(store.id);
  const s = fee.scheduled;
  return (
    <Dialog label="수수료율 변경 예약 취소" onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">수수료율 변경 예약을 취소할까요?</h2>
        <p className="dialog__desc t-body-lg-regular">{`취소하면 ${s ? `${feeDay(s.from)} 이후에도 ` : ''}지금 수수료율 ${percent(fee.rate)}가 그대로 적용돼요.`}</p>
      </div>
      <Buttons mobile={mobile}>
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="critical-solid" size="xl" onClick={onConfirm}>예약 취소하기</Button>
      </Buttons>
    </Dialog>
  );
}

/** 2.3.13 매장 정보 수정(STORE_UPDATE) — 학교·사장님은 바꿀 수 없어요(바뀌면 새 매장) */
export function StoreEditDialog({ store, mobile, onClose, onSave }: {
  store: Store; mobile?: boolean; onClose: () => void; onSave: (v: { name: string; location: string; pickupGuide: string }) => void;
}) {
  const [form, setForm] = useState({ name: store.name, location: store.location, pickupGuide: store.pickupGuide });
  const valid = filled(form.name) && filled(form.location);
  return (
    <Dialog label="매장 정보 수정" onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">매장 정보 수정</h2>
      </div>
      <StoreFields value={form} onChange={setForm} idPrefix="edit" locationHint="고객 앱 매장 정보에서 주소 뒤에 보여요" className="st-dialog-fields" />
      <Buttons mobile={mobile}>
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="brand-solid" size="xl" disabled={!valid} onClick={() => onSave({ name: form.name.trim(), location: form.location.trim(), pickupGuide: form.pickupGuide.trim() })}>저장하기</Button>
      </Buttons>
    </Dialog>
  );
}

type Target = Exclude<StoreStatus, 'closed'>;
const TARGETS: Array<{ value: Target; label: string }> = [
  { value: 'open', label: '영업 중' },
  { value: 'paused', label: '잠시 중지' },
  { value: 'ended', label: '영업 종료' },
];
/** 고른 상태에 따라 주 버튼 문구·색이 바뀌어요(영업 중·잠시 중지 = Brand, 영업 종료 = Critical) */
const PRIMARY: Record<Target, { label: string; variant: 'brand-solid' | 'critical-solid' }> = {
  open: { label: '영업 중으로 바꾸기', variant: 'brand-solid' },
  paused: { label: '잠시 중지하기', variant: 'brand-solid' },
  ended: { label: '영업 종료하기', variant: 'critical-solid' },
};
/** 바꾼 뒤 Snackbar */
export const STATUS_DONE: Record<Target, string> = {
  open: '영업 중으로 바꿨어요',
  paused: '잠시 중지했어요',
  ended: '영업을 종료했어요',
};

/** 2.3.14 영업 상태 바꾸기(STORE_STATUS_CHANGE) — 상태 + 사유 */
export function StatusDialog({ store, mobile, onClose, onConfirm }: {
  store: Store; mobile?: boolean; onClose: () => void; onConfirm: (status: Target, reason: string) => void;
}) {
  const [target, setTarget] = useState<StoreStatus>(store.status);
  const [reason, setReason] = useState('');
  const picked = TARGETS.find(t => t.value === target)?.value;
  const changed = !!picked && picked !== store.status;
  const valid = changed && filled(reason);
  const current = STORE_STATUS[store.status].label;
  const primary = picked ? PRIMARY[picked] : PRIMARY.open;
  return (
    <Dialog label="영업 상태 바꾸기" onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">영업 상태 바꾸기</h2>
        <p className="dialog__desc t-body-lg-regular">{mobile ? `지금 ${current}` : `${store.name} · 지금 ${current}`}</p>
      </div>
      {!mobile && <p className="st-seg-label t-body-sm-semibold" aria-hidden>바꿀 상태</p>}
      <SegmentedControl label="바꿀 상태" items={TARGETS} value={target as Target} onChange={v => setTarget(v)} />
      <Field label="변경 사유" required htmlFor="store-status-reason" counter={`${countChars(reason)}/${REASON_MAX}`}>
        <Textarea id="store-status-reason" value={reason} onChange={v => { const ok = limit(v, REASON_MAX); if (ok !== null) setReason(ok); }} />
      </Field>
      {picked === 'ended' && (
        <Callout tone="critical">영업을 종료하면 고객 앱에 매장이 보이지 않고 지점 계정으로 로그인할 수 없어요. 나중에 다시 영업 중으로 바꿀 수 있어요.</Callout>
      )}
      <Buttons mobile={mobile}>
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant={primary.variant} size="xl" disabled={!valid} onClick={() => picked && valid && onConfirm(picked, reason.trim())}>{primary.label}</Button>
      </Buttons>
    </Dialog>
  );
}

/** 확인 창(제목 · 설명 · [닫기] [주 버튼]) — 2.3.20 지점 2차 비밀번호 초기화 */
export function ConfirmDialog({ title, desc, confirm, critical, mobile, onClose, onConfirm }: {
  title: string; desc: string; confirm: string; critical?: boolean; mobile?: boolean; onClose: () => void; onConfirm: () => void;
}) {
  return (
    <Dialog label={title} onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{title}</h2>
        <p className="dialog__desc t-body-lg-regular">{desc}</p>
      </div>
      <Buttons mobile={mobile}>
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant={critical ? 'critical-solid' : 'brand-solid'} size="xl" onClick={onConfirm}>{confirm}</Button>
      </Buttons>
    </Dialog>
  );
}
