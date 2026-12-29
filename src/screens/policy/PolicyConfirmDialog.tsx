import { Button } from '../../ds';
import { Dialog } from '../../layout/Dialog';
import { DRow } from '../../layout/DetailParts';
import { cx } from '../../lib/cx';
import { policyChange, type Policy, type PolicyField } from '../../data/policy';

/** 6.1.2 운영 정책 변경 확인 — 바뀐 값만 '이전 → 이후'로 보여줘요(명세). [닫기] → 6.1.1 · [바꾸기] → 6.1.3 */
export function PolicyConfirmDialog({ changes, before, after, mobile, onClose, onConfirm }: {
  changes: PolicyField[];
  before: Policy;
  after: Policy;
  mobile?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog label="운영 정책 변경 확인" onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">운영 정책을 바꿀까요?</h2>
        <p className="dialog__desc t-body-lg-regular">저장하면 새로 들어오는 주문부터 적용돼요.</p>
      </div>
      <div className="policy-diff">
        {changes.map(f => <DRow key={f.key} label={f.label} value={policyChange(f, before[f.key], after[f.key])} />)}
      </div>
      <div className={cx('dialog__buttons', mobile && 'dialog__buttons--m')}>
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="brand-solid" size="xl" onClick={onConfirm}>바꾸기</Button>
      </div>
    </Dialog>
  );
}
