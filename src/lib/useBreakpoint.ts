import { useSyncExternalStore } from 'react';

/** 반응형 구간(명세 '반응형 규칙'): 데스크톱 1280 이상 · 태블릿 768~1279 · 모바일 767 이하 */
export type Breakpoint = 'desktop' | 'tablet' | 'mobile';
const of = (w: number): Breakpoint => (w >= 1280 ? 'desktop' : w >= 768 ? 'tablet' : 'mobile');

export function useBreakpoint(): Breakpoint {
  return useSyncExternalStore(
    cb => { window.addEventListener('resize', cb); return () => window.removeEventListener('resize', cb); },
    () => of(window.innerWidth),
    () => 'desktop',
  );
}
