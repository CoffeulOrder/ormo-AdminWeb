import type { ReactNode } from 'react';
import { cx } from '../lib/cx';

/** 지표 줄(12/03 Figma 'Stats'): 칸 사이 세로 구분선(border-thin), 첫 칸은 왼쪽 여백·선 없음. 글자 폭은 칸마다 같아요(Figma Fill). */
export function Stats({ items, className, labelClass = 't-body-md-regular', valueClass = 't-body-lg-bold' }: {
  items: Array<{ label: ReactNode; value: ReactNode; key?: string }>;
  className?: string;
  labelClass?: string;
  valueClass?: string;
}) {
  return (
    <div className={cx('ds-stats', className)} role="list">
      {items.map((it, i) => (
        <div className="ds-stats__cell" role="listitem" key={it.key ?? i}>
          <div className={cx('ds-stats__label', labelClass)}>{it.label}</div>
          <div className={cx('ds-stats__value', valueClass)}>{it.value}</div>
        </div>
      ))}
    </div>
  );
}
