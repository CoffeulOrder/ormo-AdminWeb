import { cx } from '../lib/cx';

export interface SwitchProps {
  checked: boolean;
  onChange?: (checked: boolean) => void;
  size?: 'm' | 'l';
  disabled?: boolean;
  label: string;
  className?: string;
}

/** DS Switch — label은 화면에 안 보이고 읽어 주기만 해요 */
export function Switch({ checked, onChange, size = 'm', disabled, label, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={cx('ds-switch', `ds-switch--${size}`, checked && 'ds-switch--on', className)}
      onClick={e => { e.stopPropagation(); onChange?.(!checked); }}
    >
      <span className="ds-switch__track"><span className="ds-switch__thumb" /></span>
    </button>
  );
}
