import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';

export interface ResultProps {
  icon?: IconName;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/** DS Result (Empty) */
export function Result({ icon = 'info', title, description, actions, className }: ResultProps) {
  return (
    <div className={cx('ds-result', className)}>
      <span className="ds-result__asset"><Icon name={icon} size={32} /></span>
      <div className="ds-result__body">
        <div className="ds-result__text">
          <p className="ds-result__title t-body-lg-semibold">{title}</p>
          {description && <p className="ds-result__desc t-body-md-regular">{description}</p>}
        </div>
        {actions && <div className="ds-result__buttons">{actions}</div>}
      </div>
    </div>
  );
}
