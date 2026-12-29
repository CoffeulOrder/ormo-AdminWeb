import type { ReactNode } from 'react';
import { Button, Callout } from '../../ds';
import { Dialog } from '../../layout/Dialog';
import { cx } from '../../lib/cx';

/**
 * 묻는 창(제목 · 설명 · (Callout) · [닫기 | 하기]) — 5.1.8 · 5.1.9 · 5.1.12 · 5.1.15 · 5.1.17.
 * confirmLabel만 주고 closeLabel을 빼면 버튼 하나([확인])짜리 안내 창이에요(5.1.8).
 */
export function ConfirmDialog({ title, description, callout, confirmLabel, tone = 'critical', single, mobile, onClose, onConfirm }: {
  title: string;
  description: ReactNode;
  callout?: ReactNode;
  confirmLabel: string;
  /** critical = 되돌릴 수 없는 삭제(빨강) · brand = 되돌릴 수 있는 일(파랑) */
  tone?: 'critical' | 'brand';
  /** 버튼 하나(안내만) */
  single?: boolean;
  mobile?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog label={title} onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{title}</h2>
        <p className="dialog__desc t-body-lg-regular">{description}</p>
      </div>
      {callout && <Callout>{callout}</Callout>}
      <div className={cx('dialog__buttons', mobile && !single && 'dialog__buttons--m')}>
        {!single && <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>}
        <Button variant={single || tone === 'brand' ? 'brand-solid' : 'critical-solid'} size="xl" onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Dialog>
  );
}
