import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GLYPH_NAMES, LOGO_RECTS, LOGO_SIZE, assign, bitmapOf, cellsOf, sizeOf, softPath, wordBitmap } from './glyphs.ts';

test('every glyph is a full rectangle of cells with something in it', () => {
  for (const name of GLYPH_NAMES) {
    const b = bitmapOf(name);
    assert.ok(b.every((row) => row.length === b[0].length && /^[.#]+$/.test(row)), name);
    assert.ok(cellsOf(b).length > 0, name);
  }
});

test('an outline closes once per edge of the shape: one for a square, two with a hole', () => {
  const loops = (b: string[]) => softPath(b).match(/Z/g)?.length;
  assert.equal(loops(['#']), 1);
  assert.equal(loops(['###', '#.#', '###']), 2);
  assert.equal(loops(['#.#']), 2);
});

test('cells that touch only at a corner share one outline, like the loose pixel and the mark', () => {
  assert.equal(softPath(['#.', '.#']).match(/Z/g)?.length, 1);
  assert.equal(softPath(['.#', '#.']).match(/Z/g)?.length, 1);
});

test('a straight run has corners only at its ends', () => {
  assert.equal(softPath(['####']).match(/Q/g)?.length, 4);
});

test('the logo blocks stay inside the mark and do not overlap', () => {
  for (const r of LOGO_RECTS) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= LOGO_SIZE.w && r.y + r.h <= LOGO_SIZE.h);
  LOGO_RECTS.forEach((a, i) => LOGO_RECTS.slice(i + 1).forEach((b) => {
    const over = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0;
    assert.ok(!over, JSON.stringify([a, b]));
  }));
});

test('a crowd covers every block, and the weights on a block add up to one', () => {
  const crowd = Array.from({ length: 64 }, (_, i) => ({ x: i % 8, y: Math.floor(i / 8) }));
  for (const name of GLYPH_NAMES) {
    const blocks = cellsOf(bitmapOf(name));
    const got = assign(crowd, blocks);
    assert.equal(got.length, 64);
    for (const b of blocks) assert.ok(Math.abs(got.filter((g) => g.rect === b).reduce((s, g) => s + g.weight, 0) - 1) < 1e-9, name);
  }
});

test('a word is seven rows with a gap between letters', () => {
  assert.deepEqual(sizeOf(wordBitmap('relay')), { w: 29, h: 7 });
});
