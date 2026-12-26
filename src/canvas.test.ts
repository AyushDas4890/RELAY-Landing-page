import test from 'node:test';
import assert from 'node:assert/strict';
import { canvasWidth, chapterSpan, stillAt } from './canvas.ts';

test('a canvas is never wider than its frame, so its text is never scaled down', () => {
  for (let px = 280; px <= 1400; px += 7) {
    const w = canvasWidth(px);
    assert.ok(w <= px, `${px}px frame got a ${w}px canvas`);
    assert.equal(w % 40, 0);
  }
  assert.equal(canvasWidth(1052), 960);
  assert.equal(canvasWidth(494), 480);
  assert.equal(canvasWidth(120), 280);
});

test('chapters run to the next label, the last one to the end', () => {
  const film = { labels: { c0: 0, c1: 4, c2: 9 }, duration: 12 };
  assert.deepEqual(chapterSpan(film, 0, 3), [0, 4]);
  assert.deepEqual(chapterSpan(film, 2, 3), [9, 12]);
});

test('a still uses the marked moment, or the last frame of its chapter', () => {
  const film = { labels: { c0: 0, c1: 4, s1: 7.5, c2: 9 }, duration: 12 };
  assert.equal(stillAt(film, 0, 3), 3.99);
  assert.equal(stillAt(film, 1, 3), 7.5);
  assert.equal(stillAt(film, 2, 3), 11.99);
});
