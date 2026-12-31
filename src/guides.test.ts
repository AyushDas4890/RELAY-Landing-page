import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GUIDES, productPageOf } from './guides.ts';
import { articleBySlug } from './help.ts';
import { MORE, PAGES } from './routes.ts';

test('every guide a page lists is a real article under its real title, on one page only', () => {
  const slugs = Object.values(GUIDES).flat().map(([slug, title]) => {
    assert.equal(articleBySlug(slug)?.title, title, slug);
    return slug;
  });
  assert.equal(new Set(slugs).size, slugs.length);
  for (const path of Object.keys(GUIDES)) assert.ok([...PAGES, ...MORE].some((p) => p.path === path), path);
  for (const p of PAGES) if (p.route !== 'help') assert.ok(GUIDES[p.path]?.length, p.path);
});

test('a guide links back to its product page, and only to a product page', () => {
  assert.equal(productPageOf('whiteboards')?.path, '/docs');
  assert.equal(productPageOf('roles'), undefined);
  assert.equal(productPageOf('sign-in'), undefined);
});
