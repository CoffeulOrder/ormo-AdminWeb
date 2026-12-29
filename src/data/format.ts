// 화면 글 만들기 — 금액 · 시각 · 가리기 · 상태 라벨/톤. 날짜는 모두 src/data/clock.ts(지금 · 한국 시간) 기준이에요.
import { hm, isToday, md } from './clock';
import type { Order, OrderStatus, StoreStatus, AccountState, PgState } from './types';
import type { BadgeTone } from '../ds/Badge';

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
/** 빼는 금액: '-3,000원'(0이면 '0원') — 정산서 · 환불 계산 줄 */
export const minusWon = (n: number) => (n === 0 ? won(0) : `-${won(Math.abs(n))}`);
/** 부호 있는 금액: 음수면 '-2,219원' */
export const signedWon = (n: number) => (n < 0 ? minusWon(n) : won(n));
/** '14:20' */
export const time = (iso: string) => hm(iso);
/** '11월 23일'(올해가 아니면 '2025년 11월 23일') */
export const monthDay = (iso: string) => md(iso);
/** 오늘이면 '오늘 13:10', 아니면 '11월 23일 12:48' — '어제'는 쓰지 않아요(Figma 3.1 목록 · 상세) */
export const when = (iso: string) => (isToday(iso) ? `오늘 ${time(iso)}` : `${monthDay(iso)} ${time(iso)}`);
/** 항상 날짜 + 시각 */
export const dateTime = (iso: string) => `${monthDay(iso)} ${time(iso)}`;

/** 이메일 가리기: suah@… → su****@… */
export const maskEmail = (e: string) => { const [id, host] = e.split('@'); return `${id.slice(0, 2)}****@${host}`; };
/** 010-****-5678 */
export const maskPhone = (p: string) => p.replace(/^(\d{3})-\d{3,4}-(\d{4})$/, '$1-****-$2');
/** 123-45-***** */
export const maskBizNo = (b: string) => b.replace(/^(\d{3}-\d{2})-\d{5}$/, '$1-*****');

export const percent = (r: number) => `${r.toFixed(1)}%`;

/** 주문 메뉴 요약: '카페라떼 ×2', '아메리카노 ×2 외 1개' */
export const itemsSummary = (o: Order) => `${o.items[0].menu} ×${o.items[0].qty}${o.items.length > 1 ? ` 외 ${o.items.length - 1}개` : ''}`;

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  making: { label: '제조 중', tone: 'brand' },
  picked: { label: '픽업 완료', tone: 'neutral' },
  unclaimed: { label: '미수령', tone: 'warning' },
  'customer-cancel': { label: '고객 취소', tone: 'neutral' },
  rejected: { label: '거절', tone: 'critical' },
  'auto-cancel': { label: '자동 취소', tone: 'critical' },
  refunded: { label: '환불됨', tone: 'neutral' },
};

export const STORE_STATUS: Record<StoreStatus, { label: string; tone: BadgeTone; customer: string }> = {
  open: { label: '영업 중', tone: 'positive', customer: '영업중' },
  paused: { label: '잠시 중지', tone: 'warning', customer: '잠시 쉬어요' },
  closed: { label: '마감', tone: 'neutral', customer: '영업 종료' },
  // 2.3.14 관리자가 영업 종료 — 고객 앱에 안 보이고 지점 계정 로그인도 막혀요
  ended: { label: '영업 종료', tone: 'neutral', customer: '영업 종료' },
};

export const ACCOUNT_STATE: Record<AccountState, { label: string; tone: BadgeTone }> = {
  normal: { label: '정상', tone: 'neutral' },
  locked: { label: '잠김', tone: 'critical' },
  'first-login': { label: '첫 로그인 전', tone: 'informative' },
};

export const PG_STATE: Record<PgState, { label: string; tone: BadgeTone }> = {
  linked: { label: '연동됨', tone: 'positive' },
  error: { label: '오류', tone: 'critical' },
  none: { label: '연동 전', tone: 'neutral' },
};

/** 부분 환불 배지 — 원래 상태 배지 옆에 하나 더 붙여요(다 환불되면 상태가 '환불됨'으로 바뀌어요) */
export const PARTIAL_REFUND: { label: string; tone: BadgeTone } = { label: '부분 환불', tone: 'neutral' };
