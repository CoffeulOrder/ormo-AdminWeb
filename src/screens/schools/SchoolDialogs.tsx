import { useState } from 'react';
import { Button, Callout, Field, FieldError, Icon, TextInput } from '../../ds';
import { Dialog } from '../../layout/Dialog';
import { isDomain, type School } from '../../data/schools';
import { eulReul } from './josa';

type Row = { key: number; value: string };
let rowSeq = 0;
const toRows = (list: string[]): Row[] => (list.length ? list : ['']).map(value => ({ key: rowSeq++, value }));

/**
 * 2.1.3 학교 등록 · 2.1.4 학교 정보 수정 — 같은 창.
 * 도메인 삭제 = 입력 칸 안 오른쪽 x(칸 밖 휴지통 없음, 12/02). 칸이 하나뿐이면 x는 글만 지워요.
 * 검사: 점 포함 · @·공백 없음 · 같은 학교 안 중복 금지(명세 2.1.3 개발).
 */
export function SchoolFormDialog({ school, names, onClose, onSubmit }: {
  /** 비우면 등록, 있으면 수정 */
  school?: School;
  /** 다른 학교 이름(같은 이름 막기) */
  names: string[];
  onClose: () => void;
  onSubmit: (name: string, domains: string[]) => void;
}) {
  const editing = !!school;
  const [name, setName] = useState(school?.name ?? '');
  const [rows, setRows] = useState<Row[]>(() => toRows(school?.domains ?? []));
  const [tried, setTried] = useState(false);
  const [touched, setTouched] = useState<Record<number, boolean>>({});

  const values = rows.map(r => r.value.trim().toLowerCase());
  const rowError = (r: Row, i: number): string | null => {
    const v = values[i];
    if (!v) return null;
    if (v.includes('@') || /\s/.test(r.value.trim()) || !isDomain(v)) return '@ 뒤 주소만 입력해 주세요. 예: eulji.ac.kr';
    if (values.indexOf(v) !== i) return '이미 넣은 도메인이에요';
    return null;
  };
  const nameTaken = names.includes(name.trim());
  const filled = values.filter(Boolean);
  // 명세: 학교 이름 · 도메인 1개 이상이면 켜져요(형식 오류는 누르면 칸 아래에 보여요)
  const ready = !!name.trim() && filled.length > 0;
  const hasError = nameTaken || rows.some((r, i) => rowError(r, i));

  const setRow = (key: number, value: string) => setRows(rs => rs.map(r => (r.key === key ? { ...r, value } : r)));
  const removeRow = (key: number) => setRows(rs => (rs.length > 1 ? rs.filter(r => r.key !== key) : rs.map(r => ({ ...r, value: '' }))));
  const addRow = () => setRows(rs => [...rs, { key: rowSeq++, value: '' }]);
  const submit = () => {
    setTried(true);
    if (!ready || hasError) return;
    onSubmit(name.trim(), Array.from(new Set(filled)));
  };

  const title = editing ? '학교 정보 수정' : '학교 등록';
  return (
    <Dialog label={title} onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{title}</h2>
        {!editing && <p className="dialog__desc t-body-lg-regular">회원가입 때 학교 메일 도메인으로 소속을 확인해요</p>}
      </div>
      <Field label="학교 이름" required htmlFor="school-name" invalid={(tried || !!name) && nameTaken} description={nameTaken ? <FieldError>이미 등록한 학교예요</FieldError> : undefined}>
        <TextInput id="school-name" size="l" value={name} onChange={setName} placeholder="예: 을지대학교 대전캠퍼스" maxLength={40} invalid={nameTaken} />
      </Field>
      <div className="sc-domains" role="group" aria-labelledby="school-domains-label">
        <p id="school-domains-label" className="sc-domains__label t-body-sm-semibold">인증할 이메일 도메인</p>
        {rows.map((r, i) => {
          const err = (tried || touched[r.key]) ? rowError(r, i) : null;
          return (
            <div key={r.key} className="sc-domains__row">
              <TextInput
                size="l"
                value={r.value}
                onChange={v => setRow(r.key, v)}
                onBlur={() => setTouched(t => ({ ...t, [r.key]: true }))}
                placeholder="예: eulji.ac.kr"
                aria-label={`도메인 ${i + 1}`}
                autoCapitalize="none"
                spellCheck={false}
                invalid={!!err}
                suffix={(r.value || rows.length > 1) ? (
                  <button type="button" className="ds-input__clear" aria-label={rows.length > 1 ? `${r.value || '빈'} 도메인 삭제` : '지우기'} onClick={() => removeRow(r.key)}>
                    <Icon name="close" size={24} />
                  </button>
                ) : undefined}
              />
              {err && <span className="t-body-sm-regular"><FieldError>{err}</FieldError></span>}
            </div>
          );
        })}
        <Button variant="neutral-weak" size="l" fullWidth prefixIcon="plus" onClick={addRow}>도메인 추가</Button>
      </div>
      {editing
        ? <Callout tone="warning" className="sc-wrap">도메인을 삭제하면 그 도메인 메일로 가입한 회원은 다음 학교 인증 때 인증할 수 없어요.</Callout>
        : <Callout tone="informative" className="sc-wrap">@ 뒤 주소만 입력해 주세요. 한 학교에 도메인을 여러 개 등록할 수 있어요.</Callout>}
      <div className="dialog__buttons">
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="brand-solid" size="xl" disabled={!ready} onClick={submit}>{editing ? '저장하기' : '등록하기'}</Button>
      </div>
    </Dialog>
  );
}

/** 2.1.6 학교 삭제 — 되돌릴 수 없어 Critical Solid */
export function DeleteSchoolDialog({ school, onClose, onConfirm }: { school: School; onClose: () => void; onConfirm: () => void }) {
  const title = `${school.name}${eulReul(school.name)} 삭제할까요?`;
  return (
    <Dialog label={title} onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{title}</h2>
        <p className="dialog__desc t-body-lg-regular">{'입점 매장과 가입한 회원이 없어 바로 삭제돼요.\n삭제한 학교는 되돌릴 수 없어요.'}</p>
      </div>
      <div className="dialog__buttons">
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="critical-solid" size="xl" onClick={onConfirm}>삭제하기</Button>
      </div>
    </Dialog>
  );
}
