// 3.2 정산 — 가짜 원본과 계산(B 담당). 계산식 · 상태 · 조정 규칙은 docs/SETTLEMENT_POLICY.md에 적었어요.
//
// 원본은 '매장 · 달' 한 줄의 결제 금액(환불 전)과 주문 수뿐이에요(11월 값 = Figma 3.2.2 숫자).
//   - 환불은 공용 주문(db.orders[].refunds)에서 빼요 → 매출액 = 결제 금액 - 환불
//   - 사장님 이름 · 매장 이름 · 사업자번호는 공용 db.owners / db.stores에서, 수수료율은 매장별(src/data/stores.ts)로 읽어요
//   - 상태(초안 → 확정 → 세금계산서 발행 → 지급 완료)는 일정과 '지금'(clock.ts)으로 정해요. [확정하기]는 앞당겨 확정한 시각만 남겨요
//   - 확정 뒤에 들어온 환불(사장님 앱 · PG 취소)은 확정된 줄을 고치지 않고 '조정 줄'로 다음 초안 달에 모아요
//
// 서버가 붙으면 아래 함수(settlementLines · statementOf · settlementActions)를 API로 바꿔요.
//   GET  /settlements?month=YYYY-MM&q=            달 · 매장별 정산 줄 + 조정 줄 + 날짜별 매출
//   GET  /settlements/:month/:storeId             정산서(결제 · 환불 · 매출 · 수수료 · 조정 · 정산액) (SETTLEMENT_STATEMENT)
//   POST /settlements/:month/:storeId/confirm     초안 → 확정 (SETTLEMENT_STATUS_CHANGE 감사 로그)
//   GET  /settlements/export?month&q              CSV (SETTLEMENT_EXPORT 감사 로그)
//   GET  /settlements/:month/:storeId/statement.pdf  정산서 PDF
import { createStore } from './createStore';
import type { BadgeTone } from '../ds/Badge';
import { DATA_BASE, addMonths, kst, monthKey, monthLabel, now, nowIso } from './clock';
import { maskBizNo } from './format';
import { storeFee } from './stores';
import type { Order, Owner, Refund, Store } from './types';

export { monthLabel };

export type SettlementStatus = 'draft' | 'confirmed' | 'invoiced' | 'paid';

/** 명세 3.2.2: 초안(회색) · 확정(초록) · 세금계산서 발행(파랑) · 지급 완료(초록 Solid) */
export const SETTLEMENT_STATUS: Record<SettlementStatus, { label: string; tone: BadgeTone; solid?: boolean }> = {
  draft: { label: '초안', tone: 'neutral' },
  confirmed: { label: '확정', tone: 'positive' },
  invoiced: { label: '세금계산서 발행', tone: 'brand' },
  paid: { label: '지급 완료', tone: 'positive', solid: true },
};

/** 달마다 일정(다음 달 며칠) + 날짜별 결제 금액(환불 전) */
export interface SettlementMonth {
  /** YYYY-MM */
  month: string;
  /** 이의 제기 마감 = 자동 확정일 · 세금계산서 발행일 · 지급일 (일) — 다음 달 */
  confirmDay: number;
  invoiceDay: number;
  payDay: number;
  /** 날짜(1~말일) → 그날 결제 금액 합계(환불 전). 없는 날 = 휴무 */
  daily: Record<number, number>;
}

/** 정산 원본 한 줄 = 매장 · 달. 이름 · 사업자번호 · 수수료율은 복사하지 않고 공용 원본에서 읽어요 */
export interface SettlementBase {
  id: string;
  /** YYYY-MM */
  month: string;
  storeId: string;
  /** 결제된 주문 수(환불 전) */
  orders: number;
  /** 결제 금액(환불 전) */
  payment: number;
  /** [확정하기]로 앞당겨 확정한 시각(없으면 일정대로 자동 확정) */
  confirmedAt?: string;
}

/** 화면 한 줄 — 이번 달 정산('month') 또는 지난 달 확정 뒤 환불 조정('adjust') */
export interface SettlementLine {
  id: string;
  kind: 'month' | 'adjust';
  /** 정산 달 YYYY-MM */
  month: string;
  /** 조정 줄: 원래 주문 달 */
  fromMonth?: string;
  storeId: string;
  ownerId: string;
  ownerName: string;
  storeName: string;
  /** 가린 사업자등록번호 */
  bizNo: string;
  /** 결제된 주문 수(조정 줄은 0) */
  orders: number;
  /** 결제 금액(환불 전, 조정 줄은 0) */
  payment: number;
  /** 이 줄에서 빼는 환불 합계(양수) */
  refund: number;
  /** 매출액 = 결제 금액 - 환불 (조정 줄은 -환불) */
  sales: number;
  /** % — 그 달 매장 수수료율(조정 줄은 원래 달 요율) */
  feeRate: number;
  /** 수수료 = 매출액 × 수수료율(원 단위 반올림). 조정 줄은 돌려받는 수수료라 음수 */
  fee: number;
  /** 정산(예정)액 = 매출액 - 수수료 */
  payout: number;
  status: SettlementStatus;
  /** 이 줄에 들어간 환불(주문과 함께) */
  refunds: Array<{ order: Order; refund: Refund }>;
}

// ── 날짜 ──
const pad = (n: number) => String(n).padStart(2, '0');
const DAY = 86_400_000;
const monthIndex = (m: string) => { const [y, mm] = m.split('-').map(Number); return y * 12 + mm - 1; };
/** 가짜 정산은 DATA_BASE 달(12월) 기준으로 적고, 앱을 연 달만큼 옮겨요(at()의 달 버전) */
const MONTH_SHIFT = monthIndex(monthKey()) - monthIndex(monthKey(DATA_BASE));
export const atMonth = (m: string) => addMonths(m, MONTH_SHIFT);
/** 지금 보여 줄 정산 달 = 지난달(이번 달 정산은 다음 달 1일에 초안이 만들어져요) */
export const currentSettlementMonth = () => addMonths(monthKey(), -1);
/** 정산이 있는 첫 달 — 이전 달 ‹ 은 여기서 멈춰요 */
export const FIRST_MONTH = atMonth('2026-10');
/** 다음 달 › 은 이번 달까지(아직 정산 없음) */
export const lastMonth = () => monthKey();

export const monthNum = (m: string) => Number(m.split('-')[1]);
export const shiftMonth = addMonths;
export const daysInMonth = (m: string) => { const [y, mm] = m.split('-').map(Number); return new Date(Date.UTC(y, mm, 0)).getUTCDate(); };
/** 1일의 요일(0 = 일) */
export const firstWeekday = (m: string) => { const [y, mm] = m.split('-').map(Number); return new Date(Date.UTC(y, mm - 1, 1)).getUTCDay(); };

// ── 가짜 원본 ──
const base = (dataMonth: string, storeId: string, orders: number, payment: number): SettlementBase => {
  const month = atMonth(dataMonth);
  return { id: `${month}-${storeId}`, month, storeId, orders, payment };
};

const BASES: SettlementBase[] = [
  // 11월 — Figma 3.2.2 매출액을 '환불 전 결제 금액'으로 둬요(환불은 계산으로 빼요)
  base('2026-11', 's-bs', 2512, 9860000),
  base('2026-11', 's-nm', 1046, 4120000),
  base('2026-11', 's-hs', 812, 3084000),
  // 학생회관(11월 20일 문 엶): 29일 아이스티 한 잔(18번)을 다 환불해서 매출 0원(Figma 값)
  base('2026-11', 's-hh', 1, 3000),
  // 10월 — 시범 운영 두 곳(지어낸 값). 11월 5일 확정 · 20일 지급
  base('2026-10', 's-bs', 2140, 8420000),
  base('2026-10', 's-nm', 905, 3560000),
];

/** 11월 날짜별 결제 금액 — Figma 3.2.5 그대로 + 29일 학생회관 3,000원(다 환불돼서 매출은 0원) */
const NOV_DAILY: Record<number, number> = {
  2: 806000, 3: 781000, 4: 824000, 5: 795000, 6: 812000,
  9: 798000, 10: 803000, 11: 829000, 12: 821500, 13: 818000,
  16: 811000, 17: 834000, 18: 796000, 19: 807000, 20: 821000,
  23: 805000, 24: 819000, 25: 799000, 26: 812000, 27: 858000,
  29: 3000, 30: 814500,
};

/** 10월 날짜별 결제 금액 — 평일만(9일 한글날 휴무), 합계 = 10월 결제 금액(11,980,000원)이 되게 나눠요 */
function octDaily(): Record<number, number> {
  const days: number[] = [];
  for (let d = 1; d <= 31; d++) {
    const wd = new Date(Date.UTC(2026, 9, d)).getUTCDay();
    if (wd !== 0 && wd !== 6 && d !== 9) days.push(d);
  }
  const total = 11980000;
  const out: Record<number, number> = {};
  let sum = 0;
  days.forEach((d, i) => {
    const v = i === days.length - 1 ? total - sum : Math.round((total / days.length + ((d * 37) % 9 - 4) * 4500) / 500) * 500;
    out[d] = v; sum += v;
  });
  return out;
}

const MONTHS: SettlementMonth[] = [
  { month: atMonth('2026-11'), confirmDay: 5, invoiceDay: 10, payDay: 20, daily: NOV_DAILY },
  { month: atMonth('2026-10'), confirmDay: 5, invoiceDay: 10, payDay: 20, daily: octDaily() },
];

export const settlementStore = createStore({ bases: BASES, months: MONTHS });
type State = { bases: SettlementBase[]; months: SettlementMonth[] };

// 정산을 누가 보나 = src/auth 권한 'settlement.view'(최고 관리자) — 라우트 가드가 막아요

// ── 일정 · 상태 ──
const DEFAULT_DAYS = { confirmDay: 5, invoiceDay: 10, payDay: 20 };
const metaOf = (month: string, s: State): SettlementMonth => s.months.find(m => m.month === month) ?? { month, ...DEFAULT_DAYS, daily: {} };
/** 다음 달 d일 0시(한국 시간) */
const nextMonthDay = (month: string, d: number) => Date.parse(`${addMonths(month, 1)}-${pad(d)}T00:00:00+09:00`);

/** 정산 일정(ms): 초안 생성 = 다음 달 1일 · 자동 확정 = 이의 제기 마감일(5일)이 끝날 때 · 발행 10일 · 지급 20일 */
export function scheduleOf(meta: SettlementMonth) {
  return {
    createdAt: nextMonthDay(meta.month, 1),
    autoConfirmAt: nextMonthDay(meta.month, meta.confirmDay) + DAY,
    invoiceAt: nextMonthDay(meta.month, meta.invoiceDay),
    payAt: nextMonthDay(meta.month, meta.payDay),
  };
}

/** 확정되는 시각(ms) — 앞당겨 확정했으면 그 시각, 아니면 자동 확정 시각(아직 안 왔을 수도 있어요) */
function confirmTime(month: string, storeId: string, s: State) {
  const auto = scheduleOf(metaOf(month, s)).autoConfirmAt;
  const b = s.bases.find(x => x.month === month && x.storeId === storeId);
  return b?.confirmedAt ? Math.min(Date.parse(b.confirmedAt), auto) : auto;
}

/** 그 시각의 상태(정산이 아직 안 만들어졌으면 null) */
function statusAt(month: string, storeId: string, t: number, s: State): SettlementStatus | null {
  const sc = scheduleOf(metaOf(month, s));
  if (t < sc.createdAt) return null;
  if (t < confirmTime(month, storeId, s)) return 'draft';
  if (t >= sc.payAt) return 'paid';
  if (t >= sc.invoiceAt) return 'invoiced';
  return 'confirmed';
}

/** 이 달 정산이 만들어졌나요(초안이 생긴 뒤) */
export const settlementExists = (month: string, s: State = settlementStore.get()) =>
  s.months.some(m => m.month === month) && now().getTime() >= scheduleOf(metaOf(month, s)).createdAt;

/** 이 주문의 달 정산이 확정됐나요 — 관리자 웹은 확정 달 주문 환불을 막아요(3.1.5, 매장 · 달 단위) */
export function orderSettled(o: Order, s: State = settlementStore.get()) {
  return now().getTime() >= confirmTime(monthKey(o.placedAt), o.storeId, s);
}

/**
 * 이 환불이 빠지는 정산 달.
 * - 주문 달 정산이 아직 확정 전이면 그 달 매출에서 빼요.
 * - 확정 뒤면(사장님 앱 · PG 취소) 확정된 줄은 그대로 두고, 환불 시각에 아직 열려 있는(확정 전) 가장 가까운 다음 달에 '조정'으로 넣어요.
 */
export function refundTarget(o: Order, r: Refund, s: State = settlementStore.get()): { month: string; adjust: boolean } {
  const m = monthKey(o.placedAt);
  const t = Date.parse(r.at);
  if (t < confirmTime(m, o.storeId, s)) return { month: m, adjust: false };
  let target = addMonths(m, 1);
  while (t >= confirmTime(target, o.storeId, s)) target = addMonths(target, 1);
  return { month: target, adjust: true };
}

// ── 수수료율 ──
/** 그 달에 적용된 매장 수수료율(%) — 바꾼 요율은 다음 달 1일부터라 달 마지막 날 기준으로 찾아요 */
export function feeRateFor(storeId: string, month: string) {
  const last = `${month}-${pad(daysInMonth(month))}`;
  const f = storeFee(storeId);
  if (!f.from || f.from <= last) return f.rate;
  return f.history.find(h => h.from <= last)?.rate ?? f.rate;
}
const feeOf = (amount: number, rate: number) => Math.round((amount * rate) / 100);

// ── 줄 계산 ──
interface Sources { orders: Order[]; stores: Store[]; owners: Owner[] }

function who(storeId: string, src: Sources) {
  const store = src.stores.find(x => x.id === storeId);
  const owner = store ? src.owners.find(o => o.id === store.ownerId) : undefined;
  return { ownerId: owner?.id ?? '', ownerName: owner?.name ?? '-', storeName: store?.name ?? '-', bizNo: owner ? maskBizNo(owner.bizNo) : '-' };
}

/**
 * 한 달 정산 줄 — 매장별 이번 달 줄(원본 순서) + 맨 아래 조정 줄(지난 달 확정 뒤 환불).
 * 정산이 아직 안 만들어진 달은 빈 목록이에요.
 */
export function settlementLines(month: string, src: Sources, s: State = settlementStore.get()): SettlementLine[] {
  if (!settlementExists(month, s)) return [];
  const t = now().getTime();
  const lines = new Map<string, SettlementLine>();
  const line = (kind: SettlementLine['kind'], storeId: string, fromMonth?: string) => {
    const id = kind === 'month' ? `${month}-${storeId}` : `${month}-${storeId}-adj-${fromMonth}`;
    let l = lines.get(id);
    if (!l) {
      l = {
        id, kind, month, fromMonth, storeId, ...who(storeId, src),
        orders: 0, payment: 0, refund: 0, sales: 0, feeRate: 0, fee: 0, payout: 0,
        status: statusAt(month, storeId, t, s) ?? 'draft', refunds: [],
      };
      lines.set(id, l);
    }
    return l;
  };
  for (const b of s.bases.filter(x => x.month === month)) {
    const l = line('month', b.storeId);
    l.orders = b.orders;
    l.payment = b.payment;
  }
  for (const o of src.orders) {
    for (const r of o.refunds) {
      if (Date.parse(r.at) > t) continue;
      const target = refundTarget(o, r, s);
      if (target.month !== month) continue;
      const l = target.adjust ? line('adjust', o.storeId, monthKey(o.placedAt)) : line('month', o.storeId);
      l.refund += r.amount;
      l.refunds.push({ order: o, refund: r });
    }
  }
  const all = [...lines.values()];
  for (const l of all) {
    if (l.kind === 'month') {
      l.feeRate = feeRateFor(l.storeId, month);
      l.sales = l.payment - l.refund;
      l.fee = feeOf(l.sales, l.feeRate);
    } else {
      l.feeRate = feeRateFor(l.storeId, l.fromMonth!);
      l.sales = -l.refund;
      l.fee = -feeOf(l.refund, l.feeRate);
    }
    l.payout = l.sales - l.fee;
  }
  return [...all.filter(l => l.kind === 'month'), ...all.filter(l => l.kind === 'adjust')];
}

/** 줄 합계(정산표 위 지표) — 조정 줄까지 더해요 */
export function monthSummary(lines: SettlementLine[]) {
  return lines.reduce((a, l) => ({ sales: a.sales + l.sales, fee: a.fee + l.fee, payout: a.payout + l.payout }), { sales: 0, fee: 0, payout: 0 });
}

/** 정산서(3.2.3) = 매장 · 달의 이번 달 줄 + 조정 줄. 정산 예정액 = 이번 달 정산액 + 조정 */
export interface Statement {
  month: string;
  storeId: string;
  main: SettlementLine;
  adjusts: SettlementLine[];
  /** 정산(예정)액 합계 */
  payout: number;
  status: SettlementStatus;
  /** 이 달이 확정된 뒤 들어와 다음 달로 넘긴 환불(확정 달 정산서 안내) */
  movedOut: Array<{ order: Order; refund: Refund; month: string }>;
}

export function statementOf(month: string, storeId: string, lines: SettlementLine[], src: Sources, s: State = settlementStore.get()): Statement | null {
  const mine = lines.filter(l => l.storeId === storeId);
  if (!mine.length) return null;
  const main = mine.find(l => l.kind === 'month') ?? {
    ...mine[0], id: `${month}-${storeId}`, kind: 'month' as const, fromMonth: undefined,
    orders: 0, payment: 0, refund: 0, sales: 0, feeRate: feeRateFor(storeId, month), fee: 0, payout: 0, refunds: [],
  };
  const adjusts = mine.filter(l => l.kind === 'adjust');
  const movedOut: Statement['movedOut'] = [];
  for (const o of src.orders) {
    if (o.storeId !== storeId || monthKey(o.placedAt) !== month) continue;
    for (const r of o.refunds) {
      if (Date.parse(r.at) > now().getTime()) continue;
      const target = refundTarget(o, r, s);
      if (target.adjust) movedOut.push({ order: o, refund: r, month: target.month });
    }
  }
  return { month, storeId, main, adjusts, payout: main.payout + adjusts.reduce((a, l) => a + l.payout, 0), status: main.status, movedOut };
}

/** 달력(3.2.5) 날짜별 매출 = 그날 결제 금액 - 그날 주문의 환불. 조정은 환불한 날이 이 달이면 그날에서 빼요 */
export function dailySales(meta: SettlementMonth, lines: SettlementLine[]) {
  const out: Record<number, number> = { ...meta.daily };
  for (const l of lines) {
    for (const { order, refund } of l.refunds) {
      const at = l.kind === 'month' ? order.placedAt : refund.at;
      if (monthKey(at) !== meta.month) continue;
      const d = kst(at).d;
      out[d] = (out[d] ?? 0) - refund.amount;
    }
  }
  return out;
}

export const settlementActions = {
  /** 3.2.4 정산 확정: 초안 → 확정(앞당겨 확정한 시각을 남겨요). 이 뒤 환불은 다음 달 조정으로 가요 */
  confirm(month: string, storeId: string) {
    const s = settlementStore.get();
    const at = nowIso();
    const has = s.bases.some(b => b.month === month && b.storeId === storeId);
    const bases = has
      ? s.bases.map(b => (b.month === month && b.storeId === storeId && !b.confirmedAt ? { ...b, confirmedAt: at } : b))
      : [...s.bases, { id: `${month}-${storeId}`, month, storeId, orders: 0, payment: 0, confirmedAt: at }];
    settlementStore.set({ bases });
  },
};

// ── 찾기 · 내보내기 ──
/** 사장님 이름 · 매장 이름 · 사업자등록번호 앞자리로 찾아요 */
export function matchLine(l: SettlementLine, q: string) {
  const s = q.trim().toLowerCase().replace(/\s+/g, '');
  if (!s) return true;
  return [l.ownerName, l.storeName, l.bizNo].some(v => v.toLowerCase().replace(/\s+/g, '').includes(s));
}

/** CSV — 지금 보고 있는 달 · 검색 그대로(명세 3.2.6). 조정 줄은 '구분 = 조정'과 원래 달을 적어요 */
export function settlementCsv(month: string, lines: SettlementLine[]) {
  const head = ['정산월', '구분', '원래 달', '사장님', '매장', '사업자등록번호', '주문 수', '결제 금액', '환불', '매출액', '수수료율(%)', '수수료', '정산 예정액', '상태'];
  const rows = lines.map(l => [
    month, l.kind === 'month' ? '정산' : '조정', l.fromMonth ?? month, l.ownerName, l.storeName, l.bizNo,
    l.orders, l.payment, l.refund, l.sales, l.feeRate.toFixed(1), l.fee, l.payout, SETTLEMENT_STATUS[l.status].label,
  ]);
  return [head, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
}
