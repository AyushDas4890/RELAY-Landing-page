import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { FILES, renderPage } from '../build/pages.ts';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')) as {
  cleanUrls?: boolean; trailingSlash?: boolean; rewrites?: unknown[]; routes?: unknown[];
  headers: { source: string; headers: { key: string; value: string }[] }[];
};
const everywhere = new Map(vercel.headers.find((h) => h.source === '/(.*)')!.headers.map((h) => [h.key, h.value]));
const csp = new Map(everywhere.get('Content-Security-Policy')!.split(';').map((d) => {
  const [name, ...values] = d.trim().split(/\s+/);
  return [name, values] as const;
}));

// JSON-LD is the one exception: it is data for search engines, which browsers never run and the policy ignores.
const JSON_LD = ' type="application/ld+json"';
const refusesInline = (page: string, name: string) => {
  for (const [, attrs, body] of page.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (attrs === JSON_LD) { JSON.parse(body); continue; }
    assert.match(attrs, /\bsrc=/, name);
    assert.equal(body.trim(), '', name);
  }
  assert.doesNotMatch(page, /\son[a-z]+=["']/i, name);
};

test('index.html has no inline script, because the policy refuses them', () => refusesInline(html, 'index.html'));

test('the pages the build makes from it have none either', () => {
  for (const { path, file } of FILES) refusesInline(renderPage(html, path, 'https://example.com'), file);
});

test('no rule catches every path, so an unknown one gets 404.html with status 404', () => {
  assert.equal(vercel.rewrites, undefined);
  assert.equal(vercel.routes, undefined);
  assert.equal(vercel.cleanUrls, true);
  assert.equal(vercel.trailingSlash, false);
  assert.ok(FILES.some((f) => f.file === '404.html'));
});

test('only files whose names change with their content are cached for good', () => {
  const cached = vercel.headers.filter((h) => h.headers.some((x) => x.key === 'Cache-Control' && /immutable/.test(x.value)));
  assert.deepEqual(cached.map((h) => h.source).sort(), ['/assets/(.*)', '/fonts/(.*)']);
  for (const h of cached) assert.match(h.headers[0].value, /max-age=31536000/);
  // Vite hashes /assets. A font keeps the name it has here, so that has to carry a version.
  for (const f of readdirSync(new URL('../public/fonts/', import.meta.url))) assert.match(f, /-v\d+\.woff2$|^OFL-.*\.txt$/);
  // Vercel refuses the whole deployment over an entry with any other shape.
  for (const h of vercel.headers) for (const x of h.headers) assert.deepEqual(Object.keys(x), ['key', 'value']);
});

test('scripts may come only from this site and the Google tag, never inline or from eval', () => {
  assert.deepEqual(csp.get('default-src'), ["'self'"]);
  for (const v of csp.get('script-src')!) assert.ok(v === "'self'" || v.startsWith('https://www.googletagmanager.com/g'), v);
  assert.ok(csp.get('script-src')!.length <= 3);
  for (const d of ['frame-src', 'object-src', 'base-uri', 'frame-ancestors']) assert.deepEqual(csp.get(d), ["'none'"], d);
});

test('every script, stylesheet and font host in index.html is allowed by the policy', () => {
  const allowed = (directive: string, url: string) => csp.get(directive)!.some((v) => v.startsWith('https://') && url.startsWith(v));
  for (const [, url] of html.matchAll(/<script[^>]*\ssrc="(https:[^"]+)"/g)) assert.ok(allowed('script-src', url), url);
  for (const [, url] of html.matchAll(/<link rel="stylesheet" href="(https:[^"]+)"/g)) assert.ok(allowed('style-src', url), url);
});

test('the other browser protections are on', () => {
  assert.equal(everywhere.get('X-Frame-Options'), 'DENY');
  assert.equal(everywhere.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(everywhere.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
  assert.equal(everywhere.get('Cross-Origin-Opener-Policy'), 'same-origin');
  assert.match(everywhere.get('Permissions-Policy')!, /camera=\(\)/);
  assert.match(everywhere.get('Strict-Transport-Security')!, /max-age=\d{8}/);
});
