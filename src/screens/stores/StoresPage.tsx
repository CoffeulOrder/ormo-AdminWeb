'use client';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useParams, useSearchParams } from '../../lib/router-compat';
import { takeNavState } from '../../lib/navState';
import { AdminLayout, ADMIN } from '../../layout/AdminLayout';
import { Badge, Button, DataTable, Icon, Pagination, Result, Snackbar, TextInput, type Column } from '../../ds';
import { ChipMenu } from '../../layout/ChipMenu';
import { PageHead } from '../../layout/PageHead';
import { SecondPinDialog } from '../../layout/SecondPinDialog';
import { useBreakpoint } from '../../lib/useBreakpoint';
import { useGo, withTransition } from '../../lib/transition';
import { TEMP_PASSWORDS } from '../../data/fixtures';
import { actions, sel, useDB } from '../../data/store';
import { ACCOUNT_STATE, STORE_STATUS, percent } from '../../data/format';
import { storeAreaActions, storeFeeRate, useStoreArea } from '../../data/stores';
import type { AccountState, Store, StoreStatus } from '../../data/types';
import { StoreDetail, campusLabel, ownerName, shownInApp, type StoreAction, type StoreTab } from './StoreDetail';
import { ConfirmDialog, FeeCancelDialog, FeeChangeDialog, STATUS_DONE, StatusDialog, StoreEditDialog } from './StoreDialogs';
import { StoreWizard } from './StoreWizard';
import { TempPasswordDialog, makeTempPassword } from './TempPasswordDialog';
import './stores.css';

const STATUS_OPTIONS = (Object.keys(STORE_STATUS) as StoreStatus[]).map(k => ({ value: k, label: STORE_STATUS[k].label }));
const ACCOUNT_OPTIONS = (Object.keys(ACCOUNT_STATE) as AccountState[]).map(k => ({ value: k, label: ACCOUNT_STATE[k].label }));
const TABS: StoreTab[] = ['info', 'hours', 'fee', 'account'];
const SNACK_MS = 4000;

/** 상세에서 띄우는 창 하나 — 수수료율은 2차 비밀번호(2.3.9)를 먼저 확인해요 */
type Dlg =
  | { kind: 'status' } | { kind: 'edit' }
  | { kind: 'fee-pin' } | { kind: 'fee' } | { kind: 'fee-cancel' }
  | { kind: 'reset-pin' }
  | { kind: 'temp'; value: string; afterRegister?: boolean };

export function StoresPage() {
  const { storeId, tab: tabParam } = useParams();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const db = useDB();
  useStoreArea(); // 목록 수수료율
  const bp = useBreakpoint();
  const go = useGo();

  // 필터 — 주소에 남겨요
  const campus = params.get('campus');
  const status = params.get('status') as StoreStatus | null;
  const account = params.get('account') as AccountState | null;
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [page, setPage] = useState(1);
  const [snack, setSnack] = useState<string | null>(null);
  const [dlg, setDlg] = useState<Dlg | null>(null);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) { if (v === null || v === '') next.delete(k); else next.set(k, v); }
    withTransition(() => setParams(next, { replace: true }));
  };
  useEffect(() => { const id = setTimeout(() => { if ((params.get('q') ?? '') !== query) update({ q: query || null }); }, 0); return () => clearTimeout(id); }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!snack) return; const id = setTimeout(() => setSnack(null), SNACK_MS); return () => clearTimeout(id); }, [snack]);
  // 등록 뒤 새 매장 화면으로 오면서 넘긴 임시 비밀번호(주소에는 안 남겨요)
  useEffect(() => {
    const st = takeNavState<{ temp?: string }>();
    if (st?.temp) setDlg({ kind: 'temp', value: st.temp, afterRegister: true });
  }, [storeId, tabParam]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.stores
      .filter(s => !campus || s.campusId === campus)
      .filter(s => !status || s.status === status)
      .filter(s => !account || s.account === account)
      .filter(s => !q || s.name.toLowerCase().includes(q) || s.name.replace(/\s/g, '').toLowerCase().includes(q.replace(/\s/g, '')));
  }, [db.stores, campus, status, account, query]);

  // /stores/new 는 따로 선언된 주소라 storeId가 없어요
  const creating = storeId === 'new' || /^\/stores\/new\/?$/.test(location.pathname);
  const store = !creating && storeId ? db.stores.find(s => s.id === storeId) ?? null : null;
  const tab: StoreTab = TABS.includes(tabParam as StoreTab) ? (tabParam as StoreTab) : 'info';
  // 다른 매장으로 가면 열린 창은 닫아요
  useEffect(() => { setDlg(d => (d?.kind === 'temp' && d.afterRegister ? d : null)); }, [storeId]);

  const qs = params.toString() ? `?${params.toString()}` : '';
  const openStore = (s: Store) => go(`/stores/${s.id}${qs}`);
  const closePane = () => go(`/stores${qs}`);
  const startCreate = () => go(`/stores/new${qs}`);
  const mobile = bp === 'mobile';

  const done = (message?: string) => withTransition(() => { setDlg(null); if (message) setSnack(message); });
  const close = () => withTransition(() => setDlg(null));
  const onAction = (a: StoreAction) => {
    if (!store) return;
    switch (a) {
      case 'unlock': // 2.3.22 — 확인 없이 바로 풀어요
        return withTransition(() => { actions.unlockAccount(store.id); setSnack('로그인 잠금을 풀었어요'); });
      case 'reset-password': // 2.3.5 — 임시 비밀번호는 창을 닫으면 다시 볼 수 없어요
        return withTransition(() => setDlg({ kind: 'temp', value: TEMP_PASSWORDS[store.id] ?? makeTempPassword() }));
      case 'fee': return withTransition(() => setDlg({ kind: 'fee-pin' }));
      default: return withTransition(() => setDlg({ kind: a }));
    }
  };

  const closeTemp = () => {
    if (dlg?.kind === 'temp' && dlg.afterRegister && store) { setDlg(null); go(`/stores/${store.id}${qs}`, { replace: true }); return; }
    close();
  };
  const onRegistered = (id: string, temp: string) => go(`/stores/${id}/account${qs}`, { replace: true, state: { temp } });

  const dialogs = store && dlg && (
    <>
      {dlg.kind === 'status' && (
        <StatusDialog store={store} mobile={mobile} onClose={close} onConfirm={(s, reason) => { storeAreaActions.changeStatus(store.id, s, reason); done(STATUS_DONE[s]); }} />
      )}
      {dlg.kind === 'edit' && (
        <StoreEditDialog store={store} mobile={mobile} onClose={close} onSave={v => { actions.updateStore(store.id, v); done('매장 정보를 저장했어요'); }} />
      )}
      {dlg.kind === 'fee-pin' && (
        <SecondPinDialog open onSuccess={() => withTransition(() => setDlg({ kind: 'fee' }))} onClose={close} />
      )}
      {dlg.kind === 'fee' && (
        <FeeChangeDialog store={store} mobile={mobile} onClose={close} onConfirm={(rate, from, reason) => { storeAreaActions.scheduleFee(store.id, rate, from, reason, ADMIN.name); done('수수료율 변경을 예약했어요'); }} />
      )}
      {dlg.kind === 'fee-cancel' && (
        <FeeCancelDialog store={store} mobile={mobile} onClose={close} onConfirm={() => { storeAreaActions.cancelFee(store.id); done('수수료율 변경 예약을 취소했어요'); }} />
      )}
      {dlg.kind === 'reset-pin' && (
        <ConfirmDialog
          title="지점 2차 비밀번호를 초기화할까요?"
          desc="지금 쓰던 2차 비밀번호는 바로 쓸 수 없게 돼요. 사장님이 앱에서 다음에 새로 만들어요."
          confirm="초기화하기" mobile={mobile} onClose={close}
          onConfirm={() => done('지점 2차 비밀번호를 초기화했어요')}
        />
      )}
      {dlg.kind === 'temp' && (
        <TempPasswordDialog accountId={store.accountId} value={dlg.value} onCopy={() => setSnack('복사했어요')} onClose={closeTemp} />
      )}
    </>
  );

  const campusOptions = db.campuses.map(c => ({ value: c.id, label: `${c.schoolShort} ${c.short}` }));
  const chips = (withAccount: boolean) => (
    <>
      <ChipMenu label={campus ? campusOptions.find(o => o.value === campus)?.label ?? '학교' : '학교'} selected={!!campus} options={campusOptions} value={campus} onSelect={v => update({ campus: v === campus ? null : v })} />
      <ChipMenu label={status ? STORE_STATUS[status].label : '영업 상태'} selected={!!status} options={STATUS_OPTIONS} value={status} onSelect={v => update({ status: v === status ? null : v })} />
      {(withAccount || account) && (
        <ChipMenu label={account ? ACCOUNT_STATE[account].label : '지점 계정'} selected={!!account} options={ACCOUNT_OPTIONS} value={account} onSelect={v => update({ account: v === account ? null : v })} />
      )}
    </>
  );
  const search = (
    <TextInput
      value={query}
      onChange={v => { setQuery(v); setPage(1); }}
      prefixIcon="search"
      placeholder="매장 이름으로 찾기"
      clearable
      aria-label="매장 찾기"
      wrapClassName="toolbar__search"
    />
  );
  const filtered = !!(campus || status || account);
  const empty = (
    <div className="st-empty">
      <Result
        icon="search"
        title="매장을 찾지 못했어요"
        description="매장 이름을 다시 확인하거나 필터를 풀어 보세요."
        actions={filtered ? <Button variant="brand-solid" size="m" onClick={() => update({ campus: null, status: null, account: null })}>필터 풀기</Button> : undefined}
      />
    </div>
  );
  // 스낵바: 데스크톱 = 내비 오른쪽 20 · 아래 24(2.3.11) / 모바일 = 가운데(하단 버튼이 있으면 그 위)
  const snackbar = snack && (
    <div className={`snackbar-slot st-snack st-snack--${bp}${mobile && store ? ' st-snack--cta' : ''}`}><Snackbar message={snack} /></div>
  );

  // ───────── 모바일 ─────────
  if (mobile) {
    if (creating) {
      return (
        <AdminLayout active="stores" mobileTitle="매장 등록" onBack={closePane}>
          <StoreWizard layout="mobile" initialCampus={campus} onClose={closePane} onDone={onRegistered} />
        </AdminLayout>
      );
    }
    if (store) {
      return (
        <AdminLayout active="stores" mobileTitle="매장" onBack={closePane}>
          <StoreDetail store={store} tab={tab} layout="mobile" onClose={closePane} onSnack={setSnack} onAction={onAction} />
          {dialogs}
          {snackbar}
        </AdminLayout>
      );
    }
    return (
      <AdminLayout active="stores">
        <div className="m-body">
          {search}
          <div className="m-filters">{chips(false)}</div>
          {rows.length === 0 ? empty : (
            <div className="m-list st-mlist" role="list" aria-label="매장 목록">
              {rows.map(s => {
                const c = sel.campus(s.campusId);
                return (
                  <button key={s.id} role="listitem" className="m-row" onClick={() => openStore(s)}>
                    <span className="m-row__text">
                      <span className="st-mrow__title">
                        <span className="m-row__title t-body-md-semibold ellipsis">{s.name}</span>
                        {s.account === 'locked' && <Icon name="lock" size={20} title="지점 계정 잠김" />}
                      </span>
                      <span className="m-row__sub t-body-sm-regular ellipsis">{c ? `${c.schoolShort} ${c.name}` : '-'} · {ownerName(s)} · 오늘 {s.todayOrders}건</span>
                    </span>
                    <span className="m-row__right"><Badge tone={STORE_STATUS[s.status].tone} size="m">{STORE_STATUS[s.status].label}</Badge></span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <Button className="m-fab" variant="brand-solid" size="xl" aria-label="매장 등록" onClick={startCreate}><Icon name="plus" size={24} /></Button>
        {snackbar}
      </AdminLayout>
    );
  }

  // ───────── 데스크톱 · 태블릿 ─────────
  const tablet = bp === 'tablet';
  const narrow = tablet || !!store || creating;
  // 넓은 목록(2.3.1 v3) · 상세를 열었거나 태블릿(2.3.2 v3 · 2.3.8 태블릿): 매장 · 영업 상태 · 수수료율 · 지점 계정
  const columns: Column<Store>[] = narrow ? [COL.store, COL.status, COL.fee, COL.account] : [COL.store, COL.owner, COL.status, COL.fee, COL.visible, COL.account];

  return (
    <AdminLayout active="stores">
      <div className="split">
        <section className="list-pane" aria-label="매장 목록">
          <PageHead
            title="매장"
            right={<>{search}<Button variant="brand-solid" size="l" onClick={startCreate}>매장 등록</Button></>}
            filters={chips(true)}
          />
          {rows.length === 0 ? (
            <>
              <DataTable className="list-pane__table" columns={columns} rows={[]} rowKey={s => s.id} />
              {empty}
            </>
          ) : (
            <>
              <DataTable
                className="list-pane__table"
                columns={columns}
                rows={rows}
                rowKey={s => s.id}
                selectedKey={store || creating ? store?.id ?? null : undefined}
                onRowClick={openStore}
                rowLabel={s => s.name}
              />
              <div className="list-pane__spacer" />
              <Pagination page={page} total={Math.max(1, Math.ceil(rows.length / 50))} onChange={setPage} />
            </>
          )}
        </section>
        {creating && <StoreWizard layout={tablet ? 'overlay' : 'panel'} initialCampus={campus} onClose={closePane} onDone={onRegistered} />}
        {store && <StoreDetail store={store} tab={tab} layout={tablet ? 'overlay' : 'panel'} onClose={closePane} onSnack={setSnack} onAction={onAction} />}
      </div>
      {dialogs}
      {snackbar}
    </AdminLayout>
  );
}

const COL = {
  store: { key: 'store', header: '매장', cell: (s: Store) => ({ type: 'two', text: s.name, sub: campusLabel(s) }) },
  owner: { key: 'owner', header: '사장님', width: 120, cell: (s: Store) => ({ type: 'text', text: ownerName(s) }) },
  status: { key: 'status', header: '영업 상태', width: 120, cell: (s: Store) => ({ type: 'badge', label: STORE_STATUS[s.status].label, tone: STORE_STATUS[s.status].tone }) },
  fee: { key: 'fee', header: '수수료율', width: 100, cell: (s: Store) => ({ type: 'text', text: percent(storeFeeRate(s.id)) }) },
  visible: { key: 'visible', header: '고객 앱', width: 100, cell: (s: Store) => ({ type: 'badge', label: shownInApp(s) ? '노출' : '숨김', tone: 'neutral' }) },
  account: { key: 'account', header: '지점 계정', width: 130, cell: (s: Store) => ({ type: 'badge', label: ACCOUNT_STATE[s.account].label, tone: ACCOUNT_STATE[s.account].tone }) },
} satisfies Record<string, Column<Store>>;
