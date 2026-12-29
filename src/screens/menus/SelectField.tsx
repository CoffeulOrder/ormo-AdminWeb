import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../ds';
import { cx } from '../../lib/cx';

/**
 * 고르는 칸 — 모양은 DS Text Input(Outline · L) + 오른쪽 chevron-down 24, 누르면 DS Menu(고른 줄 파란 글자 + ✓).
 * 5.1.10·5.1.11 카테고리 칸. 키보드: Enter·Space·↓로 열고 ↑↓로 고르고 Esc로 닫아요.
 */
export function SelectField({ id, value, options, onChange, placeholder, invalid }: {
  id?: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
  placeholder?: string;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const current = options.find(o => o.value === value);
  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const h = Math.min(options.length, 6) * 50 + 16;
    // 아래 자리가 모자라면 위로 열어요
    const top = r.bottom + 8 + h > window.innerHeight ? r.top - 8 - h : r.bottom + 8;
    setPos({ left: Math.min(r.left, window.innerWidth - 248), top: Math.max(8, top) });
  }, [open, options.length]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!menu.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); btn.current?.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? []);
        const i = items.indexOf(document.activeElement as HTMLButtonElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
      }
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey, true);
    menu.current?.querySelector<HTMLButtonElement>('[aria-checked="true"], [role="menuitemradio"]')?.focus({ preventScroll: true });
    return () => { window.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey, true); };
  }, [open]);
  return (
    <>
      <button
        ref={btn}
        id={id}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        className={cx('ds-input ds-input--l menus-select', invalid && 'ds-input--invalid', open && 'ds-input--focused')}
        onClick={() => setOpen(o => !o)}
        onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); } }}
      >
        <span className={cx('menus-select__value t-body-md-regular ellipsis', !current && 'menus-select__value--empty')}>{current?.label ?? placeholder}</span>
        <Icon name="chevron-down" size={24} className="menus-select__icon" />
      </button>
      {open && createPortal(
        <div ref={menu} role="menu" className="ds-menu menus-select__menu" style={{ left: pos.left, top: pos.top }}>
          {options.map(o => {
            const sel = o.value === value;
            return (
              <button key={o.value} type="button" role="menuitemradio" aria-checked={sel} className={cx('ds-menu__item', sel && 'ds-menu__item--selected')} onClick={() => { setOpen(false); onChange(o.value); btn.current?.focus(); }}>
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
