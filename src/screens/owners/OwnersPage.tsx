'use client';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from '../../lib/router-compat';
import { ADMIN, AdminLayout } from '../../layout/AdminLayout';
import { Badge, BottomCTA, DataTable, Pagination, Result, Snackbar, TextInput, type Column } from '../../ds';
import { ChipMenu } from '../../layout/ChipMenu';
import { DetailPanel } from '../../layout/DetailPanel';
import { PageHead } from '../../layout/PageHead';
import { SecondPinDialog } from '../../layout/SecondPinDialog';
import { useBreakpoint } from '../../lib/useBreakpoint';
import { useGo, withTransition } from '../../lib/transition';
import { useCountdown } from '../../lib/useCountdown';
import { useDB } from '../../data/store';
import { PG_STATE, maskBizNo, maskPhone } from '../../data/format';
import { ECOM_STATE, OWNER_STATUS, bizNameOf, ecomOf, ownerActions, statusOf, storesOf, type Ecom } from '../../data/owners';
import type { Owner, OwnerStatus, PgState, Store } from '../../data/types';
import { ymdDot } from '../../data/clock';
import { MobileOwnerHeader, OwnerDetailBody, OwnerDetailHeader, OwnerTradeButton, type RevealField } from './OwnerDetail';
import { BizEditDialog, PgDialog, ResumeDialog, SuspendDialog } from './OwnerDialogs';
import './owners.css';

/** 원문은 60초 동안만 보여요 → 0초면 다시 가려요(2.2.4) */
const REVEAL_SECONDS = 60;
const PAGE_SIZE = 50;
const SNACK_MS = 4000;

type Dlg = { kind: 'pin'; field: RevealField } | { kind: 'biz' } | { kind: 'pg' } | { kind: 'suspend' } | { kind: 'resume' };

const opts = <K extends string>(m: Record<K, { label: string }>, keys: K[]) => keys.map(k => ({ value: k, label: m[k].label }));
const STATUS_OPTIONS = opts(OWNER_STATUS, ['active', 'suspended']);
const PG_OPTIONS = opts(PG_STATE, ['linked', 'none', 'error']);
const ECOM_OPTIONS = opts(ECOM_STATE, ['filed', 'none']);
const digits = (s: string) => s.replace(/\D/g, '');

export function OwnersPage() {
  const { ownerId } = useParams();
  const [params, setParams] = useSearchParams();
  const db = useDB();
  const bp = useBreakpoint();
  const go = useGo();

  // 필터 — 주소에 남겨서 새로고침·공유해도 같은 목록이 보여요
  const status = params.get('status') as OwnerStatus | null;
  const pg = params.get('pg') as PgState | null;
  const ecom = params.get('ecom') as Ecom | null;
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [page, setPage] = useState(1);
  const [dlg, setDlg] = useState<Dlg | null>(null);
  const [snack, setSnack] = useState<string | null>(null);
  const [reveal, setReveal] = useState<Partial<Record<RevealField, number>>>({});

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) { if (v === null || v === '') next.delete(k); else next.set(k, v); }
    setPage(1);
    withTransition(() => setParams(next, { replace: true }));
  };
  useEffect(() => { const id = setTimeout(() => { if ((params.get('q') ?? '') !== query) update({ q: query || null }); }, 0); return () => clearTimeout(id); }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!snack) return; const id = setTimeout(() => setSnack(null), SNACK_MS); return () => clearTimeout(id); }, [snack]);
  // 다른 사장님으로 옮기면 열린 창은 닫고, 보이던 원문은 바로 가려요
  useEffect(() => { setReveal({}); setDlg(null); }, [ownerId]);

  const hide = (f: RevealField) => setReveal(r => { const n = { ...r }; delete n[f]; return n; });
  const bizLeft = useCountdown(reveal.bizNo ?? null, () => hide('bizNo'));
  const phoneLeft = useCountdown(reveal.phone ?? null, () => hide('phone'));
  const revealLeft = { bizNo: bizLeft || undefined, phone: phoneLeft || undefined };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    // 사업자등록번호: '-'를 넣으면 그대로, 숫자만 넣으면 숫자끼리 비교해요(3자리부터)
    const bizMatch = (o: Owner) => (q.includes('-') ? o.bizNo.includes(q) : /^\d{3,}$/.test(q) && digits(o.bizNo).includes(q));
    return db.owners
      .filter(o => !status || statusOf(o) === status)
      .filter(o => !pg || o.pg === pg)
      .filter(o => !ecom || ecomOf(o) === ecom)
      .filter(o => !q || o.name.toLowerCase().includes(q) || bizNameOf(o).toLowerCase().includes(q) || bizMatch(o))
      .sort((a, b) => a.registeredAt.localeCompare(b.registeredAt));
  }, [db.owners, db.stores, status, pg, ecom, query]); // eslint-disable-line react-hooks/exhaustive-deps

  const owner = ownerId ? db.owners.find(o => o.id === ownerId) ?? null : null;
  const qs = params.toString() ? `?${params.toString()}` : '';
  const openOwner = (o: Owner) => go(`/owners/${o.id}${qs}`);
  const closeOwner = () => go(`/owners${qs}`);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const open = (d: Dlg) => withTransition(() => setDlg(d));
  const close = () => withTransition(() => setDlg(null));
  const done = (message?: string) => withTransition(() => { setDlg(null); if (message) setSnack(message); });

  const mobile = bp === 'mobile';
  const storeName = owner ? bizNameOf(owner) : '';
  const detailBody = owner && (
    <OwnerDetailBody
      owner={owner}
      revealLeft={revealLeft}
      onReveal={field => open({ kind: 'pin', field })}
      onEdit={() => open({ kind: 'biz' })}
      onChangePg={() => open({ kind: 'pg' })}
    />
  );
  const tradeButton = (size: 'l' | 'xl') => owner && (
    <OwnerTradeButton owner={owner} size={size} onSuspend={() => open({ kind: 'suspend' })} onResume={() => open({ kind: 'resume' })} />
  );
  // 2.2.3 v3: 사장님 앱 PIN 창과 같은 공통 창 → 맞으면 2.2.4 원문 60초 · [닫기] → 2.2.2
  const dialogs = owner && dlg && (
    <>
      <SecondPinDialog
        open={dlg.kind === 'pin'}
        onClose={close}
        onSuccess={() => { const f = dlg.kind === 'pin' ? dlg.field : null; withTransition(() => { setDlg(null); if (f) setReveal(r => ({ ...r, [f]: Date.now() + REVEAL_SECONDS * 1000 })); }); }}
      />
      {dlg.kind === 'biz' && <BizEditDialog owner={owner} mobile={mobile} onClose={close} onSaved={() => done()} />}
      {dlg.kind === 'pg' && <PgDialog owner={owner} mobile={mobile} onClose={close} onLinked={() => done('PG 연동을 확인했어요')} />}
      {dlg.kind === 'suspend' && (
        <SuspendDialog owner={owner} storeName={storeName} mobile={mobile} onClose={close}
          onConfirm={reason => { ownerActions.suspend(owner.id, reason, ADMIN.name); done('거래를 정지했어요'); }} />
      )}
      {dlg.kind === 'resume' && (
        <ResumeDialog owner={owner} storeName={storeName} mobile={mobile} onClose={close}
          onConfirm={() => { ownerActions.resume(owner.id); done('거래를 다시 시작했어요'); }} />
      )}
    </>
  );

  const chips = (
    <>
      <ChipMenu label={status ? OWNER_STATUS[status].label : '상태'} selected={!!status} options={STATUS_OPTIONS} value={status} onSelect={v => update({ status: v === status ? null : v })} />
      <ChipMenu label={pg ? PG_STATE[pg].label : 'PG 연동'} selected={!!pg} options={PG_OPTIONS} value={pg} onSelect={v => update({ pg: v === pg ? null : v })} />
      <ChipMenu label={ecom ? ECOM_STATE[ecom].label : '통신판매업'} selected={!!ecom} options={ECOM_OPTIONS} value={ecom} onSelect={v => update({ ecom: v === ecom ? null : v })} />
    </>
  );
  const tablet = bp === 'tablet';
  const search = (
    <TextInput
      value={query}
      onChange={v => { setQuery(v); setPage(1); }}
      prefixIcon="search"
      // 태블릿은 사업자등록번호 열이 없어 '이름·상호로 찾기'(번호로도 찾아져요)
      placeholder={tablet ? '이름·상호로 찾기' : '이름·상호·사업자등록번호로 찾기'}
      clearable
      aria-label="사장님 찾기"
      wrapClassName="toolbar__search"
    />
  );
  const filtered = !!(status || pg || ecom || query.trim());
  const empty = (
    <div className="owners__empty">
      {filtered
        ? <Result icon="search" title="사장님을 찾지 못했어요" description="이름·상호·사업자등록번호나 필터를 다시 확인해 보세요." />
        : <Result icon="users" title="아직 사장님이 없어요" description="사장님은 매장을 등록할 때 같이 만들어요." />}
    </div>
  );
  const snackbar = snack && <div className={`snackbar-slot owners__snack owners__snack--${bp}${mobile && owner ? ' owners__snack--cta' : ''}`}><Snackbar message={snack} /></div>;

  // ───────── 모바일 ─────────
  if (mobile) {
    if (owner) {
      return (
        <AdminLayout active="owners" onBack={closeOwner}>
          <div className="owners-m owners">
            <MobileOwnerHeader owner={owner} />
            <div className="owners-m__content">{detailBody}</div>
          </div>
          {/* 거래 정지는 하단 CTA */}
          <BottomCTA className="m-cta">{tradeButton('xl')}</BottomCTA>
          {dialogs}
          {snackbar}
        </AdminLayout>
      );
    }
    return (
      <AdminLayout active="owners">
        <div className="m-body owners--m-body">
          {search}
          <div className="m-filters">{chips}</div>
          {rows.length === 0 ? empty : (
            <div className="m-list owners__m-list" role="list" aria-label="사장님 목록">
              {rows.map(o => (
                <button key={o.id} role="listitem" className="m-row" onClick={() => openOwner(o)}>
                  <span className="m-row__text">
                    <span className="m-row__title t-body-md-semibold ellipsis">{o.name} · {bizNameOf(o)}</span>
                    <span className="m-row__sub t-body-sm-regular ellipsis">매장 {storesOf(o, db.stores).length}곳 · {ymdDot(o.registeredAt)} 등록</span>
                  </span>
                  <span className="m-row__right">
                    {statusOf(o) === 'suspended' && <Badge tone={OWNER_STATUS.suspended.tone} size="m">{OWNER_STATUS.suspended.label}</Badge>}
                    <Badge tone={PG_STATE[o.pg].tone} size="m">{PG_STATE[o.pg].label}</Badge>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        {snackbar}
      </AdminLayout>
    );
  }

  // ───────── 데스크톱 · 태블릿 ─────────
  const narrow = !!owner && !tablet; // 데스크톱에서 상세가 열리면 사장님 · 상태 · PG 연동 · 통신판매업 4열
  const col = makeColumns(db.stores);
  const columns: Column<Owner>[] = narrow
    ? [col.ownerStore, col.status(100), col.pg, col.ecom]
    : tablet
      ? [col.ownerStore, col.status(100), col.pg, col.ecom, col.stores]
      : [col.owner, col.store, col.bizNo, col.status(110), col.pg, col.ecom, col.stores, col.registered];

  return (
    <AdminLayout active="owners">
      <div className="split owners">
        <section className="list-pane" aria-label="사장님 목록">
          {/* 사장님은 매장 등록 2단계(2.3.17)에서 같이 만들어서 여기엔 [등록] 버튼이 없어요 */}
          <PageHead title="사장님" right={search} filters={chips} />
          {rows.length === 0 ? (
            <>
              <DataTable className="list-pane__table" columns={columns} rows={[]} rowKey={o => o.id} />
              {empty}
            </>
          ) : (
            <>
              <DataTable
                className="list-pane__table"
                columns={columns}
                rows={pageRows}
                rowKey={o => o.id}
                selectedKey={owner?.id ?? null}
                onRowClick={openOwner}
                rowLabel={o => `${o.name} 사장님`}
              />
              <div className="list-pane__spacer" />
              <Pagination page={page} total={totalPages} onChange={setPage} />
            </>
          )}
        </section>
        {owner && (
          <DetailPanel
            overlay={tablet}
            onClose={closeOwner}
            label={`${owner.name} 사장님`}
            header={<OwnerDetailHeader owner={owner} />}
            footer={tradeButton('l')}
            fog={false}
          >
            {detailBody}
          </DetailPanel>
        )}
      </div>
      {dialogs}
      {snackbar}
    </AdminLayout>
  );
}

/** 표 열(Figma 열 폭). 폭이 없는 열이 남는 폭을 채워요 */
function makeColumns(stores: Store[]) {
  return {
    owner: { key: 'owner', header: '사장님', width: 180, cell: (o: Owner) => ({ type: 'two', text: o.name, sub: maskPhone(o.phone) }) },
    ownerStore: { key: 'owner', header: '사장님', cell: (o: Owner) => ({ type: 'two', text: o.name, sub: bizNameOf(o) }) },
    store: { key: 'store', header: '상호', cell: (o: Owner) => ({ type: 'text', text: bizNameOf(o) }) },
    bizNo: { key: 'bizNo', header: '사업자등록번호', width: 150, cell: (o: Owner) => ({ type: 'text', text: maskBizNo(o.bizNo) }) },
    status: (width: number): Column<Owner> => ({ key: 'status', header: '상태', width, cell: o => ({ type: 'badge', label: OWNER_STATUS[statusOf(o)].label, tone: OWNER_STATUS[statusOf(o)].tone }) }),
    pg: { key: 'pg', header: 'PG 연동', width: 110, cell: (o: Owner) => ({ type: 'badge', label: PG_STATE[o.pg].label, tone: PG_STATE[o.pg].tone }) },
    ecom: { key: 'ecom', header: '통신판매업', width: 120, cell: (o: Owner) => ({ type: 'badge', label: ECOM_STATE[ecomOf(o)].label, tone: ECOM_STATE[ecomOf(o)].tone }) },
    stores: { key: 'stores', header: '매장', width: 80, cell: (o: Owner) => ({ type: 'text', text: `${storesOf(o, stores).length}곳` }) },
    registered: { key: 'registered', header: '등록일', width: 120, cell: (o: Owner) => ({ type: 'text', text: ymdDot(o.registeredAt) }) },
  } satisfies Record<string, Column<Owner> | ((w: number) => Column<Owner>)>;
}
