#!/usr/bin/env node
// 배포 전 가드: _posts 의 모든 글이 Jekyll 과 같은 주소로 빌드 결과에 있는지 확인한다.
// 주소 규칙은 apps/site/src/lib/posts.ts 와 같다:
//   /{카테고리 소문자}/{연}/{월}/{일}/{파일명에서 날짜를 뺀 것, 공백은 -}.html
// 사용: node scripts/check-post-urls.mjs [dist 경로]   (기본 apps/site/dist, 저장소 루트 기준)
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const postsDir = join(root, '_posts');
const distDir = resolve(root, process.argv[2] ?? 'apps/site/dist');

if (!existsSync(distDir) || !statSync(distDir).isDirectory()) {
  console.error(`dist 폴더가 없다: ${distDir}`);
  process.exit(1);
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    if (d.isDirectory()) return walk(p);
    return d.isFile() && d.name.endsWith('.md') ? [p] : [];
  });
}

// frontmatter 의 categories 첫 값을 읽는다. 스칼라 · [a, b] · 블록 목록(- a)을 받는다.
function firstCategory(text) {
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) return '';
  const lines = fm[1].split(/\r?\n/);
  const i = lines.findIndex((l) => /^categories\s*:/.test(l));
  if (i < 0) return '';
  const unquote = (s) => s.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
  const v = lines[i].replace(/^categories\s*:/, '').trim();
  if (v.startsWith('[')) return unquote(v.replace(/^\[|\]$/g, '').split(',')[0] ?? '');
  if (v) return unquote(v);
  const item = lines.slice(i + 1).find((l) => /^\s*-\s+/.test(l));
  return item ? unquote(item.replace(/^\s*-\s+/, '')) : '';
}

const files = walk(postsDir);
const missing = [];
const bad = [];
for (const f of files) {
  const name = basename(f).replace(/\.md$/, '');
  const m = name.match(/^(\d{4})-(\d{2})-(\d{2})-(.+)$/);
  if (!m) { bad.push(f); continue; }
  const [, y, mo, d, rest] = m;
  const category = firstCategory(readFileSync(f, 'utf8')).toLowerCase();
  const url = `/${category}/${y}/${mo}/${d}/${rest.replace(/\s+/g, '-')}.html`;
  if (!existsSync(join(distDir, ...url.split('/').filter(Boolean)))) missing.push({ url, f });
}

console.log(`글 ${files.length}개 검사 · dist=${distDir}`);
for (const f of bad) console.error(`날짜 없는 파일명: ${f}`);
for (const { url, f } of missing) console.error(`없음: ${url}  ← ${f}`);
if (bad.length || missing.length || files.length === 0) {
  console.error(`실패: 누락 ${missing.length} · 파일명 오류 ${bad.length}`);
  process.exit(1);
}
console.log(`통과: ${files.length}/${files.length} 주소가 dist 에 있다`);
