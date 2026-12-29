import { useState, type ReactNode } from 'react';
import { Button, Callout, Field, FieldError, TextInput } from '../../ds';
import { Dialog } from '../../layout/Dialog';
import { ROLE_LABEL, isAdminId, type Admin } from '../../data/admins';
import { addDescText } from './adminCopy';

/** 4.2.3 운영 담당 추가 — 이름·아이디를 채우면 [추가하기] 켜짐 · 아이디 중복이면 Field Invalid */
export function AddAdminDialog({ ops, ids, mobile, onClose, onAdd }: {
  /** 사용 중인 운영 담당 수(비활성 빼고) */
  ops: number;
  /** 이미 쓰는 아이디 */
  ids: string[];
  mobile?: boolean;
  onClose: () => void;
  onAdd: (name: string, id: string) => void;
}) {
  const [name, setName] = useState('');
  const [id, setId] = useState('');
  const [tried, setTried] = useState(false);
  const loginId = id.trim();
  const taken = ids.includes(loginId);
  const badFormat = !!loginId && !isAdminId(loginId);
  const ready = !!name.trim() && !!loginId;
  const idError = taken ? '이미 쓰는 아이디예요' : (tried || loginId.length >= 4) && badFormat ? '영문 소문자·숫자·점(.)만, 4~20자로 입력해 주세요' : null;
  const submit = () => {
    setTried(true);
    if (!ready || taken || badFormat) return;
    onAdd(name.trim(), loginId);
  };
  return (
    <Dialog label="운영 담당 추가" onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">운영 담당 추가</h2>
        <p className="dialog__desc ad-wrap t-body-lg-regular">{addDescText(ops)}</p>
      </div>
      <Field label="이름" required htmlFor="admin-name">
        <TextInput id="admin-name" size="l" value={name} onChange={setName} placeholder="예: 윤서아" maxLength={20} />
      </Field>
      <Field
        label="아이디"
        required
        htmlFor="admin-id"
        invalid={!!idError}
        description={idError ? <FieldError>{idError}</FieldError> : '영문 소문자·숫자·점(.) 4~20자 · 로그인할 때 써요'}
      >
        <TextInput id="admin-id" size="l" value={id} onChange={v => setId(v.toLowerCase())} placeholder="예: seoa.ops" maxLength={20} autoCapitalize="none" spellCheck={false} invalid={!!idError} />
      </Field>
      <Callout tone="informative">추가하면 임시 비밀번호가 한 번만 보여요. 첫 로그인 때 새 비밀번호와 2차 비밀번호를 만들어요.</Callout>
      <div className={`dialog__buttons${mobile ? ' dialog__buttons--m' : ''}`}>
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="brand-solid" size="xl" disabled={!ready || taken} onClick={submit}>추가하기</Button>
      </div>
    </Dialog>
  );
}

/** 4.2.5 계정 정보 수정 — 이름만 바꿔요(아이디 · 역할은 꺼진 칸) */
export function EditAdminDialog({ admin, onClose, onSave }: { admin: Admin; onClose: () => void; onSave: (name: string) => void }) {
  const [name, setName] = useState(admin.name);
  return (
    <Dialog label="계정 정보 수정" onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">계정 정보 수정</h2>
      </div>
      <Field label="이름" required htmlFor="admin-edit-name">
        <TextInput id="admin-edit-name" size="l" value={name} onChange={setName} maxLength={20} />
      </Field>
      <Field label="아이디" htmlFor="admin-edit-id" description="아이디는 바꿀 수 없어요">
        <TextInput id="admin-edit-id" size="l" value={admin.id} onChange={() => {}} disabled />
      </Field>
      <Field label="역할" htmlFor="admin-edit-role" description="최고 관리자는 1명이고 나머지는 운영 담당이에요">
        <TextInput id="admin-edit-role" size="l" value={ROLE_LABEL[admin.role]} onChange={() => {}} disabled />
      </Field>
      <div className="dialog__buttons">
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="brand-solid" size="xl" disabled={!name.trim()} onClick={() => onSave(name.trim())}>저장하기</Button>
      </div>
    </Dialog>
  );
}

/** 확인 창(4.2.6 초기화 · 4.2.7 잠금 풀기 · 4.2.8 비활성화) — 제목 · 설명 · [닫기][하기] */
export function ConfirmDialog({ title, desc, action, critical, onClose, onConfirm }: {
  title: string; desc: ReactNode; action: string; critical?: boolean; onClose: () => void; onConfirm: () => void;
}) {
  return (
    <Dialog label={title} onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{title}</h2>
        <p className="dialog__desc t-body-lg-regular">{desc}</p>
      </div>
      <div className="dialog__buttons">
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant={critical ? 'critical-solid' : 'brand-solid'} size="xl" onClick={onConfirm}>{action}</Button>
      </div>
    </Dialog>
  );
}

/** 4.2.4 · 4.2.9 임시 비밀번호 — 2.3.5와 같은 창. 한 번만 보여 줘요. [복사] → Snackbar */
export function TempPasswordDialog({ title, desc, loginId, value, onCopy, onClose }: {
  title: string; desc: string; loginId: string; value: string; onCopy: () => void; onClose: () => void;
}) {
  const copy = () => { navigator.clipboard?.writeText(value.replace(/\s/g, '')).catch(() => {}); onCopy(); };
  return (
    <Dialog label={title} onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{title}</h2>
        <p className="dialog__desc t-body-lg-regular">{desc}</p>
      </div>
      <div className="ad-temp">
        <div className="ad-temp__text">
          <p className="t-body-sm-regular c-tertiary hug">{loginId}</p>
          <p className="ad-temp__value t-display-xs-bold hug">{value}</p>
        </div>
        <Button variant="outline" size="s" onClick={copy}>복사</Button>
      </div>
      <div className="dialog__buttons">
        <Button variant="brand-solid" size="xl" onClick={onClose}>확인했어요</Button>
      </div>
    </Dialog>
  );
}
