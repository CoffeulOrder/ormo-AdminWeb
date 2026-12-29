import { Badge, Button, Callout } from '../../ds';
import { Dialog } from '../../layout/Dialog';
import { DRow } from '../../layout/DetailParts';
import { minusWon, percent, won } from '../../data/format';
import { SETTLEMENT_STATUS, daysInMonth, monthNum, type SettlementMonth, type SettlementStatus, type Statement } from '../../data/settlement';

export function StatusBadge({ status, size = 'l' }: { status: SettlementStatus; size?: 'm' | 'l' }) {
  const s = SETTLEMENT_STATUS[status];
  return <Badge tone={s.tone} variant={s.solid ? 'solid' : 'weak'} size={size}>{s.label}</Badge>;
}

const nextMonth = (m: number) => (m % 12) + 1;

/** 조정 안내: '10월 정산을 확정한 뒤 들어온 환불 1건(2,300원)에서 수수료 81원을 돌려받아 2,219원을 빼요.' */
function adjustNote(st: Statement) {
  return st.adjusts.map(a => {
    const from = monthNum(a.fromMonth!);
    return `${from}월 정산을 확정한 뒤 들어온 환불 ${a.refunds.length}건(${won(a.refund)})에서 수수료 ${won(-a.fee)}을 돌려받아 ${won(-a.payout)}을 빼요.`;
  }).join(' ');
}
/** 확정 달 안내: '확정 뒤 들어온 환불 1건(2,300원)은 11월 정산에서 조정해요.' */
function movedNote(st: Statement) {
  if (!st.movedOut.length) return '';
  const total = st.movedOut.reduce((a, x) => a + x.refund.amount, 0);
  const months = [...new Set(st.movedOut.map(x => `${monthNum(x.month)}월`))].join(' · ');
  return `확정 뒤 들어온 환불 ${st.movedOut.length}건(${won(total)})은 ${months} 정산에서 조정해요.`;
}

/**
 * 3.2.3 정산서 미리보기 — 계산이 보이게: 결제 금액 - 환불 = 매출액, 매출액 - 수수료 (+ 지난달 조정) = 정산 예정액.
 * 데스크톱: 주문 · 계산 줄 · 상태 [확정하기] · 지급 예정일 · 안내 / 모바일: 계산 줄 + 상태(조정이 있을 때만 안내)
 */
export function StatementDialog({ statement: st, month, mobile, onClose, onConfirm, onPdf }: {
  statement: Statement; month: SettlementMonth; mobile?: boolean; onClose: () => void; onConfirm: () => void; onPdf: () => void;
}) {
  const row = st.main;
  const m = monthNum(st.month);
  const period = `${m}월 1일 ~ ${daysInMonth(st.month)}일`;
  const paid = st.status === 'paid';
  const payDate = `${nextMonth(m)}월 ${month.payDay}일`;
  const notes = [adjustNote(st), movedNote(st)].filter(Boolean).join(' ');
  const base = st.status === 'draft' ? '확정 전에는 금액이 바뀔 수 있어요. PDF에는 발행 시각도 함께 나와요.' : 'PDF에는 발행 시각도 함께 나와요.';
  const callout = mobile ? notes : [notes, base].filter(Boolean).join(' ');
  return (
    <Dialog label={`${row.storeName} ${m}월 정산서`} onClose={onClose} className="settle-dialog">
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{row.storeName} {m}월 정산서</h2>
        <p className="dialog__desc t-body-lg-regular">{mobile ? period : `${row.ownerName} · ${row.bizNo} · ${period}`}</p>
      </div>
      <div className="settle-dialog__rows">
        {!mobile && <DRow label="주문" value={`${row.orders.toLocaleString('ko-KR')}건`} />}
        <DRow label="결제 금액" value={won(row.payment)} />
        <DRow label="환불" value={minusWon(row.refund)} />
        <DRow label="매출액" value={won(row.sales)} />
        <DRow label={mobile ? '수수료' : `수수료 (${percent(row.feeRate)})`} value={minusWon(row.fee)} />
        {st.adjusts.map(a => <DRow key={a.id} label={`${monthNum(a.fromMonth!)}월 조정`} value={minusWon(a.payout)} />)}
        <DRow label={paid ? '정산액' : '정산 예정액'} value={won(st.payout)} />
        <DRow
          label="상태"
          value={<StatusBadge status={st.status} size="m" />}
          action={!mobile && st.status === 'draft' ? <Button variant="ghost" size="s" onClick={onConfirm}>확정하기</Button> : undefined}
        />
        {!mobile && <DRow label={paid ? '지급일' : '지급 예정일'} value={payDate} />}
      </div>
      {callout && <Callout tone="neutral">{callout}</Callout>}
      <div className={`dialog__buttons${mobile ? ' dialog__buttons--m' : ''}`}>
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="brand-solid" size="xl" onClick={onPdf}>PDF 받기</Button>
      </div>
    </Dialog>
  );
}

/** 3.2.4 정산 확정 — [닫기]는 정산서로 돌아가요 */
export function ConfirmDialog({ statement: st, month, mobile, onClose, onConfirm }: {
  statement: Statement; month: SettlementMonth; mobile?: boolean; onClose: () => void; onConfirm: () => void;
}) {
  const m = monthNum(st.month);
  const name = st.main.storeName;
  return (
    <Dialog label={`${name} ${m}월 정산 확정`} onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{name} {m}월 정산을 확정할까요?</h2>
        <p className="dialog__desc t-body-lg-regular">
          확정하면 사장님 앱에 정산 예정액이 보이고 금액을 바꿀 수 없어요. 확정하지 않아도 {nextMonth(m)}월 {month.confirmDay}일에 자동으로 확정돼요.
        </p>
      </div>
      <div className={`dialog__buttons${mobile ? ' dialog__buttons--m' : ''}`}>
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="brand-solid" size="xl" onClick={onConfirm}>확정하기</Button>
      </div>
    </Dialog>
  );
}
