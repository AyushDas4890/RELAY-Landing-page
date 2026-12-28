import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FILES, HEAD_MARK, INDEXED, escapeHtml, headTags, metaAt, renderPage, robots, siteOrigin, sitemap, staticBody } from '../build/pages.ts';
import { ARTICLES } from './help.ts';
import { MORE, PAGES, routeFrom } from './routes.ts';

const ORIGIN = 'https://example.com';
const shell = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('there is one file for every page, every help article, the reset link and the 404 page', () => {
  assert.equal(FILES.length, 1 + PAGES.length + MORE.length + ARTICLES.length + 2);
  assert.equal(new Set(FILES.map((f) => f.file)).size, FILES.length);
  assert.equal(FILES[0].file, 'index.html');
  assert.ok(FILES.some((f) => f.path === '/help/sign-in' && f.file === 'help/sign-in.html'));
  for (const path of INDEXED) assert.ok(!['notfound', 'reset'].includes(routeFrom(path)), path);
});

test('every page has its own title and description, short enough to show whole', () => {
  for (const key of ['title', 'description', 'canonical'] as const) assert.equal(new Set(INDEXED.map((p) => metaAt(p)[key])).size, INDEXED.length, key);
  for (const p of INDEXED) {
    assert.equal(metaAt(p).canonical, p);
    assert.ok(metaAt(p).description.length <= 170, p);
    assert.ok(metaAt(p).title.length <= 80, p);
  }
});

test('the same address with a trailing slash is the same page', () => {
  assert.deepEqual(metaAt('/overview/'), metaAt('/overview'));
  assert.deepEqual(metaAt('/help/'), metaAt('/help'));
  assert.deepEqual(metaAt('/help/sign-in/'), metaAt('/help/sign-in'));
});

test('reset links, unknown pages and unknown articles stay out of search results', () => {
  for (const p of ['/reset', '/404', '/no-such-page', '/help/no-such-article', '/help/a/b']) {
    assert.equal(metaAt(p).canonical, null, p);
    const head = headTags(p, ORIGIN);
    assert.match(head, /name="robots" content="noindex"/);
    assert.doesNotMatch(head, /canonical|og:url/);
  }
  assert.doesNotMatch(headTags('/', ORIGIN), /noindex/);
});

test('tags that need a full address appear only when the site address is known', () => {
  const known = headTags('/docs', ORIGIN);
  assert.match(known, /<link rel="canonical" href="https:\/\/example\.com\/docs" \/>/);
  assert.match(known, /property="og:image" content="https:\/\/example\.com\/og\.png"/);
  const unknown = headTags('/docs', '');
  assert.doesNotMatch(unknown, /canonical|og:url|og:image|undefined/);
  assert.match(unknown, /property="og:title"/);
  assert.doesNotMatch(robots(''), /Sitemap/);
  assert.match(robots(ORIGIN), /Sitemap: https:\/\/example\.com\/sitemap\.xml/);
});

test('the site address comes from SITE_URL, then Vercel, and a wrong one stops the build', () => {
  assert.equal(siteOrigin({}), '');
  assert.equal(siteOrigin({ SITE_URL: ' ', VERCEL_PROJECT_PRODUCTION_URL: 'relay.example.com' }), 'https://relay.example.com');
  assert.equal(siteOrigin({ SITE_URL: 'https://a.example/', VERCEL_PROJECT_PRODUCTION_URL: 'b.example' }), 'https://a.example');
  assert.equal(siteOrigin({ SITE_URL: 'http://localhost:4173' }), 'http://localhost:4173');
  for (const bad of ['https://a.example/site', 'ftp://a.example', 'not a url', 'https://a.example?x=1']) assert.throws(() => siteOrigin({ SITE_URL: bad }), /SITE_URL/, bad);
});

test('text is escaped wherever it lands', () => {
  assert.equal(escapeHtml(`<a href="x" title='y'>&`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;');
  // The tags in the page are only the ones build/pages.ts writes; anything from the copy would add to them.
  const written = new Set(['a', 'code', 'div', 'h1', 'h2', 'li', 'main', 'nav', 'ol', 'p', 'ul']);
  for (const p of INDEXED) for (const [, tag] of staticBody(p).matchAll(/<\/?([a-z0-9]+)/gi)) assert.ok(written.has(tag), `${p}: <${tag}>`);
  assert.match(headTags('/', ORIGIN), /Relay puts your team&#39;s chat/);
});

test('help articles carry their whole text, with code marked up', () => {
  for (const a of ARTICLES) {
    const html = staticBody(`/help/${a.slug}`);
    for (const b of a.body) if ('h' in b) assert.ok(html.includes(`<h2>${escapeHtml(b.h)}</h2>`), a.slug);
    assert.doesNotMatch(html, /`/, a.slug);
  }
});

test('a page is index.html with its own head and body, and a changed index.html is refused', () => {
  const page = renderPage(shell, '/help/sign-in', ORIGIN);
  assert.ok(!page.includes(HEAD_MARK));
  assert.equal(page.match(/<title>/g)?.length, 1);
  assert.equal(page.match(/<h1>/g)?.length, 1);
  assert.match(page, /<script type="module" src="\/src\/main\.tsx">/);
  assert.throws(() => renderPage('<html></html>', '/', ORIGIN), /index\.html must contain/);
});

test('the sitemap lists every page once', () => {
  assert.deepEqual([...sitemap(ORIGIN).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]), INDEXED.map((p) => ORIGIN + p));
});
