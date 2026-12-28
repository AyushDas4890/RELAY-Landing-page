import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createJudge } from './frameBudget.ts';

const feed = (times: number[]) => { const judge = createJudge(); return times.map(judge).filter(Boolean).length; };

test('steady frames and a few hitches keep the quality', () => {
  assert.equal(feed(Array(200).fill(16.7)), 0);
  assert.equal(feed(Array.from({ length: 200 }, (_, i) => (i % 5 ? 16.7 : 60))), 0);
});

test('a run of slow frames drops it, once per window', () => {
  assert.equal(feed(Array(20).fill(33)), 1);
  assert.equal(feed(Array(60).fill(33)), 3);
});

test('a pause such as a tab switch is not a slow frame', () => {
  assert.equal(feed(Array(100).fill(5000)), 0);
});
