// E 구역 흐름 — 3.1 주문 조회 v2 · 3.2 정산 · 0.2 2차 비밀번호
// 한 흐름 = { name, vp: 'D'|'T'|'M', start, steps: [{ click|fill|press, url|see|gone|text }] } (tools/flows.mjs 참고)
// 12/03: 시계 = DATA_BASE(12월 1일 14:20). 주문 id는 날짜 없이 od-0025, 주문번호는 날짜에서(25번 = 11월 30일 → 1130-0025)
const row = n => `[role="row"][aria-label="${n}번 주문"]`;

// ── 3.1 주문 조회 v2 ──
const ORDERS = [
  { name: '주문 v2 · 쪽 제목 · 검색 → 줄 → 상세(주문 상태) → X', vp: 'D', start: '/orders', steps: [
    { see: 'h1:has-text("주문 조회")' },
    { fill: ['[aria-label="주문 찾기"]', '1130-0025'], url: /q=1130-0025/, see: row(25), gone: row(32) },
    { click: row(25), url: /\/orders\/od-0025\?q=1130-0025/, see: 'aside >> text=주문 상태' },
    { click: 'aside >> [aria-label="닫기"]', url: /\/orders\?q=1130-0025$/, gone: 'aside[aria-label="25번 주문"]' },
    { click: '[aria-label="지우기"]', url: /\/orders$/, see: row(32) },
  ] },
  { name: '주문 v2 · 상태 칩 → 메뉴 → 미수령만 · 다시 누르면 풀림', vp: 'D', start: '/orders', steps: [
    { click: 'button:has-text("상태")', see: '[role="menu"]' },
    { click: '[role="menuitemradio"]:has-text("미수령")', url: /status=unclaimed/, see: row(24), gone: row(32) },
    { click: 'button[aria-haspopup="menu"]:has-text("미수령")', see: '[role="menu"]' },
    { click: '[role="menuitemradio"]:has-text("미수령")', url: /\/orders$/, see: row(32) },
  ] },
  { name: '주문 v2 · 환불 창 · 기타 고르면 메시지 필수((선택) 빠짐)', vp: 'D', start: '/orders/od-0025', steps: [
    { click: 'aside >> button:has-text("환불하기")', see: '[role="dialog"] >> text=고객에게 보낼 메시지 (선택)' },
    { click: '[role="dialog"] >> text=기타', gone: '[role="dialog"] >> text=고객에게 보낼 메시지 (선택)', see: '[role="dialog"] >> button:has-text("7,000원 환불하기"):disabled' },
    { fill: ['#refund-memo', '주문하신 음료와 달라 환불해 드려요'], see: '[role="dialog"] >> button:has-text("7,000원 환불하기"):enabled' },
    { click: '[role="dialog"] >> button:has-text("닫기")', gone: '[role="dialog"]' },
  ] },
  { name: '주문 v2 · 결과 없음 → 최근 30일에서 찾기 → 칩이 최근 30일', vp: 'D', start: '/orders?q=1124-9999', steps: [
    { see: 'text=주문을 찾지 못했어요', text: '최근 7일 주문에는 없어요.' },
    { click: 'button:has-text("최근 30일에서 찾기")', url: /period=30d/, see: 'button[aria-haspopup="menu"]:has-text("최근 30일")' },
  ] },
  { name: '주문 v2 · 정산 확정 달 주문은 환불 꺼짐 + 안내', vp: 'D', start: '/orders/od-0012?from=2026-10-01&to=2026-10-31&q=1030-0012', steps: [
    { see: 'button[aria-haspopup="menu"]:has-text("10월 1일 ~ 31일")', text: '정산이 확정된 달의 주문이라 환불할 수 없어요' },
    { see: 'aside >> button:has-text("환불하기"):disabled' },
  ] },
  { name: '주문 v2 · 태블릿 · 줄 → 덮는 상세 → X', vp: 'T', start: '/orders', steps: [
    { click: row(25), url: /\/orders\/od-0025/, see: 'aside[aria-label="25번 주문"]' },
    { click: 'aside >> [aria-label="닫기"]', url: /\/orders$/, gone: 'aside[aria-label="25번 주문"]' },
  ] },
  { name: '주문 v2 · 모바일 · 줄 → 상세 → 환불 → 완료 스낵바', vp: 'M', start: '/orders', steps: [
    { click: 'button:has-text("25번 · 범석관 카페")', url: /\/orders\/od-0025/, see: 'text=주문 상태' },
    { click: '.m-cta button:has-text("환불하기")', see: '[role="dialog"]' },
    { click: '[role="dialog"] >> button:has-text("7,000원 환불하기")', gone: '[role="dialog"]', text: '환불했어요. 고객에게 알림을 보냈어요' },
    { gone: '.m-cta button:has-text("환불하기")', see: 'text=7,000원을 환불했어요' },
  ] },
  { name: '주문 v2 · 모바일 · 정산 확정 달 주문은 환불 꺼짐 + 안내(시안 없음)', vp: 'M', start: '/orders/od-0012', steps: [
    { see: '.m-cta button:has-text("환불하기"):disabled', text: '정산이 확정된 달의 주문이라 환불할 수 없어요' },
  ] },
  { name: '주문 v2 · 주문번호 [복사] → 스낵바(시안 없음)', vp: 'D', start: '/orders/od-0025', steps: [
    { click: 'aside >> button:has-text("복사")', text: '주문번호를 복사했어요' },
  ] },
];

// ── 3.2 정산 · 0.2 2차 비밀번호 ──
const PIN = [{ press: '1' }, { press: '2' }, { press: '3' }, { press: '4', gone: '[role="dialog"]' }];
const WRONG = [{ press: '0' }, { press: '0' }, { press: '0' }, { press: '0' }];
const S_ROW = '[role="row"][aria-label="범석관 카페 11월 정산"]';
const SETTLEMENT = [
  { name: '정산 · 사이드 [정산] → 2차 비밀번호(숫자 안 그림) → 맞음 → 정산표', vp: 'D', start: '/dashboard', steps: [
    { click: 'nav >> text="정산"', url: /\/settlement$/, see: '[role="dialog"] >> text=2차 비밀번호를 입력해 주세요', gone: S_ROW },
    { press: '1' }, { press: '2' },
    { press: 'Backspace' }, { press: '2' }, { press: '3' },
    { press: '4', gone: '[role="dialog"]', see: S_ROW, text: '11월 정산은 아직 초안이에요.' },
  ] },
  { name: '0.2 · 틀림 (1/5) → 5번 사용 제한(숫자 키 꺼짐) → 닫기 → 대시보드 · 다시 와도 잠김', vp: 'D', start: '/settlement', steps: [
    ...WRONG.slice(0, 3), { press: '0', text: '비밀번호가 맞지 않아요 (1/5)' },
    ...WRONG, ...WRONG, ...WRONG.slice(0, 3), { press: '0', text: '비밀번호가 맞지 않아요 (4/5)' },
    ...WRONG.slice(0, 3), { press: '0', text: '5번 잘못 입력해 사용이 제한됐어요', see: '[role="dialog"] button:has-text("1"):disabled' },
    { press: '1', see: '[role="dialog"] [aria-label="4자리 중 0자리 입력"]' },
    { click: '[role="dialog"] button:has-text("닫기")', url: /\/dashboard$/ },
    { click: 'nav >> text="정산"', url: /\/settlement$/, text: '최고 관리자에게 잠금 해제를 요청해 주세요' },
  ] },
  { name: '0.2 · Esc · 바깥 누르면 대시보드로', vp: 'D', start: '/settlement', steps: [
    { press: 'Escape', url: /\/dashboard$/ },
  ] },
  { name: '정산 · 줄 → 정산서 → 확정하기 → 닫기(정산서로) → 확정하기 → 확정 · 스낵바', vp: 'D', start: '/settlement', steps: [
    ...PIN,
    { click: S_ROW, see: '[role="dialog"][aria-label="범석관 카페 11월 정산서"]', text: '김지현 · 123-45-***** · 11월 1일 ~ 30일' },
    { click: '[role="dialog"] >> button:has-text("확정하기")', see: '[role="dialog"] >> text=범석관 카페 11월 정산을 확정할까요?' },
    { click: '[role="dialog"] >> button:has-text("닫기")', see: '[role="dialog"][aria-label="범석관 카페 11월 정산서"]' },
    { click: '[role="dialog"] >> button:has-text("확정하기")', see: '[role="dialog"] >> text=확정하지 않아도 12월 5일에 자동으로 확정돼요.' },
    { click: '[role="dialog"] >> button:has-text("확정하기")', gone: '[role="dialog"]', text: '범석관 카페 11월 정산을 확정했어요' },
    { see: `${S_ROW} >> text=확정` },
    { click: S_ROW, see: '[role="dialog"][aria-label="범석관 카페 11월 정산서"]', gone: '[role="dialog"] >> button:has-text("확정하기")' },
  ] },
  { name: '정산 · 정산서 PDF 받기 → 스낵바 · CSV 내보내기 → 스낵바', vp: 'D', start: '/settlement', steps: [
    ...PIN,
    { click: S_ROW, see: '[role="dialog"]' },
    { click: '[role="dialog"] >> button:has-text("PDF 받기")', gone: '[role="dialog"]', text: '범석관 카페 11월 정산서를 내려받았어요' },
    { click: 'button:has-text("CSV 내보내기")', text: '11월 정산 CSV를 내보냈어요' },
  ] },
  { name: '정산 · [달력] ↔ [정산표] · 날짜 → 그날 주문 조회', vp: 'D', start: '/settlement', steps: [
    ...PIN,
    { click: '[role="radio"]:has-text("달력")', url: /\/settlement\/calendar$/, see: '[aria-label^="11월 30일"]', gone: '[aria-current="date"]' },
    { click: '[role="radio"]:has-text("정산표")', url: /\/settlement$/, see: S_ROW },
    { click: '[role="radio"]:has-text("달력")', url: /\/settlement\/calendar$/ },
    { click: '[aria-label^="11월 30일"]', url: /\/orders\?from=2026-11-30&to=2026-11-30$/, see: row(25), gone: row(32) },
    { see: 'button[aria-haspopup="menu"] >> text="11월 30일"' },
  ] },
  { name: '정산 · 월 ‹ › → 10월 지급 완료 · 12월 아직 없음(CSV 꺼짐)', vp: 'D', start: '/settlement', steps: [
    ...PIN,
    { click: '[aria-label="이전 달"]', url: /month=2026-10/, text: '2026년 10월', see: '[role="row"][aria-label="범석관 카페 10월 정산"] >> text=지급 완료' },
    { see: '[aria-label="이전 달"]:disabled', gone: 'text=10월 정산은 아직 초안이에요.' },
    { click: '[aria-label="다음 달"]', url: /\/settlement$/, text: '2026년 11월' },
    { click: '[aria-label="다음 달"]', url: /month=2026-12/, text: '12월 정산은 아직 없어요', see: 'button:has-text("CSV 내보내기"):disabled' },
  ] },
  { name: '정산 · 검색 → 한 곳만 · 결과 없음', vp: 'D', start: '/settlement', steps: [
    ...PIN,
    { fill: ['[aria-label="사장님·매장 찾기"]', '박서준'], url: /q=/, see: '[role="row"][aria-label="뉴밀레니엄관 카페 11월 정산"]', gone: S_ROW },
    { fill: ['[aria-label="사장님·매장 찾기"]', '없는 매장'], text: '찾는 사장님·매장이 없어요', see: 'button:has-text("CSV 내보내기"):disabled' },
  ] },
  { name: '정산 · 태블릿 정산표(수수료율 열 없음 · 검색 없음)', vp: 'T', start: '/settlement', steps: [
    ...PIN,
    { see: S_ROW, gone: '[role="columnheader"]:has-text("수수료율")' },
    { see: 'button:has-text("CSV 내보내기")', gone: '[aria-label="사장님·매장 찾기"]' },
  ] },
  { name: '정산 · 모바일 줄 → 정산서(확정하기 없음) → 닫기 · 달력 주소도 표로', vp: 'M', start: '/settlement/calendar', steps: [
    ...PIN,
    { see: 'button:has-text("김지현 · 범석관 카페")', gone: '[role="radio"]:has-text("달력")' },
    { click: 'button:has-text("김지현 · 범석관 카페")', see: '[role="dialog"] >> text=11월 1일 ~ 30일', gone: '[role="dialog"] >> button:has-text("확정하기")' },
    { click: '[role="dialog"] >> button:has-text("닫기")', gone: '[role="dialog"]' },
  ] },
];

export default [...ORDERS, ...SETTLEMENT];
