// 3.1 주문 — 환불 계산 · 회원 연결 · 표기(B 담당). 주문 데이터는 공용 DB(store.ts db.orders) 하나예요.
// 회원 상세 '주문 이력' · 주문 조회 '?member=' · 정산(환불 빼기)이 모두 같은 주문을 읽어요.
import { ORDER_STATUS, PARTIAL_REFUND, won } from './format';
import { maskMemberEmail, memberById, type Member } from './members';
import type { Order, RefundSource } from './types';

/** 환불이 들어온 곳 — 정산서 · 주문 상세에 그대로 보여요 */
export const REFUND_SOURCE: Record<RefundSource, string> = {
  'admin-web': '관리자 웹',
  'owner-app': '사장님 앱',
  'pg-cancel': 'PG 취소',
};

/** 환불 합계 */
export const refundedTotal = (o: Order) => o.refunds.reduce((s, r) => s + r.amount, 0);
/** 아직 환불하지 않은 금액(= 더 환불할 수 있는 최대 금액) */
export const remainingAmount = (o: Order) => Math.max(0, o.amount - refundedTotal(o));
/** 일부만 환불했어요(상태는 원래대로, '부분 환불' 배지를 더 붙여요) */
export const isPartialRefund = (o: Order) => o.refunds.length > 0 && remainingAmount(o) > 0;

/** 상태 배지들 — 원래 상태 + (부분 환불이면) '부분 환불'. 목록 · 상세 · 회원 이력이 같은 규칙을 써요 */
export function statusBadges(o: Order) {
  const s = ORDER_STATUS[o.status];
  return isPartialRefund(o) ? [s, PARTIAL_REFUND] : [s];
}
/** 상태 글(회원 이력 설명 줄): '픽업 완료' · '픽업 완료 · 부분 환불' */
export const statusText = (o: Order) => statusBadges(o).map(b => b.label).join(' · ');

/** 주문한 회원(없으면 undefined — 서버엔 꼭 있어요) */
export const orderMember = (o: Order): Member | undefined => memberById(o.memberId);
/** 주문 목록 '회원' 칸: 닉네임 / 가린 학교 이메일(회원 목록 4.1.1과 같은 가리기) */
export function memberCell(m: Member | undefined) {
  return { name: m?.nickname ?? '-', email: m?.email ? maskMemberEmail(m.email) : '-' };
}
/** 회원 이메일로 찾기(원문 앞부분 · 가린 글 둘 다) */
export function matchMemberEmail(m: Member | undefined, q: string) {
  if (!m?.email || !q) return false;
  return m.email.toLowerCase().includes(q) || maskMemberEmail(m.email).toLowerCase().includes(q);
}

/** 회원의 주문(최근 순) — 회원 상세 주문 이력과 주문 조회 '?member='가 같이 써요 */
export const ordersOfMember = (orders: Order[], memberId: string) =>
  orders.filter(o => o.memberId === memberId).sort((a, b) => b.placedAt.localeCompare(a.placedAt));

/** 회원 이력 줄 제목: '카페라떼 외 1건 · 7,000원'(잔 수로 세요) */
export function historyTitle(o: Order) {
  const qty = o.items.reduce((s, it) => s + it.qty, 0);
  return `${o.items[0].menu}${qty > 1 ? ` 외 ${qty - 1}건` : ''} · ${won(o.amount)}`;
}
