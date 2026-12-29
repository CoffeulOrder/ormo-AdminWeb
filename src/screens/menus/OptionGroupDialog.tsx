import { useState } from 'react';
import { Button, Field, IconButton, Radio, TextInput } from '../../ds';
import { FieldError } from '../../ds/FieldError';
import { SegmentedControl } from '../../ds/SegmentedControl';
import { Dialog } from '../../layout/Dialog';
import type { OptionChoice, OptionGroup } from '../../data/types';
import { cx } from '../../lib/cx';
import { digits, priceInput } from './menuFormat';
import { DragHandle } from './MenuTable';
import { useReorder } from './useReorder';

type Mode = 'required' | 'optional';
const MODES: Array<{ value: Mode; label: string }> = [
  { value: 'required', label: '필수 · 1개' },
  { value: 'optional', label: '선택 · 여러 개' },
];
interface ChoiceDraft { id: string; name: string; price: string; isDefault: boolean }
let seq = 0;
const newId = (p: string) => `${p}-${Date.now().toString(36)}${(seq++).toString(36)}`;

/**
 * 5.1.14 옵션 그룹 창(v3 · 5.1.3 v2에 [그룹 삭제] 더함) — 그룹 이름 · 선택 방식(필수 · 1개 / 선택 · 여러 개 → 최대 개수 칸) ·
 * 옵션마다 이름 · 추가 금액 · 기본 · 지우기, 손잡이로 순서 바꾸기. 고객 앱 옵션 시트(C-13)가 이 순서·기본값을 써요.
 */
export function OptionGroupDialog({ group, storeId, mobile, onClose, onSave, onDelete }: {
  group: OptionGroup | null;
  storeId: string;
  mobile?: boolean;
  onClose: () => void;
  onSave: (group: OptionGroup) => void;
  /** 저장된 그룹이면 버튼 줄 왼쪽 [그룹 삭제](Critical Weak · 120) → 5.1.15 */
  onDelete?: () => void;
}) {
  const [name, setName] = useState(group?.name ?? '');
  const [mode, setMode] = useState<Mode>(group && !group.required ? 'optional' : 'required');
  const [choices, setChoices] = useState<ChoiceDraft[]>(
    group ? group.choices.map(c => ({ ...c, price: String(c.price) })) : [{ id: newId('oc'), name: '', price: '0', isDefault: true }],
  );
  const [max, setMax] = useState(String(group?.max ?? Math.max(1, group?.choices.length ?? 1)));
  const [tried, setTried] = useState(false);

  const patch = (id: string, p: Partial<ChoiceDraft>) => setChoices(list => list.map(c => (c.id === id ? { ...c, ...p } : c)));
  const changeMode = (m: Mode) => {
    setMode(m);
    // 필수는 기본이 꼭 하나 있어야 해요
    if (m === 'required') setChoices(list => (list.some(c => c.isDefault) ? list : list.map((c, i) => ({ ...c, isDefault: i === 0 }))));
  };
  const pickDefault = (id: string) => setChoices(list => list.map(c => (
    c.id === id ? { ...c, isDefault: mode === 'optional' ? !c.isDefault : true } : { ...c, isDefault: false }
  )));
  const remove = (id: string) => setChoices(list => {
    const next = list.filter(c => c.id !== id);
    if (mode === 'required' && next.length && !next.some(c => c.isDefault)) next[0] = { ...next[0], isDefault: true };
    return next;
  });
  const add = () => setChoices(list => [...list, { id: newId('oc'), name: '', price: '0', isDefault: false }]);
  const { handleProps, rowProps } = useReorder(choices.map(c => c.id), (id, to) => setChoices(list => {
    const next = [...list];
    const from = next.findIndex(c => c.id === id);
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    return next;
  }));

  const nameError = tried && !name.trim() ? '그룹 이름을 적어 주세요' : undefined;
  const maxNum = Math.max(1, Math.min(choices.length, Number(max) || 1));
  const save = () => {
    setTried(true);
    if (!name.trim() || choices.some(c => !c.name.trim())) return;
    const out: OptionChoice[] = choices.map(c => ({ id: c.id, name: c.name.trim(), price: Number(c.price || 0), isDefault: c.isDefault }));
    onSave({
      id: group?.id ?? newId('og'),
      storeId: group?.storeId ?? storeId,
      name: name.trim(),
      required: mode === 'required',
      multiple: mode === 'optional',
      ...(mode === 'optional' ? { max: maxNum } : {}),
      choices: out,
    });
  };

  const title = `${group?.name ?? (name.trim() || '새')} 옵션 그룹`;
  return (
    <Dialog label={title} onClose={onClose} className="og-dialog">
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{title}</h2>
        <p className="dialog__desc t-body-lg-regular">고객 앱 옵션 화면에 이 순서대로 보여요</p>
      </div>
      <Field label="그룹 이름" htmlFor="og-name" invalid={!!nameError} description={nameError ? <FieldError>{nameError}</FieldError> : undefined}>
        <TextInput id="og-name" size="l" value={name} onChange={v => setName(v.slice(0, 20))} maxLength={20} invalid={!!nameError} placeholder="예: 사이즈" />
      </Field>
      <div className="dialog__group">
        <p className="dialog__label t-body-sm-semibold">선택 방식</p>
        <SegmentedControl items={MODES} value={mode} onChange={changeMode} label="선택 방식" />
      </div>
      {mode === 'optional' && (
        <Field label="최대 개수" htmlFor="og-max" description={`옵션 ${choices.length}개 중 최대 ${maxNum}개까지 고를 수 있어요`}>
          <TextInput id="og-max" size="m" inputMode="numeric" value={max} onChange={v => setMax(digits(v).slice(0, 2))} onBlur={() => setMax(String(maxNum))} suffix={<span className="ds-input__suffix-text t-body-sm-regular hug">개</span>} wrapClassName="og-max" />
        </Field>
      )}
      <div className="og-options" role="group" aria-label="옵션">
        <div className="og-options__head" aria-hidden>
          <span className="og-options__handle" />
          <span className="og-col-name t-body-sm-semibold">옵션 이름</span>
          <span className="og-col-price t-body-sm-semibold">추가 금액</span>
          <span className="og-col-default t-body-sm-semibold">기본</span>
          <span className="og-col-delete" />
        </div>
        {choices.map((c, i) => {
          const label = c.name.trim() || `${i + 1}번 옵션`;
          const rp = rowProps(c.id);
          return (
            <div key={c.id} className={cx('og-option', rp['data-dragging'] && 'menus-row--dragging')} data-reorder-row="" style={rp.style}>
              <DragHandle {...handleProps(c.id, label)} />
              <TextInput size="m" value={c.name} onChange={v => patch(c.id, { name: v.slice(0, 20) })} maxLength={20} invalid={tried && !c.name.trim()} aria-label={`${i + 1}번 옵션 이름`} placeholder="이름" wrapClassName="og-col-name" />
              <TextInput size="m" inputMode="numeric" value={priceInput(c.price)} onChange={v => patch(c.id, { price: digits(v).slice(0, 6) })} suffix={<span className="ds-input__suffix-text t-body-sm-regular hug">원</span>} aria-label={`${label} 추가 금액`} wrapClassName="og-col-price" />
              <span className="og-col-default">
                <Radio checked={c.isDefault} onChange={() => pickDefault(c.id)}><span className="sr-only">{label} 기본으로 고르기</span></Radio>
              </span>
              <IconButton icon="trash" label={`${label} 지우기`} size="m" disabled={choices.length <= 1} onClick={() => remove(c.id)} />
            </div>
          );
        })}
        <Button variant="neutral-weak" size="l" prefixIcon="plus" fullWidth onClick={add}>옵션 추가</Button>
      </div>
      <div className={cx('dialog__buttons', mobile && !onDelete && 'dialog__buttons--m')}>
        {onDelete && <Button variant="critical-weak" size="xl" className="og-delete" onClick={onDelete}>그룹 삭제</Button>}
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="brand-solid" size="xl" onClick={save}>저장하기</Button>
      </div>
    </Dialog>
  );
}
