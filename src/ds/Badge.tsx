import type { ReactNode } from 'react';
import { cx } from '../lib/cx';

export type BadgeTone = 'neutral' | 'brand' | 'informative' | 'positive' | 'warning' | 'critical';

export interface BadgeProps {
  tone?: BadgeTone;
  variant?: 'weak' | 'solid';
  size?: 'm' | 'l';
  className?: string;
  children: ReactNode;
}

/** DS Badge */
export function Badge({ tone = 'neutral', variant = 'weak', size = 'l', className, children }: BadgeProps) {
  const text = size === 'l' ? 't-body-sm-medium' : variant === 'solid' ? 't-body-xs-bold' : 't-body-xs-medium';
  return <span className={cx('ds-badge', `ds-badge--${size}`, `ds-badge--${tone}`, variant === 'solid' && 'ds-badge--solid', className)}><span className={`${text} hug`}>{children}</span></span>;
}
