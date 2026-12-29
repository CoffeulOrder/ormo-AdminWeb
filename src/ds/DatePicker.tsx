// DS Date Picker — Date Field(Text Input과 같은 틀 + 뒤 calendar 아이콘) + Calendar(떠 있는 판).
// 명세: docs/DS_DATEPICKER.md(Figma 담당과 같은 명세). 색·간격·모서리·글자는 tokens.css 토큰만 써요.
// 날짜 값은 언제나 'YYYY-MM-DD'(달력 날짜, 시간대 없음). 오늘은 src/data/clock.ts의 todayKey()예요.
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../lib/cx';
import { useBreakpoint } from '../lib/useBreakpoint';
import { todayKey } from '../data/clock';
import { Icon } from './Icon';
import { IconButton } from './Button';
import './date-picker.css';

/** 'YYYY-MM-DD' */
export type DateKey = string;
export interface DateRange { from: DateKey | null; to: DateKey | null }

// ───────── 날짜 계산(달력 날짜만 — 시간대와 상관없어요) ─────────
const pad = (n: number) => String(n).padStart(2, '0');
const toKey = (y: number, m: number, d: number): DateKey => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
};
const split = (k: DateKey) => k.split('-').map(Number) as [number, number, number];
const lastDayOf = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/** 요일(0 = 일) */
const dowOf = (k: DateKey) => { const [y, m, d] = split(k); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
export const addDaysKey = (k: DateKey, n: number) => { const [y, m, d] = split(k); return toKey(y, m, d + n); };
/** n달 뒤 같은 날(없는 날이면 그달 마지막 날) */
export const addMonthsKey = (k: DateKey, n: number) => {
  const [y, m, d] = split(k);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  return toKey(t.getUTCFullYear(), t.getUTCMonth() + 1, Math.min(d, lastDayOf(t.getUTCFullYear(), t.getUTCMonth() + 1)));
};
const monthFirst = (k: DateKey) => `${k.slice(0, 7)}-01`;
const monthLast = (k: DateKey) => { const [y, m] = split(k); return `${k.slice(0, 7)}-${pad(lastDayOf(y, m))}`; };
/** '2026-12-01' → '2026.12.01'(Date Field 값) */
export const formatDateKey = (k: DateKey | null | undefined) => (k ? k.replace(/-/g, '.') : '');
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
/** 읽기 이름 '2026년 12월 1일 화요일' */
export const spokenDate = (k: DateKey) => { const [y, m, d] = split(k); return `${y}년 ${m}월 ${d}일 ${WEEK[dowOf(k)]}요일`; };

/** 직접 입력한 글 → 'YYYY-MM-DD'. '2026.12.01' · '2026-12-01' · '2026/12/1' · '20261201'을 받아요. 없는 날이면 null */
export function parseDateText(v: string): DateKey | null {
  const s = v.trim();
  const m = /^(\d{4})[.\-/\s]+(\d{1,2})[.\-/\s]+(\d{1,2})\.?$/.exec(s) ?? /^(\d{4})(\d{2})(\d{2})$/.exec(s);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > lastDayOf(y, mo)) return null;
  return toKey(y, mo, d);
}

export interface DateLimits {
  /** 이날보다 앞은 Disabled */
  min?: DateKey;
  /** 이날보다 뒤는 Disabled */
  max?: DateKey;
  /** 그 밖에 못 고르는 날(휴무일 등) */
  isDateDisabled?: (d: DateKey) => boolean;
}
export const isDateAllowed = (d: DateKey, l: DateLimits) => (!l.min || d >= l.min) && (!l.max || d <= l.max) && !l.isDateDisabled?.(d);

/** 처음 초점 줄 날: 고른 날 → 오늘 → 최소 날짜 */
function firstFocus(selected: DateKey | null, today: DateKey, l: DateLimits): DateKey {
  if (selected) return selected;
  if (isDateAllowed(today, l)) return today;
  if (l.min && today < l.min) return l.min;
  if (l.max && today > l.max) return l.max;
  return today;
}

// ───────── 떠 있는 판 Esc: Dialog(창)보다 먼저 받아서 판만 닫아요 ─────────
// 창(src/layout/Dialog.tsx)은 window 캡처 단계에서 Esc를 받아요. 판의 Esc 처리를 앱 시작 때 먼저 등록해 두고,
// 판이 열려 있으면 그 판만 닫고 이벤트를 멈춰요(창은 열린 그대로).
type Layer = { onEscape: () => void };
type LayerHost = typeof globalThis & { __ormoFloatLayers?: Layer[]; __ormoFloatEsc?: boolean };
const host = globalThis as LayerHost;
const LAYERS: Layer[] = (host.__ormoFloatLayers ??= []);
if (typeof window !== 'undefined' && !host.__ormoFloatEsc) {
  host.__ormoFloatEsc = true;
  window.addEventListener('keydown', e => {
    const top = LAYERS[LAYERS.length - 1];
    if (!top || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    top.onEscape();
  }, true);
}

// ───────── Calendar ─────────
export interface CalendarProps extends DateLimits {
  /** Single: 하루 · Range: 기간 */
  mode?: 'single' | 'range';
  /** Single = 날짜 · Range = { from, to }(시작만 고른 중이면 to = null) */
  value: DateKey | null | DateRange;
  onSelect: (d: DateKey) => void;
  /** 오늘(기본 clock.ts todayKey()) */
  today?: DateKey;
  /** 처음 보여 줄·초점 줄 날(없으면 고른 날 → 오늘) */
  initialDate?: DateKey;
  /** 열리자마자 날짜 칸으로 초점(키보드로 열었을 때) */
  autoFocus?: boolean;
  /** 모바일: 칸 44 */
  touch?: boolean;
  className?: string;
}

/** DS Calendar — 머리('2026년 12월' + ‹ ›) · 요일 줄 · 날짜 칸(role="grid"). 지난달·다음달 날짜는 비워요 */
export function Calendar({ mode = 'single', value, onSelect, min, max, isDateDisabled, today: todayProp, initialDate, autoFocus, touch, className }: CalendarProps) {
  const today = todayProp ?? todayKey();
  const limits: DateLimits = { min, max, isDateDisabled };
  const range: DateRange = mode === 'range'
    ? ((value as DateRange | null) ?? { from: null, to: null })
    : { from: value as DateKey | null, to: value as DateKey | null };
  const [focus, setFocus] = useState<DateKey>(() => initialDate ?? firstFocus(range.from, today, limits));
  const [hover, setHover] = useState<DateKey | null>(null);
  const gridRef = useRef<HTMLTableElement>(null);
  const wantFocus = useRef(!!autoFocus);
  const titleId = useId();

  useLayoutEffect(() => {
    if (!wantFocus.current) return;
    wantFocus.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focus}"]`)?.focus({ preventScroll: true });
  }, [focus]);

  // 최소·최대 날짜가 있는 달 밖으로는 넘어가지 않아요
  const inReach = (d: DateKey) => (!min || d.slice(0, 7) >= min.slice(0, 7)) && (!max || d.slice(0, 7) <= max.slice(0, 7));
  const prevOff = !!min && monthFirst(focus) <= min;
  const nextOff = !!max && monthLast(focus) >= max;
  const go = (d: DateKey, grabFocus: boolean) => { if (!inReach(d)) return; if (grabFocus) wantFocus.current = true; setFocus(d); };
  const moveMonth = (n: number) => {
    const d = addMonthsKey(focus, n);
    // 끝 달에 닿아 버튼이 꺼지면 초점을 날짜 칸으로 옮겨요(초점이 사라지지 않게)
    const willOff = n < 0 ? !!min && monthFirst(d) <= min : !!max && monthLast(d) >= max;
    go(d, willOff);
  };

  const onKey = (e: ReactKeyboardEvent) => {
    let next: DateKey;
    switch (e.key) {
      case 'ArrowLeft': next = addDaysKey(focus, -1); break;
      case 'ArrowRight': next = addDaysKey(focus, 1); break;
      case 'ArrowUp': next = addDaysKey(focus, -7); break;
      case 'ArrowDown': next = addDaysKey(focus, 7); break;
      case 'Home': next = addDaysKey(focus, -dowOf(focus)); break;
      case 'End': next = addDaysKey(focus, 6 - dowOf(focus)); break;
      case 'PageUp': next = addMonthsKey(focus, e.shiftKey ? -12 : -1); break;
      case 'PageDown': next = addMonthsKey(focus, e.shiftKey ? 12 : 1); break;
      default: return; // Enter · Space는 버튼이 눌러요
    }
    e.preventDefault();
    go(next, true);
  };
  const pick = (d: DateKey) => { if (!isDateAllowed(d, limits)) return; setFocus(d); onSelect(d); };

  // 기간: 시작만 골랐으면 마우스·초점 자리까지 미리 칠해요
  const picking = mode === 'range' && !!range.from && !range.to;
  const end = picking ? hover : range.to;
  const lo = range.from && end ? (range.from < end ? range.from : end) : range.from;
  const hi = range.from && end ? (range.from < end ? end : range.from) : range.from;

  const [y, m] = split(focus);
  const lead = dowOf(monthFirst(focus));
  const cells: Array<DateKey | null> = [...Array<null>(lead).fill(null), ...Array.from({ length: lastDayOf(y, m) }, (_, i) => toKey(y, m, i + 1))];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  return (
    <div className={cx('ds-cal', touch && 'ds-cal--touch', className)}>
      <div className="ds-cal__head">
        <h2 id={titleId} className="ds-cal__title t-body-lg-semibold" aria-live="polite">{`${y}년 ${m}월`}</h2>
        <div className="ds-cal__nav">
          <IconButton icon="chevron-left" label="이전 달" size="s" variant="neutral-weak" disabled={prevOff} onClick={() => moveMonth(-1)} />
          <IconButton icon="chevron-right" label="다음 달" size="s" variant="neutral-weak" disabled={nextOff} onClick={() => moveMonth(1)} />
        </div>
      </div>
      <table ref={gridRef} role="grid" aria-labelledby={titleId} className="ds-cal__grid" onKeyDown={onKey} onMouseLeave={() => setHover(null)}>
        <thead>
          <tr>
            {WEEK.map(w => <th key={w} scope="col" abbr={`${w}요일`} className="ds-cal__dow t-body-xs-medium">{w}</th>)}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, wi) => (
            <tr key={wi}>
              {week.map((d, di) => {
                if (!d) return <td key={`e${di}`} role="gridcell" className="ds-cal__cell" />;
                const ok = isDateAllowed(d, limits);
                const isEnd = !!lo && (d === lo || d === hi);
                const span = mode === 'range' && !!lo && !!hi && lo !== hi;
                const band = span && d > lo! && d < hi! ? 'in' : span && d === lo ? 'start' : span && d === hi ? 'end' : null;
                const chosen = range.from && range.to ? d >= range.from && d <= range.to : d === range.from;
                const isToday = d === today;
                return (
                  <td key={d} role="gridcell" aria-selected={chosen || undefined} className={cx('ds-cal__cell', band && `ds-cal__cell--${band}`)}>
                    <button
                      type="button"
                      data-date={d}
                      tabIndex={d === focus ? 0 : -1}
                      aria-label={spokenDate(d)}
                      aria-current={isToday ? 'date' : undefined}
                      aria-disabled={!ok || undefined}
                      className={cx('ds-cal__day', isToday && 'ds-cal__day--today', isEnd && 'ds-cal__day--selected', !ok && 'ds-cal__day--disabled')}
                      onClick={() => pick(d)}
                      onMouseEnter={() => picking && setHover(d)}
                      onFocus={() => { if (d !== focus) setFocus(d); if (picking) setHover(d); }}
                    >
                      <span className={isToday ? 't-body-md-semibold' : 't-body-md-regular'}>{Number(d.slice(8))}</span>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ───────── 떠 있는 판(포털) ─────────
/** 화면 가장자리·칸과의 틈 = 토큰 spacing-8(tokens.css에서 읽어요) */
const edgeGap = (el: Element) => parseFloat(getComputedStyle(el).getPropertyValue('--spacing-8')) || 0;

function Floating({ anchor, id, label, onDismiss, children }: {
  anchor: HTMLElement; id: string; label: string;
  /** 바깥 누르기 · 바깥으로 초점 · Esc → 닫기(Esc면 refocus) */
  onDismiss: (byEscape: boolean) => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;

  // 자리: 칸 아래(넘치면 위) · 왼쪽 맞춤(넘치면 오른쪽 맞춤) · 화면 안
  useLayoutEffect(() => {
    const place = () => {
      const el = ref.current;
      if (!el) return;
      const r = anchor.getBoundingClientRect();
      const w = el.offsetWidth, h = el.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
      const EDGE = edgeGap(el);
      let left = r.left + w > vw - EDGE ? r.right - w : r.left;
      left = Math.max(EDGE, Math.min(left, vw - EDGE - w));
      let top = r.bottom + EDGE;
      if (top + h > vh - EDGE && r.top - EDGE - h >= EDGE) top = r.top - EDGE - h;
      top = Math.max(EDGE, Math.min(top, vh - EDGE - h));
      setPos(p => (p && p.left === left && p.top === top ? p : { left, top }));
    };
    place();
    const ro = new ResizeObserver(place);
    if (ref.current) ro.observe(ref.current);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { ro.disconnect(); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [anchor]);

  // Esc(가장 위 판만) · 바깥 누르기 · 초점이 칸·판 밖으로 나가면 닫아요
  useEffect(() => {
    const layer: Layer = { onEscape: () => dismiss.current(true) };
    LAYERS.push(layer);
    const outside = (t: EventTarget | null) => t instanceof Node && !ref.current?.contains(t) && !anchor.contains(t);
    const onDown = (e: PointerEvent) => { if (outside(e.target)) dismiss.current(false); };
    const onFocusIn = (e: FocusEvent) => { if (outside(e.target)) dismiss.current(false); };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      const i = LAYERS.indexOf(layer);
      if (i >= 0) LAYERS.splice(i, 1);
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('focusin', onFocusIn);
    };
  }, [anchor]);

  // Tab은 판 안에서만 돌아요(‹ › · 날짜 칸)
  const trap = (e: ReactKeyboardEvent) => {
    if (e.key !== 'Tab' || !ref.current) return;
    const f = Array.from(ref.current.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"])'));
    if (!f.length) return;
    const i = f.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  };

  return createPortal(
    <div
      ref={ref} id={id} role="dialog" aria-label={label} className="ds-dp-pop" onKeyDown={trap}
      // 자리를 재기 전에도 초점을 받을 수 있게 숨기지 않고 투명하게만 둬요
      style={pos ?? { left: 0, top: 0, opacity: 0 }}
    >
      {children}
    </div>,
    document.body,
  );
}

// ───────── Date Picker(Date Field + Calendar) ─────────
interface DatePickerBase extends DateLimits {
  /** 칸 id — 기간은 `${id}-from` · `${id}-to`(Field htmlFor는 `${id}-from`) */
  id: string;
  /** Text Input과 같은 크기: L 56 · M 48 */
  size?: 'm' | 'l';
  disabled?: boolean;
  /** Error — 설명 줄 문구는 DS Field(FieldError)로 */
  invalid?: boolean;
  /** 칸 이름(읽기 이름 · 달력 이름 '{label} 고르기') */
  label?: string;
  placeholder?: string;
  /** 오늘(기본 clock.ts todayKey()) */
  today?: DateKey;
  'aria-describedby'?: string;
  className?: string;
}
export interface DatePickerSingleProps extends DatePickerBase {
  mode?: 'single';
  value: DateKey | null;
  onChange: (value: DateKey) => void;
}
export interface DatePickerRangeProps extends DatePickerBase {
  mode: 'range';
  value: DateRange;
  onChange: (value: DateRange) => void;
}
export type DatePickerProps = DatePickerSingleProps | DatePickerRangeProps;

type Which = 'from' | 'to';
const TEXT_MAX = 10;

/**
 * DS Date Picker — 칸을 누르면(또는 ↓ · 달력 아이콘) 달력이 떠요. 날짜를 직접 쳐도 돼요('2026.12.01').
 * Single은 고르면 바로 닫히고, Range는 시작 → 끝 두 번 고르면 닫혀요(거꾸로 고르면 앞뒤를 바꿔요).
 */
export function DatePicker(props: DatePickerProps) {
  const { id, size = 'l', min, max, isDateDisabled, disabled, invalid, label, placeholder = 'YYYY.MM.DD', today: todayProp, className } = props;
  const isRange = props.mode === 'range';
  const today = todayProp ?? todayKey();
  const value: DateRange = isRange ? props.value : { from: props.value, to: props.value };
  const touch = useBreakpoint() === 'mobile';

  const boxRef = useRef<HTMLDivElement>(null);
  const inputs = { from: useRef<HTMLInputElement>(null), to: useRef<HTMLInputElement>(null) };
  const [open, setOpen] = useState<{ grabFocus: boolean } | null>(null);
  const [draft, setDraft] = useState<DateRange | null>(null);
  const [texts, setTexts] = useState({ from: formatDateKey(value.from), to: formatDateKey(value.to) });
  const popId = useId();

  // 바깥에서 값이 바뀌면 글도 맞춰요(치는 중인 칸은 그대로)
  useEffect(() => {
    setTexts(t => ({
      from: document.activeElement === inputs.from.current ? t.from : formatDateKey(value.from),
      to: document.activeElement === inputs.to.current ? t.to : formatDateKey(value.to),
    }));
  }, [value.from, value.to]); // eslint-disable-line react-hooks/exhaustive-deps

  const commit = (next: DateRange) => {
    if (props.mode === 'range') props.onChange(next);
    else if (next.from) props.onChange(next.from);
  };
  const type = (which: Which, raw: string) => {
    const text = raw.replace(/[^\d.\-/ ]/g, '').slice(0, TEXT_MAX);
    setTexts(t => ({ ...t, [which]: text }));
    const d = parseDateText(text);
    if (d) commit(isRange ? { ...value, [which]: d } : { from: d, to: d });
  };
  // 칸을 떠나면 다 못 친 글은 지금 값으로 돌려요
  const settle = (which: Which) => setTexts(t => ({ ...t, [which]: formatDateKey(value[which]) }));

  const show = (grabFocus: boolean) => { if (disabled) return; setDraft(null); setOpen({ grabFocus }); };
  const hide = (refocus: boolean) => {
    setOpen(null);
    setDraft(null);
    if (refocus) inputs.from.current?.focus({ preventScroll: true });
  };
  const onPick = (d: DateKey) => {
    if (!isRange) { setTexts({ from: formatDateKey(d), to: formatDateKey(d) }); commit({ from: d, to: d }); hide(true); return; }
    const start = draft?.from;
    if (!start) { setDraft({ from: d, to: null }); return; }
    const next = start <= d ? { from: start, to: d } : { from: d, to: start };
    setTexts({ from: formatDateKey(next.from), to: formatDateKey(next.to) });
    commit(next);
    hide(true);
  };

  const onInputKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || (e.altKey && e.key === 'ArrowDown')) { e.preventDefault(); show(true); }
  };
  // 칸의 빈 곳을 누르면 첫 칸에 초점 + 달력
  const onBoxDown = (e: ReactMouseEvent) => {
    if (disabled) return;
    const t = e.target as HTMLElement;
    if (t === e.currentTarget || t.classList.contains('ds-dp__spacer') || t.classList.contains('ds-dp__sep')) {
      e.preventDefault();
      inputs.from.current?.focus();
      if (!open) show(false);
    }
  };

  const field = (which: Which, extra: { 'aria-label'?: string }) => (
    <input
      ref={inputs[which]}
      id={isRange ? `${id}-${which}` : id}
      className="ds-input__control ds-dp__input"
      value={texts[which]}
      placeholder={placeholder}
      inputMode="numeric"
      autoComplete="off"
      spellCheck={false}
      maxLength={TEXT_MAX}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      aria-haspopup="dialog"
      aria-expanded={!!open}
      aria-controls={open ? popId : undefined}
      aria-describedby={props['aria-describedby']}
      onChange={e => type(which, e.target.value)}
      onBlur={() => settle(which)}
      onClick={() => { if (!open) show(false); }}
      onKeyDown={onInputKey}
      {...extra}
    />
  );
  // 기간 칸은 글 폭만큼만(가려진 같은 글로 폭을 재요) — '2026.11.01 ~ 2026.11.30'
  const sized = (which: Which, extra: { 'aria-label'?: string }) => (
    <span className="ds-dp__auto">
      <span className="ds-dp__mirror t-body-md-regular" aria-hidden>{texts[which] || placeholder}</span>
      {field(which, extra)}
    </span>
  );
  const empty = !texts.from && !texts.to;
  const name = label ?? '날짜';

  return (
    <>
      <div
        ref={boxRef}
        className={cx(
          'ds-input', `ds-input--${size}`, 'ds-dp', isRange && 'ds-dp--range',
          invalid && 'ds-input--invalid', open && 'ds-input--focused', disabled && 'ds-input--disabled', className,
        )}
        role={isRange ? 'group' : undefined}
        aria-label={isRange ? name : undefined}
        onMouseDown={onBoxDown}
      >
        {isRange ? (
          <>
            {sized('from', { 'aria-label': `${name} 시작일` })}
            <span className={cx('ds-dp__sep t-body-md-regular', empty && 'ds-dp__sep--empty')} aria-hidden>~</span>
            {sized('to', { 'aria-label': `${name} 종료일` })}
            <span className="ds-dp__spacer" />
          </>
        ) : field('from', {})}
        <button
          type="button"
          className="ds-dp__toggle"
          aria-label={`${name} 달력 ${open ? '닫기' : '열기'}`}
          aria-haspopup="dialog"
          aria-expanded={!!open}
          disabled={disabled}
          onClick={() => (open ? hide(true) : show(true))}
        >
          <Icon name="calendar" size={24} />
        </button>
      </div>
      {open && boxRef.current && (
        <Floating anchor={boxRef.current} id={popId} label={`${name} 고르기`} onDismiss={esc => hide(esc)}>
          <Calendar
            key={`${value.from}|${value.to}`}
            mode={isRange ? 'range' : 'single'}
            value={isRange ? draft ?? value : value.from}
            onSelect={onPick}
            min={min} max={max} isDateDisabled={isDateDisabled}
            today={today}
            autoFocus={open.grabFocus}
            touch={touch}
          />
        </Floating>
      )}
    </>
  );
}
