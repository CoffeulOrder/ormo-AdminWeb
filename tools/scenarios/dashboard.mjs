// 1.1 대시보드 — 화면 시나리오 { key, name, url, steps } (orders.mjs 참고)
// 시안의 '지금' = 11월 27일(그래프 축 '10월 29일 ~ 11월 27일') → now로 고정해요(DATA_BASE 12월 1일과 달라요)
const now = '2026-11-27T14:20';
export default [
  { key: '1821-230973', name: '1.1.1 대시보드', url: '/dashboard', now, steps: [] },
  { key: '1821-231512', name: '1.1.1 대시보드 · 태블릿', url: '/dashboard', now, steps: [] },
  { key: '1821-231990', name: '1.1.1 대시보드 · 모바일', url: '/dashboard', now, steps: [] },
];
