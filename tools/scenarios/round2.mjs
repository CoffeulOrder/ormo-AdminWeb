// 12/03 2차 — 코드에서 먼저 만든 상태를 Figma에 새로 그린 화면(1951:…)
// 시안은 3.1 = 11월 24일, 1.1 = 11월 27일 기준이에요(기존 시나리오와 같아요).
const NOV24 = '2026-11-24T14:20:00+09:00';
const NOV27 = '2026-11-27T14:20';
const OPS = '{"id":"minjae.ops","role":"ops"}';
const dlg = '[role="dialog"]';
const PIN = [{ press: '1' }, { press: '2' }, { press: '3' }, { press: '4', wait: 400 }];
const refundPart = n => [
  { click: 'button:has-text("환불하기")', wait: 300 },
  { click: `${dlg} >> [role="radio"]:has-text("일부")`, wait: 200 },
  { fill: ['#refund-amount', n] },
];
const mRefundPart = n => [
  { click: '.m-cta button:has-text("환불하기")', wait: 300 },
  { click: `${dlg} >> [role="radio"]:has-text("일부")`, wait: 200 },
  { fill: ['#refund-amount', n] },
];
const addOps = (name, id) => [
  { click: 'button:has-text("관리자 추가")', wait: 300 }, { fill: ['#admin-name', name] }, { fill: ['#admin-id', id] },
  { click: `${dlg} button:has-text("추가하기")`, wait: 300 }, { click: `${dlg} button:has-text("확인했어요")`, wait: 300 },
];
export default [
  // 3.1 부분 환불 — 시안 3.1.10은 사장님 앱 환불(1,000원)도 한 줄 더 있어요(관리자 웹에서 만들 수 없어 그 줄은 달라요)
  { now: NOV24, key: '1951-28833', name: '3.1.8 부분 환불하기', url: '/orders/od-0025', steps: [...refundPart('3000'), { focus: '#refund-amount' }], blur: false },
  { now: NOV24, key: '1951-29002', name: '3.1.9 부분 환불 금액 오류', url: '/orders/od-0025', steps: refundPart('9000') },
  { now: NOV24, key: '1951-28685', name: '3.1.10 부분 환불 뒤 주문 상세', url: '/orders/od-0025', steps: [...refundPart('3000'), { click: `${dlg} button:has-text("3,000원 환불하기")`, wait: 3600 }] },
  { now: NOV24, key: '1951-29171', name: '3.1.8 부분 환불하기 · 모바일', url: '/orders/od-0025', steps: [...mRefundPart('3000'), { focus: '#refund-amount' }], blur: false },
  { now: NOV24, key: '1951-29257', name: '3.1.9 부분 환불 금액 오류 · 모바일', url: '/orders/od-0025', steps: mRefundPart('9000') },
  // 3.2 정산 — 조정 줄이 있는 11월 정산서 · 운영 담당이 주소로 들어옴
  { key: '1951-27525', name: '3.2.10 정산서 · 조정', url: '/settlement', steps: [...PIN, { click: '[role="row"][aria-label="뉴밀레니엄관 카페 11월 정산"]', wait: 400 }] },
  { key: '1951-27651', name: '3.2.9 정산 · 권한 없음', url: '/settlement', session: OPS },
  // 권한
  { key: '1951-27904', name: '1.1.2 대시보드 · 운영 담당', url: '/dashboard', now: NOV27, session: OPS },
  { key: '1951-28161', name: '0.1.4 로그인 · 비활성 계정', url: '/login', session: null, steps: [{ fill: ['#login-id', 'yujin.ops'] }, { fill: ['#login-pw', 'ormo-demo'] }, { click: 'form button[type="submit"]', wait: 400 }] },
  { key: '1951-28331', name: '4.2.13 다시 사용하기 · 최대 인원', url: '/admins', steps: [
    ...addOps('윤서아', 'seoa.ops'), ...addOps('강도윤', 'doyun.ops'), ...addOps('이하나', 'hana.ops'),
    { click: '[role="row"][aria-label="서유진"]', wait: 400 },
  ] },
  { key: '1951-28425', name: '4.2.14 관리자 · 권한 없음', url: '/admins', session: OPS },
];
