import { useRef, type KeyboardEvent } from 'react';
import { cx } from '../lib/cx';
import './segmented-control.css';

export interface SegmentedItem<T extends string> { value: T; label: string; disabled?: boolean }

export interface SegmentedControlProps<T extends string> {
  items: SegmentedItem<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'm' | 's';
  /** 읽어 주는 이름(예: '선택 방식') */
  label: string;
  disabled?: boolean;
  className?: string;
}

/** DS Segmented Control (M 48 · S 38) — 하나만 고르는 radiogroup, ←→ 키로 옮겨요. 값: figma-export/ds/Segmented_Control*.json */
export function SegmentedControl<T extends string>({ items, value, onChange, size = 'm', label, disabled, className }: SegmentedControlProps<T>) {
  const ref = useRef<HTMLDivElement>(null);
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    for (let k = 1; k <= items.length; k++) {
      const j = (i + dir * k + items.length) % items.length;
      if (!items[j].disabled) {
        onChange(items[j].value);
        ref.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[j]?.focus();
        return;
      }
    }
  };
  return (
    <div ref={ref} role="radiogroup" aria-label={label} className={cx('ds-segmented', `ds-segmented--${size}`, className)}>
      {items.map((it, i) => {
        const sel = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            role="radio"
            aria-checked={sel}
            tabIndex={sel ? 0 : -1}
            disabled={disabled || it.disabled}
            className={cx('ds-segmented__item', sel && 'ds-segmented__item--selected')}
            onClick={() => !sel && onChange(it.value)}
            onKeyDown={e => onKey(e, i)}
          >
            <span className={`${size === 'm' ? 't-body-md-semibold' : 't-body-sm-semibold'} hug`}>{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
