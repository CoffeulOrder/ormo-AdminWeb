// 6.1 운영 정책 — 화면 시나리오 { key, name, url, steps } (orders.mjs 참고)
// 시안 6.1.1은 미수령 처리를 30 → 20분으로 바꾼 상태예요(명세).
const changed = [{ fill: ['#policy-unclaimedMin', '20'] }];
const save = { click: 'button:has-text("저장하기")', wait: 200 };
export default [
  { key: '1847-282825', name: '6.1.1 운영 정책', url: '/policy', steps: [...changed] },
  { key: '1847-283405', name: '6.1.2 운영 정책 변경 확인', url: '/policy', steps: [...changed, save] },
  { key: '1847-283674', name: '6.1.3 운영 정책 저장 완료', url: '/policy', steps: [...changed, save, { click: '[role="dialog"] >> button:has-text("바꾸기")', wait: 250 }] },
  { key: '1847-283886', name: '6.1.1 운영 정책 · 태블릿', url: '/policy', steps: [...changed] },
  { key: '1847-284403', name: '6.1.1 운영 정책 · 모바일', url: '/policy', steps: [...changed] },
];
