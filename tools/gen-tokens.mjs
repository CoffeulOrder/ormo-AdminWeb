// figma-export/variables.json + styles.json → src/styles/tokens.css
// Figma 변수 이름을 그대로 CSS 변수로 옮겨요. 색은 Light(:root)·Dark(.mode-dark) 두 모드.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { vars } = JSON.parse(fs.readFileSync(path.join(root, 'figma-export/variables.json'), 'utf8'));
const styles = JSON.parse(fs.readFileSync(path.join(root, 'figma-export/styles.json'), 'utf8'));

// 같은 이름이 두 라이브러리에 있을 수 있어요(값은 같음) → 이름으로 묶기
const byName = new Map();
for (const v of vars) if (!byName.has(v.name)) byName.set(v.name, v);

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function cssName(name) {
  const parts = name.split('/');
  if (parts[0] === 'Semantic') return '--' + slug(parts.slice(1).join(' '));            // Semantic/Text/Primary → --text-primary
  if (parts[0] === 'Base') return '--' + slug(parts[parts.length - 1]);                  // Base/Grey/Grey 700 → --grey-700
  return '--' + slug(parts[parts.length - 1]);                                            // Spacing/spacing-12 → --spacing-12
}
function resolve(name, mode, depth = 0) {
  const v = byName.get(name);
  if (!v || depth > 10) return null;
  let val = v.vals[mode] ?? v.vals[Object.keys(v.vals)[0]];
  if (val && typeof val === 'object' && val.alias) return resolve(val.alias, mode, depth + 1);
  return val;
}
function toRgba(hexa) {
  const [hex, a] = String(hexa).split('@');
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const al = a === undefined ? 1 : Number(a);
  return al >= 1 ? `#${hex.slice(1).toLowerCase()}` : `rgba(${r}, ${g}, ${b}, ${+al.toFixed(3)})`;
}

const light = [], dark = [], floats = [], strings = [];
const seen = new Set();
for (const [name, v] of [...byName.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const cn = cssName(name);
  if (seen.has(cn)) continue; seen.add(cn);
  if (v.type === 'COLOR') {
    const l = resolve(name, 'Light'), d = resolve(name, 'Dark');
    if (l) light.push(`  ${cn}: ${toRgba(l)}; /* ${name} */`);
    if (d) dark.push(`  ${cn}: ${toRgba(d)};`);
  } else if (v.type === 'FLOAT') {
    const val = resolve(name, 'Default');
    floats.push(`  ${cn}: ${val}px; /* ${name} */`);
  } else if (v.type === 'STRING') {
    const val = resolve(name, 'Default');
    strings.push(`  /* ${name}: ${val} */`);
  }
}

// 반응형 규칙 카드에서 제안된 레이아웃 값(DS 변수 아님 — 명세 'Spec · 반응형 규칙' 그대로)
const layout = [
  '  --layout-nav-width: 240px;',
  '  --layout-nav-rail-width: 72px;',
  '  --layout-top-bar-height-mobile: 56px;',
  '  --layout-detail-width: 440px;',
  '  --layout-dialog-width: 560px;',
  '  --layout-drawer-width: 280px;',
  '  --layout-sub-pane-width: 280px; /* Layout/sub-pane-width — 목록 옆 보조 목록 판(카테고리) */',
  '  --button-min-width: 96px; /* Component/button-min-width — 버튼 두 개가 나란할 때 보조 버튼 최소 폭 */',
];

// 텍스트 스타일 → 클래스 (.t-body-md-semibold)
const W = { Regular: 400, Medium: 500, SemiBold: 600, Bold: 700 };
const typo = [];
for (const s of styles.filter(s => s.type === 'TEXT').sort((a, b) => a.name.localeCompare(b.name))) {
  const cls = '.t-' + slug(s.name);
  const lh = s.lh.unit === 'PIXELS' ? `${s.lh.value}px` : s.lh.unit === 'PERCENT' ? `${s.lh.value}%` : 'normal';
  const ls = s.ls.unit === 'PERCENT' ? `${s.ls.value / 100}em` : `${s.ls.value}px`;
  typo.push(`${cls} { font-size: ${s.fz}px; line-height: ${lh}; font-weight: ${W[s.font.style] ?? 400}; letter-spacing: ${ls}; } /* ${s.name} */`);
}
const fx = [];
for (const s of styles.filter(s => s.type === 'EFFECT')) {
  const sh = s.effects.filter(e => e.t === 'DROP_SHADOW').map(e => `${e.x}px ${e.y}px ${e.r}px ${e.s || 0}px ${toRgba(e.c)}`).join(', ');
  const blur = s.effects.find(e => e.t === 'BACKGROUND_BLUR');
  fx.push(`  --effect-${slug(s.name)}-shadow: ${sh || 'none'};`);
  if (blur) fx.push(`  --effect-${slug(s.name)}-blur: ${blur.r / 2}px;`);
}

const out = `/* 자동 생성 — tools/gen-tokens.mjs (Figma ORMO DS 변수 ${byName.size}개). 직접 고치지 말고 다시 생성하세요. */
:root {
  --font-family-base: 'Pretendard', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
${strings.join('\n')}
${light.join('\n')}
${floats.join('\n')}
${layout.join('\n')}
${fx.join('\n')}
}
/* Figma에서 Color 컬렉션을 Dark 모드로 둔 레이어(예: 선택된 칩의 ⌄)에 붙여요 */
.mode-dark {
${dark.join('\n')}
}
${typo.join('\n')}
`;
fs.mkdirSync(path.join(root, 'src/styles'), { recursive: true });
fs.writeFileSync(path.join(root, 'src/styles/tokens.css'), out);
console.log('tokens.css', light.length, 'colors', floats.length, 'floats', typo.length, 'text styles');
