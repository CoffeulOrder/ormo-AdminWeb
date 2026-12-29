'use client';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from '../../lib/router-compat';
import { AdminLayout } from '../../layout/AdminLayout';
import { BottomCTA, Button, Callout, Chip, DataTable, Pagination, Result, Snackbar, TextInput, type Column } from '../../ds';
import { ChipMenu } from '../../layout/ChipMenu';
import { DetailPanel } from '../../layout/DetailPanel';
import { PageHead } from '../../layout/PageHead';
import { useBreakpoint } from '../../lib/useBreakpoint';
import { useGo, withTransition } from '../../lib/transition';
import { ORDER_PAGES } from '../../data/fixtures';
import { actions, sel, useDB } from '../../data/store';
import { ORDER_STATUS, itemsSummary, when, won } from '../../data/format';
import { kst, monthKey, now, todayKey } from '../../data/clock';
import { isPartialRefund, matchMemberEmail, memberCell, orderMember } from '../../data/orders';
import { MEMBER_ADMIN, useMembers } from '../../data/members';
import { orderSettled, settlementStore } from '../../data/settlement';
import type { Order, OrderStatus } from '../../data/types';
import { OrderDetailBody, OrderDetailFooter, OrderDetailHeader, MobileOrderHeader, StatusBadges, canRefund } from './OrderDetail';
import { RefundDialog } from './RefundDialog';
import { PeriodDialog } from './PeriodDialog';
import './orders.css';

type Period = { kind: 'today' | '7d' | '30d' } | { kind: 'range'; from: string; to: string };
const PERIOD_OPTIONS: Array<{ value: Period['kind']; label: string }> = [
  { value: 'today', label: '오늘' },
  { value: '7d', label: '최근 7일' },
  { value: '30d', label: '최근 30일' },
];
const periodLabel = (p: Period) => {
  if (p.kind === 'range') {
    const f = kst(p.from), t = kst(p.to);
    // 하루만(정산 달력에서 날짜를 눌러 온 경우) → '11월 23일'
    if (p.from === p.to) return `${f.m}월 ${f.d}일`;
    return f.m === t.m ? `${f.m}월 ${f.d}일 ~ ${t.d}일` : `${f.m}월 ${f.d}일 ~ ${t.m}월 ${t.d}일`;
  }
  return PERIOD_OPTIONS.find(o => o.value === p.kind)!.label;
};
const DAY = 86400000;
/** 'YYYY-MM-DD' 0시(한국 시간) */
const dayStart = (d: string) => Date.parse(`${d}T00:00:00+09:00`);
/** 기간 안 주문인지 — '오늘'은 clock.ts의 지금(한국 시간) 기준 */
function inPeriod(o: Order, p: Period) {
  const t = Date.parse(o.placedAt);
  const nowT = now().getTime();
  const startOfToday = dayStart(todayKey());
  if (p.kind === 'range') return t >= dayStart(p.from) && t < dayStart(p.to) + DAY;
  if (p.kind === 'today') return t >= startOfToday;
  if (p.kind === '7d') return t >= startOfToday - 6 * DAY && t <= nowT;
  return t >= startOfToday - 29 * DAY && t <= nowT;
}

const STATUS_OPTIONS = (Object.keys(ORDER_STATUS) as OrderStatus[]).map(k => ({ value: k, label: ORDER_STATUS[k].label }));

export function OrdersPage() {
  const { orderId } = useParams();
  const [params, setParams] = useSearchParams();
  const db = useDB();
  const members = useMembers();
  settlementStore.use(); // 정산 확정(3.2.4)이 바뀌면 환불 버튼도 같이 바뀌어요
  const bp = useBreakpoint();
  const go = useGo();

  // 필터 — 주소에 남겨서 새로고침·공유해도 같은 목록이 보여요
  const period: Period = params.get('from') && params.get('to')
    ? { kind: 'range', from: params.get('from')!, to: params.get('to')! }
    : { kind: (params.get('period') as Period['kind']) || '7d' } as Period;
  const campus = params.get('campus');
  const store = params.get('store');
  const status = params.get('status') as OrderStatus | null;
  // 회원 상세 [주문 조회에서 모두 보기] → ?member=mb-1024 (같은 주문 원본을 회원으로 걸러요)
  const memberId = params.get('member');
  const filterMember = memberId ? members.find(m => m.id === memberId) ?? null : null;
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [page, setPage] = useState(1);
  const [refundOpen, setRefundOpen] = useState(false);
  const [snack, setSnack] = useState<string | null>(null);
  const [periodOpen, setPeriodOpen] = useState(false);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) { if (v === null || v === '') next.delete(k); else next.set(k, v); }
    withTransition(() => setParams(next, { replace: true }));
  };
  useEffect(() => { const id = setTimeout(() => { if ((params.get('q') ?? '') !== query) update({ q: query || null }); }, 0); return () => clearTimeout(id); }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!snack) return; const id = setTimeout(() => setSnack(null), 4000); return () => clearTimeout(id); }, [snack]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.orders
      .filter(o => inPeriod(o, period))
      .filter(o => !campus || sel.store(o.storeId)?.campusId === campus)
      .filter(o => !store || o.storeId === store)
      .filter(o => !status || o.status === status)
      .filter(o => !memberId || o.memberId === memberId)
      .filter(o => !q || o.orderNo.includes(q) || matchMemberEmail(orderMember(o), q))
      .sort((a, b) => b.placedAt.localeCompare(a.placedAt));
  }, [db.orders, members, period.kind, (period as { from?: string }).from, (period as { to?: string }).to, campus, store, status, memberId, query]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = Boolean(query.trim() || campus || store || status || memberId || period.kind === 'range');
  const totalPages = filtered ? Math.max(1, Math.ceil(rows.length / 50)) : ORDER_PAGES;
  const order = orderId ? db.orders.find(o => o.id === orderId) ?? null : null;
  const qs = params.toString() ? `?${params.toString()}` : '';
  const openOrder = (o: Order) => go(`/orders/${o.id}${qs}`);
  const closeOrder = () => go(`/orders${qs}`);

  const settled = order ? orderSettled(order) : false;
  const onRefunded = (amount: number, reason: string, memo: string) => {
    if (!order) return;
    withTransition(() => {
      actions.refundOrder(order.id, { amount, reason, memo, source: 'admin-web', by: MEMBER_ADMIN });
      setRefundOpen(false);
      setSnack('환불했어요. 고객에게 알림을 보냈어요');
    });
  };

  const onCopied = () => setSnack('주문번호를 복사했어요');

  const storeOptions = db.stores.filter(s => !campus || s.campusId === campus).map(s => ({ value: s.id, label: s.name }));
  const campusOptions = db.campuses.map(c => ({ value: c.id, label: `${c.schoolShort} ${c.short}` }));
  const chips = (
    <>
      <ChipMenu
        label={periodLabel(period)}
        selected
        options={[...PERIOD_OPTIONS, { value: 'range', label: '직접 입력' }]}
        value={period.kind}
        onSelect={v => v === 'range' ? withTransition(() => setPeriodOpen(true)) : update({ period: v === '7d' ? null : v, from: null, to: null })}
      />
      <ChipMenu label={campus ? campusOptions.find(o => o.value === campus)!.label : '학교'} selected={!!campus} options={campusOptions} value={campus} onSelect={v => update({ campus: v === campus ? null : v, store: null })} />
      <ChipMenu label={store ? sel.store(store)!.name : '매장'} selected={!!store} options={storeOptions} value={store} onSelect={v => update({ store: v === store ? null : v })} />
      <ChipMenu label={status ? ORDER_STATUS[status].label : '상태'} selected={!!status} options={STATUS_OPTIONS} value={status} onSelect={v => update({ status: v === status ? null : v })} />
      {/* 회원으로 거른 목록(회원 상세에서 옴) — 누르면 풀려요 */}
      {memberId && (
        <Chip selected suffixIcon="close" aria-label={`${filterMember?.nickname ?? '회원'} 회원 거르기 풀기`} onClick={() => update({ member: null })}>
          {filterMember?.nickname ?? '회원'}
        </Chip>
      )}
      {periodOpen && (
        <PeriodDialog
          from={period.kind === 'range' ? period.from : `${monthKey()}-01`}
          to={period.kind === 'range' ? period.to : todayKey()}
          onClose={() => withTransition(() => setPeriodOpen(false))}
          onApply={(from, to) => { setPeriodOpen(false); update({ period: null, from, to }); }}
        />
      )}
    </>
  );
  const search = (
    <TextInput
      value={query}
      onChange={v => { setQuery(v); setPage(1); }}
      prefixIcon="search"
      placeholder="주문번호·회원 이메일로 찾기"
      clearable
      aria-label="주문 찾기"
      wrapClassName="toolbar__search"
    />
  );
  const empty = (
    <div className="orders__empty">
      <Result
        icon="search"
        title="주문을 찾지 못했어요"
        description={<>{periodLabel(period)} 주문에는 없어요.<br />기간을 넓혀 보세요.</>}
        actions={period.kind !== '30d' && period.kind !== 'range' ? <Button variant="brand-solid" size="m" onClick={() => update({ period: '30d', from: null, to: null })}>최근 30일에서 찾기</Button> : undefined}
      />
    </div>
  );

  // ───────── 모바일 ─────────
  if (bp === 'mobile') {
    if (order) {
      return (
        <AdminLayout active="orders" mobileTitle={`${order.number}번 주문`} onBack={closeOrder}>
          <div className="m-detail">
            <MobileOrderHeader order={order} />
            <div className="m-detail__content orders-m-detail__content"><OrderDetailBody order={order} onCopy={onCopied} /></div>
            {/* 정산 확정 달 주문: 데스크톱 3.1.5와 같은 안내 + 버튼 꺼짐(모바일 시안은 없어요) */}
            {canRefund(order) && settled && <Callout>정산이 확정된 달의 주문이라 환불할 수 없어요</Callout>}
          </div>
          {canRefund(order) && (
            <BottomCTA className="m-cta">
              <Button variant="critical-weak" size="xl" fullWidth disabled={settled} onClick={() => withTransition(() => setRefundOpen(true))}>환불하기</Button>
            </BottomCTA>
          )}
          {refundOpen && <RefundDialog order={order} mobile onClose={() => withTransition(() => setRefundOpen(false))} onConfirm={onRefunded} />}
          {snack && <div className="snackbar-slot orders__snack--m"><Snackbar message={snack} /></div>}
        </AdminLayout>
      );
    }
    return (
      <AdminLayout active="orders">
        <div className="m-body">
          {search}
          <div className="m-filters">{chips}</div>
          {rows.length === 0 ? empty : (
            <div className="m-list" role="list">
              {rows.map(o => (
                <button key={o.id} role="listitem" className="m-row" onClick={() => openOrder(o)}>
                  <span className="m-row__text">
                    <span className="m-row__title t-body-md-semibold ellipsis">{o.number}번 · {sel.store(o.storeId)!.name}</span>
                    <span className="m-row__sub t-body-sm-regular ellipsis">{when(o.placedAt)} · {itemsSummary(o)}</span>
                  </span>
                  <span className="m-row__right">
                    <span className="t-body-md-semibold c-primary hug">{won(o.amount)}</span>
                    <span className="orders-badges"><StatusBadges order={o} size="m" /></span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </AdminLayout>
    );
  }

  // ───────── 데스크톱 · 태블릿 ─────────
  const tablet = bp === 'tablet';
  const narrow = !!order && !tablet; // 데스크톱에서 상세가 열리면 열을 줄여요
  const columns: Column<Order>[] = narrow
    ? [COL.order, { ...COL.store, width: 170 }, COL.menu, { ...COL.status, width: 110 }]
    : tablet
      ? [COL.order, { ...COL.store, width: 170 }, COL.menu, { ...COL.amount, width: 110 }, { ...COL.status, width: 110 }]
      : [COL.order, COL.store, COL.member, COL.menu, COL.amount, COL.status];

  return (
    <AdminLayout active="orders">
      <div className="split">
        <section className="list-pane" aria-label="주문 목록">
          <PageHead title="주문 조회" right={search} filters={chips} />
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
                rows={rows}
                rowKey={o => o.id}
                selectedKey={order?.id ?? null}
                onRowClick={openOrder}
                rowLabel={o => `${o.number}번 주문`}
              />
              <div className="list-pane__spacer" />
              <Pagination page={page} total={totalPages} onChange={setPage} />
            </>
          )}
          {snack && <div className="snackbar-slot orders__snack"><Snackbar message={snack} /></div>}
        </section>
        {order && (
          <DetailPanel
            overlay={tablet}
            onClose={closeOrder}
            label={`${order.number}번 주문`}
            header={<OrderDetailHeader order={order} />}
            footer={canRefund(order) ? <OrderDetailFooter order={order} settled={settled} onRefund={() => withTransition(() => setRefundOpen(true))} /> : undefined}
          >
            <OrderDetailBody order={order} onCopy={onCopied} />
          </DetailPanel>
        )}
      </div>
      {order && refundOpen && <RefundDialog order={order} onClose={() => withTransition(() => setRefundOpen(false))} onConfirm={onRefunded} />}
    </AdminLayout>
  );
}


const COL = {
  order: { key: 'order', header: '주문', width: 220, cell: (o: Order) => ({ type: 'two', text: `${o.number}번`, sub: `${o.orderNo} · ${when(o.placedAt)}` }) },
  store: { key: 'store', header: '매장', width: 180, cell: (o: Order) => { const s = sel.store(o.storeId)!; const c = sel.campus(s.campusId); return { type: 'two', text: s.name, sub: `${c.schoolShort} ${c.short}` }; } },
  // 회원 = 회원 원본(4.1)의 닉네임 · 가린 학교 이메일(회원 목록과 같은 가리기)
  member: { key: 'member', header: '회원', width: 200, cell: (o: Order) => { const m = memberCell(orderMember(o)); return { type: 'two', text: m.name, sub: m.email }; } },
  menu: { key: 'menu', header: '메뉴', cell: (o: Order) => ({ type: 'text', text: itemsSummary(o) }) },
  amount: { key: 'amount', header: '금액', width: 120, cell: (o: Order) => ({ type: 'text', text: won(o.amount) }) },
  // 부분 환불이면 원래 상태 배지 아래에 '부분 환불' 배지를 하나 더(칸이 좁아 줄을 바꿔요)
  status: { key: 'status', header: '상태', width: 120, cell: (o: Order) => (isPartialRefund(o) ? { type: 'node', node: <span className="orders-badges orders-badges--stack"><StatusBadges order={o} /></span> } : { type: 'badge', label: ORDER_STATUS[o.status].label, tone: ORDER_STATUS[o.status].tone }) },
} satisfies Record<string, Column<Order>>;
