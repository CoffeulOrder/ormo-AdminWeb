import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Chip, Icon } from '../ds';
import { cx } from '../lib/cx';

export interface MenuOption { value: string; label: string }

/** 칩 + DS Menu(폭 240 · 줄 48 · 고른 줄은 파란 글자 + ✓) */
export function ChipMenu({ label, selected, options, value, onSelect, className }: {
  label: string;
  selected?: boolean;
  options: MenuOption[];
  value?: string | null;
  onSelect: (value: string) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 });
  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    setPos({ left: Math.min(r.left, window.innerWidth - 248), top: r.bottom + 8 });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!menu.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? []);
        const i = items.indexOf(document.activeElement as HTMLButtonElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
      }
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    menu.current?.querySelector<HTMLButtonElement>('[aria-checked="true"], [role="menuitemradio"]')?.focus();
    return () => { window.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey); };
  }, [open]);
  return (
    <>
      <Chip ref={btn} selected={selected} suffixIcon="chevron-down" aria-haspopup="menu" aria-expanded={open} className={className} onClick={() => setOpen(o => !o)}>{label}</Chip>
      {open && createPortal(
        <div ref={menu} role="menu" className="ds-menu" style={{ left: pos.left, top: pos.top }}>
          {options.map(o => {
            const sel = o.value === value;
            return (
              <button key={o.value} role="menuitemradio" aria-checked={sel} className={cx('ds-menu__item', sel && 'ds-menu__item--selected')} onClick={() => { setOpen(false); onSelect(o.value); }}>
                <span className={cx('ds-menu__label', sel ? 't-body-md-semibold' : 't-body-md-regular')}>{o.label}</span>
                {sel && <Icon name="check" size={20} />}
              </button>
            );
          })}
        </div>,
        document.body,
      )}
    </>
  );
}
