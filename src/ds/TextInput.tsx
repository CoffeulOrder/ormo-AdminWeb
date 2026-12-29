import { forwardRef, useRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';

export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange' | 'prefix'> {
  size?: 'm' | 'l';
  value: string;
  onChange: (value: string) => void;
  prefixIcon?: IconName;
  suffixText?: string;
  /** 오른쪽 끝 칸(예: 비밀번호 보기 아이콘 버튼) */
  suffix?: ReactNode;
  /** 값이 있을 때 X(지우기) 버튼 */
  clearable?: boolean;
  invalid?: boolean;
  /** 화면 맞춤용: 포커스 테두리를 늘 보여요(Figma Focused 상태) */
  focused?: boolean;
  wrapClassName?: string;
}

/** DS Text Input (Outline) */
export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { size = 'm', value, onChange, prefixIcon, suffixText, suffix, clearable, invalid, focused, disabled, wrapClassName, className, ...rest },
  ref,
) {
  const inner = useRef<HTMLInputElement | null>(null);
  return (
    <div
      className={cx('ds-input', `ds-input--${size}`, invalid && 'ds-input--invalid', focused && 'ds-input--focused', disabled && 'ds-input--disabled', wrapClassName)}
      onMouseDown={e => { if (e.target === e.currentTarget) { e.preventDefault(); inner.current?.focus(); } }}
    >
      {prefixIcon && <Icon name={prefixIcon} size={24} className="ds-input__prefix" />}
      <input
        ref={node => { inner.current = node; if (typeof ref === 'function') ref(node); else if (ref) ref.current = node; }}
        className={cx('ds-input__control', className)}
        value={value}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        onChange={e => onChange(e.target.value)}
        {...rest}
      />
      {suffixText && <span className={`ds-input__suffix-text ${size === 'l' ? 't-body-md-regular' : 't-body-sm-regular'}`}>{suffixText}</span>}
      {clearable && value && !disabled && (
        <button type="button" className="ds-input__clear" aria-label="지우기" onClick={() => { onChange(''); inner.current?.focus(); }}>
          <Icon name="close" size={24} />
        </button>
      )}
      {suffix}
    </div>
  );
});
