import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAGES, introWanted, pathOf, routeFrom } from './routes.ts';

test('every page path maps back to its route, with or without a trailing slash', () => {
  for (const p of PAGES) {
    assert.equal(routeFrom(p.path), p.route, p.path);
    assert.equal(routeFrom(p.path + '/'), p.route, p.path + '/');
    assert.equal(pathOf(p.route), p.path);
  }
});

test('help articles, reset links and unknown paths', () => {
  assert.equal(routeFrom('/help/sign-in'), 'help');
  assert.equal(routeFrom('/helpful'), 'home');
  assert.equal(routeFrom('/reset'), 'reset');
  assert.equal(routeFrom('/'), 'home');
  assert.equal(routeFrom('/no-such-page'), 'home');
  assert.equal(pathOf('home'), '/');
  assert.equal(pathOf('reset'), '/reset');
});

test('the opening plays only on the home page, once per session', () => {
  assert.equal(introWanted('/', false), true);
  assert.equal(introWanted('/', true), false);
  assert.equal(introWanted('/help/sign-in', false), false);
  assert.equal(introWanted('/overview', false), false);
});
