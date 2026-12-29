import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import { ScrollFog } from './ScrollFog';

/** DS Bottom CTA — 위 흐림 40 + 버튼 줄(좌우 20 · 아래 32) */
export function BottomCTA({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('ds-bottom-cta', className)}>
      <ScrollFog placement="bottom" />
      <div className="ds-bottom-cta__container">
        <div className="ds-bottom-cta__buttons">{children}</div>
      </div>
    </div>
  );
}
