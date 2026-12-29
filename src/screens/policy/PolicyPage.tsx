'use client';
import { useEffect, useState } from 'react';
import { AdminLayout } from '../../layout/AdminLayout';
import { PageHead } from '../../layout/PageHead';
import { BottomCTA, Button, Callout, Field, FieldError, Snackbar, TextInput } from '../../ds';
import { useBreakpoint } from '../../lib/useBreakpoint';
import { withTransition } from '../../lib/transition';
import { cx } from '../../lib/cx';
import { POLICY_FIELDS, POLICY_SECTIONS, policyActions, policyError, policyStore, type Policy, type PolicyField, type PolicySection } from '../../data/policy';
import { PolicyConfirmDialog } from './PolicyConfirmDialog';
import './policy.css';

const SNACK = '운영 정책을 바꿨어요';
/** 저장 · 비교용 값 — 숫자 칸은 앞 0을 떼요 */
const clean = (f: PolicyField, v: string) => (f.unit && /^\d+$/.test(v.trim()) ? String(Number(v.trim())) : v.trim());
const byId = (id: PolicySection['id']) => POLICY_SECTIONS.find(s => s.id === id)!;
/** 데스크톱 = 왼쪽(주문 · 결제 · 환불) | 오른쪽(고객 문의) · 태블릿/모바일 = 한 줄(주문 · 고객 문의 · 결제 · 환불) */
const DESKTOP_COLUMNS = [[byId('order'), byId('payment'), byId('refund')], [byId('cs')]];
const ONE_COLUMN = [byId('order'), byId('cs'), byId('payment'), byId('refund')];

/** 6.1.1 운영 정책 → [저장하기] → 6.1.2 변경 확인 창 → [바꾸기] → 6.1.3 저장 완료(Snackbar) */
export function PolicyPage() {
  const bp = useBreakpoint();
  const { saved } = policyStore.use();
  const [draft, setDraft] = useState<Policy>(saved);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [snack, setSnack] = useState<string | null>(null);
  useEffect(() => { if (!snack) return; const id = setTimeout(() => setSnack(null), 4000); return () => clearTimeout(id); }, [snack]);

  // 같은 값이면 바뀐 게 아니에요('05' = '5', 앞뒤 빈칸 무시)
  const changed = POLICY_FIELDS.filter(f => clean(f, draft[f.key]) !== clean(f, saved[f.key]));
  const errors = Object.fromEntries(POLICY_FIELDS.map(f => [f.key, policyError(f, draft[f.key])])) as Record<keyof Policy, string | null>;
  const valid = POLICY_FIELDS.every(f => !errors[f.key]);
  // 값을 바꾸기 전(또는 저장한 뒤)과 틀린 칸이 있을 때는 [저장하기] 꺼짐(명세 6.1.1 · 12/03 결정: PC · 모바일 같게)
  const canSave = changed.length > 0 && valid;

  const setField = (f: PolicyField, v: string) => {
    const next = f.unit ? v.replace(/\D/g, '').slice(0, 3) : v; // 숫자 칸은 숫자만(최대 3자리)
    setDraft(d => ({ ...d, [f.key]: next }));
  };
  const openConfirm = () => { if (canSave) withTransition(() => setConfirmOpen(true)); };
  const closeConfirm = () => withTransition(() => setConfirmOpen(false));
  const apply = () => {
    const next = Object.fromEntries(POLICY_FIELDS.map(f => [f.key, clean(f, draft[f.key])])) as unknown as Policy;
    withTransition(() => {
      policyActions.save(next);
      setDraft(next);
      setConfirmOpen(false);
      setSnack(SNACK);
    });
  };

  const mobile = bp === 'mobile';
  const section = (s: PolicySection, line?: boolean) => (
    <section key={s.id} className={cx('policy-sec', line && 'policy-sec--line')} aria-labelledby={`policy-${s.id}`}>
      <div className="policy-sec__head"><h2 id={`policy-${s.id}`} className="t-body-lg-bold c-primary">{s.title}</h2></div>
      {s.note && <Callout tone="informative">{s.note}</Callout>}
      {s.fields.map(f => {
        const err = errors[f.key];
        return (
          <Field
            key={f.key}
            label={f.label}
            required={f.required}
            htmlFor={`policy-${f.key}`}
            invalid={!!err}
            description={err ? <FieldError>{err}</FieldError> : f.description}
          >
            <TextInput
              id={`policy-${f.key}`}
              size="l"
              value={draft[f.key]}
              onChange={v => setField(f, v)}
              suffixText={f.unit}
              placeholder={f.placeholder}
              invalid={!!err}
              inputMode={f.unit ? 'numeric' : f.key === 'kakaoUrl' ? 'url' : undefined}
              aria-required={f.required || undefined}
              autoComplete="off"
            />
          </Field>
        );
      })}
    </section>
  );
  const dialog = confirmOpen && <PolicyConfirmDialog changes={changed} before={saved} after={draft} mobile={mobile} onClose={closeConfirm} onConfirm={apply} />;

  // ───────── 모바일: 한 줄 · 묶음 사이 구분선 · 아래 [저장하기] ─────────
  if (mobile) {
    return (
      <AdminLayout active="policy" mobileTitle="운영 정책">
        <form className="policy-m" aria-label="운영 정책" onSubmit={e => { e.preventDefault(); openConfirm(); }}>
          {ONE_COLUMN.map((s, i) => section(s, i > 0))}
        </form>
        <BottomCTA className="m-cta">
          {/* 12/03 결정: PC · 태블릿 · 모바일 모두 Brand Solid — 바뀐 값이 없거나 오류가 있으면 DS Disabled */}
          <Button variant="brand-solid" size="xl" fullWidth disabled={!canSave} onClick={openConfirm}>저장하기</Button>
        </BottomCTA>
        {dialog}
        {snack && <div className="snackbar-slot policy__snack--m"><Snackbar message={snack} /></div>}
      </AdminLayout>
    );
  }

  // ───────── 데스크톱(2단) · 태블릿(1단, 판 안에서 스크롤) ─────────
  const columns = bp === 'desktop' ? DESKTOP_COLUMNS : [ONE_COLUMN];
  return (
    <AdminLayout active="policy">
      <div className="split">
        <form className="list-pane policy-pane" aria-label="운영 정책" onSubmit={e => { e.preventDefault(); openConfirm(); }}>
          <PageHead title="정책" right={<Button type="submit" variant="brand-solid" size="l" disabled={!canSave}>저장하기</Button>} />
          <div className="policy-cols">
            {columns.map((col, i) => <div key={i} className="policy-col">{col.map(s => section(s))}</div>)}
          </div>
        </form>
      </div>
      {dialog}
      {snack && <div className="policy__snack"><Snackbar message={snack} /></div>}
    </AdminLayout>
  );
}
