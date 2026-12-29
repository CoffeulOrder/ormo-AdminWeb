import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  prefixIcon?: IconName;
  /** 보통 'chevron-down' — 누르면 고르는 메뉴가 열리는 칩 */
  suffixIcon?: IconName;
  children: ReactNode;
}

/** DS Chip (Solid · L). 고른 칩의 ⌄는 Figma처럼 Color 컬렉션 Dark 모드 색으로 칠해요. */
export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip({ selected, prefixIcon, suffixIcon, className, children, type = 'button', ...rest }, ref) {
  return (
    <button ref={ref} type={type} aria-pressed={selected} className={cx('ds-chip', selected && 'ds-chip--selected', className)} {...rest}>
      {prefixIcon && <Icon name={prefixIcon} size={20} className="ds-chip__prefix" />}
      <span className="t-body-sm-medium hug">{children}</span>
      {suffixIcon && <Icon name={suffixIcon} size={20} className={cx(selected && 'mode-dark')} />}
    </button>
  );
});
