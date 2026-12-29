import { Button, IconButton } from './Button';
import { cx } from '../lib/cx';

/** 페이지 번호: ‹ 1 2 3 … 54 › — 지금 쪽 = Neutral Weak S, 나머지 = Ghost S */
export function Pagination({ page, total, onChange, className }: { page: number; total: number; onChange: (p: number) => void; className?: string }) {
  const pages: Array<number | '…'> = [];
  if (total <= 5) for (let i = 1; i <= total; i++) pages.push(i);
  else if (page <= 3) pages.push(1, 2, 3, '…', total);
  else if (page >= total - 2) pages.push(1, '…', total - 2, total - 1, total);
  else pages.push(1, '…', page, '…', total);
  return (
    <nav className={cx('ds-pagination', className)} aria-label="페이지">
      <IconButton icon="chevron-left" label="이전 쪽" size="s" hug aria-disabled={page <= 1} onClick={() => page > 1 && onChange(page - 1)} />
      {pages.map((p, i) =>
        p === '…' ? (
          <Button key={`e${i}`} variant="ghost" size="s" tabIndex={-1} aria-hidden>…</Button>
        ) : (
          <Button key={p} variant={p === page ? 'neutral-weak' : 'ghost'} size="s" aria-current={p === page ? 'page' : undefined} onClick={() => onChange(p)}>{p}</Button>
        ),
      )}
      <IconButton icon="chevron-right" label="다음 쪽" size="s" hug aria-disabled={page >= total} onClick={() => page < total && onChange(page + 1)} />
    </nav>
  );
}
