import { useState } from 'react';
import { Button, Callout, Chip, Field, FieldError, SegmentedControl, TextInput } from '../../ds';
import { Dialog } from '../../layout/Dialog';
import { sel } from '../../data/store';
import { dateTime, itemsSummary, won } from '../../data/format';
import { refundedTotal, remainingAmount } from '../../data/orders';
import type { Order } from '../../data/types';

/** 환불 사유 목록(설정값, D-07) — 사장님 웹 2.1.2 환불 창과 같아요 */
export const REFUND_REASONS = ['음료가 잘못 나왔어요', '위생 문제가 있어요', '기타'];

type Scope = 'all' | 'part';
/** 금액 칸: 숫자만 받아 '3,000'처럼 쉼표를 넣어요(아홉 자리까지) */
const digits = (v: string) => v.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 9);
const comma = (v: string) => (v ? Number(v).toLocaleString('ko-KR') : '');

/**
 * 3.1.3 환불하기 — 12/03: 전체(남은 금액) · 일부(금액 입력) 둘 다 돼요.
 * 모양은 기존 DS만: 금액 고르기 = Segmented Control(이용 제한 창 '제한 방식'과 같은 틀), 일부 금액 = Field + Text Input L('원' 붙임) + Field 오류.
 */
export function RefundDialog({ order, mobile, onClose, onConfirm }: {
  order: Order;
  mobile?: boolean;
  onClose: () => void;
  onConfirm: (amount: number, reason: string, memo: string) => void;
}) {
  const left = remainingAmount(order);
  const before = refundedTotal(order) > 0;
  const [scope, setScope] = useState<Scope>('all');
  const [raw, setRaw] = useState('');
  const [reason, setReason] = useState(REFUND_REASONS[0]);
  const [memo, setMemo] = useState('');
  const etc = reason === '기타';
  const store = sel.store(order.storeId)!;

  const typed = raw ? Number(raw) : null;
  const error = scope === 'part' && typed !== null
    ? typed < 1 ? '1원 이상 입력해 주세요' : typed > left ? `최대 ${won(left)}까지 환불할 수 있어요` : null
    : null;
  const amount = scope === 'all' ? left : typed !== null && !error ? typed : null;
  const ok = amount !== null && !(etc && !memo.trim());

  const what = scope === 'part' ? '일부만 환불하고' : before ? '남은 금액을 모두 환불하고' : '전액 환불되고';
  const line = `${what}, 되돌릴 수 없어요.`;
  const desc = mobile
    ? `${store.name} · ${itemsSummary(order)}\n${line}`
    : `${dateTime(order.placedAt)} · ${store.name} · ${itemsSummary(order)}\n${line}`;
  const scopes: Array<{ value: Scope; label: string }> = [
    { value: 'all', label: `전체 ${won(left)}` },
    { value: 'part', label: '일부' },
  ];

  return (
    <Dialog label={`${order.number}번 주문 환불`} onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">{order.number}번 주문을 환불할까요?</h2>
        <p className="dialog__desc t-body-lg-regular">{desc}</p>
      </div>
      <div className="dialog__group">
        <p className="dialog__label t-body-sm-semibold" aria-hidden>환불 금액</p>
        <SegmentedControl items={scopes} value={scope} onChange={setScope} label="환불 금액" />
      </div>
      {scope === 'part' && (
        <Field label="환불할 금액" required htmlFor="refund-amount" invalid={!!error} description={error ? <FieldError>{error}</FieldError> : undefined}>
          <TextInput
            id="refund-amount"
            size="l"
            value={comma(raw)}
            onChange={v => setRaw(digits(v))}
            inputMode="numeric"
            autoComplete="off"
            suffixText="원"
            placeholder={`최대 ${left.toLocaleString('ko-KR')}`}
            invalid={!!error}
            aria-required
            autoFocus
          />
        </Field>
      )}
      <div className="dialog__group" role="radiogroup" aria-label="환불 사유">
        <p className="dialog__label t-body-sm-semibold">환불 사유</p>
        <div className="dialog__chips">
          {REFUND_REASONS.map(r => <Chip key={r} selected={r === reason} role="radio" aria-checked={r === reason} onClick={() => setReason(r)}>{r}</Chip>)}
        </div>
      </div>
      <Field label={etc ? '고객에게 보낼 메시지' : '고객에게 보낼 메시지 (선택)'} required={etc} htmlFor="refund-memo">
        <TextInput id="refund-memo" size="l" value={memo} onChange={setMemo} placeholder="예: 주문하신 음료와 달라 환불해 드려요" maxLength={100} />
      </Field>
      <Callout tone="informative">고객에게 환불 알림을 보내요. 카드 결제 취소는 카드사에 따라 3~5영업일 걸려요.</Callout>
      <div className={`dialog__buttons${mobile ? ' dialog__buttons--m' : ''}`}>
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="critical-solid" size="xl" disabled={!ok} onClick={() => amount !== null && onConfirm(amount, reason, memo.trim())}>
          {amount !== null ? `${won(amount)} 환불하기` : '환불하기'}
        </Button>
      </div>
    </Dialog>
  );
}
