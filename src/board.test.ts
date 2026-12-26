import { test } from 'node:test';
import assert from 'node:assert/strict';
import { after, beside, labelOf, moveCard, type Col } from './board.ts';

const cards: { id: string; col: Col; tilt: number }[] = [
  { id: 'a', col: 'todo', tilt: 1 },
  { id: 'b', col: 'todo', tilt: 2 },
  { id: 'c', col: 'done', tilt: 3 },
];

test('arrow keys stop at the edges, a tap wraps round', () => {
  assert.equal(beside('todo', 1), 'doing');
  assert.equal(beside('todo', -1), null);
  assert.equal(beside('done', 1), null);
  assert.equal(after('doing'), 'done');
  assert.equal(after('done'), 'todo');
  assert.equal(labelOf('doing'), 'In progress');
});

test('a moved note goes to the end, and the others keep their order', () => {
  const next = moveCard(cards, 'a', 'done', { tilt: 9 });
  assert.deepEqual(next.map((c) => c.id), ['b', 'c', 'a']);
  assert.deepEqual(next[2], { id: 'a', col: 'done', tilt: 9 });
  assert.equal(cards[0].col, 'todo');
});

test('dropping a note on its own column, or moving an unknown one, changes nothing', () => {
  assert.equal(moveCard(cards, 'a', 'todo'), cards);
  assert.equal(moveCard(cards, 'z', 'done'), cards);
});
