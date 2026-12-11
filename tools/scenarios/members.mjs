// 4.1 회원 — 화면 시나리오(키 = Figma 프레임 id의 ':'를 '-'로). 프로토타입처럼 눌러서 그 화면까지 가요.
// 12/03: 시안의 '지금' = 12월 1일 14:30(4.1.4 '담당자: 가을 · 12월 1일 14:30') → now로 고정해요(DATA_BASE와 같은 날, 10분 뒤)
const now = '2026-12-01T14:30:00+09:00';
const row = n => `[role="row"][aria-label="${n} 회원"]`;
const open = [{ click: row('느긋한 라떼'), wait: 400 }];
const restrictForm = [
  { click: 'aside >> button:has-text("이용 제한하기")', wait: 300 },
  { fill: ['#restrict-reason', '매장 운영 방해 신고 접수'] },
];
const restricted = [...restrictForm, { click: '[role="dialog"] >> button:has-text("이용 제한하기")', wait: 400 }];
const pin = d => d.split('').map(k => ({ press: k, wait: 60 }));

export default [
  { now, key: '1821-261127', name: '4.1.1 회원 목록', url: '/members' },
  { now, key: '1821-261704', name: '4.1.2 회원 상세', url: '/members', steps: open },
  { now, key: '1821-262499', name: '4.1.3 이용 제한', url: '/members', steps: [...open, ...restrictForm] },
  { now, key: '1847-263767', name: '4.1.4 이용 제한 완료', url: '/members', steps: [...open, ...restricted] },
  // 4.1.5엔 스낵바가 없어요 — 4초 뒤 사라진 다음 [제한 풀기]
  { now, key: '1847-264087', name: '4.1.5 제한 풀기', url: '/members', steps: [...open, ...restricted, { wait: 4200 }, { click: 'aside >> button:has-text("제한 풀기")', wait: 300 }] },
  { now, key: '1847-264461', name: '4.1.6 탈퇴 처리', url: '/members', steps: [...open, { click: 'aside >> button:has-text("탈퇴 처리")', wait: 300 }, { fill: ['#withdraw-reason', '본인 요청 (11월 30일 메일 접수)'] }] },
  { now, key: '1847-264848', name: '4.1.7 원문 보기 · 2차 비밀번호', url: '/members', steps: [...open, { click: 'aside >> button:has-text("원문 보기")', wait: 300 }, ...pin('12')] },
  { now, key: '1847-265250', name: '4.1.8 원문 보기', url: '/members', steps: [...open, { click: 'aside .d-row:has-text("연락처") >> button:has-text("원문 보기")', wait: 300 }, ...pin('1234'), { wait: 300 }] },
  { now, key: '1847-266039', name: '4.1.1 회원 목록 · 태블릿', url: '/members' },
  { now, key: '1847-266471', name: '4.1.2 회원 상세 · 태블릿', url: '/members', steps: open },
  { now, key: '1847-267374', name: '4.1.1 회원 목록 · 모바일', url: '/members' },
  { now, key: '1847-267514', name: '4.1.2 회원 상세 · 모바일', url: '/members', steps: [{ click: 'button[role="listitem"]:has-text("느긋한 라떼")', wait: 400 }] },
  { now, key: '1847-267915', name: '4.1.3 이용 제한 · 모바일', url: '/members', steps: [
    { click: 'button[role="listitem"]:has-text("느긋한 라떼")', wait: 400 },
    { click: 'button:has-text("이용 제한하기")', wait: 300 },
    { fill: ['#restrict-reason', '매장 운영 방해 신고 접수'] },
  ] },
];
