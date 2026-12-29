import { cx } from '../lib/cx';
import { Badge } from './Badge';
import { ImageFrame } from './ImageFrame';
import './menu-card.css';

export interface MenuCardProps {
  name: string;
  /** 보이는 그대로(예: '2,500원') */
  price: string;
  description?: string;
  /** 위 배지(예: '인기') — 품절이면 '품절' 배지로 바뀌어요 */
  badge?: string;
  soldOut?: boolean;
  /** 사진 주소(문자열) 또는 true(사진 칸만). 비우면 Image=False */
  image?: string | boolean;
  className?: string;
}

/** DS Menu Card — 고객 앱 메뉴판 한 줄(Image False/True · State Default/Sold out). 값: figma-export/ds/Menu_Card__1515_31976.json */
export function MenuCard({ name, price, description, badge, soldOut, image, className }: MenuCardProps) {
  return (
    <div className={cx('ds-menu-card', soldOut && 'ds-menu-card--soldout', className)}>
      <div className="ds-menu-card__content">
        <div className="ds-menu-card__stack">
          {soldOut ? <Badge tone="neutral" size="m">품절</Badge> : badge ? <Badge tone="brand" variant="solid" size="m">{badge}</Badge> : null}
          <div className="ds-menu-card__name-price">
            <span className="ds-menu-card__name t-body-lg-semibold">{name}</span>
            <span className="ds-menu-card__price t-body-md-semibold">{price}</span>
          </div>
        </div>
        {description && <p className="ds-menu-card__desc t-body-sm-regular">{description}</p>}
      </div>
      {image && <ImageFrame src={typeof image === 'string' ? image : undefined} size={108} radius="14" className="ds-menu-card__image" />}
    </div>
  );
}
