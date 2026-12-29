import type { CSSProperties } from 'react';
import { cx } from '../lib/cx';

/** DS Scroll Fog — 잘리는 끝을 흐리게 */
export function ScrollFog({ placement = 'bottom', className, style }: { placement?: 'top' | 'bottom'; className?: string; style?: CSSProperties }) {
  return <div aria-hidden className={cx('ds-fog', `ds-fog--${placement}`, className)} style={style} />;
}
