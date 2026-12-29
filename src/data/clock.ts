// 앱 전체의 '지금'을 정하는 유일한 곳이에요. 화면·데이터 파일에 따로 NOW 상수를 두지 않아요.
//
// 1) 기본: 실제 한국 시간(KST)이에요.
// 2) 테스트 날짜 고정(한 곳에서 관리):
//    - 주소에 ?now=2026-12-01T14:20 을 붙이면 이 탭(sessionStorage 'ormo-now')에서 그 시각으로 고정돼요. ?now=real 이면 풀려요.
//    - 시연 배포는 빌드 환경 변수 NEXT_PUBLIC_ORMO_NOW=2026-12-01T14:20 으로 고정할 수 있어요.
//    - 비교·흐름 도구(tools/visual.mjs · flows.mjs)는 시나리오의 now(없으면 DATA_BASE)를 같은 자리에 넣어요.
// 3) 가짜 데이터는 DATA_BASE 기준으로 적고 at()으로 감싸요. 앱을 연 날짜만큼 날짜를 옮기고 시각은 그대로 둬서,
//    언제 열어도 '오늘 13:10 주문', '어제 로그인'처럼 같은 관계로 보여요. 서버가 붙으면 서버 시각을 그대로 쓰고 at()은 빠져요.
// 4) 날짜 글은 아래 함수로만 만들어요(rel · md · ymdDot …). '오늘', '어제'는 여기서만 판단해요.

export const KST_OFFSET_MIN = 9 * 60;
const DAY = 86_400_000;

/** 가짜 데이터를 적은 기준 시각(Figma 보완 화면의 '지금') */
export const DATA_BASE = '2026-12-01T14:20:00+09:00';

const STORAGE_KEY = 'ormo-now';

function normalize(v: string): string {
  // '2026-12-01' · '2026-12-01T14:20' · 완전한 ISO 모두 받아요(시간대가 없으면 KST)
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return `${v}T09:00:00+09:00`;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(v)) return `${v.length === 16 ? v + ':00' : v}+09:00`;
  return v;
}

function readOverride(): string | null {
  try {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('now');
      if (q === 'real') sessionStorage.removeItem(STORAGE_KEY);
      else if (q && !Number.isNaN(Date.parse(normalize(q)))) sessionStorage.setItem(STORAGE_KEY, normalize(q));
      const s = sessionStorage.getItem(STORAGE_KEY);
      if (s) return s;
    }
  } catch { /* sessionStorage를 못 쓰는 환경이면 건너뛰어요 */ }
  const env = process.env.NEXT_PUBLIC_ORMO_NOW;
  return env ? normalize(env) : null;
}

const OVERRIDE = readOverride();

/** 지금(고정했으면 그 시각, 아니면 실제 시각) */
export const now = (): Date => (OVERRIDE ? new Date(OVERRIDE) : new Date());
/** 테스트 날짜로 고정 중인지 */
export const isFixedClock = () => OVERRIDE !== null;

const kstDay = (t: number) => Math.floor((t + KST_OFFSET_MIN * 60_000) / DAY);
/** 가짜 데이터를 옮길 날 수 = (지금 − DATA_BASE)를 하루 단위로 내림(앱을 여는 순간 한 번 정해요).
 *  달력 날짜 차이가 아니라 시간 차이로 내려서, 14:20 전에 열어도 가짜 기록이 '지금'보다 뒤(미래)가 되지 않아요.
 *  예) 12/03 08:12에 열면 1일만 옮겨요 → DATA_BASE의 '오늘 12:10'은 '어제 12:10'. 테스트 now가 hh:mm까지 DATA_BASE와 같으면 0. */
export const SHIFT_DAYS = Math.floor((now().getTime() - Date.parse(DATA_BASE)) / DAY);
/** 앱을 연 달과 DATA_BASE 달 사이의 달 수(매달 1일 같은 '달에 묶인' 날짜용) */
const SHIFT_MONTHS = (() => { const a = kst(now()), b = kst(DATA_BASE); return (a.y - b.y) * 12 + (a.m - b.m); })();

/** Date → '2026-12-01T14:20:00+09:00' */
export function toKstIso(d: Date): string {
  const t = new Date(d.getTime() + KST_OFFSET_MIN * 60_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}T${p(t.getUTCHours())}:${p(t.getUTCMinutes())}:${p(t.getUTCSeconds())}+09:00`;
}
export const nowIso = () => toKstIso(now());

/** 가짜 데이터 시각(DATA_BASE 기준으로 적은 값)을 '지금' 기준으로 옮겨요 */
export const at = (baseIso: string): string => toKstIso(new Date(Date.parse(normalize(baseIso)) + SHIFT_DAYS * DAY));
/** '매달 1일부터'처럼 달에 묶인 가짜 날짜는 날 수가 아니라 달 수만큼 옮겨요(일·시각은 그대로) */
export function atMonthly(baseIso: string): string {
  const k = kst(normalize(baseIso));
  const [y, m] = addMonths(k.month, SHIFT_MONTHS).split('-');
  const last = new Date(Date.UTC(Number(y), Number(m), 0)).getUTCDate();
  return `${y}-${m}-${String(Math.min(k.d, last)).padStart(2, '0')}T${k.hh}:${k.mm}:00+09:00`;
}
/** 지금부터 n일(음수면 전), 시각은 hh:mm */
export function daysAgo(n: number, hhmm = '09:00'): string {
  const k = kst(now());
  const base = Date.parse(`${k.ymd}T${hhmm}:00+09:00`);
  return toKstIso(new Date(base - n * DAY));
}
export const addDays = (iso: string, n: number) => toKstIso(new Date(Date.parse(iso) + n * DAY));

export interface KstParts { y: number; m: number; d: number; hh: string; mm: string; dow: number; ymd: string; month: string }
/** ISO/Date → 한국 시간 조각 */
export function kst(v: string | Date): KstParts {
  const t = new Date((typeof v === 'string' ? Date.parse(normalize(v)) : v.getTime()) + KST_OFFSET_MIN * 60_000);
  const y = t.getUTCFullYear(), m = t.getUTCMonth() + 1, d = t.getUTCDate();
  const p = (n: number) => String(n).padStart(2, '0');
  return { y, m, d, hh: p(t.getUTCHours()), mm: p(t.getUTCMinutes()), dow: t.getUTCDay(), ymd: `${y}-${p(m)}-${p(d)}`, month: `${y}-${p(m)}` };
}

const dayDiff = (iso: string) => kstDay(now().getTime()) - kstDay(Date.parse(normalize(iso)));
export const isToday = (iso: string) => dayDiff(iso) === 0;
export const isYesterday = (iso: string) => dayDiff(iso) === 1;
/** 오늘의 'YYYY-MM-DD' · 이번 달 'YYYY-MM' */
export const todayKey = () => kst(now()).ymd;
export const monthKey = (iso?: string) => kst(iso ?? now()).month;
/** 'YYYY-MM'에 n달 더하기 */
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const i = y * 12 + (m - 1) + n;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
}

/** '14:20' */
export const hm = (iso: string) => { const k = kst(iso); return `${k.hh}:${k.mm}`; };
/** '12월 1일'(올해가 아니면 '2025년 12월 1일') */
export const md = (iso: string) => { const k = kst(iso); return k.y === kst(now()).y ? `${k.m}월 ${k.d}일` : `${k.y}년 ${k.m}월 ${k.d}일`; };
/** '2026.12.01' */
export const ymdDot = (iso: string) => kst(iso).ymd.replace(/-/g, '.');
/** '1201'(주문번호 앞자리 등) */
export const mmdd = (iso: string) => kst(iso).ymd.slice(5).replace('-', '');
/** '오늘 14:20' · '어제 18:40' · '11월 28일 10:02' */
export const rel = (iso: string) => (isToday(iso) ? `오늘 ${hm(iso)}` : isYesterday(iso) ? `어제 ${hm(iso)}` : `${md(iso)} ${hm(iso)}`);
/** 날짜만: '오늘' · '어제' · '11월 28일' */
export const relDay = (iso: string) => (isToday(iso) ? '오늘' : isYesterday(iso) ? '어제' : md(iso));
/** '2026년 11월' */
export const monthLabel = (month: string) => { const [y, m] = month.split('-').map(Number); return `${y}년 ${m}월`; };
