// B 구역 흐름 — 2.1 학교 · 4.2 관리자. 사용: node tools/flows.mjs 학교 / 관리자
const sRow = n => `[role="row"][aria-label="${n}"]`;
const dlg = t => `[role="dialog"] >> button:has-text("${t}")`;
const aside = t => `aside >> button:has-text("${t}")`;
const SN = '을지대학교 성남캠퍼스';
const UJ = '을지대학교 의정부캠퍼스';
const DJ = '을지대학교 대전캠퍼스';

export default [
  // ───────── 2.1 학교 ─────────
  { name: '학교 · 줄 → 상세 → X · Esc', vp: 'D', start: '/schools', steps: [
    { click: sRow(SN), url: /\/schools\/c-sn$/, see: `aside[aria-label="${SN}"]`, text: 'g.eulji.ac.kr 외 1개' },
    { see: aside('학교 삭제하기') + ':disabled' },
    { click: 'aside >> [aria-label="닫기"]', url: /\/schools$/, gone: 'aside' },
    { click: sRow(UJ), url: /\/schools\/c-uj$/ },
    { press: 'Escape', url: /\/schools$/ },
  ] },
  { name: '학교 · 등록(꺼짐 → 채움 · 도메인 오류 · x 삭제) → 2.1.5 → 삭제 2.1.6 → 2.1.7', vp: 'D', start: '/schools', steps: [
    { click: 'button:has-text("학교 등록")', url: /\/schools\/new$/, see: '[role="dialog"][aria-label="학교 등록"]' },
    { see: dlg('등록하기') + ':disabled' },
    { fill: ['#school-name', DJ] },
    { fill: ['[aria-label="도메인 1"]', 'g.eulji.ac.kr'], see: dlg('등록하기') + ':enabled' },
    { click: dlg('도메인 추가'), see: '[aria-label="도메인 2"]' },
    { fill: ['[aria-label="도메인 2"]', 'abc@eulji'] },
    { click: dlg('등록하기'), text: '@ 뒤 주소만 입력해 주세요. 예: eulji.ac.kr', see: '[role="dialog"]' },
    { fill: ['[aria-label="도메인 2"]', 'g.eulji.ac.kr'] },
    { click: dlg('등록하기'), text: '이미 넣은 도메인이에요' },
    { click: '[role="dialog"] >> [aria-label="g.eulji.ac.kr 도메인 삭제"] >> nth=1', gone: '[aria-label="도메인 2"]' },
    { click: dlg('등록하기'), gone: '[role="dialog"]', url: /\/schools\/c-new-/, text: `${DJ}를 등록했어요` },
    { see: `[role="row"][aria-label="${DJ}"][aria-selected="true"]` },
    { see: aside('이 학교에 매장 등록하기'), text: '0곳' },
    { click: aside('학교 삭제하기'), see: `[role="dialog"][aria-label="${DJ}를 삭제할까요?"]` },
    { click: dlg('닫기'), gone: '[role="dialog"]' },
    { click: aside('학교 삭제하기'), see: '[role="dialog"]' },
    { click: dlg('삭제하기'), gone: '[role="dialog"]', url: /\/schools$/, text: `${DJ}를 삭제했어요` },
    { gone: `[role="row"][aria-label="${DJ}"]` },
  ] },
  { name: '학교 · 등록 창 [닫기]/Esc → 목록 · 같은 이름 막기', vp: 'D', start: '/schools/new', steps: [
    { click: dlg('닫기'), url: /\/schools$/, gone: '[role="dialog"]' },
    { click: 'button:has-text("학교 등록")', see: '[role="dialog"]' },
    { press: 'Escape', url: /\/schools$/, gone: '[role="dialog"]' },
    { click: 'button:has-text("학교 등록")', see: '[role="dialog"]' },
    { fill: ['#school-name', SN] },
    { fill: ['[aria-label="도메인 1"]', 'eulji.ac.kr'], text: '이미 등록한 학교예요' },
  ] },
  { name: '학교 · 수정 → 도메인 x 삭제 → 저장 → 상세 반영', vp: 'D', start: '/schools/c-sn', steps: [
    { click: aside('수정하기'), url: /\/schools\/c-sn\/edit$/, see: '[role="dialog"][aria-label="학교 정보 수정"]', text: '도메인을 삭제하면 그 도메인 메일로 가입한 회원은' },
    { click: '[role="dialog"] >> [aria-label="eulji.ac.kr 도메인 삭제"]', gone: '[aria-label="도메인 2"]' },
    { click: dlg('저장하기'), url: /\/schools\/c-sn$/, gone: '[role="dialog"]', text: '학교 정보를 저장했어요' },
    { see: `${sRow(SN)} >> text=g.eulji.ac.kr` },
    { gone: `${sRow(SN)} >> text=외 1개` },
  ] },
  { name: '학교 · 입점 매장 줄 → 매장 상세', vp: 'D', start: '/schools/c-sn', steps: [
    { click: aside('뉴밀레니엄관 카페'), url: /\/stores\/s-nm$/ },
  ] },
  { name: '학교 · 새 학교 → [이 학교에 매장 등록하기] → 매장 등록(학교 미리 선택)', vp: 'D', start: '/schools/new', steps: [
    { fill: ['#school-name', DJ] },
    { fill: ['[aria-label="도메인 1"]', 'g.eulji.ac.kr'] },
    { click: dlg('등록하기'), gone: '[role="dialog"]' },
    { click: aside('이 학교에 매장 등록하기'), url: /\/stores\/new\?campus=c-new-/ },
  ] },
  { name: '학교 · 검색 → 결과 없음 → 지우기', vp: 'D', start: '/schools', steps: [
    { fill: ['[aria-label="학교 찾기"]', '의정부'], gone: sRow(SN), see: sRow(UJ) },
    { fill: ['[aria-label="학교 찾기"]', '서울대'], text: '학교를 찾지 못했어요', url: /q=/ },
    { click: '[aria-label="지우기"]', see: sRow(SN) },
  ] },
  { name: '학교 · 태블릿 덮개 패널 바깥 누르면 닫힘', vp: 'T', start: '/schools', steps: [
    { click: sRow(SN), see: `aside[aria-label="${SN}"]` },
    { click: '.detail-dim', clickPos: { x: 100, y: 400 }, url: /\/schools$/ },
  ] },
  { name: '학교 · 모바일 줄 → 상세 → 수정 창 → ‹ · FAB → 등록 창', vp: 'M', start: '/schools', steps: [
    { click: `button:has-text("${SN}")`, url: /\/schools\/c-sn$/, text: '1,842명' },
    { see: '.m-cta >> button:has-text("학교 삭제하기"):disabled' },
    { click: 'button:has-text("수정하기")', see: '[role="dialog"][aria-label="학교 정보 수정"]' },
    { click: dlg('닫기'), gone: '[role="dialog"]' },
    { click: '[aria-label="뒤로"]', url: /\/schools$/ },
    { click: '[aria-label="학교 등록"]', see: '[role="dialog"][aria-label="학교 등록"]' },
  ] },
  { name: '학교 · 모바일 등록 → 목록 + 스낵바(Figma 연결: 2.1.3 모바일 → 2.1.1 모바일)', vp: 'M', start: '/schools', steps: [
    { click: '[aria-label="학교 등록"]', url: /\/schools\/new$/ },
    { fill: ['#school-name', DJ] },
    { fill: ['[aria-label="도메인 1"]', 'g.eulji.ac.kr'] },
    { click: dlg('등록하기'), url: /\/schools$/, gone: '[role="dialog"]', text: `${DJ}를 등록했어요` },
    { see: `button:has-text("${DJ}")` },
  ] },
  { name: '학교 · 내비 → 관리자 → 학교', vp: 'D', start: '/schools', steps: [
    { click: 'nav >> text=관리자', url: /\/admins$/ },
    { click: 'nav >> button:has-text("학교")', url: /\/schools$/ },
  ] },

  // ───────── 4.2 관리자 ─────────
  { name: '관리자 · 줄 → 상세 → X · 본인은 수정·초기화·비활성화 없음', vp: 'D', start: '/admins', steps: [
    { see: 'text=운영 담당은 정산·관리자 메뉴를 볼 수 없어요' },
    { click: sRow('한지우'), url: /\/admins\/jiwoo\.ops$/, see: 'aside[aria-label="한지우"]', text: '오늘 10:14 · 5번 잘못 입력' },
    { gone: 'text=운영 담당은 정산·관리자 메뉴를 볼 수 없어요' },
    { click: 'aside >> [aria-label="닫기"]', url: /\/admins$/ },
    { click: sRow('가을'), url: /\/admins\/gaeul\.admin$/ },
    { gone: aside('수정하기') }, { gone: aside('초기화') }, { gone: aside('계정 비활성화') },
  ] },
  { name: '관리자 · 추가(꺼짐 · 아이디 중복 · 형식) → 임시 비밀번호 → 새 줄 로그인 전', vp: 'D', start: '/admins', steps: [
    { click: 'button:has-text("관리자 추가")', url: /\/admins\/new$/, text: '사용 중 2명, 최대 5명이에요.' }, // 12/03: 사용 중 계정만 세요
    { see: dlg('추가하기') + ':disabled' },
    { fill: ['#admin-name', '윤서아'] },
    { fill: ['#admin-id', 'jiwoo.ops'], text: '이미 쓰는 아이디예요', see: dlg('추가하기') + ':disabled' },
    { fill: ['#admin-id', 'se oa'] },
    { click: dlg('추가하기'), text: '영문 소문자·숫자·점(.)만, 4~20자로 입력해 주세요' },
    { fill: ['#admin-id', 'seoa.ops'] },
    { click: dlg('추가하기'), url: /\/admins$/, see: '[role="dialog"][aria-label="윤서아 님 계정을 만들었어요"]', text: 'R4t8 Lm2w' },
    { click: dlg('복사'), text: '복사했어요' },
    { click: dlg('확인했어요'), gone: '[role="dialog"]' },
    { see: `${sRow('윤서아')} >> text=로그인 전` },
  ] },
  { name: '관리자 · 비밀번호 초기화 4.2.6 → 임시 비밀번호 4.2.9', vp: 'D', start: '/admins/jiwoo.ops', steps: [
    { click: aside('초기화'), see: '[role="dialog"][aria-label="한지우 님의 비밀번호를 초기화할까요?"]' },
    { click: dlg('닫기'), gone: '[role="dialog"]' },
    { click: aside('초기화'), see: '[role="dialog"]' },
    { click: dlg('초기화하기'), see: '[role="dialog"][aria-label="임시 비밀번호를 만들었어요"]', text: 'P9x3 Kd7v' },
    { click: dlg('확인했어요'), gone: '[role="dialog"]', text: '12월 1일 초기화' },
  ] },
  { name: '관리자 · 2차 비밀번호 잠금 풀기 4.2.7 → 4.2.10', vp: 'D', start: '/admins/jiwoo.ops', steps: [
    { click: aside('잠금 풀기'), see: '[role="dialog"][aria-label="한지우 님의 2차 비밀번호 잠금을 풀까요?"]' },
    { click: dlg('잠금 풀기'), gone: '[role="dialog"]', text: '2차 비밀번호 잠금을 풀었어요' },
    { see: 'aside >> text=잘못 입력한 횟수', gone: aside('잠금 풀기') },
  ] },
  { name: '관리자 · 비활성화 4.2.8 → 4.2.11 → 다시 사용하기 → 4.2.2', vp: 'D', start: '/admins/jiwoo.ops', steps: [
    { click: aside('계정 비활성화'), see: '[role="dialog"][aria-label="한지우 님의 계정을 비활성화할까요?"]' },
    { press: 'Escape', gone: '[role="dialog"]' },
    { click: aside('계정 비활성화'), see: '[role="dialog"]' },
    { click: dlg('비활성화하기'), gone: '[role="dialog"]', text: '계정을 비활성화했어요' },
    { see: `${sRow('한지우')} >> text=비활성` },
    { click: aside('다시 사용하기'), text: '계정을 다시 사용할 수 있어요' },
    { see: aside('계정 비활성화'), gone: `${sRow('한지우')} >> text=비활성` },
  ] },
  { name: '관리자 · 계정 정보 수정 4.2.5 → 이름 저장', vp: 'D', start: '/admins/minjae.ops', steps: [
    { click: aside('수정하기'), url: /\/minjae\.ops\/edit$/, see: '#admin-edit-id:disabled' },
    { fill: ['#admin-edit-name', '오민재2'] },
    { click: dlg('저장하기'), url: /\/admins\/minjae\.ops$/, text: '계정 정보를 저장했어요' },
    { see: sRow('오민재2') },
  ] },
  // 12/03: 사용 중 계정만 세요(서유진 비활성은 빼요) → 사용 중 2명에서 3명을 더해야 꽉 차요
  { name: '관리자 · 최대 인원 4.2.12 → [관리자 추가] 꺼짐 + Callout', vp: 'D', start: '/admins/new', steps: [
    { fill: ['#admin-name', '윤서아'] }, { fill: ['#admin-id', 'seoa.ops'] },
    { click: dlg('추가하기') }, { click: dlg('확인했어요'), gone: '[role="dialog"]' },
    { click: 'button:has-text("관리자 추가")', text: '사용 중 3명, 최대 5명이에요.' },
    { fill: ['#admin-name', '강도윤'] }, { fill: ['#admin-id', 'doyun.ops'] },
    { click: dlg('추가하기') }, { click: dlg('확인했어요'), gone: '[role="dialog"]' },
    { click: 'button:has-text("관리자 추가")', text: '사용 중 4명, 최대 5명이에요.' },
    { fill: ['#admin-name', '이하나'] }, { fill: ['#admin-id', 'hana.ops'] },
    { click: dlg('추가하기') }, { click: dlg('확인했어요'), gone: '[role="dialog"]' },
    { see: 'button:has-text("관리자 추가"):disabled', text: '사용 중인 운영 담당은 최대 5명이에요. 새로 추가하려면 쓰지 않는 계정을 비활성화해 주세요.' },
  ] },
  { name: '관리자 · 검색 → 결과 없음', vp: 'D', start: '/admins', steps: [
    { fill: ['[aria-label="관리자 찾기"]', 'minjae'], see: sRow('오민재'), gone: sRow('한지우') },
    { fill: ['[aria-label="관리자 찾기"]', 'zzz'], text: '관리자를 찾지 못했어요' },
  ] },
  { name: '관리자 · 모바일 줄 → 상세 → ‹ · FAB → 추가 창 → 닫기', vp: 'M', start: '/admins', steps: [
    { see: 'text=가을 (나)' },
    { click: 'button:has-text("한지우")', url: /\/admins\/jiwoo\.ops$/, see: '.m-cta >> button:has-text("계정 비활성화")' },
    { click: '[aria-label="뒤로"]', url: /\/admins$/ },
    { click: '[aria-label="관리자 추가"]', see: '[role="dialog"][aria-label="운영 담당 추가"]' },
    { click: dlg('닫기'), gone: '[role="dialog"]' },
  ] },
];
