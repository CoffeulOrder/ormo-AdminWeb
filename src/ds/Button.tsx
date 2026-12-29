import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';

export type ButtonVariant = 'brand-solid' | 'brand-weak' | 'neutral-solid' | 'neutral-weak' | 'critical-solid' | 'critical-weak' | 'outline' | 'ghost';
export type ButtonSize = 's' | 'm' | 'l' | 'xl';

const LABEL_STYLE: Record<ButtonSize, string> = { s: 't-body-sm-semibold', m: 't-body-md-semibold', l: 't-body-md-semibold', xl: 't-body-lg-semibold' };
const ICON_SIZE: Record<ButtonSize, number> = { s: 16, m: 20, l: 20, xl: 24 };

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'prefix'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  prefixIcon?: IconName;
  suffixIcon?: IconName;
  fullWidth?: boolean;
  loading?: boolean;
  children?: ReactNode;
}

/** DS Action Button */
export function Button({ variant = 'brand-solid', size = 'l', prefixIcon, suffixIcon, fullWidth, loading, className, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx('ds-btn', `ds-btn--${size}`, `ds-btn--${variant}`, fullWidth && 'ds-btn--full', loading && 'ds-btn--loading', className)}
      aria-busy={loading || undefined}
      {...rest}
    >
      {prefixIcon && <Icon name={prefixIcon} size={ICON_SIZE[size]} />}
      <span className={`${LABEL_STYLE[size]} hug`}>{children}</span>
      {suffixIcon && <Icon name={suffixIcon} size={ICON_SIZE[size]} />}
      {loading && <span className="ds-btn__spinner" style={{ width: ICON_SIZE[size], height: ICON_SIZE[size] }} aria-hidden />}
    </button>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  /** 읽어 주는 이름(아이콘만 있는 버튼은 꼭 넣어요) */
  label: string;
  size?: ButtonSize;
  iconSize?: number;
  /** 폭을 아이콘에 맞춰요(페이지 번호 화살표처럼 Figma에서 Hug인 곳) */
  hug?: boolean;
  /** DS Variant: 기본 Ghost(배경 없음) · Neutral Weak(회색 배경, 월 이동 ‹ ›) */
  variant?: 'ghost' | 'neutral-weak';
}

const ICON_ONLY_SIZE: Record<ButtonSize, number> = { s: 16, m: 20, l: 24, xl: 24 };

/** DS Action Button / Icon Only (Ghost) */
export function IconButton({ icon, label, size = 'm', iconSize, hug, variant = 'ghost', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button type={type} aria-label={label} title={label} className={cx('ds-icon-btn', `ds-icon-btn--${size}`, variant !== 'ghost' && `ds-icon-btn--${variant}`, hug && 'ds-icon-btn--hug', className)} {...rest}>
      <Icon name={icon} size={iconSize ?? ICON_ONLY_SIZE[size]} />
    </button>
  );
}
