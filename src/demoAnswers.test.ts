import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHIPS, demoAnswer } from './demoAnswers.ts';

const fallback = demoAnswer('zzz');

test('every suggested question gets a real answer, not the fallback', () => {
  for (const c of CHIPS) assert.notEqual(demoAnswer(c), fallback, c);
});

test('/remind repeats back what was asked and when', () => {
  assert.equal(demoAnswer('/remind me stretch in 10m'), 'Got it. I’ll remind you to “stretch” in 10m.');
  assert.equal(demoAnswer('/remind me to call in sick in 1h'), 'Got it. I’ll remind you to “call in sick” in 1h.');
  assert.equal(demoAnswer('  /REMIND me ship it in 2D '), 'Got it. I’ll remind you to “ship it” in 2d.');
  assert.equal(demoAnswer('/remind #launch ship notes in 2h'), 'Done. I’ll post “ship notes” in #launch in 2h.');
});

test('/remind without a what or a when explains the format', () => {
  for (const q of ['/remind', '/remind me', '/remind me stretch', '/remind me stretch in 0m']) assert.match(demoAnswer(q), /^Tell me what and when/, q);
});

test('answers match whole words, so near misses fall back', () => {
  for (const q of ['download', 'recall', 'the whole thing', 'posture']) assert.equal(demoAnswer(q), fallback, q);
});

test('the fallback names things that do have an answer', () => {
  assert.match(fallback, /Who has the deck\?/);
  assert.notEqual(demoAnswer('Who has the deck?'), fallback);
  assert.notEqual(demoAnswer('/summarize'), fallback);
});
