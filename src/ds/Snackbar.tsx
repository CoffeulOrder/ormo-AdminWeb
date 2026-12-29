import { cx } from '../lib/cx';
import { Icon } from './Icon';

/** DS Snackbar (Bottom · Positive) */
export function Snackbar({ message, className }: { message: string; className?: string }) {
  return (
    <div className={cx('ds-snackbar', className)} role="status" aria-live="polite">
      <span className="ds-snackbar__icon"><Icon name="check-circle" size={24} /></span>
      <span className="t-body-md-semibold hug">{message}</span>
    </div>
  );
}
