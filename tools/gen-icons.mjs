// src/assets/icons/*.svg → src/ds/icons.generated.ts
// Next.js(webpack)는 Vite의 import.meta.glob(?raw)을 지원하지 않아서, 아이콘 svg 내용을 빌드 전에
// 미리 상수로 구워 둬요. 아이콘을 추가·수정하면 이 스크립트를 다시 돌려요: node tools/gen-icons.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const iconsDir = path.join(root, 'src/assets/icons');
const outFile = path.join(root, 'src/ds/icons.generated.ts');

const files = fs.readdirSync(iconsDir).filter(f => f.endsWith('.svg')).sort();

const entries = files.map(file => {
  const name = file.replace(/\.svg$/, '');
  const svg = fs.readFileSync(path.join(iconsDir, file), 'utf8');
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? '0 0 24 24';
  const body = svg
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/fill="(?!none)[^"]*"/g, 'fill="currentColor"')
    .replace(/\sfill-opacity="[^"]*"/g, '');
  return { name, viewBox, body };
});

const banner = `// 자동 생성: node tools/gen-icons.mjs (원본: src/assets/icons/*.svg) — 직접 고치지 않기\n`;
const body = entries
  .map(e => `  '${e.name}': { viewBox: ${JSON.stringify(e.viewBox)}, body: ${JSON.stringify(e.body)} },`)
  .join('\n');

const out = `${banner}export interface IconDef { viewBox: string; body: string }\n\nexport const ICONS: Record<string, IconDef> = {\n${body}\n};\n`;

fs.writeFileSync(outFile, out);
console.log(`아이콘 ${entries.length}개 → ${path.relative(root, outFile)}`);
