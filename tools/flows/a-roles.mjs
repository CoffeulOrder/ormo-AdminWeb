// A 권한 흐름(12/03 결정) — 역할별 화면 · 주소 막기 · 운영 담당 5명(사용 중만) · 정책 [저장하기] 켜짐/꺼짐
// 사용: node tools/flows.mjs 권한
// 세션: 흐름의 session(없으면 최고 관리자 gaeul.admin)을 tools/flows.mjs가 미리 넣어요. null = 로그인 전에서 시작.
// 시험용 계정 · 데모 비밀번호는 docs/AUTH.md
const OPS = '{"id":"minjae.ops","role":"ops"}';
const PW = 'ormo-demo';
const login = (id, url = /\/dashboard$/) => [
  { fill: ['#login-id', id] },
  { fill: ['#login-pw', PW] },
  { click: 'form button[type="submit"]', url },
];
const nav = t => `nav[aria-label="관리자 메뉴"] >> text="${t}"`;
const alert = n => `[aria-label="확인이 필요해요"] >> button:has-text("${n}")`;
const row = n => `[role="row"][aria-label="${n}"]`;
const aside = t => `aside >> button:has-text("${t}")`;
const dlg = t => `[role="dialog"] >> button:has-text("${t}")`;
const addOps = (name, id) => [
  { click: 'button:has-text("관리자 추가")', see: '[role="dialog"][aria-label="운영 담당 추가"]' },
  { fill: ['#admin-name', name] },
  { fill: ['#admin-id', id] },
  { click: dlg('추가하기'), see: '[role="dialog"]', text: `${name} 님 계정을 만들었어요` },
  { click: dlg('확인했어요'), gone: '[role="dialog"]' },
];
const save = 'button:has-text("저장하기")';

export default [
  // ───────── 역할별 내비 ─────────
  { name: '권한 · 운영 담당 로그인 → 내비에 정산·관리자 없음 · 대시보드 정산 줄 없음 → 로그아웃 → 최고 관리자 → 정산 보임', vp: 'D', session: null, start: '/login', steps: [
    ...login('minjae.ops'),
    { see: nav('주문 조회'), gone: nav('정산') },
    { gone: nav('관리자'), see: nav('정책') },
    { see: 'nav >> text=오민재', text: '운영 담당' },
    { see: alert('박서준 사장님'), gone: alert('10월 정산') },
    { click: '[aria-label="로그아웃"]', url: /\/login$/ },
    ...login('gaeul.admin'),
    { see: nav('정산'), text: '최고 관리자' },
    { see: nav('관리자'), gone: 'nav >> text=오민재' },
    { see: alert('10월 정산 2건') },
    { click: nav('정산'), url: /\/settlement$/, text: '2차 비밀번호를 입력해 주세요' },
  ] },
  { name: '권한 · 운영 담당 태블릿 내비(아이콘만)에도 정산·관리자 없음', vp: 'T', session: OPS, start: '/dashboard', steps: [
    { see: 'nav >> [aria-label="주문 조회"]', gone: 'nav >> [aria-label="정산"]' },
    { gone: 'nav >> [aria-label="관리자"]', see: 'nav >> [aria-label="정책"]' },
  ] },

  // ───────── 주소로 직접 들어오기 ─────────
  { name: '권한 · 운영 담당이 /settlement 주소로 → 막힘(2차 비밀번호 창도 안 뜸) → 대시보드로 가기', vp: 'D', session: OPS, start: '/settlement?month=2026-10', steps: [
    { text: '정산은 최고 관리자만 볼 수 있어요', gone: '[role="dialog"]' },
    { gone: '[role="row"]', see: 'button:has-text("대시보드로 가기")' },
    { click: 'button:has-text("대시보드로 가기")', url: /\/dashboard$/ },
  ] },
  { name: '권한 · 운영 담당 모바일 /settlement/calendar 주소 → 막힘 · ☰ 내비에도 정산 없음', vp: 'M', session: OPS, start: '/settlement/calendar', steps: [
    { text: '정산은 최고 관리자만 볼 수 있어요', gone: '[role="dialog"]' },
    { click: '[aria-label="메뉴 열기"]', see: nav('주문 조회'), gone: nav('정산') },
  ] },
  { name: '권한 · 운영 담당이 /admins/jiwoo.ops 주소로 → 막힘(상세 안 그림)', vp: 'D', session: OPS, start: '/admins/jiwoo.ops', steps: [
    { text: '관리자 메뉴는 최고 관리자만 쓸 수 있어요', gone: 'aside' },
  ] },
  { name: '권한 · 로그인 전 /settlement → 로그인 화면 → 최고 관리자 로그인 → 정산으로 돌아옴', vp: 'D', session: null, start: '/settlement', steps: [
    { url: /\/login$/, see: '#login-id' },
    ...login('gaeul.admin', /\/settlement$/),
    { text: '2차 비밀번호를 입력해 주세요' },
  ] },
  { name: '권한 · 로그인 전 /settlement → 운영 담당 로그인 → 정산 대신 대시보드', vp: 'D', session: null, start: '/settlement', steps: [
    { url: /\/login$/ },
    ...login('minjae.ops', /\/dashboard$/),
    { gone: nav('정산') },
  ] },
  { name: '권한 · 비활성 계정(yujin.ops)은 로그인 못 함', vp: 'D', session: null, start: '/login', steps: [
    { fill: ['#login-id', 'yujin.ops'] },
    { fill: ['#login-pw', PW] },
    { click: 'form button[type="submit"]', url: /\/login$/, text: '비활성화된 계정이에요. 최고 관리자에게 문의해 주세요' },
    { fill: ['#login-id', 'jiwoo.ops'], gone: 'text=비활성화된 계정이에요' },
    { click: 'form button[type="submit"]', url: /\/dashboard$/ },
  ] },

  // ───────── 운영 담당 최대 5명 = 사용 중 계정만 ─────────
  { name: '관리자 · 사용 중 5명이면 [다시 사용하기] 꺼짐 + 안내 → 한 명 비활성화하면 켜짐', vp: 'D', start: '/admins', steps: [
    { click: 'button:has-text("관리자 추가")', text: '사용 중 2명, 최대 5명이에요.' }, // 서유진(비활성)은 세지 않아요
    { click: dlg('닫기'), gone: '[role="dialog"]' },
    ...addOps('윤서아', 'seoa.ops'),
    ...addOps('강도윤', 'doyun.ops'),
    { click: 'button:has-text("관리자 추가")', text: '사용 중 4명, 최대 5명이에요.' },
    { click: dlg('닫기'), gone: '[role="dialog"]' },
    ...addOps('이하나', 'hana.ops'),
    { see: 'button:has-text("관리자 추가"):disabled', text: '사용 중인 운영 담당은 최대 5명이에요.' },
    { click: row('서유진'), url: /\/admins\/yujin\.ops$/, see: `${aside('다시 사용하기')}:disabled` },
    { text: '사용 중인 운영 담당이 5명이에요. 다시 사용하려면 쓰지 않는 계정을 먼저 비활성화해 주세요.' },
    { click: row('한지우'), url: /\/admins\/jiwoo\.ops$/ },
    { click: aside('계정 비활성화'), see: '[role="dialog"]' },
    { click: dlg('비활성화하기'), gone: '[role="dialog"]', text: '계정을 비활성화했어요' },
    { see: 'button:has-text("관리자 추가"):enabled' },
    { click: row('서유진'), url: /\/admins\/yujin\.ops$/, see: `${aside('다시 사용하기')}:enabled`, gone: 'text=사용 중인 운영 담당이 5명이에요' },
    { click: aside('다시 사용하기'), text: '계정을 다시 사용할 수 있어요' },
    { see: 'button:has-text("관리자 추가"):disabled', text: '사용 중인 운영 담당은 최대 5명이에요.' },
  ] },
  { name: '관리자 · 모바일 사용 중 5명이면 상세 [다시 사용하기] 꺼짐', vp: 'M', start: '/admins', steps: [
    { click: '[aria-label="관리자 추가"]', see: '[role="dialog"]' },
    { fill: ['#admin-name', '윤서아'] }, { fill: ['#admin-id', 'seoa.ops'] },
    { click: dlg('추가하기') }, { click: dlg('확인했어요'), gone: '[role="dialog"]' },
    { click: '[aria-label="관리자 추가"]', see: '[role="dialog"]' },
    { fill: ['#admin-name', '강도윤'] }, { fill: ['#admin-id', 'doyun.ops'] },
    { click: dlg('추가하기') }, { click: dlg('확인했어요'), gone: '[role="dialog"]' },
    { click: '[aria-label="관리자 추가"]', see: '[role="dialog"]' },
    { fill: ['#admin-name', '이하나'] }, { fill: ['#admin-id', 'hana.ops'] },
    { click: dlg('추가하기') }, { click: dlg('확인했어요'), gone: '[role="dialog"]' },
    { see: '[aria-label="관리자 추가"]:disabled' },
    { click: 'button:has-text("서유진")', url: /\/admins\/yujin\.ops$/, see: '.m-cta >> button:has-text("다시 사용하기"):disabled' },
    { text: '사용 중인 운영 담당이 5명이에요.' },
  ] },

  // ───────── 운영 정책 [저장하기] — PC · 태블릿 · 모바일 같게(Brand Solid · 바뀐 값 없거나 오류면 Disabled) ─────────
  { name: '정책 · PC [저장하기] 꺼짐 → 바꾸면 켜짐 → 되돌리면 꺼짐 · 같은 값(030) 꺼짐 · 빈 칸 오류 꺼짐', vp: 'D', start: '/policy', steps: [
    { see: `${save}:disabled` },
    { fill: ['#policy-unclaimedMin', '20'], see: `button.ds-btn--brand-solid:has-text("저장하기"):enabled` },
    { fill: ['#policy-unclaimedMin', '30'], see: `${save}:disabled` },
    { fill: ['#policy-unclaimedMin', '030'], see: `${save}:disabled` },
    { fill: ['#policy-unclaimedMin', ''], see: `${save}:disabled`, text: '시간을 입력해 주세요' },
    { fill: ['#policy-unclaimedMin', '20'], see: `${save}:enabled` },
  ] },
  { name: '정책 · 모바일 [저장하기]도 Brand Solid · 꺼짐 → 켜짐 → 오류면 꺼짐', vp: 'M', start: '/policy', steps: [
    { see: `.m-cta >> button.ds-btn--brand-solid:has-text("저장하기"):disabled` },
    { fill: ['#policy-refundDays', '5'], see: `.m-cta >> button.ds-btn--brand-solid:has-text("저장하기"):enabled` },
    { fill: ['#policy-kakaoUrl', 'kakao.com/abc'], see: `.m-cta >> ${save}:disabled` },
    { fill: ['#policy-kakaoUrl', ''], see: `.m-cta >> ${save}:enabled` },
    { fill: ['#policy-refundDays', '7'], see: `.m-cta >> ${save}:disabled` },
  ] },
  { name: '정책 · 태블릿 [저장하기] 꺼짐 → 켜짐', vp: 'T', start: '/policy', steps: [
    { see: `${save}:disabled` },
    { fill: ['#policy-paymentWaitMin', '15'], see: `button.ds-btn--brand-solid:has-text("저장하기"):enabled` },
  ] },
];
