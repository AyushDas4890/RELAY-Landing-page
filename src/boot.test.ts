import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const boot = readFileSync(new URL('../public/boot.js', import.meta.url), 'utf8');

// Runs boot.js against a stub page at `href`; returns what reached dataLayer and which scripts it fetched.
function visit(href: string, { idle = true, choice = 'yes' as string | null, accept = 0 } = {}) {
  const scripts: string[] = [], onLoad: (() => void)[] = [], onAccept: (() => void)[] = [], delayed: (() => void)[] = [];
  const page: Record<string, unknown> = {
    location: new URL(href, 'https://relay.example'),
    localStorage: { getItem: (key: string) => (key === 'relay.cookies' ? choice : null) },
    matchMedia: () => ({ matches: false }),
    addEventListener: (name: string, fn: () => void) => (name === 'load' ? onLoad : onAccept).push(fn),
    setTimeout: (fn: () => void) => delayed.push(fn),
    document: { documentElement: { setAttribute() {} }, createElement: () => ({}), head: { appendChild: (s: { src: string }) => scripts.push(s.src) } },
  };
  if (idle) page.requestIdleCallback = (fn: () => void) => delayed.push(fn);
  page.window = page;
  runInNewContext(boot, page);
  const before = scripts.length;
  onLoad.forEach((fn) => fn());
  delayed.forEach((fn) => fn());
  for (let i = 0; i < accept; i++) onAccept.forEach((fn) => fn());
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

test('nothing from Google loads until the visitor allows it', () => {
  for (const choice of [null, 'no', 'maybe']) assert.deepEqual(visit('/', { choice }), { before: 0, scripts: [], events: 0 }, String(choice));
  // Allowing it on the page starts it at once, and only once.
  assert.equal(visit('/', { choice: null, accept: 2 }).scripts.length, 1);
  assert.equal(visit('/reset?token=abc', { choice: null, accept: 1 }).scripts.length, 0);
});

test('a password reset address never reaches the Google tag or dataLayer', () => {
  for (const href of ['/reset?token=abc', '/reset/?token=abc', '/reset//?token=abc', '/RESET?token=abc', '/%72eset?token=abc', '/reset', '/reset/%', '/?token=abc', '/#token=abc'])
    assert.deepEqual(visit(href), { before: 0, scripts: [], events: 0 }, href);
});
