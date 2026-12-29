import { useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';

/**
 * 손잡이를 끌어 순서 바꾸기(카테고리 · 메뉴 · 옵션 같이 써요).
 * - 마우스·손가락: 손잡이를 누른 채 위아래로 → 놓으면 onMove(id, 놓을 자리)
 * - 키보드: 손잡이에 초점 두고 ↑ ↓
 * 가만히 있을 땐 아무 스타일도 안 붙어서 Figma 화면 그대로예요.
 */
export function useReorder(ids: string[], onMove: (id: string, toIndex: number) => void) {
  const drag = useRef<{ id: string; from: number; startY: number; size: number } | null>(null);
  const [dy, setDy] = useState(0);
  const [dragId, setDragId] = useState<string | null>(null);
  const clamp = (n: number) => Math.max(0, Math.min(ids.length - 1, n));
  const target = drag.current ? clamp(drag.current.from + Math.round(dy / drag.current.size)) : -1;

  const handleProps = (id: string, name: string) => ({
    'data-reorder-id': id,
    'aria-label': `${name} 순서 바꾸기`,
    'aria-describedby': 'reorder-help',
    onClick: (e: MouseEvent) => e.stopPropagation(),
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const el = e.currentTarget;
      const row = el.closest<HTMLElement>('[data-reorder-row]');
      drag.current = { id, from: ids.indexOf(id), startY: e.clientY, size: row?.getBoundingClientRect().height || 64 };
      el.setPointerCapture?.(e.pointerId);
      setDragId(id);
      setDy(0);
      const move = (ev: globalThis.PointerEvent) => { if (drag.current) setDy(ev.clientY - drag.current.startY); };
      const up = (ev: globalThis.PointerEvent) => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        const d = drag.current;
        drag.current = null;
        setDragId(null);
        setDy(0);
        if (d && ev.type === 'pointerup') {
          const to = Math.max(0, Math.min(ids.length - 1, d.from + Math.round((ev.clientY - d.startY) / d.size)));
          if (to !== d.from) onMove(d.id, to);
        }
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      e.stopPropagation(); // 줄의 Enter(상세 열기)로 번지지 않게
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      const i = ids.indexOf(id);
      const to = i + (e.key === 'ArrowUp' ? -1 : 1);
      if (to < 0 || to >= ids.length) return;
      onMove(id, to);
      requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-reorder-id="${CSS.escape(id)}"]`)?.focus());
    },
  });

  /** 줄에 붙여요: 끄는 중이면 끄는 줄은 손가락을 따라가고, 사이 줄은 한 칸씩 비켜요 */
  const rowProps = (id: string): { 'data-reorder-row': string; 'data-dragging'?: string; style?: CSSProperties } => {
    const d = drag.current;
    if (!d || !dragId) return { 'data-reorder-row': '' };
    const i = ids.indexOf(id);
    let t = 0;
    if (id === d.id) t = dy;
    else if (d.from < target && i > d.from && i <= target) t = -d.size;
    else if (d.from > target && i < d.from && i >= target) t = d.size;
    return { 'data-reorder-row': '', 'data-dragging': id === d.id ? 'true' : undefined, style: { transform: `translateY(${t}px)` } };
  };

  return { handleProps, rowProps, dragging: dragId };
}
