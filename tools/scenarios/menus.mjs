// 5. 메뉴 — 화면 시나리오(키 = Figma 프레임 id의 ':'를 '-'로). 12/03 보완(v3)이 최신, v2는 v3에 같은 상태가 없을 때 기준.
const row = n => `[role="row"][aria-label="${n}"]`;
const more = c => `[aria-label="${c} 카테고리 더보기"]`;
const item = t => `[role="menuitem"]:has-text("${t}")`;
const groupRow = n => `.menu-groups button:has-text("${n}")`;
// 5.1.16: 옵션 그룹 줄을 길게 누르거나 오른쪽 클릭 → 메뉴
// (page.evaluate에 넘기는 글 — 함수로 넘기면 n을 못 읽어요)
const contextMenu = n => `Array.from(document.querySelectorAll('.menu-groups__row')).find(r => r.textContent.includes(${JSON.stringify(n)}))?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))`;
export default [
  // ── 5.1 메뉴 관리 · 보완(v3) ──
  { key: '1847-275364', name: '5.1.4 메뉴 관리 · v3', url: '/menus' },
  { key: '1847-275733', name: '5.1.5 카테고리 메뉴', url: '/menus', steps: [{ click: more('커피'), wait: 300 }], blur: false },
  // Figma 5.1.6 배경엔 이미 '시즌 한정'이 있어서 같은 글자는 '이미 있는 카테고리예요'가 맞아요(시안 불일치).
  // 창 모양을 비교하려고 띄어쓰기만 NBSP로 바꾼 같은 모양 글자를 넣어요.
  { key: '1847-276113', name: '5.1.6 카테고리 추가', url: '/menus', steps: [{ click: 'button:has-text("카테고리 추가")', wait: 300 }, { fill: ['#cat-name', '시즌 한정'] }] },
  { key: '1847-276546', name: '5.1.7 카테고리 이름 바꾸기', url: '/menus', steps: [{ click: more('커피'), wait: 200 }, { click: item('이름 바꾸기'), wait: 300 }] },
  { key: '1847-276979', name: '5.1.8 카테고리 삭제할 수 없음', url: '/menus', steps: [{ click: more('커피'), wait: 200 }, { click: item('삭제하기'), wait: 300 }] },
  { key: '1847-277382', name: '5.1.9 카테고리 삭제', url: '/menus', steps: [{ click: more('시즌 한정'), wait: 200 }, { click: item('삭제하기'), wait: 300 }] },
  { key: '1847-277801', name: '5.1.10 메뉴 추가', url: '/menus', steps: [
    { click: 'button:has-text("메뉴 추가")', wait: 400 },
    { fill: ['#menu-name', '흑임자 라떼'] },
    { click: '#menu-category', wait: 200 },
    { click: '[role="menuitemradio"]:has-text("논커피")', wait: 200 },
    { fill: ['#menu-desc', '고소한 흑임자에 우유를 더했어요'] },
    { fill: ['#menu-price', '4500'] },
  ] },
  { key: '1847-278212', name: '5.1.11 메뉴 상세 · v3', url: '/menus', steps: [{ click: row('아메리카노'), wait: 400 }] },
  { key: '1847-278627', name: '5.1.12 메뉴 삭제', url: '/menus', steps: [{ click: row('아메리카노'), wait: 400 }, { click: 'aside button:has-text("삭제")', wait: 300 }] },
  { key: '1847-279476', name: '5.1.13 메뉴 삭제 완료', url: '/menus', steps: [{ click: row('아메리카노'), wait: 400 }, { click: 'aside button:has-text("삭제")', wait: 300 }, { click: '[role="dialog"] button:has-text("삭제하기")', wait: 500 }] },
  { key: '1847-279815', name: '5.1.14 옵션 그룹 · v3', url: '/menus/m-americano/options', steps: [{ click: groupRow('사이즈'), wait: 400 }] },
  { key: '1847-280662', name: '5.1.15 옵션 그룹 삭제', url: '/menus/m-americano/options', steps: [{ click: groupRow('사이즈'), wait: 400 }, { click: '[role="dialog"] button:has-text("그룹 삭제")', wait: 300 }] },
  { key: '1847-281068', name: '5.1.16 옵션 그룹 메뉴', url: '/menus/m-americano/options', steps: [{ eval: contextMenu('사이즈'), wait: 300 }], blur: false },
  { key: '1847-281435', name: '5.1.17 옵션 빼기', url: '/menus/m-americano/options', steps: [{ eval: contextMenu('사이즈'), wait: 300 }, { click: item('이 메뉴에서 빼기'), wait: 300 }] },
  { key: '1847-281836', name: '5.1.11 메뉴 상세 · 모바일', url: '/menus', steps: [{ click: '.menus-m-row__open:has-text("아메리카노")', wait: 400 }] },
  { key: '1847-282152', name: '5.1.12 메뉴 삭제 · 모바일', url: '/menus', steps: [{ click: '.menus-m-row__open:has-text("아메리카노")', wait: 400 }, { click: 'button:has-text("삭제")', wait: 300 }] },
  // ── 5.1 메뉴 관리(v2) — 데스크톱 목록·기본 정보·옵션 그룹 창은 v3가 대신해요(같은 주소) ──
  { key: '1607-42153', name: '5.1.1 메뉴 관리 · v2(→ 5.1.4 v3)', url: '/menus' },
  { key: '1607-42747', name: '5.1.2 메뉴 상세 · 기본 정보 · v2(→ 5.1.11 v3)', url: '/menus', steps: [{ click: row('아메리카노'), wait: 400 }] },
  { key: '1607-43209', name: '5.1.2 메뉴 상세 · 옵션 · v2', url: '/menus', steps: [{ click: row('아메리카노'), wait: 400 }, { click: '[role="tab"]:has-text("옵션")', wait: 400 }] },
  { key: '1607-43637', name: '5.1.3 옵션 그룹 · v2(→ 5.1.14 v3)', url: '/menus/m-americano/options', steps: [{ click: groupRow('사이즈'), wait: 400 }] },
  { key: '1607-44114', name: '5.1.1 메뉴 관리 · 태블릿 · v2', url: '/menus' },
  { key: '1607-44382', name: '5.1.1 메뉴 관리 · 모바일 · v2', url: '/menus' },
];
