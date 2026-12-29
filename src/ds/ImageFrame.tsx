import { cx } from '../lib/cx';
import { Icon } from './Icon';
import './image-frame.css';

export interface ImageFrameProps {
  /** 사진 주소. 비우면 Content Placeholder(회색 칸 + 사진 아이콘) */
  src?: string;
  alt?: string;
  /** 한 변 길이(Figma 숫자 그대로 — 1:1) */
  size: number;
  /** DS Radius: md(12) · 14(Menu Card 안) · lg(16) · none */
  radius?: 'none' | 'md' | '14' | 'lg';
  stroke?: boolean;
  className?: string;
}

/** DS Image Frame (1:1) — 안쪽 1px 테두리 + 사진 없으면 Content Placeholder */
export function ImageFrame({ src, alt = '', size, radius = 'md', stroke = true, className }: ImageFrameProps) {
  return (
    <span className={cx('ds-image-frame', `ds-image-frame--r-${radius}`, className)} style={{ width: size, height: size }}>
      {src
        ? <img src={src} alt={alt} className="ds-image-frame__img" />
        : <span className="ds-image-frame__placeholder"><Icon name="image" size={32} /></span>}
      {stroke && <span className="ds-image-frame__stroke" aria-hidden />}
    </span>
  );
}
