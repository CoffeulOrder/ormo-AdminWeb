import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../../lib/cx';

/**
 * Figma Hug 글자처럼 폭을 정수로 올림하되(옆 배지 자리가 Figma와 같게), 칸이 좁으면 줄어들며 말줄임(…)해요.
 * lib/hugText의 .hug는 min-width를 걸어서 줄어들지 않기 때문에 따로 둬요.
 */
export function FitText({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [basis, setBasis] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = document.createRange();
      r.selectNodeContents(el);
      setBasis(Math.ceil(r.getBoundingClientRect().width - 0.01));
    };
    measure();
    document.fonts?.addEventListener('loadingdone', measure);
    return () => document.fonts?.removeEventListener('loadingdone', measure);
  }, [children]);
  return <span ref={ref} className={cx('ellipsis', className)} style={{ flex: basis === undefined ? '0 1 auto' : `0 1 ${basis}px`, minWidth: 0 }}>{children}</span>;
}
