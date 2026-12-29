import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';
import './action-menu.css';

export interface ActionMenuItem {
  label: string;
  /** 앞 아이콘 20(DS Menu / Item Prefix Icon) */
  icon: IconName;
  /** Critical = 빨간 글·아이콘, 앞에 구분선(삭제처럼 되돌릴 수 없는 일) */
  tone?: 'neutral' | 'critical';
  onSelect: () => void;
}

/**
 * DS Menu(행동 목록) — 폭 240 · 줄 48 · 앞 아이콘 20 · Critical은 구분선 아래.
 * 어디에 띄울지는 place(누른 곳 상자)로 정해요(Figma 화면마다 자리가 달라서).
 * 바깥 누르기 · Esc · 고르기 → 닫고, 누른 곳으로 초점을 돌려요.
 */
export function ActionMenu({ items, anchor, place, onClose, label }: {
  items: ActionMenuItem[];
  anchor: HTMLElement;
  place: (r: DOMRect) => { left: number; top: number };
  onClose: () => void;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const p = place(anchor.getBoundingClientRect());
    // 화면 밖으로 나가지 않게만 막아요
    setPos({ left: Math.max(8, Math.min(p.left, window.innerWidth - 248)), top: Math.max(8, p.top) });
  }, [anchor]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const close = () => { onClose(); anchor.focus?.(); };
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node) && !anchor.contains(e.target as Node)) onClose(); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const list = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
        const i = list.indexOf(document.activeElement as HTMLButtonElement);
        list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus();
      }
      if (e.key === 'Tab') onClose();
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey, true);
    return () => { window.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey, true); };
  }, [anchor, onClose]);
  useEffect(() => { if (pos) ref.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus({ preventScroll: true }); }, [!!pos]); // eslint-disable-line react-hooks/exhaustive-deps
  return createPortal(
    <div ref={ref} role="menu" aria-label={label} className="ds-menu ds-action-menu" style={pos ?? { visibility: 'hidden' }}>
      {items.map((it, i) => (
        <span key={it.label} className="ds-action-menu__slot">
          {it.tone === 'critical' && i > 0 && <span className="ds-action-menu__divider" role="separator" />}
          <button
            type="button"
            role="menuitem"
            className={cx('ds-menu__item', it.tone === 'critical' && 'ds-action-menu__item--critical')}
            onClick={() => { onClose(); it.onSelect(); }}
          >
            <Icon name={it.icon} size={20} />
            <span className="ds-menu__label t-body-md-regular">{it.label}</span>
          </button>
        </span>
      ))}
    </div>,
    document.body,
  );
}
