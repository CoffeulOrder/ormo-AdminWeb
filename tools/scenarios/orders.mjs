// 3. 주문 — Figma 프레임 키(figma-export/manifest.json) = 화면 하나
// 12/03: 주문 데이터는 DATA_BASE(12월 1일) 기준이에요. Figma 3.1 v2는 11월 24일 화면이라 now를 그날로 넣어요(3.1.5만 12월 1일 — 10월 확정 달 주문).
const NOV24 = '2026-11-24T14:20:00+09:00';
const row = n => `[role="row"][aria-label="${n}번 주문"]`;
export default [
  // 3. 주문
  { now: NOV24, key: '1607-39260', name: '3.1.1 주문 조회', url: '/orders' },
  { now: NOV24, key: '1607-39556', name: '3.1.2 주문 상세', url: '/orders', steps: [{ click: row(25), wait: 400 }] },
  { now: NOV24, key: '1607-39873', name: '3.1.3 환불하기', url: '/orders/od-0025', steps: [{ click: 'button:has-text("환불하기")', wait: 400 }] },
  { now: NOV24, key: '1607-40254', name: '3.1.4 환불 완료', url: '/orders/od-0025', steps: [{ click: 'button:has-text("환불하기")', wait: 300 }, { click: '[role="dialog"] button:has-text("7,000원 환불하기")', wait: 500 }] },
  { key: '1607-40580', name: '3.1.5 환불할 수 없음', url: '/orders/od-0012?from=2026-10-01&to=2026-10-31&q=1030-0012' },
  { now: NOV24, key: '1607-40782', name: '3.1.6 결과 없음', url: '/orders?q=1124-9999' },
  { now: NOV24, key: '1607-40960', name: '3.1.1 주문 조회 · 태블릿', url: '/orders' },
  { now: NOV24, key: '1607-41212', name: '3.1.2 주문 상세 · 태블릿', url: '/orders', steps: [{ click: row(25), wait: 400 }] },
  { now: NOV24, key: '1607-41558', name: '3.1.1 주문 조회 · 모바일', url: '/orders' },
  { now: NOV24, key: '1607-41673', name: '3.1.2 주문 상세 · 모바일', url: '/orders', steps: [{ click: 'button:has-text("25번 · 범석관 카페")', wait: 400 }] },
  { now: NOV24, key: '1607-41778', name: '3.1.3 환불하기 · 모바일', url: '/orders/od-0025', steps: [{ click: '.m-cta button:has-text("환불하기")', wait: 400 }] },
  { now: NOV24, key: '1607-41947', name: '3.1.7 메뉴 열림 · 모바일', url: '/orders', steps: [{ click: '[aria-label="메뉴 열기"]', wait: 400 }] },
];
