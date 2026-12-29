import type { ReactNode } from 'react';
import { cx } from '../lib/cx';

export interface FieldProps {
  label?: string;
  required?: boolean;
  /** 칸 아래 설명·오류 문구 */
  description?: ReactNode;
  counter?: string;
  invalid?: boolean;
  /** DS State=Disabled — 라벨·설명도 Quaternary(칸은 TextInput disabled) */
  disabled?: boolean;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}

/** DS Field — 라벨 + 칸 + 아래 설명/글자 수 */
export function Field({ label, required, description, counter, invalid, disabled, htmlFor, className, children }: FieldProps) {
  return (
    <div className={cx('ds-field', invalid && 'ds-field--invalid', disabled && 'ds-field--disabled', className)}>
      {label && (
        <label className="ds-field__header t-body-sm-semibold" htmlFor={htmlFor}>
          <span className="hug">{label}</span>
          {required && <span className="ds-field__required" aria-hidden>*</span>}
        </label>
      )}
      {children}
      {(description || counter) && (
        <div className="ds-field__footer t-body-sm-regular">
          {description && <span className="ds-field__description">{description}</span>}
          {counter && <span className="ds-field__counter">{counter}</span>}
        </div>
      )}
    </div>
  );
}
