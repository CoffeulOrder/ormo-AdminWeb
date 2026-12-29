import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';

export type CalloutTone = 'neutral' | 'informative' | 'positive' | 'warning' | 'critical';
const ICON: Record<CalloutTone, IconName> = { neutral: 'info', informative: 'info', positive: 'check-circle', warning: 'alert-circle', critical: 'alert-circle' };

export interface CalloutProps {
  tone?: CalloutTone;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** DS Callout (Default) */
export function Callout({ tone = 'neutral', title, children, className }: CalloutProps) {
  return (
    <div className={cx('ds-callout', `ds-callout--${tone}`, className)} role={tone === 'critical' ? 'alert' : undefined}>
      <Icon name={ICON[tone]} size={20} />
      <div className="ds-callout__content">
        {title && <p className="ds-callout__title t-body-sm-bold">{title}</p>}
        {children && <p className="ds-callout__desc t-body-sm-regular">{children}</p>}
      </div>
    </div>
  );
}
