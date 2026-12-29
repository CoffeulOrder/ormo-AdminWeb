import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';

export interface ListItemProps {
  title: string;
  description?: string;
  leadingIcon?: IconName;
  chevron?: boolean;
  /** 오른쪽 칸(예: <Switch/>). 넣으면 ›는 기본으로 숨겨요 */
  trailing?: ReactNode;
  onClick?: () => void;
  className?: string;
}

/** DS List Item (2줄 · Leading Icon Circle 40 · 오른쪽 ›) */
export function ListItem({ title, description, leadingIcon, trailing, chevron = !trailing, onClick, className }: ListItemProps) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} className={cx('ds-list-item', className)} onClick={onClick}>
      {leadingIcon && <span className="ds-list-item__leading"><Icon name={leadingIcon} size={24} /></span>}
      <span className="ds-list-item__content">
        <span className="ds-list-item__title t-body-md-medium">{title}</span>
        {description && <span className="ds-list-item__desc t-body-sm-regular">{description}</span>}
      </span>
      {trailing}
      {chevron && <Icon name="chevron-right" size={20} className="ds-list-item__chevron" />}
    </Tag>
  );
}
