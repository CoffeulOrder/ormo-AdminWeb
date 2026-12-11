// 2.2 사장님 — 화면 시나리오(키 = Figma 프레임 id의 ':'를 '-'로). v3(12/01 보완)가 최신이고,
// 옛 1052-* 화면은 v3에 같은 상태가 없는 것만 남겨요(2.2.4 원문 보기 · 2.2.1 모바일 목록).
// 2차 비밀번호 데모 값은 src/layout/SecondPinDialog.tsx ('1234')
const row = n => `[role="row"][aria-label="${n} 사장님"]`;
const pane = '.detail-pane';
const reveal = { click: `${pane} button[aria-label="사업자등록번호 원문 보기"]`, wait: 400 };
const suspend = [{ click: `${pane} button:has-text("거래 정지하기")`, wait: 400 }, { fill: ['#suspend-reason', '계약 만료'] }];
// PG 확인 실패를 고친 뒤: 20자 넘는 키 → 검증(0.6초) → 연동됨 + Snackbar
const pgFix = [{ click: `${pane} button:has-text("바꾸기")`, wait: 400 }, { fill: ['#pg-key', 'test_sk_ormo_nm02_0123456789'] }, { click: '[role="dialog"] button:has-text("저장하고 확인하기")', wait: 1200 }];
export default [
  // ── v3 데스크톱 ──
  { key: '1821-237545', name: '2.2.1 사장님 목록 · v3', url: '/owners' },
  { key: '1821-238016', name: '2.2.2 사장님 상세 · v3', url: '/owners', steps: [{ click: row('김지현'), wait: 400 }] },
  // 숫자 2개를 넣는 중(점 2개)
  { key: '1821-238704', name: '2.2.3 2차 비밀번호 · v3', url: '/owners/o-kjh', steps: [reveal, { press: '1' }, { press: '2', wait: 300 }] },
  { key: '1821-239102', name: '2.2.7 사업자 정보 수정', url: '/owners/o-kjh', steps: [{ click: `${pane} button:has-text("수정하기")`, wait: 400 }] },
  { key: '1821-240313', name: '2.2.8 PG 연동 정보 바꾸기', url: '/owners/o-psj', steps: [{ click: `${pane} button:has-text("바꾸기")`, wait: 400 }] },
  { key: '1821-239611', name: '2.2.12 사장님 상세 · PG 오류', url: '/owners', steps: [{ click: row('박서준'), wait: 400 }] },
  { key: '1821-241468', name: '2.2.13 PG 연동 확인 완료', url: '/owners/o-psj', steps: pgFix },
  { key: '1821-241779', name: '2.2.9 거래 정지', url: '/owners/o-kjh', steps: suspend },
  { key: '1821-242910', name: '2.2.10 거래 정지 완료', url: '/owners/o-kjh', steps: [...suspend, { click: '[role="dialog"] button:has-text("거래 정지하기")', wait: 500 }] },
  // 정지 Snackbar(4초)가 사라진 뒤 [거래 다시 시작하기]
  { key: '1821-243232', name: '2.2.11 거래 다시 시작', url: '/owners/o-kjh', steps: [...suspend, { click: '[role="dialog"] button:has-text("거래 정지하기")', wait: 4300 }, { click: `${pane} button:has-text("거래 다시 시작하기")`, wait: 400 }] },
  // ── v3 태블릿 · 모바일 ──
  { key: '1821-243608', name: '2.2.1 사장님 목록 · 태블릿 · v3', url: '/owners' },
  { key: '1821-243979', name: '2.2.2 사장님 상세 · 모바일 · v3', url: '/owners', steps: [{ click: 'button:has-text("김지현 · 범석관 카페")', wait: 400 }] },
  { key: '1821-244324', name: '2.2.9 거래 정지 · 모바일', url: '/owners/o-kjh', steps: [{ click: '.m-cta button:has-text("거래 정지하기")', wait: 400 }, { fill: ['#suspend-reason', '계약 만료'] }] },
  // ── 옛 화면(v3에 같은 상태 없음) ──
  // 맞는 4자리 → 사업자등록번호 원문 60초 → 2초 남짓 지나 '58초 뒤 다시 가려져요'
  { key: '1052-66781', name: '2.2.4 원문 보기', url: '/owners/o-kjh', steps: [reveal, { press: '1' }, { press: '2' }, { press: '3' }, { press: '4', wait: 2300 }] },
  { key: '1052-67851', name: '2.2.1 사장님 목록 · 모바일', url: '/owners' },
];
