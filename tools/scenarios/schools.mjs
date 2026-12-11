// 2.1 학교 — 화면 시나리오 { key, name, url, steps } (Figma 프로토타입처럼 눌러서 그 화면까지 가요)
const row = n => `[role="row"][aria-label="${n}"]`;
const SN = '을지대학교 성남캠퍼스';
const DJ = '을지대학교 대전캠퍼스';
// 2.1.3 등록 창 채우기
const fillNew = [
  { click: 'button:has-text("학교 등록")', wait: 300 },
  { fill: ['#school-name', DJ] },
  { fill: ['[aria-label="도메인 1"]', 'g.eulji.ac.kr'] },
];
const registered = [...fillNew, { click: '[role="dialog"] button:has-text("등록하기")', wait: 500 }];
export default [
  { key: '1821-232361', name: '2.1.1 학교 목록', url: '/schools' },
  { key: '1821-232712', name: '2.1.2 학교 상세', url: '/schools', steps: [{ click: row(SN), wait: 400 }] },
  { key: '1821-233261', name: '2.1.3 학교 등록', url: '/schools', steps: fillNew },
  { key: '1821-233527', name: '2.1.4 학교 정보 수정', url: '/schools/c-sn', steps: [{ click: 'aside button:has-text("수정하기")', wait: 400 }] },
  { key: '1821-234452', name: '2.1.5 학교 등록 완료', url: '/schools', steps: registered },
  { key: '1821-234634', name: '2.1.6 학교 삭제', url: '/schools', steps: [...registered, { click: 'aside button:has-text("학교 삭제하기")', wait: 400 }] },
  { key: '1821-234875', name: '2.1.7 학교 삭제 완료', url: '/schools', steps: [...registered, { click: 'aside button:has-text("학교 삭제하기")', wait: 300 }, { click: '[role="dialog"] button:has-text("삭제하기")', wait: 500 }] },
  { key: '1821-235006', name: '2.1.1 학교 목록 · 태블릿', url: '/schools' },
  { key: '1821-235284', name: '2.1.2 학교 상세 · 태블릿', url: '/schools', steps: [{ click: row(SN), wait: 400 }] },
  { key: '1821-235919', name: '2.1.1 학교 목록 · 모바일', url: '/schools' },
  { key: '1821-236012', name: '2.1.2 학교 상세 · 모바일', url: '/schools', steps: [{ click: `button:has-text("${SN}")`, wait: 400 }] },
  { key: '1821-236297', name: '2.1.3 학교 등록 · 모바일', url: '/schools', steps: [{ click: '[aria-label="학교 등록"]', wait: 300 }, { fill: ['#school-name', DJ] }, { fill: ['[aria-label="도메인 1"]', 'g.eulji.ac.kr'] }] },
];
