import { Icon } from './Icon';
import './FieldError.css';

/** DS Field / Invalid 아래 문구 — 오류 아이콘 16 + 글(Body sm/Regular · Danger), 간격 4.
 *  <Field invalid description={<FieldError>…</FieldError>}> 로 넣어요. */
export function FieldError({ children }: { children: string }) {
  return (
    <span className="ds-field-error" role="alert">
      <Icon name="alert-circle" size={16} />
      <span className="ds-field-error__text">{children}</span>
    </span>
  );
}
