// B 구역 흐름(12/03) — 부분 환불 · 정산 반영 · 확정 뒤 조정 · 회원 ↔ 주문 한 원본
// 시계 = DATA_BASE(12월 1일 14:20) → 정산 초안 달 = 11월, 10월 = 확정 · 지급 완료
// 25번 주문 = 범석관 카페 · 느긋한 라떼(mb-1024) · 11월 30일 · 7,000원 / 27번 = 뉴밀레니엄관 · 10월 29일 · 사장님 앱에서 11월 6일 2,300원 부분 환불
const row = n => `[role="row"][aria-label="${n}번 주문"]`;
const dlg = '[role="dialog"]';
const PIN = [{ press: '1' }, { press: '2' }, { press: '3' }, { press: '4', gone: dlg }];
const BS_NOV = '[role="row"][aria-label="범석관 카페 11월 정산"]';
const NM_NOV = '[role="row"][aria-label="뉴밀레니엄관 카페 11월 정산"]';
const NM_ADJ = '[role="row"][aria-label="뉴밀레니엄관 카페 10월 조정"]';
const NM_OCT = '[role="row"][aria-label="뉴밀레니엄관 카페 10월 정산"]';

export default [
  { name: 'B · 환불 창 일부 → 남은 금액보다 크면 오류 · 0원 오류 · 버튼 꺼짐', vp: 'D', start: '/orders/od-0025', steps: [
    { click: 'aside >> button:has-text("환불하기")', see: `${dlg} >> [role="radio"]:has-text("전체 7,000원")`, gone: '#refund-amount' },
    { click: `${dlg} >> [role="radio"]:has-text("일부")`, see: '#refund-amount', text: '일부만 환불하고, 되돌릴 수 없어요.' },
    { see: `${dlg} >> button:has-text("환불하기"):disabled` },
    { fill: ['#refund-amount', '9000'], text: '최대 7,000원까지 환불할 수 있어요', see: `${dlg} >> button:has-text("환불하기"):disabled` },
    { see: '#refund-amount[aria-invalid="true"]' },
    { fill: ['#refund-amount', '0'], text: '1원 이상 입력해 주세요' },
    { fill: ['#refund-amount', '3000'], gone: `${dlg} [role="alert"]`, see: `${dlg} >> button:has-text("3,000원 환불하기"):enabled` },
    { click: `${dlg} >> [role="radio"]:has-text("전체 7,000원")`, gone: '#refund-amount', see: `${dlg} >> button:has-text("7,000원 환불하기"):enabled` },
    { click: `${dlg} >> button:has-text("닫기")`, gone: dlg },
  ] },
  { name: 'B · 11월 주문 부분 환불 → 부분 환불 배지 · 남은 금액 → 정산표 매출·정산 예정액 줄어듦 → 정산서 환불 줄', vp: 'D', start: '/orders/od-0025', steps: [
    { click: 'aside >> button:has-text("환불하기")', see: dlg },
    { click: `${dlg} >> [role="radio"]:has-text("일부")` },
    { fill: ['#refund-amount', '3000'] },
    { click: `${dlg} >> button:has-text("3,000원 환불하기")`, gone: dlg, text: '환불했어요. 고객에게 알림을 보냈어요' },
    { see: 'aside >> text=3,000원을 환불했어요', text: '남은 금액' },
    { see: `aside >> text=부분 환불`, gone: 'aside >> button:has-text("환불하기"):disabled' },
    { see: `${row(25)} >> text=부분 환불` },
    // 정산(초안 11월): 범석관 9,860,000 - 3,000 = 9,857,000 · 수수료 3% 295,710 · 정산 예정액 9,561,290
    { click: 'nav >> text="정산"', url: /\/settlement$/, see: `${dlg} >> text=2차 비밀번호를 입력해 주세요` },
    ...PIN,
    { see: `${BS_NOV} >> text=9,857,000원`, text: '9,561,290원' },
    { click: BS_NOV, see: '[role="dialog"][aria-label="범석관 카페 11월 정산서"]' },
    { see: `${dlg} >> text=-3,000원`, text: '9,857,000원' },
    { see: `${dlg} >> text=-295,710원` },
    { click: `${dlg} >> button:has-text("닫기")`, gone: dlg },
  ] },
  { name: 'B · 부분 환불 뒤 남은 금액 전체 환불 → 환불됨 · 정산 매출 7,000원 줄어듦', vp: 'D', start: '/orders/od-0025', steps: [
    { click: 'aside >> button:has-text("환불하기")', see: dlg },
    { click: `${dlg} >> [role="radio"]:has-text("일부")` },
    { fill: ['#refund-amount', '3000'] },
    { click: `${dlg} >> button:has-text("3,000원 환불하기")`, gone: dlg },
    { click: 'aside >> button:has-text("환불하기")', see: `${dlg} >> [role="radio"]:has-text("전체 4,000원")`, text: '남은 금액을 모두 환불하고, 되돌릴 수 없어요.' },
    { click: `${dlg} >> button:has-text("4,000원 환불하기")`, gone: dlg, text: '환불했어요. 고객에게 알림을 보냈어요' },
    { see: 'aside >> text=7,000원을 환불했어요', gone: 'aside >> button:has-text("환불하기")' },
    { see: `${row(25)} >> text=환불됨`, gone: `${row(25)} >> text=부분 환불` },
    { click: 'nav >> text="정산"', url: /\/settlement$/ },
    ...PIN,
    { see: `${BS_NOV} >> text=9,853,000원` },
  ] },
  { name: 'B · 확정 달(10월) 정산서는 그대로 · 확정 뒤 환불은 11월 초안에 조정 줄', vp: 'D', start: '/settlement', steps: [
    ...PIN,
    // 11월: 맨 아래 조정 줄(10월 요율 3.5% → 수수료 81원 돌려받고 2,219원 빼기)
    { see: `${NM_ADJ} >> text=10월 조정 · 환불 1건`, text: '-2,300원' },
    { see: `${NM_ADJ} >> text=-2,219원` },
    { click: NM_NOV, see: '[role="dialog"][aria-label="뉴밀레니엄관 카페 11월 정산서"]' },
    { see: `${dlg} >> text=10월 조정`, text: '10월 정산을 확정한 뒤 들어온 환불 1건(2,300원)에서 수수료 81원을 돌려받아 2,219원을 빼요.' },
    // 4,120,000 - 123,600 - 2,219 = 3,994,181
    { see: `${dlg} >> text=3,994,181원` },
    { click: `${dlg} >> button:has-text("닫기")`, gone: dlg },
    // 10월: 확정된 금액 그대로(3,560,000 · 3.5% 124,600 · 3,435,400) + 조정 안내
    { click: '[aria-label="이전 달"]', url: /month=2026-10/, see: `${NM_OCT} >> text=3,435,400원`, gone: '[role="row"][aria-label$="조정"]' },
    { click: NM_OCT, see: '[role="dialog"][aria-label="뉴밀레니엄관 카페 10월 정산서"]' },
    { see: `${dlg} >> text=3,560,000원`, text: '확정 뒤 들어온 환불 1건(2,300원)은 11월 정산에서 조정해요.' },
    { see: `${dlg} >> text=3,435,400원`, gone: `${dlg} >> button:has-text("확정하기")` },
  ] },
  { name: 'B · 확정 달 주문(사장님 앱 부분 환불)은 관리자 웹 환불 꺼짐 · 환불 줄은 보임', vp: 'D', start: '/orders/od-0027?from=2026-10-01&to=2026-10-31', steps: [
    { see: 'aside >> text=2,300원을 환불했어요', text: '사장님 앱 · 사유: 한 잔이 덜 나왔어요' },
    { see: 'aside >> button:has-text("환불하기"):disabled', text: '정산이 확정된 달의 주문이라 환불할 수 없어요' },
    { see: `${row(27)} >> text=부분 환불` },
  ] },
  { name: 'B · 회원 상세 주문 이력 → [주문 조회에서 모두 보기] → 같은 주문 → 회원 [보기]로 돌아옴', vp: 'D', start: '/members/mb-1024', steps: [
    { see: 'aside >> button:has-text("카페라떼 외 1건 · 7,000원")', text: '범석관 카페 · 11월 30일 12:48 · 픽업 완료' },
    { click: 'aside >> button:has-text("주문 조회에서 모두 보기")', url: /\/orders\?member=mb-1024&from=2026-11-18&to=2026-12-01$/ },
    { see: row(25), gone: row(32) },
    { see: row(41), text: '느긋한 라떼' },
    { see: row(37) },
    { click: row(25), url: /\/orders\/od-0025\?member=mb-1024/, see: 'aside[aria-label="25번 주문"] >> text=느긋한 라떼' },
    { click: 'aside >> button[aria-label="느긋한 라떼 회원 보기"]', url: /\/members\/mb-1024$/, see: 'aside >> text=주문 이력' },
  ] },
  { name: 'B · 주문 조회 회원 칩 누르면 회원 거르기 풀림', vp: 'D', start: '/orders?member=mb-1024&period=30d', steps: [
    { see: 'button:has-text("느긋한 라떼")', gone: row(32) },
    { click: 'button[aria-label="느긋한 라떼 회원 거르기 풀기"]', url: /\/orders\?period=30d$/, see: row(32) },
  ] },
];
