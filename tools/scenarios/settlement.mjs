// 3.2 정산 — 들어오면 2차 비밀번호(데모 1234)를 먼저 넣어요. 키보드 숫자로 PIN Pad를 눌러요.
// 12/03: 시계 = DATA_BASE(12월 1일) → 초안 달 = 11월. 3.2.5 시안의 '오늘 27일' 강조는 오늘이 12월이라 없어요(정산 달은 늘 지난달).
// 11월 표 맨 아래에 '뉴밀레니엄관 10월 조정' 줄(10월 확정 뒤 사장님 앱 부분 환불)이 더 있어요 — docs/SETTLEMENT_POLICY.md
const PIN = [{ press: '1' }, { press: '2' }, { press: '3' }, { press: '4', wait: 400 }];
const ROW = '[role="row"][aria-label="범석관 카페 11월 정산"]';
const M_ROW = 'button:has-text("김지현 · 범석관 카페")';
export default [
  { key: '1821-256586', name: '3.2.1 정산 · 2차 비밀번호', url: '/settlement', steps: [{ press: '1' }, { press: '2', wait: 300 }] },
  { key: '1821-256755', name: '3.2.2 정산표', url: '/settlement', steps: [...PIN] },
  { key: '1821-257291', name: '3.2.3 정산서 미리보기', url: '/settlement', steps: [...PIN, { click: ROW, wait: 400 }] },
  { key: '1821-257595', name: '3.2.4 정산 확정', url: '/settlement', steps: [...PIN, { click: ROW, wait: 300 }, { click: '[role="dialog"] button:has-text("확정하기")', wait: 400 }] },
  { key: '1821-257862', name: '3.2.5 정산 · 달력', url: '/settlement/calendar', steps: [...PIN] },
  { key: '1821-258344', name: '3.2.6 CSV 내보내기 완료', url: '/settlement', steps: [...PIN, { click: 'button:has-text("CSV 내보내기")', wait: 400 }] },
  { key: '1821-258557', name: '3.2.7 정산서 PDF 받기 완료', url: '/settlement', steps: [...PIN, { click: ROW, wait: 300 }, { click: '[role="dialog"] button:has-text("PDF 받기")', wait: 400 }] },
  { key: '1821-259309', name: '3.2.8 정산 확정 완료', url: '/settlement', steps: [...PIN, { click: ROW, wait: 300 }, { click: '[role="dialog"] button:has-text("확정하기")', wait: 300 }, { click: '[role="dialog"] button:has-text("확정하기")', wait: 400 }] },
  { key: '1821-259522', name: '3.2.2 정산표 · 태블릿', url: '/settlement', steps: [...PIN] },
  { key: '1821-259941', name: '3.2.2 정산표 · 모바일', url: '/settlement', steps: [...PIN] },
  { key: '1821-260092', name: '3.2.3 정산서 미리보기 · 모바일', url: '/settlement', steps: [...PIN, { click: M_ROW, wait: 400 }] },
];
