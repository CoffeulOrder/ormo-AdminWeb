// 4.2 관리자 · 권한 — 화면 시나리오 { key, name, url, steps } (Figma 프로토타입처럼 눌러서 그 화면까지 가요)
const row = n => `[role="row"][aria-label="${n}"]`;
const open = n => [{ click: row(n), wait: 400 }];
const addSeoa = [
  { click: 'button:has-text("관리자 추가")', wait: 300 },
  { fill: ['#admin-name', '윤서아'] },
  { fill: ['#admin-id', 'seoa.ops'] },
];
const aside = t => `aside button:has-text("${t}")`;
const dlg = t => `[role="dialog"] button:has-text("${t}")`;
export default [
  { key: '1847-268517', name: '4.2.1 관리자 목록', url: '/admins' },
  { key: '1847-268983', name: '4.2.2 관리자 상세', url: '/admins', steps: open('한지우') },
  { key: '1847-269587', name: '4.2.3 관리자 추가', url: '/admins', steps: addSeoa },
  { key: '1847-270386', name: '4.2.4 관리자 추가 완료', url: '/admins', steps: [...addSeoa, { click: dlg('추가하기'), wait: 500 }] },
  { key: '1847-270613', name: '4.2.5 계정 정보 수정', url: '/admins/jiwoo.ops', steps: [{ click: aside('수정하기'), wait: 400 }] },
  { key: '1847-270985', name: '4.2.6 비밀번호 초기화', url: '/admins/jiwoo.ops', steps: [{ click: aside('초기화'), wait: 400 }] },
  { key: '1847-271264', name: '4.2.7 2차 비밀번호 잠금 풀기', url: '/admins/jiwoo.ops', steps: [{ click: aside('잠금 풀기'), wait: 400 }] },
  { key: '1847-271543', name: '4.2.8 계정 비활성화', url: '/admins/jiwoo.ops', steps: [{ click: aside('계정 비활성화'), wait: 400 }] },
  { key: '1847-271827', name: '4.2.9 임시 비밀번호', url: '/admins/jiwoo.ops', steps: [{ click: aside('초기화'), wait: 300 }, { click: dlg('초기화하기'), wait: 500 }] },
  { key: '1847-272672', name: '4.2.10 잠금 풀기 완료', url: '/admins/jiwoo.ops', steps: [{ click: aside('잠금 풀기'), wait: 300 }, { click: dlg('잠금 풀기'), wait: 500 }] },
  { key: '1847-273502', name: '4.2.11 비활성화 완료', url: '/admins/jiwoo.ops', steps: [{ click: aside('계정 비활성화'), wait: 300 }, { click: dlg('비활성화하기'), wait: 500 }] },
  // 5/5(12/03: 사용 중 계정만 세요): 한지우 · 오민재 + 서유진 다시 사용 + 윤서아 · 강도윤 추가
  { key: '1847-273731', name: '4.2.12 관리자 추가 · 최대 인원', url: '/admins/yujin.ops', steps: [
    { click: aside('다시 사용하기'), wait: 300 },
    { click: 'aside [aria-label="닫기"]', wait: 300 },
    ...addSeoa, { click: dlg('추가하기'), wait: 300 }, { click: dlg('확인했어요'), wait: 300 },
    { click: 'button:has-text("관리자 추가")', wait: 300 }, { fill: ['#admin-name', '강도윤'] }, { fill: ['#admin-id', 'doyun.ops'] },
    { click: dlg('추가하기'), wait: 300 }, { click: dlg('확인했어요'), wait: 300 },
  ] },
  { key: '1847-274292', name: '4.2.1 관리자 목록 · 태블릿', url: '/admins' },
  { key: '1847-274653', name: '4.2.1 관리자 목록 · 모바일', url: '/admins' },
  { key: '1847-274767', name: '4.2.3 관리자 추가 · 모바일', url: '/admins', steps: [{ click: '[aria-label="관리자 추가"]', wait: 300 }, { fill: ['#admin-name', '윤서아'] }, { fill: ['#admin-id', 'seoa.ops'] }] },
];
