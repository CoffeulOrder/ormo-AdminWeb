// F 구역 흐름 — 4.1 회원 관리 · 5.1 메뉴 관리 (Figma rx + 명세 카드 동작)
const mrow = n => `[role="row"][aria-label="${n} 회원"]`;
const chip = n => `button[aria-haspopup="menu"]:has-text("${n}")`;
const dlg = '[role="dialog"]';
const pinDlg = '[role="dialog"][aria-label="2차 비밀번호"]';
const pin = d => d.split('').map(k => ({ press: k }));

export default [
  // ── 4.1 회원 ──
  { name: '회원 · 줄 → 상세 → X → 목록', vp: 'D', start: '/members', steps: [
    { click: mrow('느긋한 라떼'), url: /\/members\/mb-1024/, see: 'aside[aria-label="느긋한 라떼 회원"]' },
    { click: 'aside >> [aria-label="닫기"]', url: /\/members$/, gone: 'aside[aria-label="느긋한 라떼 회원"]' },
  ] },
  { name: '회원 · 원문 보기 → 2차 비밀번호 → 원문 → 가리기', vp: 'D', start: '/members/mb-1024', steps: [
    { click: 'aside .d-row:has-text("연락처") >> button:has-text("원문 보기")', see: pinDlg },
    ...pin('123'),
    { press: '4', gone: pinDlg, text: '010-2481-6233' },
    { see: 'aside >> text=kimyujin24@g.eulji.ac.kr' },
    { click: 'aside >> button:has-text("가리기")', see: 'aside >> text=010-****-6233' },
    { see: 'aside >> text=ki********@g.eulji.ac.kr' },
  ] },
  { name: '회원 · 2차 비밀번호 틀리면 (1/5) · [닫기]면 가린 채로', vp: 'D', start: '/members/mb-1024', steps: [
    { click: 'aside >> button:has-text("원문 보기")', see: pinDlg },
    ...pin('999'),
    { press: '9', text: '비밀번호가 맞지 않아요 (1/5)' },
    { click: `${pinDlg} >> button:has-text("닫기")`, gone: pinDlg },
    { see: 'aside >> text=010-****-6233' },
  ] },
  { name: '회원 · 원문은 상세를 떠나면 자동으로 가려요', vp: 'D', start: '/members/mb-1024', steps: [
    { click: 'aside >> button:has-text("원문 보기")', see: pinDlg },
    ...pin('1234'),
    { see: 'aside >> text=kimyujin24@g.eulji.ac.kr' },
    { click: mrow('바쁜 아메리카노'), url: /\/members\/mb-1025/ },
    { click: mrow('느긋한 라떼'), url: /\/members\/mb-1024/, see: 'aside >> text=ki********@g.eulji.ac.kr' },
  ] },
  { name: '회원 · 이용 제한(일시 정지 · 사유 필수) → 완료 → 제한 풀기', vp: 'D', start: '/members/mb-1024', steps: [
    { click: 'aside >> button:has-text("이용 제한하기")', see: `${dlg} >> button:has-text("이용 제한하기"):disabled` },
    { see: `${dlg} >> input#restrict-until[value="2026.12.15"]` },
    { fill: ['#restrict-reason', '매장 운영 방해 신고 접수'], see: `${dlg} >> button:has-text("이용 제한하기"):enabled` },
    { click: `${dlg} >> button:has-text("이용 제한하기")`, gone: dlg, text: '이용을 제한했어요' },
    { see: 'aside >> text=12월 15일까지 이용이 제한됐어요' },
    { see: `${mrow('느긋한 라떼')} >> text=일시 정지` },
    { click: 'aside >> button:has-text("제한 풀기")', see: dlg },
    { click: `${dlg} >> button:has-text("제한 풀기")`, gone: dlg, text: '이용 제한을 풀었어요' },
    { see: 'aside >> button:has-text("이용 제한하기")' },
    { see: `${mrow('느긋한 라떼')} >> text=정상` },
  ] },
  { name: '회원 · 영구 정지를 고르면 제한 종료일 칸이 사라져요', vp: 'D', start: '/members/mb-1024', steps: [
    { click: 'aside >> button:has-text("이용 제한하기")', see: '#restrict-until' },
    { click: `${dlg} >> [role="radio"]:has-text("영구 정지")`, gone: '#restrict-until' },
    { fill: ['#restrict-reason', '반복 신고'] },
    { click: `${dlg} >> button:has-text("이용 제한하기")`, gone: dlg, text: '이용이 영구 정지됐어요' },
    { see: `${mrow('느긋한 라떼')} >> text=영구 정지` },
  ] },
  { name: '회원 · 창 [닫기] · Esc면 그대로', vp: 'D', start: '/members/mb-1024', steps: [
    { click: 'aside >> button:has-text("이용 제한하기")', see: dlg },
    { click: `${dlg} >> button:has-text("닫기")`, gone: dlg },
    { click: 'aside >> button:has-text("탈퇴 처리")', see: dlg },
    { press: 'Escape', gone: dlg, see: 'aside[aria-label="느긋한 라떼 회원"]' },
  ] },
  { name: '회원 · 탈퇴 처리(사유 필수) → 개인정보 지움', vp: 'D', start: '/members/mb-1025', steps: [
    { click: 'aside >> button:has-text("탈퇴 처리")', see: `${dlg} >> button:has-text("탈퇴 처리하기"):disabled` },
    { fill: ['#withdraw-reason', '본인 요청 (11월 30일 메일 접수)'] },
    { click: `${dlg} >> button:has-text("탈퇴 처리하기")`, gone: dlg, text: '탈퇴 처리했어요' },
    { see: 'aside >> text=탈퇴 처리한 회원이에요', gone: 'aside >> button:has-text("원문 보기")' },
  ] },
  { name: '회원 · 주문 이력 줄 → 주문 상세', vp: 'D', start: '/members/mb-1024', steps: [
    { click: 'aside >> button:has-text("카페라떼 외 1건")', url: /\/orders\/od-0025$/ },
  ] },
  { name: '회원 · 칩(상태 · 학교 · 정렬) · 검색 · 결과 없음', vp: 'D', start: '/members', steps: [
    { click: chip('상태'), see: '[role="menu"]' },
    { click: '[role="menu"] >> text=일시 정지', url: /status=suspended/, see: mrow('졸린 콜드브루'), gone: mrow('느긋한 라떼') },
    { click: chip('일시 정지'), see: '[role="menu"]' },
    { click: '[role="menu"] >> text=일시 정지', url: /\/members$/, see: mrow('느긋한 라떼') },
    { click: chip('학교'), see: '[role="menu"]' },
    { click: '[role="menu"] >> text=을지대 의정부', url: /campus=c-uj/, see: mrow('상큼한 레몬티'), gone: mrow('느긋한 라떼') },
    { click: chip('을지대 의정부') },
    { click: '[role="menu"] >> text=을지대 의정부', url: /\/members$/ },
    { click: chip('가입일순'), see: '[role="menu"]' },
    { click: '[role="menu"] >> text=미수령 많은 순', url: /sort=unclaimed/, see: '[role="row"]:nth-child(2)[aria-label="조용한 바닐라 회원"]' },
    { fill: ['[aria-label="회원 찾기"]', 'zzz'], text: '회원을 찾지 못했어요' },
    { fill: ['[aria-label="회원 찾기"]', 'kim'], see: mrow('느긋한 라떼'), gone: mrow('바쁜 아메리카노') },
  ] },
  { name: '회원 · 태블릿 덮개 상세 · 바깥 누르면 닫힘', vp: 'T', start: '/members', steps: [
    { click: mrow('느긋한 라떼'), url: /\/members\/mb-1024/, see: 'aside[aria-label="느긋한 라떼 회원"]' },
    { click: '.detail-dim', clickPos: { x: 100, y: 400 }, url: /\/members$/ },
  ] },
  { name: '회원 · 모바일 줄 → 상세 → 이용 제한 창 → 닫기 → ‹', vp: 'M', start: '/members', steps: [
    { click: 'button[role="listitem"]:has-text("느긋한 라떼")', url: /\/members\/mb-1024/ },
    { click: 'button:has-text("이용 제한하기")', see: dlg },
    { click: `${dlg} >> button:has-text("닫기")`, gone: dlg },
    { click: '[aria-label="뒤로"]', url: /\/members$/ },
    { click: '[aria-label="메뉴 열기"]', see: 'nav[aria-label="관리자 메뉴"]' },
    { click: 'nav >> text=사장님', url: /\/owners$/ },
  ] },
  { name: '회원 · 내비 → 회원', vp: 'D', start: '/orders', steps: [
    { click: 'nav >> text="회원"', url: /\/members$/, see: mrow('느긋한 라떼') },
  ] },
  // ── 메뉴 흐름(부모가 추가) ──
  // 5.1.5 → 5.1.7 → 5.1.4
  { name: '메뉴 · 카테고리 ⋯ → 이름 바꾸기 → 겹치는 이름 오류 → 저장', vp: 'D', start: '/menus', steps: [
    { click: '[aria-label="논커피 카테고리 더보기"]', see: '[role="menu"]' },
    { click: '[role="menuitem"]:has-text("이름 바꾸기")', see: '[role="dialog"][aria-label="카테고리 이름 바꾸기"]' },
    { fill: ['#cat-name', '커피'], text: '이미 있는 카테고리예요' },
    { fill: ['#cat-name', '라떼'] },
    { click: `${dlg} >> button:has-text("저장하기")`, gone: dlg, see: '[role="row"][aria-label="라떼 카테고리"]' },
  ] },
  // 5.1.4 → 5.1.6 → 5.1.4
  { name: '메뉴 · 카테고리 추가 → 목록 맨 아래 새 카테고리', vp: 'D', start: '/menus', steps: [
    { click: 'button:has-text("카테고리 추가")', see: '[role="dialog"][aria-label="카테고리 추가"]' },
    { fill: ['#cat-name', '겨울 한정'] },
    { click: `${dlg} >> button:has-text("추가하기")`, gone: dlg, see: '[role="table"][aria-label="카테고리"] > [role="row"]:last-child[aria-label="겨울 한정 카테고리"]' },
  ] },
  // 5.1.5 → 5.1.8 → 5.1.4
  { name: '메뉴 · 메뉴 있는 카테고리 삭제 → 삭제할 수 없어요 → 확인', vp: 'D', start: '/menus', steps: [
    { click: '[aria-label="커피 카테고리 더보기"]', see: '[role="menu"]' },
    { click: '[role="menuitem"]:has-text("삭제하기")', text: '커피 카테고리를 삭제할 수 없어요' },
    { click: `${dlg} >> button:has-text("확인")`, gone: dlg, see: '[role="row"][aria-label="커피 카테고리"]' },
  ] },
  // 5.1.5 → 5.1.9 → 5.1.4
  { name: '메뉴 · 빈 카테고리 삭제 → 줄 사라짐 · Snackbar', vp: 'D', start: '/menus', steps: [
    { click: '[aria-label="시즌 한정 카테고리 더보기"]', see: '[role="menu"]' },
    { click: '[role="menuitem"]:has-text("삭제하기")', text: '시즌 한정 카테고리를 삭제할까요?' },
    { click: `${dlg} >> button:has-text("삭제하기")`, gone: '[role="row"][aria-label="시즌 한정 카테고리"]', text: '시즌 한정 카테고리를 삭제했어요' },
  ] },
  // 5.1.4 → 5.1.10 → 5.1.4
  { name: '메뉴 · 메뉴 추가 → 필수 채우면 추가하기 → 그 카테고리 목록 · Snackbar', vp: 'D', start: '/menus', steps: [
    { click: 'button:has-text("메뉴 추가")', url: /\/menus\/new/, see: 'aside[aria-label="새 메뉴"] >> button:has-text("추가하기"):disabled' },
    { fill: ['#menu-name', '흑임자 라떼'] },
    { click: '#menu-category', see: '[role="menuitemradio"]:has-text("논커피")' },
    { click: '[role="menuitemradio"]:has-text("논커피")' },
    { fill: ['#menu-price', '4500'] },
    { click: 'aside >> button:has-text("추가하기")', url: /\/menus\?cat=cat-noncoffee$/, text: '흑임자 라떼를 추가했어요' },
    { see: '[role="rowgroup"] > [role="row"]:last-child[aria-label="흑임자 라떼"]' },
  ] },
  // 5.1.11 → 5.1.12 → 5.1.13
  { name: '메뉴 · 상세 → 삭제 → 닫기 · 삭제하기 → 목록(커피 7) · Snackbar', vp: 'D', start: '/menus', steps: [
    { click: '[role="row"][aria-label="아메리카노"]', url: /\/menus\/m-americano/ },
    { click: 'aside >> button:has-text("삭제")', text: '아메리카노를 삭제할까요?' },
    { click: `${dlg} >> button:has-text("닫기")`, gone: dlg, see: 'aside[aria-label="아메리카노"]' },
    { click: 'aside >> button:has-text("삭제")', see: dlg },
    { click: `${dlg} >> button:has-text("삭제하기")`, url: /\/menus$/, gone: '[role="row"][aria-label="아메리카노"]', text: '아메리카노를 삭제했어요' },
    { see: '[role="row"][aria-label="커피 카테고리"]:has-text("7")' },
  ] },
  // 5.1.11 카테고리 칸 설명: 바꾸면 새 카테고리 맨 아래
  { name: '메뉴 · 카테고리 바꾸고 저장 → 새 카테고리 맨 아래', vp: 'D', start: '/menus', steps: [
    { click: '[role="row"][aria-label="카페라떼"]', url: /\/menus\/m-latte/, text: '카테고리를 바꾸면 메뉴가 새 카테고리 맨 아래로 옮겨져요' },
    { click: '#menu-category', see: '[role="menuitemradio"][aria-checked="true"]:has-text("커피")' },
    { click: '[role="menuitemradio"]:has-text("논커피")' },
    { click: 'aside >> button:has-text("저장하기")', url: /\/menus$/, text: '저장했어요' },
    { click: '[role="row"][aria-label="논커피 카테고리"]', url: /cat=cat-noncoffee/, see: '[role="rowgroup"] > [role="row"]:last-child[aria-label="카페라떼"]' },
  ] },
  // 5.1.14 → 5.1.15 → (닫기) 5.1.14 → 5.1.15 → 삭제
  { name: '메뉴 · 옵션 그룹 창 → 그룹 삭제 → 닫기(창으로) → 삭제하기 → 줄 사라짐', vp: 'D', start: '/menus/m-americano/options', steps: [
    { click: 'aside >> button:has-text("시럽")', see: `${dlg} >> button:has-text("그룹 삭제")` },
    { click: `${dlg} >> button:has-text("그룹 삭제")`, text: '시럽 옵션 그룹을 삭제할까요?' },
    { click: `${dlg} >> button:has-text("닫기")`, see: `${dlg} >> button:has-text("그룹 삭제")` },
    { click: `${dlg} >> button:has-text("그룹 삭제")`, text: '이 그룹을 쓰는 메뉴' },
    { click: `${dlg} >> button:has-text("삭제하기")`, gone: dlg, text: '시럽 옵션 그룹을 삭제했어요' },
    { gone: 'aside >> button:has-text("시럽")' },
  ] },
  // 5.1.16 → 5.1.17 → 빼기 (키보드: 줄에서 Shift+F10)
  { name: '메뉴 · 옵션 그룹 줄 메뉴(Shift+F10) → 이 메뉴에서 빼기 → 빼기', vp: 'D', start: '/menus/m-americano/options', steps: [
    { click: 'aside >> button:has-text("샷 추가")', see: dlg },
    { press: 'Escape', gone: dlg, see: 'aside[aria-label="아메리카노"]' },
    { press: 'Shift+F10', see: '[role="menu"][aria-label="샷 추가 옵션 그룹"]' },
    { click: '[role="menuitem"]:has-text("이 메뉴에서 빼기")', text: '아메리카노에서 샷 추가 옵션 그룹을 뺄까요?' },
    { click: `${dlg} >> button:has-text("빼기")`, gone: dlg, text: '샷 추가 옵션 그룹을 뺐어요' },
    { gone: 'aside >> button:has-text("샷 추가")' },
  ] },
  // 5.1.11 모바일 → (저장하기) 목록
  { name: '메뉴 · 모바일 줄 → 상세 → 가격 바꿔 저장하기 → 목록 · Snackbar', vp: 'M', start: '/menus', steps: [
    { click: '.menus-m-row__open:has-text("카페라떼")', url: /\/menus\/m-latte/ },
    { fill: ['#menu-price', '3800'] },
    { click: 'button:has-text("저장하기")', url: /\/menus$/, text: '저장했어요' },
    { see: '.menus-m-row__open:has-text("3,800원")' },
  ] },
  // 5.1.11 모바일 → 5.1.12 모바일 → 목록
  { name: '메뉴 · 모바일 상세 → 삭제 → 삭제하기 → 목록', vp: 'M', start: '/menus', steps: [
    { click: '.menus-m-row__open:has-text("아메리카노")', url: /\/menus\/m-americano/ },
    { click: '.m-cta >> button:has-text("삭제")', text: '아메리카노를 삭제할까요?' },
    { click: `${dlg} >> button:has-text("삭제하기")`, url: /\/menus$/, text: '아메리카노를 삭제했어요' },
    { gone: '.menus-m-row__open:has-text("아메리카노")' },
  ] },
  { name: '메뉴 · 모바일 + → 새 메뉴 → ‹ 목록', vp: 'M', start: '/menus', steps: [
    { click: '[aria-label="메뉴 추가"]', url: /\/menus\/new/, text: '새 메뉴' },
    { click: '[aria-label="뒤로"]', url: /\/menus$/ },
  ] },
  { name: '메뉴 · 태블릿 카테고리 칩 → 줄 → 덮는 상세 → 바깥 누르면 닫힘', vp: 'T', start: '/menus', steps: [
    { click: 'button:has-text("디저트 3")', url: /cat=cat-dessert/ },
    { click: '[role="row"][aria-label]:not([aria-label="메뉴"])', url: /\/menus\/m-/ },
    { click: '.detail-dim', clickPos: { x: 100, y: 400 }, url: /\/menus\?cat=cat-dessert$/ },
  ] },
];
