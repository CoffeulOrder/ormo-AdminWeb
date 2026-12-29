import { useState } from 'react';
import { Button, Callout, DatePicker, Field, FieldError, SegmentedControl, Textarea, addDaysKey } from '../../ds';
import { Dialog } from '../../layout/Dialog';
import { cx } from '../../lib/cx';
import { REASON_MAX, SUSPEND_DEFAULT_DAYS, type Member, type Restriction } from '../../data/members';
import { todayKey } from '../../data/clock';

const KINDS: Array<{ value: Restriction['kind']; label: string }> = [
  { value: 'temporary', label: '일시 정지' },
  { value: 'permanent', label: '영구 정지' },
];

/** 사유 칸(필수 · 100자) — Field 아래 오른쪽에 글자 수 */
function ReasonField({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label="사유" required htmlFor={id} counter={`${value.length}/${REASON_MAX}`}>
      <Textarea id={id} value={value} onChange={v => onChange(v.slice(0, REASON_MAX))} maxLength={REASON_MAX} aria-required />
    </Field>
  );
}

/** 4.1.3 이용 제한 — 일시 정지(제한 종료일) · 영구 정지(종료일 칸 없음) · 사유 필수 */
export function RestrictDialog({ member, mobile, onClose, onConfirm }: {
  member: Member;
  mobile?: boolean;
  onClose: () => void;
  onConfirm: (kind: Restriction['kind'], reason: string, until?: string) => void;
}) {
  // 제한 종료일(DS Date Picker · C 담당) — 내일부터 고를 수 있어요. 오늘은 clock.ts 기준
  const today = todayKey();
  const tomorrow = addDaysKey(today, 1);
  const [kind, setKind] = useState<Restriction['kind']>('temporary');
  const [until, setUntil] = useState(addDaysKey(today, SUSPEND_DEFAULT_DAYS));
  const [reason, setReason] = useState('');
  const untilError = kind === 'temporary' && until < tomorrow ? '내일 이후 날짜를 골라 주세요' : null;
  const ok = reason.trim().length > 0 && (kind === 'permanent' || !untilError);
  return (
    <Dialog label={`${member.nickname} 님 이용 제한`} onClose={onClose} className="members-dialog">
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{member.nickname} 님의 이용을 제한할까요?</h2>
      </div>
      <p className="dialog__label t-body-sm-semibold" aria-hidden>제한 방식</p>
      <SegmentedControl items={KINDS} value={kind} onChange={setKind} label="제한 방식" />
      {kind === 'temporary' && (
        <Field label="제한 종료일" required htmlFor="restrict-until" invalid={!!untilError} description={untilError ? <FieldError>{untilError}</FieldError> : '이날이 지나면 자동으로 풀려요'}>
          <DatePicker id="restrict-until" label="제한 종료일" size="l" value={until} min={tomorrow} invalid={!!untilError} onChange={setUntil} />
        </Field>
      )}
      <ReasonField id="restrict-reason" value={reason} onChange={setReason} />
      <Callout tone="warning">제한하는 동안 주문할 수 없어요. 회원에게 사유와 기간을 알려 드려요.</Callout>
      <div className={cx('dialog__buttons', mobile && 'dialog__buttons--m')}>
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="critical-solid" size="xl" disabled={!ok} onClick={() => onConfirm(kind, reason.trim(), kind === 'temporary' ? until : undefined)}>이용 제한하기</Button>
      </div>
    </Dialog>
  );
}

/** 4.1.5 제한 풀기 */
export function UnrestrictDialog({ member, mobile, onClose, onConfirm }: { member: Member; mobile?: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <Dialog label={`${member.nickname} 님 제한 풀기`} onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{member.nickname} 님의 이용 제한을 풀까요?</h2>
        <p className="dialog__desc t-body-lg-regular">회원은 바로 다시 주문할 수 있어요. 제한이 풀렸다는 알림도 보내요.</p>
      </div>
      <div className={cx('dialog__buttons', mobile && 'dialog__buttons--m')}>
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="brand-solid" size="xl" onClick={onConfirm}>제한 풀기</Button>
      </div>
    </Dialog>
  );
}

/** 4.1.6 탈퇴 처리 — 사유 필수, 되돌릴 수 없어요 */
export function WithdrawDialog({ member, mobile, onClose, onConfirm }: { member: Member; mobile?: boolean; onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  return (
    <Dialog label={`${member.nickname} 님 탈퇴 처리`} onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{member.nickname} 님을 탈퇴 처리할까요?</h2>
        <p className="dialog__desc t-body-lg-regular">탈퇴 처리하면 되돌릴 수 없어요. 주문·결제 기록은 관련 법에 따라 5년 동안 보관해요.</p>
      </div>
      <ReasonField id="withdraw-reason" value={reason} onChange={setReason} />
      <div className={cx('dialog__buttons', mobile && 'dialog__buttons--m')}>
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="critical-solid" size="xl" disabled={!reason.trim()} onClick={() => onConfirm(reason.trim())}>탈퇴 처리하기</Button>
      </div>
    </Dialog>
  );
}
