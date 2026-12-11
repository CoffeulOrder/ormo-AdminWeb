// A 구역 흐름 — 0.1 로그인 · 1.1 대시보드 · 6.1 운영 정책 (Figma rx + 명세 카드 동작)
const alert = n => `[aria-label="확인이 필요해요"] >> button:has-text("${n}")`;
const save = 'button:has-text("저장하기")';
const dlg = '[role="dialog"][aria-label="운영 정책 변경 확인"]';

export default [
  // 0.1 로그인 → 1.1.1 대시보드(12/03 연결 변경)
  { name: 'A 로그인 · 모바일 → 대시보드', vp: 'M', start: '/login', steps: [
    { fill: ['#login-id', 'gaeul.admin'] },
    { fill: ['#login-pw', 'ormo-demo'] },
    { click: 'button:has-text("로그인")', url: /\/dashboard$/, text: '확인이 필요해요' },
  ] },
  { name: 'A 로그인 · 5번 틀리면 잠금 → 버튼 꺼짐', vp: 'D', start: '/login', steps: [
    { fill: ['#login-id', 'gaeul.admin'] },
    { fill: ['#login-pw', 'wrong'] },
    { click: 'button:has-text("로그인")' }, { click: 'button:has-text("로그인")' }, { click: 'button:has-text("로그인")' }, { click: 'button:has-text("로그인")' },
    { click: 'button:has-text("로그인")', text: '비밀번호를 5번 잘못 입력했어요', see: 'button:has-text("후 다시 시도해 주세요"):disabled' },
  ] },

  // 1.1.1 주의 목록 줄 → 해당 화면(Figma rx: 2.3.2 · 3.1.1 · 3.2.1 · 2.2.12)
  { name: 'A 대시보드 · 주의 목록 → 매장 상세(영업 중단)', vp: 'D', start: '/dashboard', steps: [
    { click: alert('뉴밀레니엄관 카페'), url: /\/stores\/s-nm$/ },
  ] },
  { name: 'A 대시보드 · 주의 목록 → 주문 조회(취소 필터)', vp: 'D', start: '/dashboard', steps: [
    { click: alert('학생식당 카페'), url: /\/orders\?store=s-hs&status=customer-cancel$/ },
  ] },
  { name: 'A 대시보드 · 주의 목록 → 정산(10월)', vp: 'D', start: '/dashboard', steps: [
    { click: alert('10월 정산 2건'), url: /\/settlement\?month=2026-10$/ },
  ] },
  { name: 'A 대시보드 · 주의 목록 → 사장님 상세(PG 오류)', vp: 'D', start: '/dashboard', steps: [
    { click: alert('박서준 사장님'), url: /\/owners\/o-psj$/ },
  ] },
  { name: 'A 대시보드 · 모바일 주의 목록 → 사장님 상세', vp: 'M', start: '/dashboard', steps: [
    { click: alert('박서준 사장님'), url: /\/owners\/o-psj$/ },
  ] },
  // 명세: [결제액|주문 수] · [일별|누적] 전환
  { name: 'A 대시보드 · 그래프 전환(주문 수 · 누적)', vp: 'D', start: '/dashboard', steps: [
    { click: '[role="radio"]:has-text("주문 수")', see: 'section[aria-label="주문 수"] >> text=214건' },
    { click: '[role="radio"]:has-text("결제액")', see: 'section[aria-label="결제액"] >> p:has-text("812,500원")' },
    { click: '[role="radio"]:has-text("누적")', see: 'section[aria-label="회원 가입"] >> text=286명' },
    { click: '[role="radio"]:has-text("일별")', see: 'section[aria-label="회원 가입"] >> p:has-text("12명")' },
  ] },
  // 명세: 숫자는 학교 칩으로 거른 범위 기준
  { name: 'A 대시보드 · 학교 칩 → 의정부(빈 주의 목록) → 다시 전체', vp: 'D', start: '/dashboard', steps: [
    { click: 'main button[aria-haspopup="menu"]', see: '[role="menu"]' },
    { click: '[role="menuitemradio"]:has-text("을지대 의정부")', url: /campus=c-uj/, text: '지금은 확인할 일이 없어요' },
    { see: '[role="listitem"]:has-text("주문 수") >> text=0건' },
    { click: 'main button[aria-haspopup="menu"]', see: '[role="menu"]' },
    { click: '[role="menuitemradio"]:has-text("을지대 의정부")', url: /\/dashboard$/, see: '[role="listitem"]:has-text("주문 수") >> text=214건' },
  ] },
  { name: 'A 대시보드 · 내비 → 정책 → 대시보드', vp: 'D', start: '/dashboard', steps: [
    { click: 'nav >> text=정책', url: /\/policy$/ },
    { click: 'nav >> text=대시보드', url: /\/dashboard$/ },
  ] },

  // 6.1.1 → 6.1.2 → 6.1.3
  { name: 'A 정책 · 바꾸기 전 꺼짐 → 미수령 20분 → 확인 창 닫기/Esc → 바꾸기 → Snackbar', vp: 'D', start: '/policy', steps: [
    { see: `${save}:disabled` },
    { fill: ['#policy-unclaimedMin', '20'], see: `${save}:enabled` },
    { click: save, see: dlg, text: '30분 → 20분' },
    { click: `${dlg} >> button:has-text("닫기")`, gone: dlg },
    { click: save, see: dlg },
    { press: 'Escape', gone: dlg },
    { click: save, see: dlg },
    { click: `${dlg} >> button:has-text("바꾸기")`, gone: dlg, text: '운영 정책을 바꿨어요' },
    { see: `${save}:disabled` },
  ] },
  { name: 'A 정책 · 빈 칸 · 0 · 잘못된 채널 주소 → 오류 + 저장 꺼짐', vp: 'D', start: '/policy', steps: [
    { fill: ['#policy-autoCancelMin', ''], text: '시간을 입력해 주세요', see: `${save}:disabled` },
    { fill: ['#policy-autoCancelMin', '0'], text: '1분 이상으로 입력해 주세요' },
    { fill: ['#policy-autoCancelMin', '5'], gone: 'text=1분 이상으로 입력해 주세요' },
    { fill: ['#policy-kakaoUrl', 'kakao.com/abc'], text: 'https://pf.kakao.com/_ 로 시작하는 채널 주소를 입력해 주세요', see: `${save}:disabled` },
    { fill: ['#policy-kakaoUrl', 'https://pf.kakao.com/_ormo'], see: `${save}:enabled` },
    { click: save, see: dlg, text: '없음 → https://pf.kakao.com/_ormo' },
  ] },
  { name: 'A 정책 · 태블릿 저장 → 창 → 바꾸기', vp: 'T', start: '/policy', steps: [
    { fill: ['#policy-refundDays', '5'] },
    { click: save, see: dlg, text: '7일 → 5일' },
    { click: `${dlg} >> button:has-text("바꾸기")`, gone: dlg, text: '운영 정책을 바꿨어요' },
  ] },
  { name: 'A 정책 · 모바일 아래 [저장하기] → 창 → 바꾸기', vp: 'M', start: '/policy', steps: [
    { see: `${save}:disabled` },
    { fill: ['#policy-unclaimedMin', '20'] },
    { click: save, see: dlg, text: '30분 → 20분' },
    { click: `${dlg} >> button:has-text("바꾸기")`, gone: dlg, text: '운영 정책을 바꿨어요' },
  ] },
];
