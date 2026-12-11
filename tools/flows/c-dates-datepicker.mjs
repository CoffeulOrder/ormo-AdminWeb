// 12/03 날짜(C 담당) — DS Date Picker 세 곳 + 시계(src/data/clock.ts) 기준 날짜 글. 사용: node tools/flows.mjs 날짜
// 시계는 flows.mjs가 12월 1일 14:20(DATA_BASE)으로 고정해요. now를 준 흐름은 그 시각으로 열어요.
const aside = 'aside';
const dlg = '[role="dialog"]';
const pop = label => `${dlg}[aria-label="${label} 고르기"]`;
const day = label => `[aria-label="${label}"]`;
const pin = ['1', '2', '3', '4'].map(k => ({ press: k }));

export default [
  { name: '날짜 · 수수료 적용 시작일 — 오늘까지 못 고름 · Esc는 달력만 닫음 · 키보드로 고르기 → 예약', vp: 'D', start: '/stores/s-nm/fee', steps: [
    { click: `${aside} >> button[aria-label="수수료율 바꾸기"]`, see: `${dlg}[aria-label="2차 비밀번호"]` },
    ...pin.slice(0, 3), { press: '4', see: `${dlg}[aria-label="수수료율 바꾸기"]` },
    // 기본값 = 다음 달 1일, 브라우저 날짜 칸 없음
    { see: 'input#store-fee-from[value="2027.01.01"]', gone: `${dlg} input[type="date"]` },
    // 달력 열기 → 1월 · 선택된 1일 → PageUp으로 12월
    { click: 'button[aria-label="적용 시작일 달력 열기"]', see: `${pop('적용 시작일')} >> h2:has-text("2027년 1월")` },
    { see: `${pop('적용 시작일')} >> td[aria-selected="true"] >> ${day('2027년 1월 1일 금요일')}` },
    { press: 'PageUp', see: `${pop('적용 시작일')} >> h2:has-text("2026년 12월")` },
    // 오늘(12월 1일) = Today 표시 + 고를 수 없음 · 11월로는 못 넘어가요
    { see: `${day('2026년 12월 1일 화요일')}[aria-current="date"][aria-disabled="true"]` },
    { see: `${pop('적용 시작일')} >> button[aria-label="이전 달"]:disabled` },
    { press: 'Enter', see: pop('적용 시작일') }, // 오늘에서 Enter → 아무 일 없음(달력 그대로)
    // Esc → 달력만 닫히고 수수료 창은 그대로
    { press: 'Escape', gone: pop('적용 시작일'), see: `${dlg}[aria-label="수수료율 바꾸기"]` },
    { see: 'input#store-fee-from[value="2027.01.01"]' },
    // 칸에서 ↓ → 달력 + 초점 → PageUp · → · Enter = 12월 2일
    { press: 'ArrowDown', see: pop('적용 시작일') },
    { press: 'PageUp' }, { press: 'ArrowRight' },
    { press: 'Enter', gone: pop('적용 시작일'), see: 'input#store-fee-from[value="2026.12.02"]' },
    // 오늘을 직접 치면 오류(내일부터)
    { fill: ['#store-fee-from', '2026.12.01'], text: '내일 이후 날짜를 골라 주세요' },
    { fill: ['#store-fee-from', '2026.12.02'], gone: 'text=내일 이후 날짜를 골라 주세요' },
    { fill: ['#store-fee-rate', '2.5'] },
    { fill: ['#store-fee-reason', '겨울 학기 조정'] },
    { click: `${dlg} >> button:has-text("변경 예약하기")`, gone: dlg, text: '수수료율 변경을 예약했어요' },
    { see: `${aside} >> text=2026년 12월 2일부터 2.5%로 바뀌어요. 적용 전까지는 변경 예약을 취소할 수 있어요.` },
    { see: `${aside} >> text=3.0% → 2.5% · 12월 2일부터 (예약)`, text: '겨울 학기 조정 · 가을 · 12월 1일 14:20' },
  ] },
  { name: '날짜 · 주문 기간 직접 입력(Range) — 오늘 뒤 못 고름 · 거꾸로 두 번 눌러도 앞뒤 정리 → 적용', vp: 'D', start: '/orders', steps: [
    { click: 'button:has-text("최근 7일")', see: '[role="menu"]' },
    { click: '[role="menu"] >> text=직접 입력', see: `${dlg}[aria-label="기간 직접 입력"]` },
    { see: '[role="group"][aria-label="기간"] >> input#period-from', gone: `${dlg} input[type="date"]` },
    // 처음 값 = 주문 화면이 넘긴 기간(오늘 ~ 오늘) → 12월. 오늘 뒤는 못 고르고 다음 달로도 못 가요
    { click: '#period-from', see: `${pop('기간')} >> h2:has-text("2026년 12월")` },
    { see: `${day('2026년 12월 2일 수요일')}[aria-disabled="true"]` },
    { see: `${pop('기간')} >> button[aria-label="다음 달"]:disabled` },
    { click: `${pop('기간')} >> button[aria-label="이전 달"]`, see: `${pop('기간')} >> h2:has-text("2026년 11월")` },
    { click: day('2026년 11월 20일 금요일'), see: pop('기간') }, // 시작만 → 달력 그대로
    { click: day('2026년 11월 10일 화요일'), gone: pop('기간') }, // 끝 → 닫힘(앞뒤 바꿈)
    { see: 'input#period-from[value="2026.11.10"]' },
    { see: 'input#period-to[value="2026.11.20"]' },
    { click: `${dlg} >> button:has-text("적용하기")`, url: /from=2026-11-10&to=2026-11-20/ },
  ] },
  { name: '날짜 · 회원 제한 종료일 — 오늘은 못 고름 · → Enter로 하루 뒤 · 직접 치면 오류 → 제한', vp: 'D', start: '/members/mb-1024', steps: [
    { click: `${aside} >> button:has-text("이용 제한하기")`, see: 'input#restrict-until[value="2026.12.15"]', gone: `${dlg} input[type="date"]` },
    { click: 'button[aria-label="제한 종료일 달력 열기"]', see: pop('제한 종료일') },
    { see: `${day('2026년 12월 1일 화요일')}[aria-current="date"][aria-disabled="true"]` },
    { press: 'ArrowRight' },
    { press: 'Enter', gone: pop('제한 종료일'), see: 'input#restrict-until[value="2026.12.16"]' },
    { fill: ['#restrict-until', '2026.12.01'], text: '내일 이후 날짜를 골라 주세요' },
    { fill: ['#restrict-until', '2026.12.16'], gone: 'text=내일 이후 날짜를 골라 주세요' },
    { fill: ['#restrict-reason', '매장 운영 방해 신고 접수'] },
    { click: `${dlg} >> button:has-text("이용 제한하기")`, gone: dlg, text: '이용을 제한했어요' },
    { see: `${aside} >> text=12월 16일까지 이용이 제한됐어요` },
  ] },
  // 시계를 12월 3일 10:05로 열면: (지금 − DATA_BASE)를 하루 단위로 내려 1일만 옮겨요 → 12:10 기록이 미래가 되지 않고 '어제 12:10' · 새로 바꾼 상태는 지금 시각
  { name: '날짜 · 12월 3일 10:05로 열기 → 기존 기록 어제 12:10(미래 시각 없음) · 상태 바꾸면 관리자 웹 · 오늘 10:05', vp: 'D', now: '2026-12-03T10:05:00+09:00', start: '/stores/s-nm', steps: [
    { see: `${aside} >> text=사장님 앱 · 어제 12:10`, text: '어제 15:00' },
    { click: `${aside} >> button[aria-label="영업 상태 바꾸기"]`, see: `${dlg}[aria-label="영업 상태 바꾸기"]` },
    { click: `${dlg} >> [role="radio"]:has-text("영업 중")` },
    { fill: ['#store-status-reason', '재고 입고 완료'] },
    { click: `${dlg} >> button:has-text("영업 중으로 바꾸기")`, gone: dlg, text: '영업 중으로 바꿨어요' },
    { see: `${aside} >> text=관리자 웹 · 오늘 10:05` },
    { click: '[role="tab"]:has-text("수수료")', text: '학기 프로모션 종료 · 가을 · 10월 29일 10:05' },
    { click: '[role="tab"]:has-text("지점 계정")', text: '11월 4일' },
  ] },
];
