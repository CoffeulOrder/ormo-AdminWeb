import { won } from '../../data/format';
import { daysInMonth, firstWeekday, monthNum } from '../../data/settlement';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/**
 * 3.2.5 정산 · 달력 — 날짜별 매출(결제 - 환불) 합계, 결제 없는 날 = 휴무, 오늘 칸 Brand Weak(오늘이 이 달일 때만).
 * 날짜를 누르면 그날 주문 조회로 가요. daily는 src/data/settlement.ts dailySales()가 만들어요
 */
export function SettlementCalendar({ month, daily, today, onPickDay }: { month: string; daily: Record<number, number>; today: string; onPickDay: (date: string) => void }) {
  const total = daysInMonth(month);
  const lead = firstWeekday(month);
  const cells: Array<number | null> = [...Array(lead).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const m = monthNum(month);
  const iso = (d: number) => `${month}-${String(d).padStart(2, '0')}`;

  return (
    <div className="settle-cal" role="grid" aria-label={`${m}월 날짜별 매출`}>
      <div className="settle-cal__week settle-cal__week--head" role="row">
        {WEEKDAYS.map(w => <div key={w} role="columnheader" className="settle-cal__weekday t-body-sm-regular">{w}</div>)}
      </div>
      {weeks.map((week, wi) => (
        <div key={wi} className="settle-cal__week" role="row">
          {week.map((d, di) => {
            if (d == null) return <div key={di} role="gridcell" className="settle-cal__day" />;
            const sales = daily[d];
            const isToday = iso(d) === today;
            const body = (
              <>
                <span className="settle-cal__date t-body-sm-semibold">{d}</span>
                <span className="settle-cal__amount t-body-sm-regular">{sales != null ? won(sales) : '휴무'}</span>
              </>
            );
            return (
              <div key={di} role="gridcell" aria-current={isToday ? 'date' : undefined} className={`settle-cal__day${isToday ? ' settle-cal__day--today' : ''}`}>
                {sales != null ? (
                  <button type="button" className="settle-cal__btn" onClick={() => onPickDay(iso(d))} aria-label={`${m}월 ${d}일 매출 ${won(sales)} — 그날 주문 보기`}>{body}</button>
                ) : body}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
