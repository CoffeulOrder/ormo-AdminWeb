import { Fragment } from 'react';
import { Badge, Button, Callout } from '../../ds';
import { sel } from '../../data/store';
import { dateTime, time, won } from '../../data/format';
import { REFUND_SOURCE, orderMember, refundedTotal, remainingAmount, isPartialRefund, statusBadges } from '../../data/orders';
import type { Order, Refund } from '../../data/types';
import { useGo } from '../../lib/transition';
import { DSection, DRow } from '../../layout/DetailParts';

/** 관리자 웹 환불이 기본이라 처리한 곳은 다른 곳(사장님 앱 · PG 취소)일 때만 붙여요 */
const sourceOf = (r: Refund) => (r.source === 'admin-web' ? '' : ` · ${REFUND_SOURCE[r.source]}`);

/** 상태 배지들 — 원래 상태 + (부분 환불이면) '부분 환불' */
export function StatusBadges({ order, size = 'l' }: { order: Order; size?: 'm' | 'l' }) {
  return <>{statusBadges(order).map(b => <Badge key={b.label} tone={b.tone} size={size}>{b.label}</Badge>)}</>;
}

export function OrderDetailHeader({ order }: { order: Order }) {
  const store = sel.store(order.storeId)!;
  return (
    <>
      <div className="detail-pane__title-row">
        <h2 className="t-display-xs-bold c-primary hug">{order.number}번 주문</h2>
        <StatusBadges order={order} />
      </div>
      <p className="t-body-md-regular c-secondary">{store.name} · {dateTime(order.placedAt)}</p>
    </>
  );
}

/** 모바일 상세 제목(12/03: 카드 없이 제목 · 배지 · 매장 · 시각) */
export function MobileOrderHeader({ order }: { order: Order }) {
  const store = sel.store(order.storeId)!;
  return (
    <div className="m-detail__titles">
      <div className="detail-pane__title-row">
        <h2 className="t-body-xl-semibold c-primary hug">{order.number}번 주문</h2>
        <StatusBadges order={order} />
      </div>
      <p className="t-body-md-regular c-secondary">{store.name} · {dateTime(order.placedAt)}</p>
    </div>
  );
}

/**
 * 맨 위 환불 안내 — 제목 = 환불한 금액 합계, 설명 = 환불마다 한 줄(시각 · [처리한 곳] · 사유).
 * 두 번 이상이면 줄마다 금액도 붙여요(한 번이면 제목에 있어요).
 */
function RefundCallout({ order }: { order: Order }) {
  if (!order.refunds.length) return null;
  const many = order.refunds.length > 1;
  return (
    <Callout title={`${won(refundedTotal(order))}을 환불했어요`}>
      {order.refunds.map((r, i) => (
        <Fragment key={r.id}>
          {i > 0 && <br />}
          {dateTime(r.at)}{many ? ` · ${won(r.amount)}` : ''}{sourceOf(r)} · 사유: {r.reason}
        </Fragment>
      ))}
    </Callout>
  );
}

/** onCopy: 주문번호를 복사한 뒤 알려 줄 때(스낵바) — Figma에 상태가 없어 코드에서 더했어요 */
export function OrderDetailBody({ order, onCopy }: { order: Order; onCopy?: () => void }) {
  const go = useGo();
  const store = sel.store(order.storeId)!;
  const member = orderMember(order);
  const copy = () => { navigator.clipboard?.writeText(order.orderNo).catch(() => {}); onCopy?.(); };
  return (
    <>
      <RefundCallout order={order} />
      <DSection title="주문 정보">
        <DRow label="주문번호" value={order.orderNo} action={<Button variant="ghost" size="s" onClick={copy}>복사</Button>} />
        <DRow label="매장" value={store.name} action={<Button variant="ghost" size="s" onClick={() => go(`/stores/${store.id}`)}>보기</Button>} />
        {/* 회원은 회원 원본에서 읽어요 — [보기] → 회원 상세(4.1.2) */}
        <DRow label="회원" value={member?.nickname ?? '-'} action={member ? <Button variant="ghost" size="s" aria-label={`${member.nickname} 회원 보기`} onClick={() => go(`/members/${member.id}`)}>보기</Button> : undefined} />
      </DSection>
      <DSection title="주문 내역">
        {order.items.map((it, i) => (
          <div className="d-item" key={i}>
            <div className="d-item__text">
              <p className="t-body-lg-semibold c-primary">{it.menu} ×{it.qty}</p>
              {it.options && <p className="t-body-md-regular c-secondary">ㄴ {it.options}</p>}
            </div>
            <p className="t-body-md-medium c-primary hug">{won(it.price)}</p>
          </div>
        ))}
      </DSection>
      <DSection title="결제">
        <DRow label="결제 금액" value={won(order.amount)} strong />
        {/* 부분 환불일 때만: 더 환불할 수 있는 금액 */}
        {isPartialRefund(order) && <DRow label="남은 금액" value={won(remainingAmount(order))} />}
        <DRow label="결제 수단" value={`${order.payment.card} · ${order.payment.pg}`} />
      </DSection>
      <DSection title="주문 상태">
        <DRow label="주문" value={time(order.placedAt)} />
        {order.acceptedAt && <DRow label="수락" value={time(order.acceptedAt)} />}
        {order.doneAt && <DRow label="조리 완료" value={time(order.doneAt)} />}
        {order.pickedAt && <DRow label="픽업 완료" value={time(order.pickedAt)} />}
        {/* 한 번에 다 환불 = '환불', 일부 금액 = '부분 환불' */}
        {order.refunds.map(r => <DRow key={r.id} label={r.amount === order.amount ? '환불' : '부분 환불'} value={dateTime(r.at)} />)}
      </DSection>
    </>
  );
}

/** 환불할 수 있는 상태(제조 중 · 픽업 완료 · 미수령)이고 남은 금액이 있어요 */
export const canRefund = (o: Order) => (o.status === 'picked' || o.status === 'unclaimed' || o.status === 'making') && remainingAmount(o) > 0;

export function OrderDetailFooter({ order, settled, onRefund }: { order: Order; settled: boolean; onRefund: () => void }) {
  if (!canRefund(order)) return null;
  return (
    <>
      {settled && <Callout>정산이 확정된 달의 주문이라 환불할 수 없어요</Callout>}
      <Button variant="critical-weak" size="l" fullWidth disabled={settled} onClick={onRefund}>환불하기</Button>
    </>
  );
}

