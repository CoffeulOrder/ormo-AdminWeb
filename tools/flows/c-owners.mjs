// 2.2 사장님(v3) — Figma 연결(rx)과 명세 카드 동작. 사용: node tools/flows.mjs 사장님
// 2차 비밀번호 데모 '1234'(src/layout/SecondPinDialog.tsx) · PG 데모: 20자 넘는 키 = 맞음, 짧으면 '키가 맞지 않아요'
const row = n => `[role="row"][aria-label="${n} 사장님"]`;
const aside = 'aside';
const dlg = '[role="dialog"]';
const pin = ['1', '2', '3', '4'].map(k => ({ press: k }));

export default [
  { name: '사장님 v3 · 김지현 줄 → 2.2.2 → X → 2.2.1 · 박서준 줄 → 2.2.12 PG 오류', vp: 'D', start: '/owners', steps: [
    { click: row('김지현'), url: /\/owners\/o-kjh$/, see: 'aside[aria-label="김지현 사장님"]' },
    { see: `${row('김지현')}[aria-selected="true"]`, text: '2026-성남수정-0123 · 신고 완료' },
    { click: `${aside} >> [aria-label="닫기"]`, url: /\/owners$/, gone: aside },
    { click: row('박서준'), url: /\/owners\/o-psj$/, text: '시크릿 키를 확인하지 못했어요. 결제를 받을 수 없으니 연동 정보를 다시 확인해 주세요.' },
    { see: `${aside} >> text=확인 실패` },
  ] },
  { name: '사장님 v3 · 원문 보기 → 2.2.3 PIN → 맞음 → 2.2.4 원문 60초 · 닫기 키 → 2.2.2', vp: 'D', start: '/owners/o-kjh', steps: [
    { click: `${aside} >> button[aria-label="연락처 원문 보기"]`, see: `${dlg}[aria-label="2차 비밀번호"]`, text: '2차 비밀번호를 입력해 주세요' },
    { click: `${dlg} >> button:has-text("닫기")`, gone: dlg },
    { click: `${aside} >> button[aria-label="사업자등록번호 원문 보기"]`, see: dlg },
    ...pin.slice(0, 3), { press: '4', gone: dlg, text: '초 뒤 다시 가려져요' },
    { see: `${aside} >> text=123-45-67890` },
    { see: `${aside} >> text=010-****-5678` },
  ] },
  { name: '사장님 v3 · 2차 비밀번호 틀림(0.2.1) → (1/5) · Esc → 닫힘', vp: 'D', start: '/owners/o-kjh', steps: [
    { click: `${aside} >> button[aria-label="사업자등록번호 원문 보기"]`, see: dlg },
    { press: '0' }, { press: '0' }, { press: '0' }, { press: '0', text: '비밀번호가 맞지 않아요 (1/5)' },
    { press: 'Escape', gone: dlg },
    { see: `${aside} >> text=123-45-*****` },
  ] },
  { name: '사장님 v3 · [수정하기] → 2.2.7 → 빈 상호 오류 → [저장하기] → 2.2.2(값만 바뀜)', vp: 'D', start: '/owners/o-kjh', steps: [
    { click: `${aside} >> button:has-text("수정하기")`, see: `${dlg}[aria-label="사업자 정보 수정"]` },
    { fill: ['#biz-name', ''] },
    { click: `${dlg} >> button:has-text("저장하기")`, text: '상호를 입력해 주세요' },
    { fill: ['#biz-name', '범석관 카페 본점'] },
    { fill: ['#biz-phone', '12345'] },
    { click: `${dlg} >> button:has-text("저장하기")`, text: '휴대폰 번호를 다시 확인해 주세요' },
    { fill: ['#biz-phone', '01012345678'] },
    { fill: ['#biz-ecom', ''] },
    { click: `${dlg} >> button:has-text("저장하기")`, gone: dlg },
    { see: `${aside} >> text=범석관 카페 본점 대표 · 2026.11.02 등록` },
    { see: `${aside} >> text=010-****-5678`, text: '신고 전' },
    { see: `${row('김지현')} >> text=신고 전` },
  ] },
  { name: '사장님 v3 · 2.2.12 [바꾸기] → 2.2.8 → 키 틀림(같은 창) → 맞음 → 2.2.13 연동됨 + Snackbar · 목록 배지도', vp: 'D', start: '/owners/o-psj', steps: [
    { click: `${aside} >> button:has-text("바꾸기")`, see: `${dlg}[aria-label="PG 연동 정보 바꾸기"]`, text: '11월 30일 09:00에 확인한 시크릿 키가 맞지 않았어요.' },
    { click: `${dlg} >> button:has-text("저장하고 확인하기")`, text: '시크릿 키를 붙여 넣어 주세요' },
    { fill: ['#pg-key', 'short-key'] },
    { click: `${dlg} >> button:has-text("저장하고 확인하기")`, text: '키가 맞지 않아요' },
    { fill: ['#pg-key', 'test_sk_ormo_nm02_0123456789'] },
    { click: `${dlg} >> button:has-text("저장하고 확인하기")`, gone: dlg, text: 'PG 연동을 확인했어요' },
    { see: `${aside} >> text=등록됨 · 방금` },
    { see: `${row('박서준')} >> text=연동됨`, gone: `${aside} >> text=시크릿 키를 확인하지 못했어요` },
  ] },
  { name: '사장님 v3 · [거래 정지하기] → 2.2.9 → 2.2.10 정지 + Snackbar → [거래 다시 시작하기] → 2.2.11 → 2.2.2', vp: 'D', start: '/owners/o-kjh', steps: [
    { click: `${aside} >> button:has-text("거래 정지하기")`, see: `${dlg}[aria-label="거래 정지"]`, text: '거래를 정지하면 범석관 카페는 고객 앱에서 새 주문을 받을 수 없어요. 이미 들어온 주문은 그대로 처리돼요.' },
    { see: `${dlg} >> button:has-text("거래 정지하기"):disabled` },
    { click: `${dlg} >> button:has-text("닫기")`, gone: dlg },
    { click: `${aside} >> button:has-text("거래 정지하기")`, see: dlg },
    { fill: ['#suspend-reason', '계약 만료'], text: '5/100' },
    { click: `${dlg} >> button:has-text("거래 정지하기")`, gone: dlg, text: '거래를 정지했어요' },
    { see: `${aside} >> text=12월 1일 14:20 거래를 정지했어요`, text: '사유: 계약 만료 · 담당자: 가을' },
    { see: `${row('김지현')} >> text=거래 정지` },
    { click: `${aside} >> button:has-text("거래 다시 시작하기")`, see: `${dlg}[aria-label="거래 다시 시작"]`, text: '범석관 카페가 다시 주문을 받을 수 있어요.' },
    { click: `${dlg} >> button:has-text("닫기")`, gone: dlg, see: `${aside} >> button:has-text("거래 다시 시작하기")` },
    { click: `${aside} >> button:has-text("거래 다시 시작하기")`, see: dlg },
    { click: `${dlg} >> button:has-text("다시 시작하기")`, gone: dlg, see: `${aside} >> button:has-text("거래 정지하기")` },
    { see: `${row('김지현')} >> text=정상`, gone: `${aside} >> text=거래를 정지했어요` },
  ] },
  { name: '사장님 v3 · [다시 확인] → 마지막 확인 방금 · 매장 줄 → 2.3.2 매장 상세', vp: 'D', start: '/owners/o-kjh', steps: [
    { click: `${aside} >> button:has-text("다시 확인")`, see: `${aside} >> text=방금` },
    { click: `${aside} >> button:has-text("범석관 카페")`, url: /\/stores\/s-bs$/ },
  ] },
  { name: '사장님 v3 · 상태·PG·통신판매업 칩 필터 · 결과 없음 → 지우기', vp: 'D', start: '/owners', steps: [
    { click: 'button:has-text("PG 연동")', see: '[role="menu"]' },
    { click: '[role="menu"] >> text=오류', url: /pg=error/, see: row('박서준'), gone: row('김지현') },
    { click: 'button:has-text("오류")', see: '[role="menu"]' },
    { click: '[role="menu"] >> text=오류', see: row('김지현') },
    { click: 'button:has-text("통신판매업")', see: '[role="menu"]' },
    { click: '[role="menu"] >> text=신고 전', url: /ecom=none/, see: row('이하늘'), gone: row('박서준') },
    { click: 'button:has-text("상태")', see: '[role="menu"]' },
    { click: '[role="menu"] >> text=거래 정지', url: /status=suspended/, text: '사장님을 찾지 못했어요' },
  ] },
  { name: '사장님 v3 · 검색(이름 · 사업자등록번호 숫자) · 결과 없음', vp: 'D', start: '/owners', steps: [
    { fill: ['[aria-label="사장님 찾기"]', '234-56'], see: row('박서준'), gone: row('김지현') },
    { fill: ['[aria-label="사장님 찾기"]', '89012'], see: row('이하늘'), gone: row('박서준') },
    { fill: ['[aria-label="사장님 찾기"]', '최유나'], see: row('최유나'), gone: row('박서준') },
    { fill: ['[aria-label="사장님 찾기"]', '없는 사장님'], text: '사장님을 찾지 못했어요' },
  ] },
  { name: '사장님 v3 · 태블릿 줄 → 덮개 상세 → 바깥 누르면 닫힘', vp: 'T', start: '/owners', steps: [
    { click: row('박서준'), see: 'aside[aria-label="박서준 사장님"]' },
    { click: '.detail-dim', clickPos: { x: 100, y: 400 }, url: /\/owners$/ },
  ] },
  { name: '사장님 v3 · 모바일 줄 → 상세 → 하단 [거래 정지하기] → 2.2.9 모바일 → 정지 → ‹', vp: 'M', start: '/owners', steps: [
    { click: 'button:has-text("김지현 · 범석관 카페")', url: /\/owners\/o-kjh$/, see: '.m-cta >> button:has-text("거래 정지하기")' },
    { click: '.m-cta >> button:has-text("거래 정지하기")', see: dlg },
    { fill: ['#suspend-reason', '계약 만료'] },
    { click: `${dlg} >> button:has-text("거래 정지하기")`, gone: dlg, text: '거래를 정지했어요' },
    { see: '.m-cta >> button:has-text("거래 다시 시작하기")' },
    { click: '[aria-label="뒤로"]', url: /\/owners$/, see: 'button:has-text("김지현 · 범석관 카페") >> text=거래 정지' },
  ] },
];
