import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')) as {
  headers: { source: string; headers: { key: string; value: string }[] }[];
};
const everywhere = new Map(vercel.headers.find((h) => h.source === '/(.*)')!.headers.map((h) => [h.key, h.value]));
const csp = new Map(everywhere.get('Content-Security-Policy')!.split(';').map((d) => {
  const [name, ...values] = d.trim().split(/\s+/);
  return [name, values] as const;
}));

test('index.html has no inline script, because the policy refuses them', () => {
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    assert.match(attrs, /\bsrc=/);
    assert.equal(body.trim(), '');
  }
  assert.doesNotMatch(html, /\son[a-z]+=["']/i);
});

test('scripts may come only from this site and the Google tag, never inline or from eval', () => {
  assert.deepEqual(csp.get('default-src'), ["'self'"]);
  for (const v of csp.get('script-src')!) assert.ok(v === "'self'" || v.startsWith('https://www.googletagmanager.com/g'), v);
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
  assert.match(everywhere.get('Permissions-Policy')!, /camera=\(\)/);
  assert.match(everywhere.get('Strict-Transport-Security')!, /max-age=\d{8}/);
});
