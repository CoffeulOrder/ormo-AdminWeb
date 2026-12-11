// 0. 로그인 — 화면 시나리오(키 = Figma 프레임 id의 ':'를 '-'로)
// 데모 규칙은 src/pages/login/mockAuth.ts (아이디 gaeul.admin · 틀린 비밀번호 → 0.1.2 · 5번 → 30초 잠금)
const submit = { click: 'form button[type="submit"]', wait: 150 };
const typed = [{ fill: ['#login-id', 'gaeul.admin'] }, { fill: ['#login-pw', 'wrongpw1'] }];
export default [
  // 아이디를 쓰고 비밀번호 칸에 커서가 있는 모습(포커스를 그대로 둬요)
  { key: '1052-65088', name: '0.1.1 로그인', url: '/login', blur: false, steps: [{ fill: ['#login-id', 'gaeul.admin'] }, { focus: '#login-pw' }] },
  { key: '1052-65233', name: '0.1.2 로그인 실패', url: '/login', steps: [...typed, { ...submit, wait: 300 }] },
  // 5번 틀리면 30초 잠금 → 2초 남짓 지나 '28초 후 다시 시도해 주세요'
  { key: '1052-65356', name: '0.1.3 로그인 · 5번 실패', url: '/login', steps: [...typed, submit, submit, submit, submit, { ...submit, wait: 2300 }] },
  { key: '1052-65479', name: '0.1.1 로그인 · 모바일', url: '/login', blur: false, steps: [{ fill: ['#login-id', 'gaeul.admin'] }, { focus: '#login-pw' }] },
];
