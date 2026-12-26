import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, addBlock, advance, chooseBlock, joinBlock, matchBlocks, nextStatus, pipelineOf, slashQuery, splitBlock, typeText, type BlockKind, type Doc, type Task } from './workspaceDemo.ts';

const page = (...lines: [BlockKind, string][]): Doc => ({ blocks: lines.map(([kind, text], id) => ({ id, kind, text })), next: lines.length, caret: null });
const shape = (d: Doc) => d.blocks.map((b) => [b.kind, b.text]);

test('a slash opens the menu at the start of a line or after a space, not inside a word', () => {
  assert.deepEqual(slashQuery('/', 1), { from: 0, query: '' });
  assert.deepEqual(slashQuery('Ship it /to', 11), { from: 8, query: 'to' });
  assert.equal(slashQuery('and/or', 6), null);
  assert.equal(slashQuery('yes / no', 8), null);
  assert.equal(slashQuery('/todo', 0), null);
});

test('the menu filters by name first, then by other words for the same block', () => {
  assert.equal(matchBlocks('').length, 10);
  assert.equal(matchBlocks('to do')[0].kind, 'todo');
  assert.deepEqual(matchBlocks('t').slice(0, 4).map((b) => b.kind), ['text', 'todo', 'toggle', 'table']);
  assert.deepEqual(matchBlocks('checkbox').map((b) => b.kind), ['todo']);
  assert.deepEqual(matchBlocks('zzz'), []);
});

test('picking from the menu turns an empty line into the block and leaves a line to type on', () => {
  const d = chooseBlock(page(['text', '/head']), 0, 'heading', 0, 5);
  assert.deepEqual(shape(d), [['heading', ''], ['text', '']]);
  assert.deepEqual(d.caret, { id: 0, at: 0 });
});

test('picking from the menu keeps the words already on the line and adds the block below', () => {
  const d = chooseBlock(page(['text', 'Plan /todo'], ['text', 'After']), 0, 'todo', 5, 10);
  assert.deepEqual(shape(d), [['text', 'Plan'], ['todo', ''], ['text', 'After']]);
  assert.equal(d.caret?.id, 2);
});

test('a divider has no text, so the caret goes to the line after it', () => {
  const d = chooseBlock(page(['text', '/div']), 0, 'divider', 0, 4);
  assert.deepEqual(shape(d), [['divider', ''], ['text', '']]);
  assert.equal(d.caret?.id, d.blocks[1].id);
});

test('Enter splits a line, carries a checklist on, and ends the list on an empty line', () => {
  assert.deepEqual(shape(splitBlock(page(['todo', 'onetwo']), 0, 3)), [['todo', 'one'], ['todo', 'two']]);
  assert.deepEqual(shape(splitBlock(page(['heading', 'Plan']), 0, 4)), [['heading', 'Plan'], ['text', '']]);
  assert.deepEqual(shape(splitBlock(page(['heading', 'Plan']), 0, 0)), [['text', ''], ['heading', 'Plan']]);
  assert.deepEqual(shape(splitBlock(page(['todo', '']), 0, 0)), [['text', '']]);
});

test('Backspace at the start of a line undoes the block, then joins the line above', () => {
  assert.deepEqual(shape(joinBlock(page(['text', 'a'], ['heading', 'b']), 1)), [['text', 'a'], ['text', 'b']]);
  const d = joinBlock(page(['text', 'ab'], ['text', 'cd']), 1);
  assert.deepEqual(shape(d), [['text', 'abcd']]);
  assert.deepEqual(d.caret, { id: 0, at: 2 });
  assert.deepEqual(shape(joinBlock(page(['divider', ''], ['text', 'x']), 1)), [['text', 'x']]);
  const first = page(['text', 'x']);
  assert.equal(joinBlock(first, 0), first);
});

test('pasted lines become blocks with the caret at the end of the paste; code keeps its line breaks', () => {
  const d = typeText(page(['text', 'a']), 0, 'one\ntwo\nthree', 13);
  assert.deepEqual(shape(d), [['text', 'one'], ['text', 'two'], ['text', 'three']]);
  assert.deepEqual(d.caret, { id: 2, at: 5 });
  assert.deepEqual(shape(typeText(page(['code', '']), 0, 'a\nb', 3)), [['code', 'a\nb']]);
});

test('the buttons fill the empty last line first, then add after the line in use', () => {
  const d = addBlock(page(['text', 'a'], ['text', '']), null, 'todo', { text: 'Task' });
  assert.deepEqual(shape(d), [['text', 'a'], ['todo', 'Task'], ['text', '']]);
  assert.deepEqual(shape(addBlock(d, 0, 'divider', {})), [['text', 'a'], ['divider', ''], ['todo', 'Task'], ['text', '']]);
});

const task: Task = { id: 't', title: 'T', owner: 'O', status: 'To do', start: 0, end: 1, stage: 0 };

test('a status click goes round To do, In progress, Done', () => {
  assert.deepEqual([nextStatus('To do'), nextStatus('In progress'), nextStatus('Done')], ['In progress', 'Done', 'To do']);
});

test('the pipeline button walks a task through every team and ends Done', () => {
  let t = task;
  const seen: string[] = [];
  while (t.status !== 'Done') { seen.push(`${STAGES[pipelineOf(t).stage]}: ${pipelineOf(t).action}`); t = advance(t); }
  assert.deepEqual(seen, ['Design: Accept', 'Design: Hand off', 'Development: Accept', 'Development: Hand off', 'QA: Accept', 'QA: Finish']);
  assert.equal(pipelineOf(t).action, null);
  assert.equal(advance(t), t);
});

test('a task marked done elsewhere shows as finished, and reopening it returns it to its team', () => {
  assert.deepEqual(pipelineOf({ status: 'Done', stage: 0 }), { stage: 2, state: 'Finished', action: null });
  assert.equal(pipelineOf({ status: 'In progress', stage: 0 }).stage, 0);
});
