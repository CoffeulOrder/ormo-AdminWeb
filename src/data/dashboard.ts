// 1.1 대시보드 — 가짜 데이터(Figma 1.1.1에 적힌 값 그대로 나오게 맞췄어요)
// 서버가 붙으면 GET /dashboard?campus=… 한 번으로 KPI · 30일 추이 · 확인할 일 목록을 받으면 돼요.
// 날짜: 그래프 마지막 칸 = 오늘(clock.ts의 now()). 시안의 '지금'은 11월 27일(축 '10월 29일 ~ 11월 27일')이라
//       비교 시나리오(tools/scenarios/dashboard.mjs)에 now를 적어 둬요.
import { createStore } from './createStore';
import { at, daysAgo, md, monthKey, now, nowIso } from './clock';
import { DEFAULT_FEE_RATE, statusLog, storeFeeRate } from './stores';
import type { Owner, Store } from './types';

/** 최근 30일(마지막 칸 = 오늘) */
export const DASH_DAYS = 30;

/** 학교(캠퍼스)별 최근 30일 일별 값 — 마지막 칸이 오늘 */
export interface DashSeries {
  /** 결제액(원) */
  payment: number[];
  /** 주문 수(건) */
  orders: number[];
  /** 회원 가입(명) */
  signups: number[];
}

/** 막대 높이는 값 ÷ 30일 최댓값 × 그래프 높이(0이면 2px 자리만) — 시안 막대 높이와 같아져요 */
const SERIES: Record<string, DashSeries> = {
  'c-sn': {
    payment: [792000, 801500, 0, 0, 804500, 779000, 824000, 792000, 811000, 0, 0, 798000, 804500, 827500, 821000, 817500, 0, 0, 811000, 833500, 798000, 804500, 821000, 0, 0, 804500, 817500, 798000, 811000, 812500],
    orders: [209, 211, 0, 0, 212, 205, 217, 209, 214, 0, 0, 210, 212, 218, 216, 215, 0, 0, 214, 220, 210, 212, 216, 0, 0, 212, 215, 210, 214, 214],
    signups: [13, 11, 3, 2, 16, 11, 9, 12, 9, 4, 2, 10, 13, 9, 11, 13, 3, 1, 9, 12, 10, 9, 14, 2, 3, 11, 9, 13, 10, 10],
  },
  // 의정부 학생회관 카페는 아직 문을 열지 않았어요(PG 연동 전) — 가입만 있어요
  'c-uj': {
    payment: Array(DASH_DAYS).fill(0),
    orders: Array(DASH_DAYS).fill(0),
    signups: [1, 0, 0, 0, 2, 1, 0, 1, 1, 0, 0, 1, 2, 0, 1, 1, 0, 0, 1, 1, 1, 0, 2, 0, 0, 1, 1, 1, 1, 2],
  },
};


/** 확인이 필요해요(주의 목록) — 종류별로 문구·이동할 곳이 정해져 있어요 */
export type DashAlert =
  /** since = 잠시 중지한 시각(ISO) — 화면은 '잠시 중지한 지 2시간 10분' */
  | { id: string; kind: 'paused'; storeId: string; since: string }
  | { id: string; kind: 'cancel-rate'; storeId: string; rate: number; usual: number }
  | { id: string; kind: 'unsettled'; month: string; storeIds: string[] }
  | { id: string; kind: 'pg-error'; ownerId: string };

/** 데이터로 알 수 없는 항목만 가짜로 둬요. 잠시 중지 매장·PG 오류 사장님은 화면에서 공용 원본(db · 매장 상태 기록)으로 만들어요(dashAlerts). */
const ALERTS: DashAlert[] = [
  { id: 'al-cancel-hs', kind: 'cancel-rate', storeId: 's-hs', rate: 14, usual: 4 },
  { id: 'al-unsettled-10', kind: 'unsettled', month: monthKey(at('2026-10-15T09:00')), storeIds: ['s-bs', 's-hs'] },
];

export const dashboardStore = createStore({ series: SERIES, alerts: ALERTS });

/** 확인이 필요해요 목록 = 잠시 중지 매장(공용 매장 상태 + 바꾼 시각) → 가짜 항목 → PG 오류 사장님(공용 사장님) */
export function dashAlerts(stores: Store[], owners: Owner[], fixed: DashAlert[]): DashAlert[] {
  const paused: DashAlert[] = stores.filter(s => s.status === 'paused').map(s => ({ id: `al-paused-${s.id}`, kind: 'paused', storeId: s.id, since: statusLog(s.id)?.at ?? nowIso() }));
  const pg: DashAlert[] = owners.filter(o => o.pg === 'error').map(o => ({ id: `al-pg-${o.id}`, kind: 'pg-error', ownerId: o.id }));
  return [...paused, ...fixed, ...pg];
}

/** 학교 수수료율(%) = 그 학교 매장들의 지금 수수료율 평균(매장별 수수료, src/data/stores.ts) */
export function campusFeeRate(stores: Store[], campusId: string) {
  const rates = stores.filter(s => s.campusId === campusId && s.status !== 'ended').map(s => storeFeeRate(s.id));
  return rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : DEFAULT_FEE_RATE;
}

/** 고른 학교(없으면 전체)의 일별 값을 더해요 */
export function sumSeries(series: Record<string, DashSeries>, campusId: string | null): DashSeries {
  const keys = campusId ? [campusId] : Object.keys(series);
  const add = (k: keyof DashSeries) => Array.from({ length: DASH_DAYS }, (_, i) => keys.reduce((s, c) => s + (series[c]?.[k][i] ?? 0), 0));
  return { payment: add('payment'), orders: add('orders'), signups: add('signups') };
}

/** 오늘 수수료 수익 = 학교별 오늘 결제액 × 수수료율 */
export function feeToday(series: Record<string, DashSeries>, stores: Store[], campusId: string | null) {
  const keys = campusId ? [campusId] : Object.keys(series);
  return keys.reduce((s, c) => s + Math.round(((series[c]?.payment[DASH_DAYS - 1] ?? 0) * campusFeeRate(stores, c)) / 100), 0);
}

/** i번째 날짜(0 = 첫날 = 오늘 − 29일, 마지막 = 오늘) → '10월 29일' */
export const dashDayLabel = (i: number) => md(daysAgo(DASH_DAYS - 1 - i));

/** 그 시각부터 지금까지 몇 분(at()으로 옮긴 시각이 지금보다 뒤면 어제 그 시각으로 봐요) */
export function minutesSince(iso: string) {
  const t = now().getTime();
  let from = Date.parse(iso);
  if (from > t) from -= 86_400_000;
  return Math.max(0, Math.floor((t - from) / 60_000));
}
