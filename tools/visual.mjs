// Figma 화면(PNG 1x)과 앱 화면을 같은 크기로 찍어 픽셀을 비교해요.
// 사용: node tools/visual.mjs [화면 키 일부 ...]   (예: node tools/visual.mjs 39260 41558)
// 결과: tools/visual-out/<키>.png = [Figma | 앱 | 다른 곳(빨강)] , 콘솔에 다른 픽셀 비율
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { SCENARIOS } from './scenarios.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const outDir = path.join(root, 'tools/visual-out');
fs.mkdirSync(outDir, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:5180';
const SCALE = Number(process.env.SCALE || 1);
const only = process.argv.slice(2);
const list = SCENARIOS.filter(s => !only.length || only.some(o => s.key.includes(o) || s.name.includes(o)));

const browser = await chromium.launch();
const results = [];
for (const sc of list) {
  const golden = PNG.sync.read(fs.readFileSync(path.join(root, `figma-export/png/${sc.key}@${SCALE}x.png`)));
  const { width: w, height: h } = golden;
  const ctx = await browser.newContext({ viewport: { width: w / SCALE, height: h / SCALE }, deviceScaleFactor: SCALE, reducedMotion: 'reduce' });
  // 12/03: 앱 시계 고정(src/data/clock.ts) — 시나리오 now > ORMO_NOW > DATA_BASE
  await ctx.addInitScript(n => { try { sessionStorage.setItem('ormo-now', n); } catch {} }, sc.now || process.env.ORMO_NOW || '2026-12-01T14:20:00+09:00');
  // 12/03 권한: 로그인 세션을 미리 넣어요(src/auth/session.ts) — 기본 최고 관리자 · 시나리오의 session: null이면 로그인 전
  await ctx.addInitScript(s => { try { if (s && !sessionStorage.getItem('ormo-admin-session')) sessionStorage.setItem('ormo-admin-session', s); } catch {} }, sc.session === undefined ? '{"id":"gaeul.admin","role":"owner"}' : sc.session);
  const page = await ctx.newPage();
  await page.goto(BASE + sc.url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  for (const st of sc.steps || []) {
    if (st.click) await page.locator(st.click).first().click();
    if (st.fill) await page.locator(st.fill[0]).first().fill(st.fill[1]);
    if (st.press) await page.keyboard.press(st.press);
    if (st.focus) await page.locator(st.focus).first().focus();
    if (st.eval) await page.evaluate(st.eval);
    await page.waitForTimeout(st.wait ?? 120);
  }
  if (sc.blur !== false) await page.evaluate(() => (document.activeElement)?.blur?.());
  await page.mouse.move(w / SCALE - 1, h / SCALE - 1);
  await page.waitForTimeout(150);
  const shot = PNG.sync.read(await page.screenshot({ fullPage: false }));
  const diff = new PNG({ width: w, height: h });
  const n = pixelmatch(golden.data, shot.data, diff.data, w, h, { threshold: 0.12, includeAA: false, alpha: 0.25 });
  const pct = (n / (w * h)) * 100;
  // 나란히 붙인 그림
  const sbs = new PNG({ width: w * 3, height: h });
  for (let y = 0; y < h; y++) {
    golden.data.copy(sbs.data, (y * w * 3) * 4, (y * w) * 4, (y * w + w) * 4);
    shot.data.copy(sbs.data, (y * w * 3 + w) * 4, (y * w) * 4, (y * w + w) * 4);
    diff.data.copy(sbs.data, (y * w * 3 + 2 * w) * 4, (y * w) * 4, (y * w + w) * 4);
  }
  const sfx = SCALE === 1 ? '' : `@${SCALE}x`;
  fs.writeFileSync(path.join(outDir, `${sc.key}${sfx}.png`), PNG.sync.write(sbs));
  fs.writeFileSync(path.join(outDir, `${sc.key}${sfx}.app.png`), PNG.sync.write(shot));
  results.push({ key: sc.key, name: sc.name, pct: +pct.toFixed(2) });
  console.log(`${pct.toFixed(2).padStart(6)}%  ${sc.key}  ${sc.name}`);
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(outDir, `results${SCALE === 1 ? '' : '@' + SCALE + 'x'}.json`), JSON.stringify(results, null, 2));
