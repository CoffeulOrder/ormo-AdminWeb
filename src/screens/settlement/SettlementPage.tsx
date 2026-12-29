'use client';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from '../../lib/router-compat';
import { Button, Callout, DataTable, Pagination, Result, SegmentedControl, Snackbar, Stats, TextInput, type Column } from '../../ds';
import { AdminLayout } from '../../layout/AdminLayout';
import { MonthNav, PageHead } from '../../layout/PageHead';
import { SecondPinDialog } from '../../layout/SecondPinDialog';
import { useBreakpoint } from '../../lib/useBreakpoint';
import { useGo, withTransition } from '../../lib/transition';
import { percent, signedWon, won } from '../../data/format';
import { todayKey } from '../../data/clock';
import { useDB } from '../../data/store';
import { useStoreFees } from '../../data/stores';
import {
  FIRST_MONTH, SETTLEMENT_STATUS, currentSettlementMonth, dailySales, lastMonth, matchLine, monthLabel, monthNum, monthSummary,
  settlementActions, settlementCsv, settlementExists, settlementLines, settlementStore, shiftMonth, statementOf, type SettlementLine,
} from '../../data/settlement';
import { ConfirmDialog, StatementDialog, StatusBadge } from './SettlementDialogs';
import { SettlementCalendar } from './SettlementCalendar';
import './settlement.css';

type View = 'table' | 'calendar';
const VIEWS: Array<{ value: View; label: string }> = [{ value: 'table', label: '정산표' }, { value: 'calendar', label: '달력' }];
/** 주소 ?month= 가 없거나 범위 밖이면 지금 정산 달(지난달) */
const clampMonth = (m: string | null) => (m && /^\d{4}-\d{2}$/.test(m) && m >= FIRST_MONTH && m <= lastMonth() ? m : currentSettlementMonth());

/**
 * 3.2 정산 — /settlement(정산표) · /settlement/calendar(달력), ?month=YYYY-MM · ?q=검색.
 * 들어올 때마다 2차 비밀번호(3.2.1)를 먼저 물어요. 확인 전에는 툴바만 그리고 숫자는 그리지 않아요.
 */
export function SettlementPage() {
  const bp = useBreakpoint();
  const go = useGo();
  const sub = useParams()['*'] ?? '';
  const [params, setParams] = useSearchParams();
  const settle = settlementStore.use();
  const db = useDB();
  const fees = useStoreFees();

  // 모바일은 달력 보기를 빼요(명세 3.2.2 모바일)
  const view: View = sub === 'calendar' && bp !== 'mobile' ? 'calendar' : 'table';
  const month = clampMonth(params.get('month'));
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [verified, setVerified] = useState(false);
  const [dialog, setDialog] = useState<{ kind: 'statement' | 'confirm'; storeId: string } | null>(null);
  const [snack, setSnack] = useState<string | null>(null);

  const update = (patch: Record<string, string | null>, path?: string) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) { if (v === null || v === '') next.delete(k); else next.set(k, v); }
    const qs = next.toString() ? `?${next.toString()}` : '';
    if (path != null) go(`${path}${qs}`, { replace: true });
    else withTransition(() => setParams(next, { replace: true }));
  };
  useEffect(() => { const id = setTimeout(() => { if ((params.get('q') ?? '') !== query) update({ q: query || null }); }, 0); return () => clearTimeout(id); }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!snack) return; const id = setTimeout(() => setSnack(null), 4000); return () => clearTimeout(id); }, [snack]);

  // 정산 달이 아직 안 만들어졌으면(이번 달 · 미래) '아직 없어요'
  const monthData = settlementExists(month, settle) ? settle.months.find(x => x.month === month) ?? null : null;
  // 한 달 줄 = 매장별 이번 달 줄 + 맨 아래 조정 줄 — 환불(공용 주문) · 이름(공용 매장·사장님) · 요율(매장별)에서 계산해요
  const lines = useMemo(() => settlementLines(month, db, settle), [month, db, settle, fees]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = useMemo(() => lines.filter(l => matchLine(l, query)), [lines, query]);
  const sum = monthSummary(lines);
  const m = monthNum(month);
  const next = monthNum(shiftMonth(month, 1));
  const allPaid = lines.length > 0 && lines.every(l => l.status === 'paid');
  const hasDraft = lines.some(l => l.status === 'draft');
  const statement = dialog ? statementOf(month, dialog.storeId, lines, db, settle) : null;
  const mobile = bp === 'mobile';

  const setView = (v: View) => update({}, v === 'calendar' ? '/settlement/calendar' : '/settlement');
  const setMonth = (by: number) => { const to = shiftMonth(month, by); update({ month: to === currentSettlementMonth() ? null : to }); };
  const openStatement = (l: SettlementLine) => withTransition(() => setDialog({ kind: 'statement', storeId: l.storeId }));
  const closeDialog = () => withTransition(() => setDialog(null));
  const toast = (msg: string) => withTransition(() => { setDialog(null); setSnack(msg); });

  const exportCsv = () => {
    // 지금 보고 있는 달 · 검색 그대로 내려받아요(가짜: 브라우저에서 만들어요)
    const blob = new Blob(['\ufeff' + settlementCsv(month, rows)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ormo-settlement-${month}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 0);
    toast(`${m}월 정산 CSV를 내보냈어요`);
  };
  const downloadPdf = (name: string) => toast(`${name} ${m}월 정산서를 내려받았어요`);
  const confirmStore = (storeId: string, name: string) => withTransition(() => {
    settlementActions.confirm(month, storeId);
    setDialog(null);
    setSnack(`${name} ${m}월 정산을 확정했어요`);
  });
  const pickDay = (date: string) => go(`/orders?from=${date}&to=${date}`);

  const monthNav = (
    <MonthNav
      label={monthLabel(month)}
      onPrev={() => setMonth(-1)}
      onNext={() => setMonth(1)}
      prevDisabled={month <= FIRST_MONTH}
      nextDisabled={month >= lastMonth()}
    />
  );
  const pin = (
    <SecondPinDialog
      open={!verified}
      onSuccess={() => withTransition(() => setVerified(true))}
      onClose={() => go('/dashboard')}
    />
  );
  const stats = (items: Array<'sales' | 'fee' | 'payout' | 'pay'>) => (
    <Stats
      className="settle__stats"
      items={items.map(k => ({
        key: k,
        label: { sales: '매출액', fee: '수수료', payout: allPaid ? '정산액' : '정산 예정액', pay: allPaid ? '지급일' : '지급 예정일' }[k],
        value: { sales: won(sum.sales), fee: won(sum.fee), payout: won(sum.payout), pay: `${next}월 ${monthData?.payDay ?? 20}일` }[k],
      }))}
    />
  );
  const noMonth = (
    <div className="settle__empty">
      <Result icon="calendar" title={`${m}월 정산은 아직 없어요`} description={`${next}월 1일에 ${m}월 정산 초안이 만들어져요.`} />
    </div>
  );
  const noMatch = (
    <div className="settle__empty">
      <Result icon="search" title="찾는 사장님·매장이 없어요" description="사장님 이름, 매장 이름, 사업자등록번호 앞자리로 찾아보세요." />
    </div>
  );
  const dialogs = verified && statement && monthData && (
    dialog?.kind === 'confirm' ? (
      <ConfirmDialog statement={statement} month={monthData} mobile={mobile} onClose={() => withTransition(() => setDialog({ kind: 'statement', storeId: statement.storeId }))} onConfirm={() => confirmStore(statement.storeId, statement.main.storeName)} />
    ) : (
      <StatementDialog
        statement={statement}
        month={monthData}
        mobile={mobile}
        onClose={closeDialog}
        onConfirm={() => withTransition(() => setDialog({ kind: 'confirm', storeId: statement.storeId }))}
        onPdf={() => downloadPdf(statement.main.storeName)}
      />
    )
  );

  // 운영 담당 접근은 라우트 가드(src/auth RequireAuth · 'settlement.view')가 먼저 막아요 — 여기선 최고 관리자만 와요

  // ───────── 모바일: 월 이동 · 지표 2칸 · 목록(달력·검색·CSV 없음) ─────────
  if (mobile) {
    return (
      <AdminLayout active="settlement">
        <div className="settle-m">
          <div className="settle-m__head">{monthNav}</div>
          {verified && (!monthData ? noMonth : (
            <>
              {stats(['sales', 'payout'])}
              <div className="settle-m__list" role="list" aria-label={`${m}월 정산`}>
                {lines.map(l => (
                  <button key={l.id} role="listitem" className="m-row" onClick={() => openStatement(l)}>
                    <span className="m-row__text">
                      <span className="m-row__title t-body-md-semibold ellipsis">{l.ownerName} · {l.storeName}</span>
                      <span className="m-row__sub t-body-sm-regular ellipsis">
                        {l.kind === 'adjust'
                          ? `${monthNum(l.fromMonth!)}월 조정 ${signedWon(l.payout)} · 환불 ${l.refunds.length}건`
                          : `${allPaid ? '정산액' : '정산 예정액'} ${won(l.payout)} · 매출액 ${won(l.sales)}`}
                      </span>
                    </span>
                    <span className="m-row__right"><StatusBadge status={l.status} size="m" /></span>
                  </button>
                ))}
              </div>
            </>
          ))}
        </div>
        {snack && <div className="settle__snack settle__snack--m"><Snackbar message={snack} /></div>}
        {pin}
        {dialogs}
      </AdminLayout>
    );
  }

  // ───────── 데스크톱 · 태블릿 ─────────
  const tablet = bp === 'tablet';
  const columns: Column<SettlementLine>[] = tablet
    ? [COL.owner, { ...COL.sales, width: 130 }, { ...COL.fee, width: 130 }, { ...COL.payout, width: 140, header: allPaid ? '정산액' : '정산 예정액' }, { ...COL.status, width: 100 }]
    : [COL.owner, COL.sales, COL.rate, COL.fee, { ...COL.payout, header: allPaid ? '정산액' : '정산 예정액' }, COL.status];

  const search = (
    <TextInput
      value={query}
      onChange={setQuery}
      prefixIcon="search"
      placeholder="사장님·매장으로 찾기"
      clearable
      aria-label="사장님·매장 찾기"
      wrapClassName="toolbar__search"
    />
  );
  const right = verified ? (
    <>
      {!tablet && search}
      <Button variant="outline" size="l" prefixIcon="download" disabled={!monthData || rows.length === 0} onClick={exportCsv}>CSV 내보내기</Button>
    </>
  ) : undefined;

  return (
    <AdminLayout active="settlement">
      <div className="split">
        <section className="list-pane settle__pane" aria-label="정산">
          <PageHead
            lead={monthNav}
            right={right}
            filters={<SegmentedControl className="settle__seg" items={VIEWS} value={view} onChange={setView} label="정산 보기" />}
          />
          {verified && (!monthData ? noMonth : view === 'calendar' ? (
            <>
              {stats(['sales', 'fee', 'payout', 'pay'])}
              <SettlementCalendar month={monthData.month} daily={dailySales(monthData, lines)} today={todayKey()} onPickDay={pickDay} />
            </>
          ) : (
            <>
              {stats(['sales', 'fee', 'payout', 'pay'])}
              {!tablet && hasDraft && (
                <Callout tone="informative">
                  {m}월 정산은 아직 초안이에요. {next}월 {monthData.confirmDay}일까지 이의 제기가 없으면 확정돼요. {monthData.invoiceDay}일에 세금계산서를 발행하고 {monthData.payDay}일에 지급해요.
                </Callout>
              )}
              {rows.length === 0 ? (
                <>
                  <DataTable className="list-pane__table" columns={columns} rows={[]} rowKey={r => r.id} />
                  {noMatch}
                </>
              ) : (
                <>
                  <DataTable
                    className="list-pane__table"
                    columns={columns}
                    rows={rows}
                    rowKey={l => l.id}
                    onRowClick={openStatement}
                    rowLabel={l => (l.kind === 'adjust' ? `${l.storeName} ${monthNum(l.fromMonth!)}월 조정` : `${l.storeName} ${m}월 정산`)}
                  />
                  <div className="list-pane__spacer" />
                  <Pagination page={1} total={1} onChange={() => {}} />
                </>
              )}
            </>
          ))}
        </section>
      </div>
      {snack && <div className="settle__snack"><Snackbar message={snack} /></div>}
      {pin}
      {dialogs}
    </AdminLayout>
  );
}

// 조정 줄(지난 달 확정 뒤 환불)은 둘째 줄에 '10월 조정 · 환불 1건', 금액은 빼는 값이라 '-'가 붙어요
const COL = {
  owner: {
    key: 'owner', header: '사장님 · 매장',
    cell: (l: SettlementLine) => ({ type: 'two', text: `${l.ownerName} · ${l.storeName}`, sub: l.kind === 'adjust' ? `${monthNum(l.fromMonth!)}월 조정 · 환불 ${l.refunds.length}건` : l.bizNo }),
  },
  sales: { key: 'sales', header: '매출액', width: 140, cell: (l: SettlementLine) => ({ type: 'text', text: signedWon(l.sales) }) },
  rate: { key: 'rate', header: '수수료율', width: 100, cell: (l: SettlementLine) => ({ type: 'text', text: percent(l.feeRate) }) },
  fee: { key: 'fee', header: '수수료', width: 120, cell: (l: SettlementLine) => ({ type: 'text', text: signedWon(l.fee) }) },
  payout: { key: 'payout', header: '정산 예정액', width: 150, cell: (l: SettlementLine) => ({ type: 'text', text: signedWon(l.payout) }) },
  status: {
    key: 'status', header: '상태', width: 110,
    cell: (l: SettlementLine) => (SETTLEMENT_STATUS[l.status].solid ? { type: 'node', node: <StatusBadge status={l.status} /> } : { type: 'badge', label: SETTLEMENT_STATUS[l.status].label, tone: SETTLEMENT_STATUS[l.status].tone }),
  },
} satisfies Record<string, Column<SettlementLine>>;
