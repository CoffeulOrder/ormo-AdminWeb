import { useState } from 'react';
import { Button, DatePicker, Field, FieldError, type DateRange } from '../../ds';
import { Dialog } from '../../layout/Dialog';
import { todayKey } from '../../data/clock';

/** 기간 칩 › 직접 입력 — 시안이 없어 DS 창 틀(Field + Bottom 버튼 2개) + DS Date Picker(Range)로 만들었어요.
 *  오늘 뒤 날짜는 고를 수 없어요(아직 없는 주문). 시작 → 끝 두 번 고르면 달력이 닫혀요 */
export function PeriodDialog({ from, to, onClose, onApply }: { from: string; to: string; onClose: () => void; onApply: (from: string, to: string) => void }) {
  const today = todayKey();
  const [range, setRange] = useState<DateRange>({ from: from || null, to: to || null });
  const reversed = !!range.from && !!range.to && range.from > range.to;
  const future = (!!range.from && range.from > today) || (!!range.to && range.to > today);
  const error = reversed ? '끝 날짜가 시작보다 빨라요' : future ? '오늘까지만 고를 수 있어요' : null;
  const valid = !!range.from && !!range.to && !error;
  return (
    <Dialog label="기간 직접 입력" onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">기간을 골라 주세요</h2>
      </div>
      <Field label="기간" htmlFor="period-from" invalid={!!error} description={error ? <FieldError>{error}</FieldError> : undefined}>
        <DatePicker mode="range" id="period" label="기간" size="l" value={range} max={today} invalid={!!error} onChange={setRange} />
      </Field>
      <div className="dialog__buttons">
        <Button variant="neutral-weak" size="xl" onClick={onClose}>닫기</Button>
        <Button variant="brand-solid" size="xl" disabled={!valid} onClick={() => valid && onApply(range.from!, range.to!)}>적용하기</Button>
      </div>
    </Dialog>
  );
}
