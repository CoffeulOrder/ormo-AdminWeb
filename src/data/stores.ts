// 2.3 매장 — 매장별 수수료율(12/01 결정) · 영업 상태 바꾼 기록. 매장 자체(이름·상태·계정)는 공용 DB(store.ts)에 있어요.
// 다른 구역(사장님 상세 '수수료 3.0%' · 정산)은 storeFeeRate(id) / useStoreFees()로 같은 값을 읽어요.
// 날짜: 가짜 데이터는 DATA_BASE(12월 1일 14:20) 기준으로 적고 at()으로 감싸요. 화면 글은 clock.ts 함수로 만들어요(src/data/clock.ts).
import { createStore } from './createStore';
import { actions as dbActions, getDB } from './store';
import { at, kst, nowIso, todayKey, atMonthly } from './clock';
import type { StoreStatus } from './types';

/** 새 매장 기본 수수료율(정책 값이 생기면 그걸로) */
export const DEFAULT_FEE_RATE = 3.0;

/** 수수료율 변경 기록 한 줄 — '3.5% → 3.0% · 11월 1일부터' / '학기 프로모션 종료 · 가을 · 10월 28일 10:05' */
export interface FeeLog {
  id: string;
  /** 적용 시작일 'YYYY-MM-DD' */
  from: string;
  /** 바꾸기 전 수수료율(매장 등록 때는 없음) */
  prev: number | null;
  rate: number;
  reason: string;
  /** 처리한 관리자 */
  by: string;
  /** 처리 시각 ISO */
  at: string;
}

export interface StoreFee {
  /** 지금 적용 중인 수수료율 */
  rate: number;
  /** 지금 수수료율 적용 시작일 'YYYY-MM-DD' */
  from: string;
  /** 적용 시작일 전까지의 변경 예약(하나만) */
  scheduled?: FeeLog;
  /** 지난 기록(최신이 앞) */
  history: FeeLog[];
}

/** 영업 상태를 마지막으로 바꾼 곳 — '사장님 앱 · 오늘 12:10' */
export interface StatusLog {
  place: string;
  at: string;
  /** 잠시 중지일 때 다시 여는 시각 ISO */
  reopenAt?: string;
  /** 관리자가 바꿀 때 받은 사유 */
  reason?: string;
}

/** 가짜 데이터 날짜('YYYY-MM-DD', DATA_BASE 기준)도 시각처럼 앱을 연 날만큼 옮겨요 */
const day = (d: string) => kst(/-01$/.test(d) ? atMonthly(d) : at(d)).ymd; // 매달 1일 값은 달 단위로 옮겨요
const log = (id: string, from: string, prev: number | null, rate: number, reason: string, atIso: string): FeeLog => ({ id, from: day(from), prev, rate, reason, by: '가을', at: at(atIso) });

// 시안 값: 뉴밀레니엄관(2.3.8). 나머지 매장은 목록 수수료율(3.0 · 3.0 · 2.5)에 맞춘 등록 기록
const FEES: Record<string, StoreFee> = {
  's-bs': { rate: 3.0, from: day('2026-11-01'), history: [log('fl-bs-1', '2026-11-01', null, 3.0, '매장 등록', '2026-11-02T10:20')] },
  's-nm': {
    rate: 3.0, from: day('2026-11-01'),
    history: [
      log('fl-nm-2', '2026-11-01', 3.5, 3.0, '학기 프로모션 종료', '2026-10-28T10:05'),
      log('fl-nm-1', '2026-10-20', null, 3.5, '매장 등록', '2026-10-20T16:40'),
    ],
  },
  's-hs': { rate: 3.0, from: day('2026-11-01'), history: [log('fl-hs-1', '2026-11-01', null, 3.0, '매장 등록', '2026-11-10T11:00')] },
  's-hh': { rate: 2.5, from: day('2026-11-20'), history: [log('fl-hh-1', '2026-11-20', null, 2.5, '매장 등록', '2026-11-20T15:30')] },
};

// 시안 값: 뉴밀레니엄관은 사장님 앱에서 오늘 12:10에 잠시 중지 · 15:00에 다시 열어요(2.3.2 v3).
// 대시보드 '잠시 중지한 지 2시간 10분'도 이 시각에서 세요(statusLog).
const STATUS: Record<string, StatusLog> = {
  's-bs': { place: '사장님 앱', at: at('2026-12-01T08:05') },
  's-nm': { place: '사장님 앱', at: at('2026-12-01T12:10'), reopenAt: at('2026-12-01T15:00') },
  's-hs': { place: '사장님 앱', at: at('2026-12-01T07:58') },
};

const area = createStore({ fees: FEES, status: STATUS });
export const useStoreArea = () => area.use();
export const useStoreFees = () => area.use().fees;

// 시안 값 보충: 2.3.13 매장 정보 수정의 뉴밀레니엄관 픽업 안내(공용 목록엔 비어 있어서 여기서 채워요)
if (!getDB().stores.find(s => s.id === 's-nm')?.pickupGuide) dbActions.updateStore('s-nm', { pickupGuide: '1층 로비 픽업대에서 받아 가세요' });

const EMPTY_FEE: StoreFee = { rate: DEFAULT_FEE_RATE, from: '', history: [] };
export const storeFee = (storeId: string): StoreFee => area.get().fees[storeId] ?? EMPTY_FEE;
/** 지금 적용 중인 수수료율(다른 구역도 이걸로) */
export const storeFeeRate = (storeId: string) => storeFee(storeId).rate;
export const statusLog = (storeId: string): StatusLog | undefined => area.get().status[storeId];

/** 'YYYY-MM-DD' → '11월 1일'(이력 · 예약 줄은 시안처럼 해를 빼요) */
export const feeDay = (d: string) => { const k = kst(d); return `${k.m}월 ${k.d}일`; };
/** 'YYYY-MM-DD' → '2027년 1월 1일'(예약 안내 Callout) */
export const feeDayYear = (d: string) => `${kst(d).y}년 ${feeDay(d)}`;
/** 다음 달 1일 'YYYY-MM-DD' — 수수료율 바꾸기 기본 적용일 */
export function nextMonthFirstDay(today = todayKey()) {
  const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
}

let seq = 0;
export const storeAreaActions = {
  /** 2.3.10 [변경 예약하기] — 예약은 하나만: 이미 있으면 새 값으로 바꿔요 */
  scheduleFee(storeId: string, rate: number, from: string, reason: string, by: string) {
    const fee = storeFee(storeId);
    const scheduled: FeeLog = { id: `fl-${storeId}-${Date.now().toString(36)}${seq++}`, from, prev: fee.rate, rate, reason, by, at: nowIso() };
    area.set({ fees: { ...area.get().fees, [storeId]: { ...fee, scheduled } } });
  },
  /** 2.3.12 [예약 취소하기] — 적용 시작일 전까지만 */
  cancelFee(storeId: string) {
    const fee = storeFee(storeId);
    area.set({ fees: { ...area.get().fees, [storeId]: { ...fee, scheduled: undefined } } });
  },
  /** 2.3.14 영업 상태 바꾸기(관리자 웹) — 공용 매장 상태 + 바꾼 곳·사유 기록 */
  changeStatus(storeId: string, status: StoreStatus, reason: string) {
    dbActions.updateStore(storeId, { status });
    area.set({ status: { ...area.get().status, [storeId]: { place: '관리자 웹', at: nowIso(), reason } } });
  },
  /** 매장 등록 — 기본 수수료율로 첫 기록을 남겨요 */
  registerFee(storeId: string, by: string, rate = DEFAULT_FEE_RATE) {
    const from = todayKey();
    area.set({ fees: { ...area.get().fees, [storeId]: { rate, from, history: [{ id: `fl-${storeId}-0`, from, prev: null, rate, reason: '매장 등록', by, at: nowIso() }] } } });
  },
};
