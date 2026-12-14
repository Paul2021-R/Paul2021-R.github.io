import type { APIRoute } from 'astro';
import { getPosts } from '../lib/posts';

// jekyll-feed 와 같은 주소 · 같은 형식(Atom)으로 낸다.
// 글 id 를 jekyll-feed 규칙(절대 주소에서 .html 을 뺀 것)과 맞춰, 구독기가 이미 받은 글을 새 글로 다시 띄우지 않게 한다.
const TITLE = "Paul's Archives";
const SUBTITLE =
  '성장하는 개발자, 소통하는 개발자, 빠른 적용을 최 우선으로 삼는 개발자. 다음을 항상 생각하며, 개발 속에서 가치를 만들어내는 것을 목표로 합니다.';
const AUTHOR = 'Paul2021-R';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

export const GET: APIRoute = async ({ site }) => {
  const base = site!.href.replace(/\/$/, '');
  const posts = await getPosts();
  const iso = (d: string) => `${d}T00:00:00+00:00`;
  const updated = posts.length ? iso(posts[0].date) : new Date().toISOString();

  // jekyll-feed와 같은 최근 10건만 낸다(구독기에 옛 글이 새 글로 쏟아지지 않게)
  const entries = posts.slice(0, 10).map((p) => {
    const href = base + encodeURI(p.url);
    const summary = str(p.data['custom-excerpt']) || str(p.data.subtitle);
    const tags = str(p.data.tags).split(/\s+/).filter(Boolean);
    const cats = [...new Set([p.category, ...tags].filter(Boolean))];
    return [
      '<entry>',
      `<title type="html">${esc(p.data.title)}</title>`,
      `<link href="${esc(href)}" rel="alternate" type="text/html" title="${esc(p.data.title)}" />`,
      `<published>${iso(p.date)}</published>`,
      `<updated>${iso(p.date)}</updated>`,
      `<id>${esc(href.replace(/\.html$/, ''))}</id>`,
      `<author><name>${esc(AUTHOR)}</name></author>`,
      ...cats.map((c) => `<category term="${esc(c)}" />`),
      summary ? `<summary type="html">${esc(summary)}</summary>` : '',
      '</entry>',
    ].join('');
  });

  const xml =
    '<?xml version="1.0" encoding="utf-8"?>' +
    '<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="ko">' +
    `<link href="${base}/feed.xml" rel="self" type="application/atom+xml" />` +
    `<link href="${base}/" rel="alternate" type="text/html" hreflang="ko" />` +
    `<updated>${updated}</updated>` +
    `<id>${base}/feed.xml</id>` +
    `<title type="html">${esc(TITLE)}</title>` +
    `<subtitle>${esc(SUBTITLE)}</subtitle>` +
    `<author><name>${esc(AUTHOR)}</name></author>` +
    entries.join('\n') +
    '</feed>\n';

  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
