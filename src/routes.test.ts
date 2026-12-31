import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARTICLES } from './help.ts';
import { FOOTER, MORE, PAGES, introWanted, pathOf, routeFrom } from './routes.ts';

test('every page path maps back to its route, with or without a trailing slash', () => {
  for (const p of [...PAGES, ...MORE]) {
    assert.equal(routeFrom(p.path), p.route, p.path);
    assert.equal(routeFrom(p.path + '/'), p.route, p.path + '/');
    assert.equal(pathOf(p.route), p.path);
  }
});

test('help articles, reset links and unknown paths', () => {
  assert.equal(routeFrom('/help/sign-in'), 'help');
  assert.equal(routeFrom('/helpful'), 'notfound');
  assert.equal(routeFrom('/reset'), 'reset');
  assert.equal(routeFrom('/'), 'home');
  assert.equal(routeFrom('/no-such-page'), 'notfound');
  assert.equal(routeFrom('/overview/more'), 'notfound');
  assert.equal(routeFrom('/Overview'), 'notfound');
  assert.equal(pathOf('home'), '/');
  assert.equal(pathOf('reset'), '/reset');
});

test('every footer link goes to a real page, once', () => {
  const more = readFileSync(new URL('./more.ts', import.meta.url), 'utf8');
  const home = readFileSync(new URL('./components/HomeRest.tsx', import.meta.url), 'utf8');
  const links = FOOTER.flatMap((c) => c.links);
  for (const [label, href] of links) {
    const [path, hash] = href.split('#');
    if (hash && path === '/security') assert.ok(more.includes(`id: '${hash}'`), `${label}: no #${hash} on the security page`);
    else if (hash) assert.ok(path === '/' && home.includes(`id="${hash}"`), `${label}: no #${hash} on the home page`);
    else if (path.startsWith('/help/')) assert.ok(ARTICLES.some((a) => `/help/${a.slug}` === path), label);
    else assert.ok([...PAGES, ...MORE].some((p) => p.path === path), label);
  }
  assert.equal(new Set(links.map(([, href]) => href)).size, links.length);
  assert.equal(new Set(links.map(([label]) => label)).size, links.length);
});

test('the opening plays only on the home page, once per session, and not on phones', () => {
  assert.equal(introWanted('/', false, 1440), true);
  assert.equal(introWanted('/', true, 1440), false);
  assert.equal(introWanted('/help/sign-in', false, 1440), false);
  assert.equal(introWanted('/overview', false, 1440), false);
  assert.equal(introWanted('/', false, 390), false);
});
