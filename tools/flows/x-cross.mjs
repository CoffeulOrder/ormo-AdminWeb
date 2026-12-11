// 구역을 넘나드는 유저 케이스(12/03 통합 QA). 한 페이지 안에서 사이드 내비로만 움직여서 앱 상태가 이어져요.
// 사용: node tools/flows.mjs 교차
const dlg = '[role="dialog"]';
const pin = d => [...d].map(k => ({ press: k }));
const alert = n => `[aria-label="확인이 필요해요"] >> button:has-text("${n}")`;

export default [
  // 1) 정산에서 2차 비밀번호를 5번 틀려 잠김 → 관리자 내 계정에 잠김 표시 → 잠금 풀기 → 정산 다시 들어가기
  { name: '교차 · 2차 비밀번호 잠김(정산) → 관리자 내 계정 잠금 풀기 → 정산 들어가기', vp: 'D', start: '/dashboard', steps: [
    { click: 'nav >> text="정산"', see: dlg },
    ...pin('0000'), ...pin('0000'), ...pin('0000'), ...pin('0000'), ...pin('0000'),
    { text: '5번 잘못 입력해 사용이 제한됐어요' },
    { click: `${dlg} >> button:has-text("닫기")`, url: /\/dashboard$/ },
    { click: 'nav >> text="관리자"', url: /\/admins$/ },
    { click: '[role="row"]:has-text("가을")', url: /\/admins\/gaeul\.admin$/ },
    { click: 'aside >> button:has-text("잠금 풀기")', see: dlg },
    { click: `${dlg} >> button:has-text("잠금 풀기")`, gone: dlg, text: '2차 비밀번호 잠금을 풀었어요' },
    { click: 'nav >> text="정산"', see: dlg, text: '2차 비밀번호를 입력해 주세요' },
    ...pin('1234'), { gone: dlg, text: '11월 정산은 아직 초안이에요.' },
  ] },
  // 2) 대시보드 'PG 오류' → 사장님 상세에서 고치기 → 대시보드에서 그 줄이 빠져요
  { name: '교차 · 대시보드 PG 오류 → 사장님 PG 바꾸기 → 대시보드 줄 빠짐', vp: 'D', start: '/dashboard', steps: [
    { click: alert('박서준 사장님'), url: /\/owners\/o-psj$/ },
    { click: 'aside >> button:has-text("바꾸기")', see: dlg },
    { fill: ['#pg-key', 'test_sk_ormo_nm02_0123456789'] },
    { click: `${dlg} >> button:has-text("저장하고 확인하기")`, gone: dlg },
    { click: 'nav >> text="대시보드"', url: /\/dashboard$/, gone: alert('박서준 사장님') },
  ] },
  // 3) 거래 정지한 사장님은 매장 등록 2/6 목록에 나오지 않아요 → 다시 시작하면 나와요
  { name: '교차 · 사장님 거래 정지 → 매장 등록 2/6에서 빠짐 → 다시 시작 → 다시 보임', vp: 'D', start: '/owners/o-kjh', steps: [
    { click: 'aside >> button:has-text("거래 정지하기")', see: dlg },
    { fill: ['#suspend-reason', '사업자 폐업 확인 중'] },
    { click: `${dlg} >> button:has-text("거래 정지하기")`, gone: dlg, text: '거래를 정지했어요' },
    { click: 'nav >> text="매장"', url: /\/stores/ },
    { click: 'button:has-text("매장 등록")', url: /\/stores\/new$/ },
    { click: '[role="radio"]:has-text("성남캠퍼스")' },
    { click: 'aside >> button:has-text("다음")', text: '어느 사장님 매장인가요?', gone: '[role="radio"]:has-text("김지현")' },
    { click: 'nav >> text="사장님"', url: /\/owners/ },
    { click: '[role="row"][aria-label="김지현 사장님"]', url: /\/owners\/o-kjh$/ },
    { click: 'aside >> button:has-text("거래 다시 시작하기")', see: dlg },
    { click: `${dlg} >> button:has-text("다시 시작하기")`, gone: dlg },
    { click: 'nav >> text="매장"' },
    { click: 'button:has-text("매장 등록")', url: /\/stores\/new$/ },
    { click: '[role="radio"]:has-text("성남캠퍼스")' },
    { click: 'aside >> button:has-text("다음")', see: '[role="radio"]:has-text("김지현")' },
  ] },
  // 4) 잠시 중지 매장을 영업 중으로 바꾸면 대시보드 '확인이 필요해요'에서 빠지고 영업 중 매장 수가 늘어요
  { name: '교차 · 대시보드 잠시 중지 매장 → 영업 중으로 → 대시보드 줄 빠짐 · 영업 중 매장 +1', vp: 'D', start: '/dashboard', steps: [
    { see: '[role="listitem"]:has-text("영업 중인 매장")' },
    { click: alert('뉴밀레니엄관 카페'), url: /\/stores\/s-nm$/ },
    { click: 'aside >> button[aria-label="영업 상태 바꾸기"]', see: dlg },
    { click: `${dlg} >> [role="radio"]:has-text("영업 중")` },
    { fill: ['#store-status-reason', '설비 점검 끝'] },
    { click: `${dlg} >> button:has-text("영업 중으로 바꾸기")`, gone: dlg, text: '영업 중으로 바꿨어요' },
    { click: 'nav >> text="대시보드"', url: /\/dashboard$/, gone: alert('뉴밀레니엄관 카페') },
  ] },
];
