import { cx } from '../lib/cx';

export interface TabItem<T extends string> { value: T; label: string }

export interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  label?: string;
}

/** DS Tabs (Fixed · S) */
export function Tabs<T extends string>({ items, value, onChange, className, label }: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={label} className={cx('ds-tabs', 'ds-tabs--s', className)}>
      {items.map(it => {
        const sel = it.value === value;
        return (
          <button key={it.value} role="tab" aria-selected={sel} className={cx('ds-tab', sel && 'ds-tab--selected')} onClick={() => !sel && onChange(it.value)}>
            <span className={sel ? 't-body-md-bold' : 't-body-md-semibold'}>{it.label}</span>
            {sel && <span className="ds-tab__indicator" />}
          </button>
        );
      })}
    </div>
  );
}
