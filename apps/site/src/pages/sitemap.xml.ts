import type { APIRoute } from 'astro';
import { getPosts } from '../lib/posts';

// jekyll-sitemap 자리(/sitemap.xml)에 한 장으로 낸다.
// @astrojs/sitemap 은 sitemap-index.xml 로 내고 build.format 'file' 의 .html 주소와 맞추는 처리가 따로 필요해, 직접 쓴다.
// 고정 페이지: src/pages 의 최상위 .astro 를 자동으로 모은다. 공개 색인에서 뺄 페이지만 EXCLUDE 에 둔다.
const EXCLUDE = new Set(['system']); // 디자인 시스템 참고 화면

const pageFiles = Object.keys(import.meta.glob('./*.astro'));
const staticPaths = pageFiles
  .map((f) => f.replace(/^\.\//, '').replace(/\.astro$/, ''))
  .filter((n) => !n.startsWith('[') && !EXCLUDE.has(n))
  .map((n) => (n === 'index' ? '/' : `/${n}.html`))
  .sort();

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async ({ site }) => {
  const base = site!.href.replace(/\/$/, '');
  const posts = await getPosts();
  const urls = [
    ...posts.map((p) => ({ loc: base + encodeURI(p.url), lastmod: `${p.date}T00:00:00+00:00` })),
    ...staticPaths.map((p) => ({ loc: base + p, lastmod: '' })),
  ];
  const body = urls
    .map((u) => `<url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
    .join('\n');
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    body +
    '\n</urlset>\n';
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
