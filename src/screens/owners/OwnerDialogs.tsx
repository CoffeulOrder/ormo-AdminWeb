import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Callout, Field, TextInput, Textarea } from '../../ds';
import { FieldError } from '../../ds/FieldError';
import { Dialog } from '../../layout/Dialog';
import { maskBizNo, maskPhone } from '../../data/format';
import { PG_LABEL, bizNameOf, checkedLine, josa, normalizePhone, ownerActions, type BizInfo } from '../../data/owners';
import type { Owner } from '../../data/types';

/** 창이 열리면 첫 칸에 바로 입력할 수 있게(창 틀이 먼저 포커스를 가져가서 한 박자 뒤에) */
function useAutoFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => { const id = requestAnimationFrame(() => ref.current?.focus()); return () => cancelAnimationFrame(id); }, []);
  return ref;
}

/** 창 공통 틀: 제목(+ 설명) · 내용 · [닫기] + 주 버튼(모바일은 닫기 96) */
function FormDialog({ label, title, desc, mobile, onClose, onSubmit, children, submit }: {
  label: string; title: string; desc?: string; mobile?: boolean;
  onClose: () => void; onSubmit: () => void; children?: ReactNode; submit: ReactNode;
}) {
  const handle = (e: FormEvent) => { e.preventDefault(); onSubmit(); };
  return (
    <Dialog label={label} onClose={onClose}>
      <form className="owners-form" onSubmit={handle} noValidate>
        <div className="dialog__text">
          <h2 className="dialog__title t-display-xs-bold">{title}</h2>
          {desc && <p className="dialog__desc t-body-lg-regular">{desc}</p>}
        </div>
        {children}
        <div className={`dialog__buttons${mobile ? ' dialog__buttons--m' : ''}`}>
          <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
          {submit}
        </div>
      </form>
    </Dialog>
  );
}

const err = (m: string | null) => (m ? <FieldError>{m}</FieldError> : undefined);

/** 2.2.7 사업자 정보 수정 — [저장하기] → 2.2.2(Snackbar 없이 값만 바뀜). 연락처는 원문을 보여주지 않고 바꿀 때만 새로 입력 */
export function BizEditDialog({ owner, mobile, onClose, onSaved }: { owner: Owner; mobile?: boolean; onClose: () => void; onSaved: () => void }) {
  const [bizName, setBizName] = useState(bizNameOf(owner));
  const [name, setName] = useState(owner.name);
  const [phone, setPhone] = useState('');
  const [ecom, setEcom] = useState(owner.ecommerceNo ?? '');
  const [address, setAddress] = useState(owner.address);
  const [errors, setErrors] = useState<Partial<Record<'bizName' | 'name' | 'phone' | 'address', string>>>({});
  const first = useAutoFocus<HTMLInputElement>();

  const save = () => {
    const next: typeof errors = {};
    if (!bizName.trim()) next.bizName = '상호를 입력해 주세요';
    if (!name.trim()) next.name = '대표자 이름을 입력해 주세요';
    const p = phone.trim() ? normalizePhone(phone) : null;
    if (phone.trim() && !p) next.phone = '휴대폰 번호를 다시 확인해 주세요';
    if (!address.trim()) next.address = '주소를 입력해 주세요';
    setErrors(next);
    if (Object.keys(next).length) return;
    const v: BizInfo = { bizName: bizName.trim(), name: name.trim(), phone: p, ecommerceNo: ecom.trim() || null, address: address.trim() };
    ownerActions.saveBiz(owner.id, v);
    onSaved();
  };
  const clear = (k: keyof typeof errors) => { if (errors[k]) setErrors(e => ({ ...e, [k]: undefined })); };

  return (
    <FormDialog label="사업자 정보 수정" title="사업자 정보 수정" mobile={mobile} onClose={onClose} onSubmit={save}
      submit={<Button type="submit" variant="brand-solid" size="xl">저장하기</Button>}>
      <div className="owners-form__pair">
        <Field label="상호" required htmlFor="biz-name" invalid={!!errors.bizName} description={err(errors.bizName ?? null)}>
          <TextInput ref={first} id="biz-name" size="l" value={bizName} invalid={!!errors.bizName} onChange={v => { setBizName(v); clear('bizName'); }} autoComplete="organization" />
        </Field>
        <Field label="대표자" required htmlFor="biz-owner" invalid={!!errors.name} description={err(errors.name ?? null)}>
          <TextInput id="biz-owner" size="l" value={name} invalid={!!errors.name} onChange={v => { setName(v); clear('name'); }} autoComplete="name" />
        </Field>
      </div>
      <div className="owners-form__pair">
        {/* 사업자등록번호는 사업자가 바뀌면 새로 등록해요 */}
        <Field label="사업자등록번호" htmlFor="biz-no" disabled description="바꿀 수 없어요">
          <TextInput id="biz-no" size="l" value={maskBizNo(owner.bizNo)} onChange={() => {}} disabled />
        </Field>
        <Field label="연락처" htmlFor="biz-phone" invalid={!!errors.phone} description={errors.phone ? err(errors.phone) : `지금 번호 ${maskPhone(owner.phone)}`}>
          <TextInput id="biz-phone" size="l" value={phone} invalid={!!errors.phone} onChange={v => { setPhone(v.replace(/[^\d-]/g, '').slice(0, 13)); clear('phone'); }}
            placeholder="바꿀 때만 입력" inputMode="tel" autoComplete="off" />
        </Field>
      </div>
      <Field label="통신판매업 신고번호" htmlFor="biz-ecom" description="아직 신고하지 않았다면 비워 두세요. 고객 앱에는 '신고 전'으로 보여요">
        <TextInput id="biz-ecom" size="l" value={ecom} onChange={v => setEcom(v.slice(0, 40))} autoComplete="off" />
      </Field>
      <Field label="주소" required htmlFor="biz-address" invalid={!!errors.address} description={err(errors.address ?? null)}>
        <TextInput id="biz-address" size="l" value={address} invalid={!!errors.address} onChange={v => { setAddress(v); clear('address'); }} autoComplete="street-address" />
      </Field>
    </FormDialog>
  );
}

/** 2.2.8 PG 연동 정보 바꾸기 — [저장하고 확인하기] → 검증 → 연동됨 + Snackbar(2.2.13). 틀리면 같은 창에 '키가 맞지 않아요' */
export function PgDialog({ owner, mobile, onClose, onLinked }: { owner: Owner; mobile?: boolean; onClose: () => void; onLinked: () => void }) {
  const [mid, setMid] = useState(owner.pgMid === '-' ? '' : owner.pgMid);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ mid?: string; key?: string }>({});
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const keyRef = useAutoFocus<HTMLInputElement>();

  const save = async () => {
    if (busy) return;
    const next: typeof errors = {};
    if (!mid.trim()) next.mid = '상점 아이디를 입력해 주세요';
    if (!key.trim()) next.key = '시크릿 키를 붙여 넣어 주세요';
    setErrors(next);
    if (next.mid || next.key) return;
    setBusy(true);
    const ok = await ownerActions.savePg(owner.id, mid.trim(), key.trim());
    if (!alive.current) return;
    setBusy(false);
    if (ok) { onLinked(); return; }
    setErrors({ key: '키가 맞지 않아요' });
    keyRef.current?.focus();
  };

  return (
    <FormDialog label="PG 연동 정보 바꾸기" title="PG 연동 정보 바꾸기" desc="저장하면 바로 PG 연동 상태를 확인해요" mobile={mobile} onClose={onClose} onSubmit={save}
      submit={<Button type="submit" variant="brand-solid" size="xl" loading={busy} aria-disabled={busy || undefined}>저장하고 확인하기</Button>}>
      {owner.pg === 'error' && <Callout tone="critical">{checkedLine(owner.pgCheckedAt)}에 확인한 시크릿 키가 맞지 않았어요.</Callout>}
      <Field label="PG" htmlFor="pg-name" disabled>
        <TextInput id="pg-name" size="l" value={PG_LABEL} onChange={() => {}} disabled />
      </Field>
      <Field label="상점 아이디(MID)" required htmlFor="pg-mid" invalid={!!errors.mid} description={err(errors.mid ?? null)}>
        <TextInput id="pg-mid" size="l" value={mid} invalid={!!errors.mid} onChange={v => { setMid(v.trim()); setErrors(e => ({ ...e, mid: undefined })); }} autoComplete="off" spellCheck={false} />
      </Field>
      <Field label="시크릿 키" required htmlFor="pg-key" invalid={!!errors.key} description={errors.key ? err(errors.key) : '시크릿 키는 보안 저장소에만 보관해서 저장한 뒤에는 다시 볼 수 없어요'}>
        <TextInput ref={keyRef} id="pg-key" size="l" type="password" value={key} invalid={!!errors.key} onChange={v => { setKey(v); setErrors(e => ({ ...e, key: undefined })); }}
          placeholder="새 시크릿 키를 붙여 넣어 주세요" autoComplete="off" spellCheck={false} />
      </Field>
    </FormDialog>
  );
}

const REASON_MAX = 100;

/** 2.2.9 거래 정지 — 영향(새 주문 막힘)과 예외(이미 들어온 주문)를 같이 안내 · 사유 필수(감사 로그) */
export function SuspendDialog({ owner, storeName, mobile, onClose, onConfirm }: { owner: Owner; storeName: string; mobile?: boolean; onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const id = requestAnimationFrame(() => ref.current?.querySelector('textarea')?.focus()); return () => cancelAnimationFrame(id); }, []);
  const ok = !!reason.trim();
  return (
    <FormDialog label="거래 정지" title={`${owner.name} 사장님과 거래를 정지할까요?`}
      // 모바일(2.2.9 모바일)은 앞의 '거래를 정지하면'을 빼고 짧게 — 각 시안 글 그대로
      desc={`${mobile ? '' : '거래를 정지하면 '}${josa(storeName, '은', '는')} 고객 앱에서 새 주문을 받을 수 없어요. 이미 들어온 주문은 그대로 처리돼요.`}
      mobile={mobile} onClose={onClose} onSubmit={() => { if (ok) onConfirm(reason.trim()); }}
      submit={<Button type="submit" variant="critical-solid" size="xl" disabled={!ok}>거래 정지하기</Button>}>
      <div ref={ref}>
        <Field label="정지 사유" required htmlFor="suspend-reason" counter={`${reason.length}/${REASON_MAX}`}>
          <Textarea id="suspend-reason" value={reason} onChange={v => setReason(v.slice(0, REASON_MAX))} maxLength={REASON_MAX} aria-required />
        </Field>
      </div>
    </FormDialog>
  );
}

/** 2.2.11 거래 다시 시작 — [다시 시작하기] → 2.2.2(정상) */
export function ResumeDialog({ owner, storeName, mobile, onClose, onConfirm }: { owner: Owner; storeName: string; mobile?: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <FormDialog label="거래 다시 시작" title={`${owner.name} 사장님과 거래를 다시 시작할까요?`}
      desc={`${josa(storeName, '이', '가')} 다시 주문을 받을 수 있어요. 영업 상태는 매장 상세에서 확인해 주세요.`}
      mobile={mobile} onClose={onClose} onSubmit={onConfirm}
      submit={<Button type="submit" variant="brand-solid" size="xl">다시 시작하기</Button>} />
  );
}
