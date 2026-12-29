import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon } from './Icon';

/** DS Checkbox (Circle · L) */
export function Checkbox({ checked, onChange, children, className }: { checked: boolean; onChange: (v: boolean) => void; children?: ReactNode; className?: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} className={cx('ds-check', checked && 'ds-check--checked', className)} onClick={() => onChange(!checked)}>
      <span className="ds-check__control"><Icon name="check" size={20} /></span>
      {children && <span className="t-body-lg-regular">{children}</span>}
    </button>
  );
}

/** DS Radio (M) */
export function Radio({ checked, onChange, children, className, name }: { checked: boolean; onChange: () => void; children?: ReactNode; className?: string; name?: string }) {
  return (
    <button type="button" role="radio" aria-checked={checked} name={name} className={cx('ds-radio', checked && 'ds-radio--on', className)} onClick={onChange}>
      <span className="ds-radio__control" />
      {children && <span className="t-body-sm-regular">{children}</span>}
    </button>
  );
}
