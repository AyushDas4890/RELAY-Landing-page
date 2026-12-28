import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RECIPES } from './recipes.ts';
import { SAID, around, huddleNotes, searchSaid, workflowReply } from './tryouts.ts';

test('a huddle gets notes from two minutes on', () => {
  assert.equal(huddleNotes(['You', 'Ken'], 1), null);
  assert.equal(huddleNotes(['You', 'Ken'], 2), 'Huddle notes · 2 min with You, Ken');
  assert.equal(huddleNotes([], 9), null);
});

test('a keyword sets off its workflow, and its condition changes the reply', () => {
  for (const r of RECIPES.filter((x) => x.when.startsWith('!'))) {
    assert.deepEqual(workflowReply(r.when), { name: r.name, reply: r.reply });
    if (r.also) assert.deepEqual(workflowReply(r.also[0]), { name: r.name, reply: r.also[1] });
  }
  assert.match(workflowReply('Checkout is down !INCIDENT, looks like sev1')!.reply, /^SEV1/);
  for (const quiet of ['', 'incident', '!incidents', 'it is fine', 'password']) assert.equal(workflowReply(quiet), null, quiet);
});

test('search narrows with every word and lists the newest message first', () => {
  assert.deepEqual(searchSaid('fri').messages.map((m) => m.id), [5, 1]);
  assert.deepEqual(searchSaid('fri deck').messages.map((m) => m.id), [5]);
  assert.deepEqual(searchSaid('ken').people, ['Ken']);
  assert.deepEqual(searchSaid('des').channels, ['design']);
  assert.deepEqual(searchSaid('  '), { channels: [], people: [], messages: [] });
});

test('a question mark puts the message that answers it on top, or nothing when nothing does', () => {
  const answers: [string, number][] = [['When do we ship?', 3], ['Is the pricing changing?', 2], ['Who has the deck?', 5], ['What is blocked?', 7], ['Where is lunch?', 8]];
  for (const [q, id] of answers) assert.equal(searchSaid(q).answer?.id, id, q);
  assert.equal(searchSaid('When do we ship').answer, undefined);
  assert.equal(searchSaid('Quarterly llama forecast?').answer, undefined);
});

test('a result opens among the messages around it, in its own channel', () => {
  assert.deepEqual(around(3).map((m) => m.id), [2, 3, 4]);
  assert.deepEqual(around(6).map((m) => m.id), [6, 7]);
  assert.deepEqual(around(SAID.at(-1)!.id).map((m) => m.id), [7, 8]);
});
