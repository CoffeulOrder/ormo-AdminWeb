'use client';
import { flushSync } from 'react-dom';
import { useRouter } from 'next/navigation';
import { setNavState } from './navState';

/** Figma 프로토타입의 Dissolve 200ms Ease out을 View Transitions로 재현해요(지원 안 하면 바로 바뀌어요) */
export function withTransition(update: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!doc.startViewTransition || reduce) { update(); return; }
  doc.startViewTransition(() => flushSync(update));
}

export interface GoOptions {
  replace?: boolean;
  /** react-router의 navigate state 대신 — 다음 화면이 lib/navState.ts의 takeNavState()로 한 번만 읽어요 */
  state?: unknown;
}

export function useGo() {
  const router = useRouter();
  return (to: string, opts?: GoOptions) => {
    if (opts?.state !== undefined) setNavState(opts.state);
    withTransition(() => (opts?.replace ? router.replace(to) : router.push(to)));
  };
}
