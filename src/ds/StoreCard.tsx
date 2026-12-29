import { cx } from '../lib/cx';
import { Icon } from './Icon';
import './StoreCard.css';

/** 고객 앱 매장 상태(Store Card State) */
export type StoreCardState = 'open' | 'paused' | 'closed';

export interface StoreCardProps {
  name: string;
  address: string;
  state: StoreCardState;
  /** 상태 글(예: '영업중', '잠시 쉬어요 · 14:30', '영업 종료') */
  statusText: string;
  /** Show Image — 오른쪽 90 사진 칸(사진이 없으면 Content Placeholder) */
  showImage?: boolean;
  imageUrl?: string;
  className?: string;
}

/**
 * DS Store Card(고객 앱 1.1.1과 같은 부품) — 매장 이름 · 상태 / 주소 / (사진 90)
 * Show Distance(거리 · 걸음) 줄은 관리자 웹 미리보기에서 안 써서 빼 뒀어요.
 */
export function StoreCard({ name, address, state, statusText, showImage, imageUrl, className }: StoreCardProps) {
  return (
    <div className={cx('ds-store-card', `ds-store-card--${state}`, className)}>
      <div className="ds-store-card__content">
        <div className="ds-store-card__title-row">
          <span className="ds-store-card__name t-body-md-semibold hug">{name}</span>
          <span className="ds-store-card__status t-body-sm-medium hug">{statusText}</span>
        </div>
        <p className="ds-store-card__address t-body-sm-regular">{address}</p>
      </div>
      {showImage && (
        <div className="ds-store-card__image">
          {imageUrl ? <img src={imageUrl} alt="" /> : <Icon name="image" size={32} />}
        </div>
      )}
    </div>
  );
}
