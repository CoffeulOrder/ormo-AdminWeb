import type { TextareaHTMLAttributes } from 'react';
import { cx } from '../lib/cx';

export interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  counter?: string;
  invalid?: boolean;
  wrapClassName?: string;
}

/** DS Textarea (Outline) */
export function Textarea({ value, onChange, counter, invalid, wrapClassName, className, ...rest }: TextareaProps) {
  return (
    <div className={cx('ds-textarea', invalid && 'ds-textarea--invalid', wrapClassName)}>
      <textarea className={cx('ds-textarea__control', className)} value={value} onChange={e => onChange(e.target.value)} aria-invalid={invalid || undefined} {...rest} />
      {counter && <span className="ds-textarea__counter t-body-xs-regular">{counter}</span>}
    </div>
  );
}
