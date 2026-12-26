import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const boot = readFileSync(new URL('../public/boot.js', import.meta.url), 'utf8');

// Runs boot.js against a stub page at `href`; returns what reached dataLayer and which scripts it fetched.
function visit(href: string, { idle = true } = {}) {
  const scripts: string[] = [], onLoad: (() => void)[] = [], delayed: (() => void)[] = [];
  const page: Record<string, unknown> = {
    location: new URL(href, 'https://relay.example'),
    localStorage: { getItem: () => null },
    matchMedia: () => ({ matches: false }),
    addEventListener: (_: string, fn: () => void) => onLoad.push(fn),
    setTimeout: (fn: () => void) => delayed.push(fn),
    document: { documentElement: { setAttribute() {} }, createElement: () => ({}), head: { appendChild: (s: { src: string }) => scripts.push(s.src) } },
  };
  if (idle) page.requestIdleCallback = (fn: () => void) => delayed.push(fn);
  page.window = page;
  runInNewContext(boot, page);
  const before = scripts.length;
  onLoad.forEach((fn) => fn());
  delayed.forEach((fn) => fn());
  return { before, scripts, events: (page.dataLayer as unknown[]).length };
}

test('the Google tag is fetched once, after the page has loaded', () => {
  for (const idle of [true, false]) {
    const { before, scripts, events } = visit('/', { idle });
    assert.equal(before, 0);
    assert.deepEqual(scripts, ['https://www.googletagmanager.com/gtm.js?id=GTM-KDVRDZZX']);
    assert.equal(events, 1);
  }
  assert.equal(visit('/help/reset-password').scripts.length, 1);
});

test('a password reset address never reaches the Google tag or dataLayer', () => {
  for (const href of ['/reset?token=abc', '/reset/?token=abc', '/reset//?token=abc', '/RESET?token=abc', '/%72eset?token=abc', '/reset', '/reset/%', '/?token=abc', '/#token=abc'])
    assert.deepEqual(visit(href), { before: 0, scripts: [], events: 0 }, href);
});
