// Figma 프로토타입 연결이 앱에서도 똑같이 움직이는지 확인해요.
// 사용: node tools/flows.mjs [이름 일부]
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:5180';
const D = { width: 1440, height: 900 }, T = { width: 1024, height: 768 }, M = { width: 390, height: 844 };
const row = n => `[role="row"][aria-label="${n}번 주문"]`;
const TIMEOUT = 5000;

// 한 흐름 = 시작 주소 + [동작, 확인] 목록. 확인: url(정규식) · see(보여야 함) · gone(없어야 함) · text(본문에 글)
export const FLOWS = [
  { name: '로그인 · 틀림 → 오류 · 맞음 → 대시보드', vp: D, start: '/login', steps: [
    { fill: ['#login-id', 'gaeul.admin'] },
    { fill: ['#login-pw', 'wrong'] },
    { click: 'button:has-text("로그인")', text: '아이디나 비밀번호를 다시 확인해 주세요' },
    { fill: ['#login-pw', 'ormo-demo'] },
    { click: 'button:has-text("로그인")', url: /\/dashboard$/ },
  ] },
  // 사장님 흐름은 12/03 v3로 tools/flows/c-owners.mjs에 옮겼어요(2차 비밀번호 = 공통 PIN 창, 수수료는 매장 상세로)
  { name: '매장 · 줄 → 탭 → 영업시간 저장 · 지점 계정 잠금 풀기 · 임시 비밀번호', vp: D, start: '/stores', steps: [
    { click: '[role="row"]:has-text("뉴밀레니엄관 카페")', url: /\/stores\/s-nm$/ },
    { click: '[role="tab"]:has-text("영업시간")', url: /\/stores\/s-nm\/hours$/ },
    { click: 'aside >> button:has-text("저장하기")', text: '영업시간을 저장했어요' },
    { click: '[role="tab"]:has-text("지점 계정")', url: /\/stores\/s-nm\/account$/ },
    { click: 'aside >> button:has-text("비밀번호 초기화")', see: '[role="dialog"]' },
    { click: '[role="dialog"] >> button:has-text("확인했어요")', gone: '[role="dialog"]' },
    { click: 'aside >> button:has-text("잠금 풀기")', text: '잠금을 풀었어요' },
    { click: '[role="tab"]:has-text("기본 정보")', url: /\/stores\/s-nm$/ },
    { click: 'aside >> [aria-label^="사장님"]', url: /\/owners\/o-psj$/ },
  ] },
  { name: '매장 · 매장 등록 → 단계 표시', vp: D, start: '/stores', steps: [
    { click: 'button:has-text("매장 등록")', url: /\/stores\/new$/, see: '[role="list"][aria-label^="매장 등록 1/6"]' },
  ] },
  { name: '메뉴 · 줄 → 상세 → 옵션 탭 → 옵션 그룹 창 → 닫기 → X', vp: D, start: '/menus', steps: [
    { click: '[role="row"]:has-text("아메리카노")', url: /\/menus\/m-americano/ },
    { click: '[role="tab"]:has-text("옵션")', url: /\/menus\/m-americano\/options/ },
    { click: 'aside >> button:has-text("사이즈")', see: '[role="dialog"]' },
    { click: '[role="dialog"] >> button:has-text("닫기")', gone: '[role="dialog"]' },
    { click: 'aside >> [aria-label="닫기"]', url: /\/menus(\?|$)/ },
  ] },
  { name: '메뉴 · 고객 앱 스위치 끄면 숨김', vp: D, start: '/menus', steps: [
    { click: '[role="row"]:has-text("아메리카노") >> [role="switch"]', see: '[role="row"]:has-text("아메리카노") >> text=숨김' },
  ] },
  { name: '주문 · 내비 → 매장/사장님/메뉴', vp: D, start: '/orders', steps: [
    { click: 'nav >> text="매장"', url: /\/stores$/ },
    { click: 'nav >> text=주문 조회', url: /\/orders$/ },
    { click: 'nav >> text=사장님', url: /\/owners$/ },
    { click: 'nav >> text=메뉴 관리', url: /\/menus$/ },
  ] },
  { name: '주문 · 줄 → 상세 → X', vp: D, start: '/orders', steps: [
    { click: row(25), url: /\/orders\/od-0025/, see: 'aside[aria-label="25번 주문"]' },
    { click: 'aside >> [aria-label="닫기"]', url: /\/orders$/, gone: 'aside[aria-label="25번 주문"]' },
  ] },
  { name: '주문 · 매장 [보기] → 매장 상세', vp: D, start: '/orders/od-0025', steps: [
    { click: 'aside >> button:has-text("보기") >> nth=0', url: /\/stores\/s-bs$/ },
  ] },
  { name: '주문 · 환불 창 닫기 / 환불', vp: D, start: '/orders/od-0025', steps: [
    { click: 'aside >> button:has-text("환불하기")', see: '[role="dialog"]' },
    { click: '[role="dialog"] >> button:has-text("닫기")', gone: '[role="dialog"]' },
    { click: 'aside >> button:has-text("환불하기")', see: '[role="dialog"]' },
    { press: 'Escape', gone: '[role="dialog"]' },
    { click: 'aside >> button:has-text("환불하기")', see: '[role="dialog"]' },
    { click: '[role="dialog"] >> text=기타', see: '[role="dialog"] >> button:has-text("7,000원 환불하기"):disabled' },
    { fill: ['#refund-memo', '음료를 다시 드렸어요'], see: '[role="dialog"] >> button:has-text("7,000원 환불하기"):enabled' },
    { click: '[role="dialog"] >> button:has-text("7,000원 환불하기")', gone: '[role="dialog"]', text: '환불했어요. 고객에게 알림을 보냈어요' },
    { see: 'aside >> text=7,000원을 환불했어요' },
  ] },
  { name: '주문 · 정산 끝난 주문은 환불 못 함', vp: D, start: '/orders/od-0012?from=2026-10-01&to=2026-10-31', steps: [
    { see: 'aside >> button:has-text("환불하기"):disabled', text: '정산이 확정된 달의 주문이라 환불할 수 없어요' },
  ] },
  { name: '주문 · 결과 없음 → 30일에서 찾기', vp: D, start: '/orders', steps: [
    { fill: ['[aria-label="주문 찾기"]', '1124-9999'], text: '주문을 찾지 못했어요' },
    { click: 'button:has-text("최근 30일에서 찾기")', url: /period=30d/ },
  ] },
  { name: '주문 · 기간 칩 → 직접 입력', vp: D, start: '/orders', steps: [
    { click: 'button:has-text("최근 7일")', see: '[role="menu"]' },
    { click: '[role="menu"] >> text=직접 입력', see: '[role="dialog"][aria-label="기간 직접 입력"]' },
    { fill: ['#period-from', '2026-10-01'] },
    { fill: ['#period-to', '2026-10-31'] },
    { click: '[role="dialog"] >> button:has-text("적용하기")', url: /from=2026-10-01&to=2026-10-31/, text: '10월 1일 ~ 31일' },
  ] },
  { name: '주문 · 태블릿 덮개 패널 바깥 누르면 닫힘', vp: T, start: '/orders', steps: [
    { click: row(25), see: 'aside[aria-label="25번 주문"]' },
    { click: '.detail-dim', clickPos: { x: 100, y: 400 }, url: /\/orders$/ },
  ] },
  { name: '주문 · 모바일 ☰ 덮개 내비 · 줄 → 상세 → ‹', vp: M, start: '/orders', steps: [
    { click: '[aria-label="메뉴 열기"]', see: 'nav[aria-label="관리자 메뉴"]' },
    { click: '.app-overlay', clickPos: { x: 340, y: 400 }, gone: 'nav[aria-label="관리자 메뉴"]' },
    { click: 'button:has-text("25번 · 범석관 카페")', url: /\/orders\/od-0025/ },
    { click: '[aria-label="뒤로"]', url: /\/orders$/ },
    { click: '[aria-label="메뉴 열기"]', see: 'nav[aria-label="관리자 메뉴"]' },
    { click: 'nav >> text="매장"', url: /\/stores$/ },
  ] },
];

// 12/03: 구역별 흐름은 tools/flows/<구역>.mjs (export default [ { name, vp, start, steps } ])
import fs from 'node:fs';
for (const f of fs.readdirSync(new URL('./flows/', import.meta.url)).filter(f => f.endsWith('.mjs')).sort()) {
  const m = await import(new URL('./flows/' + f, import.meta.url));
  FLOWS.push(...m.default.map(x => ({ ...x, vp: typeof x.vp === 'string' ? { D, T, M }[x.vp] : x.vp })));
}
const only = process.argv.slice(2);
const browser = await chromium.launch();
let fails = 0;
for (const f of FLOWS.filter(f => !only.length || only.some(o => f.name.includes(o)))) {
  const ctx = await browser.newContext({ viewport: f.vp, reducedMotion: 'reduce' });
  // 12/03: 앱 시계 고정(src/data/clock.ts) — 시나리오 now > ORMO_NOW > DATA_BASE
  await ctx.addInitScript(n => { try { sessionStorage.setItem('ormo-now', n); } catch {} }, f.now || process.env.ORMO_NOW || '2026-12-01T14:20:00+09:00');
  // 12/03 권한: 로그인 세션을 미리 넣어요(src/auth/session.ts) — 기본 최고 관리자 · 흐름의 session: null이면 로그인 전 · 이미 있으면 그대로
  await ctx.addInitScript(s => { try { if (s && !sessionStorage.getItem('ormo-admin-session')) sessionStorage.setItem('ormo-admin-session', s); } catch {} }, f.session === undefined ? '{"id":"gaeul.admin","role":"owner"}' : f.session);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(BASE + f.start, { waitUntil: 'networkidle' });
  let ok = true, msg = '';
  let si = 0;
  try {
    for (const s of f.steps) {
      si++;
      if (s.click) await page.locator(s.click).first().click({ ...(s.clickPos ? { position: s.clickPos } : {}), timeout: TIMEOUT });
      if (s.fill) await page.locator(s.fill[0]).first().fill(s.fill[1]);
      if (s.press) await page.keyboard.press(s.press);
      await page.waitForTimeout(250);
      if (s.url && !s.url.test(page.url())) throw new Error(`주소 ${page.url()} ≠ ${s.url}`);
      if (s.see) await page.locator(s.see).first().waitFor({ state: 'visible', timeout: 2000 });
      if (s.gone) await page.locator(s.gone).first().waitFor({ state: 'hidden', timeout: 2000 });
      if (s.text) await page.getByText(s.text).first().waitFor({ state: 'visible', timeout: 2000 });
    }
    if (errors.length) throw new Error('페이지 오류: ' + errors[0]);
  } catch (e) { ok = false; msg = `${si}단계: ` + String(e.message || e).split('\n')[0]; }
  if (!ok) fails++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${f.name}${ok ? '' : ' — ' + msg}`);
  await ctx.close();
}
await browser.close();
process.exit(fails ? 1 : 0);
