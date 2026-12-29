import { useState } from 'react';
import { Button, Field, TextInput } from '../../ds';
import { FieldError } from '../../ds/FieldError';
import { Dialog } from '../../layout/Dialog';
import { cx } from '../../lib/cx';

const MAX = 10;

/**
 * 5.1.6 카테고리 추가 · 5.1.7 카테고리 이름 바꾸기 — 이름 칸 하나(10자).
 * 같은 매장 안 이름이 겹치면 Field Invalid '이미 있는 카테고리예요'.
 */
export function CategoryDialog({ mode, initial = '', taken, mobile, onClose, onSubmit }: {
  mode: 'add' | 'rename';
  initial?: string;
  /** 같은 매장의 다른 카테고리 이름(바꿀 때는 자기 이름 빼고) */
  taken: string[];
  mobile?: boolean;
  onClose: () => void;
  onSubmit: (name: string) => void;
}) {
  const [name, setName] = useState(initial);
  const trimmed = name.trim();
  const dup = !!trimmed && taken.includes(trimmed);
  const title = mode === 'add' ? '카테고리 추가' : '카테고리 이름 바꾸기';
  const submit = () => { if (trimmed && !dup) onSubmit(trimmed); };
  return (
    <Dialog label={title} onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{title}</h2>
      </div>
      <Field label="카테고리 이름" required htmlFor="cat-name" counter={`${name.length}/${MAX}`} invalid={dup} description={dup ? <FieldError>이미 있는 카테고리예요</FieldError> : undefined}>
        <TextInput
          id="cat-name"
          size="l"
          value={name}
          onChange={v => setName(v.slice(0, MAX))}
          maxLength={MAX}
          invalid={dup}
          placeholder="예: 시즌 한정"
          onKeyDown={e => { if (e.key === 'Enter') submit(); }}
        />
      </Field>
      <div className={cx('dialog__buttons', mobile && 'dialog__buttons--m')}>
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="brand-solid" size="xl" disabled={!trimmed || dup} onClick={submit}>{mode === 'add' ? '추가하기' : '저장하기'}</Button>
      </div>
    </Dialog>
  );
}
