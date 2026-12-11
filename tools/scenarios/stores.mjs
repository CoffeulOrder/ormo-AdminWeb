// 2.3 매장 — 화면 시나리오(키 = Figma 프레임 id의 ':'를 '-'로). Figma 프로토타입처럼 눌러서 그 화면까지 가요.
// 12/03 보완(1821-*)이 최신이에요. 옛 화면(1052-* · 1469-*)은 보완본이 없는 화면만 그 상태로 맞춰요(탭 4칸 · 필터 3개는 v3 기준).
const row = n => `[role="row"][aria-label="${n}"]`;
const tab = t => `[role="tab"]:has-text("${t}")`;
const btn = t => `button:has-text("${t}")`;
const dlg = t => `[role="dialog"] button:has-text("${t}")`;
// 주소만 바꿔요(앱 안 데이터 유지) — BrowserRouter는 popstate로 따라와요
const go = url => ({ eval: `history.pushState({}, '', '${url}'); dispatchEvent(new PopStateEvent('popstate'))`, wait: 400 });
// 2.3.15 학교 목록의 '대전캠퍼스(매장 0곳)'는 2.1.3 학교 등록으로 생겨요
const addDaejeon = [
  { click: btn('학교 등록'), wait: 300 },
  { fill: ['#school-name', '을지대학교 대전캠퍼스'] },
  { fill: ['[aria-label="도메인 1"]', 'eulji.ac.kr'] },
  { click: dlg('등록하기'), wait: 400 },
];
// 수수료 — 2차 비밀번호(데모 1234) → 수수료율 바꾸기 → 2.5% · 2027년 1월 1일 · 사유
const toFeeDialog = [
  { click: btn('바꾸기'), wait: 300 },
  { press: '1' }, { press: '2' }, { press: '3' }, { press: '4', wait: 500 },
];
const fillFee = [{ fill: ['#store-fee-rate', '2.5'] }, { fill: ['#store-fee-reason', '오픈 할인 종료 후 조정'], wait: 200 }];
const scheduleFee = [...toFeeDialog, ...fillFee, { click: dlg('변경 예약하기'), wait: 400 }];
// 매장 등록 1~2단계 → 3단계 '도서관 카페 · 중앙도서관 1층'까지(새 사장님)
const toStep3 = (next = btn('다음')) => [
  { click: '[role="radio"]:has-text("성남캠퍼스")', wait: 100 },
  { click: next, wait: 300 },
  { click: btn('새 사장님 등록'), wait: 300 },
  { fill: ['#wz-biz', '도서관 카페'] },
  { fill: ['#wz-owner', '정민호'] },
  { fill: ['#wz-bizno', '5678901234'] },
  { fill: ['#wz-phone', '01042815566'] },
  { fill: ['#wz-mid', 'MOI_ormo_lib05'] },
  { fill: ['#wz-secret', 'sk_live_demo'] },
  { click: next, wait: 300 },
  { fill: ['#wz-name', '도서관 카페'] },
  { fill: ['#wz-location', '중앙도서관 1층'], wait: 200 },
];
const NEW = btn('매장 등록');
// 칸을 채우다 내려간 패널을 맨 위로
const top = { eval: `document.querySelectorAll('.detail-pane__scroll').forEach(e => { e.scrollTop = 0; })`, wait: 200 };
export default [
  // ── 12/03 보완(최신) ──
  { key: '1821-244986', name: '2.3.1 매장 목록 · v3', url: '/stores' },
  { key: '1821-245502', name: '2.3.2 매장 상세 · 기본 정보 · v3', url: '/stores', steps: [{ click: row('뉴밀레니엄관 카페'), wait: 400 }] },
  { key: '1821-246213', name: '2.3.8 매장 상세 · 수수료', url: '/stores/s-nm', steps: [{ click: tab('수수료'), wait: 400 }] },
  { key: '1821-246863', name: '2.3.9 2차 비밀번호', url: '/stores/s-nm/fee', steps: [{ click: btn('바꾸기'), wait: 400 }] },
  { key: '1821-247212', name: '2.3.10 수수료율 바꾸기', url: '/stores/s-nm/fee', steps: [...toFeeDialog, ...fillFee] },
  { key: '1821-248276', name: '2.3.11 수수료율 변경 예약 완료', url: '/stores/s-nm/fee', steps: scheduleFee },
  { key: '1821-248567', name: '2.3.12 변경 예약 취소', url: '/stores/s-nm/fee', steps: [...scheduleFee, { wait: 4300 }, { click: btn('예약 취소'), wait: 400 }] },
  { key: '1821-248917', name: '2.3.13 매장 정보 수정', url: '/stores/s-nm', steps: [{ click: btn('수정하기'), wait: 400 }] },
  {
    key: '1821-249307', name: '2.3.14 영업 상태 바꾸기', url: '/stores/s-nm',
    steps: [{ click: btn('바꾸기'), wait: 300 }, { click: '[role="radio"]:has-text("영업 종료")' }, { fill: ['#store-status-reason', '임대 계약 종료'], wait: 200 }],
  },
  {
    key: '1821-249689', name: '2.3.15 매장 등록 · 1/6 학교', url: '/schools',
    steps: [...addDaejeon, go('/stores'), { click: NEW, wait: 400 }, { click: '[role="radio"]:has-text("성남캠퍼스")', wait: 200 }],
  },
  {
    key: '1821-250339', name: '2.3.16 매장 등록 · 2/6 사장님', url: '/stores',
    steps: [{ click: NEW, wait: 400 }, { click: '[role="radio"]:has-text("성남캠퍼스")' }, { click: btn('다음'), wait: 300 }, { click: '[role="radio"]:has-text("김지현")', wait: 200 }],
  },
  {
    key: '1821-250997', name: '2.3.17 매장 등록 · 2/6 새 사장님', url: '/stores',
    steps: [
      { click: NEW, wait: 400 }, { click: '[role="radio"]:has-text("성남캠퍼스")' }, { click: btn('다음'), wait: 300 }, { click: btn('새 사장님 등록'), wait: 300 },
      { fill: ['#wz-biz', '보건과학관 카페'] }, { fill: ['#wz-owner', '정다은'] }, { fill: ['#wz-bizno', '5678901234'] }, { fill: ['#wz-phone', '01033217788'] },
      { fill: ['#wz-mid', 'MOI_ormo_bh03'] }, { fill: ['#wz-secret', 'sk_live_demo'] }, top,
    ],
  },
  {
    key: '1821-251826', name: '2.3.18 매장 등록 · 4/6 PG 확인', url: '/stores',
    steps: [
      { click: NEW, wait: 400 }, { click: '[role="radio"]:has-text("성남캠퍼스")' }, { click: btn('다음'), wait: 300 },
      { click: '[role="radio"]:has-text("김지현")' }, { click: btn('다음'), wait: 300 },
      { fill: ['#wz-name', '보건과학관 카페'] }, { fill: ['#wz-location', '보건과학관 1층'] }, { click: btn('다음'), wait: 400 },
    ],
  },
  {
    key: '1821-252454', name: '2.3.19 매장 등록 · 5/6 지점 계정', url: '/stores',
    steps: [
      { click: NEW, wait: 400 }, { click: '[role="radio"]:has-text("성남캠퍼스")' }, { click: btn('다음'), wait: 300 },
      { click: '[role="radio"]:has-text("김지현")' }, { click: btn('다음'), wait: 300 },
      { fill: ['#wz-name', '보건과학관 카페'] }, { fill: ['#wz-location', '보건과학관 1층'] }, { click: btn('다음'), wait: 300 },
      { click: btn('다음'), wait: 300 }, { fill: ['#wz-account', 'ormo_bh03'], wait: 200 },
    ],
  },
  { key: '1821-253326', name: '2.3.20 지점 2차 비밀번호 초기화', url: '/stores/s-nm/account', steps: [{ click: btn('2차 비밀번호 초기화'), wait: 400 }] },
  { key: '1821-253625', name: '2.3.21 2차 비밀번호 초기화 완료', url: '/stores/s-nm/account', steps: [{ click: btn('2차 비밀번호 초기화'), wait: 300 }, { click: dlg('초기화하기'), wait: 400 }] },
  { key: '1821-254120', name: '2.3.22 잠금 풀기 완료', url: '/stores/s-nm/account', steps: [{ click: btn('잠금 풀기'), wait: 400 }] },
  { key: '1821-254359', name: '2.3.8 매장 상세 · 수수료 · 태블릿', url: '/stores/s-nm/fee' },
  { key: '1821-255092', name: '2.3.2 매장 상세 · 모바일', url: '/stores/s-nm' },
  {
    key: '1821-255425', name: '2.3.14 영업 상태 바꾸기 · 모바일', url: '/stores/s-nm',
    steps: [{ click: '.m-cta ' + btn('영업 상태 바꾸기'), wait: 300 }, { click: '[role="radio"]:has-text("영업 중")' }, { fill: ['#store-status-reason', '재고 입고 완료'], wait: 200 }],
  },
  // ── 옛 화면(보완본 없음 · 또는 v3로 바뀐 화면) ──
  { key: '1052-68198', name: '2.3.1 매장 목록(옛 · v3로 바뀜)', url: '/stores' },
  { key: '1052-68524', name: '2.3.2 매장 상세 · 기본 정보(옛 · v3로 바뀜)', url: '/stores', steps: [{ click: row('뉴밀레니엄관 카페'), wait: 400 }] },
  { key: '1052-68951', name: '2.3.3 매장 상세 · 영업시간', url: '/stores/s-nm', steps: [{ click: tab('영업시간'), wait: 400 }] },
  { key: '1052-69570', name: '2.3.4 매장 상세 · 지점 계정', url: '/stores/s-nm', steps: [{ click: tab('지점 계정'), wait: 400 }] },
  { key: '1052-69962', name: '2.3.5 임시 비밀번호', url: '/stores/s-nm/account', steps: [{ click: btn('비밀번호 초기화') + ' >> nth=0', wait: 400 }] },
  { key: '1052-70909', name: '2.3.1 매장 목록 · 태블릿', url: '/stores' },
  { key: '1052-71181', name: '2.3.1 매장 목록 · 모바일', url: '/stores' },
  {
    key: '1052-71341', name: '2.3.6 매장 등록 · 3/6 기본 정보 · 모바일', url: '/stores',
    steps: [{ click: '[aria-label="매장 등록"]', wait: 400 }, ...toStep3('.m-cta ' + btn('다음'))],
  },
  { key: '1469-44501', name: '2.3.6 매장 등록 · 3/6 기본 정보 · v2', url: '/stores', steps: [{ click: NEW, wait: 400 }, ...toStep3()] },
  {
    key: '1469-44842', name: '2.3.7 매장 등록 · 6/6 노출 · v2', url: '/stores',
    steps: [
      { click: NEW, wait: 400 }, ...toStep3(),
      { click: btn('다음'), wait: 300 },
      { click: btn('다음'), wait: 300 },
      { fill: ['#wz-account', 'ormo_lib05'] },
      { click: btn('다음'), wait: 400 },
    ],
  },
];
