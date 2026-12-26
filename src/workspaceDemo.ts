// The rules behind the two demos on /docs and /projects (Workspace.tsx), kept free of React so node:test
// can check them: a page made of blocks, and one set of tasks that every view reads.

// ---------- Docs: a page made of blocks ----------

export type BlockKind = 'text' | 'heading' | 'bullet' | 'todo' | 'toggle' | 'quote' | 'callout' | 'code' | 'table' | 'divider';
export interface DocBlock { id: number; kind: BlockKind; text: string; done?: boolean; open?: boolean; detail?: string }
// `caret` says where focus goes next. It is a new object each time, so asking for the same place twice still moves focus.
export interface Doc { blocks: DocBlock[]; next: number; caret: { id: number; at: number | 'all' } | null }

export const BLOCK_MENU: { kind: BlockKind; label: string; hint: string; words: string }[] = [
  { kind: 'text', label: 'Text', hint: 'Plain writing', words: 'plain paragraph' },
  { kind: 'heading', label: 'Heading', hint: 'Start a section', words: 'title h1 h2 h3' },
  { kind: 'todo', label: 'To-do', hint: 'A box to check off', words: 'task check checkbox checklist' },
  { kind: 'bullet', label: 'Bulleted list', hint: 'One point per line', words: 'list ul points' },
  { kind: 'toggle', label: 'Toggle', hint: 'Hide detail until it is needed', words: 'collapse details' },
  { kind: 'callout', label: 'Callout', hint: 'Make a line stand out', words: 'note tip' },
  { kind: 'quote', label: 'Quote', hint: 'Someone else’s words', words: 'blockquote' },
  { kind: 'code', label: 'Code', hint: 'Keeps its spacing', words: 'snippet' },
  { kind: 'table', label: 'Table view', hint: 'Tasks with an owner and a status', words: 'database grid tasks' },
  { kind: 'divider', label: 'Divider', hint: 'A line between sections', words: 'line rule hr' },
];

// Tables and dividers hold no line of text, so the caret never lands in one.
export const isLine = (k: BlockKind) => k !== 'table' && k !== 'divider';
const continues = (k: BlockKind): BlockKind => (k === 'todo' || k === 'bullet' ? k : 'text');
const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

// The text typed after a "/" that starts a line or follows a space, up to the caret. "and/or" is not a command.
export function slashQuery(text: string, at: number): { from: number; query: string } | null {
  const m = /(^|\s)\/(?!\s)([\w -]{0,20})$/.exec(text.slice(0, at));
  return m ? { from: m.index + m[1].length, query: m[2] } : null;
}

export function matchBlocks(query: string) {
  const q = flat(query);
  if (!q) return BLOCK_MENU;
  const byName = BLOCK_MENU.filter((b) => flat(b.label).startsWith(q));
  return [...byName, ...BLOCK_MENU.filter((b) => !byName.includes(b) && `${b.label} ${b.words}`.split(' ').some((w) => flat(w).startsWith(q)))];
}

const patch = (doc: Doc, id: number, p: Partial<DocBlock>): Doc => ({ ...doc, blocks: doc.blocks.map((b) => (b.id === id ? { ...b, ...p } : b)) });
const at = (doc: Doc, id: number) => doc.blocks.findIndex((b) => b.id === id);
const put = (blocks: DocBlock[], i: number, ...add: DocBlock[]) => [...blocks.slice(0, i), ...add, ...blocks.slice(i)];

export const editBlock = (doc: Doc, id: number, p: Partial<DocBlock>): Doc => patch(doc, id, p);

// New text in a line. A line break (Enter on a phone keyboard, or pasted lines) starts new blocks; code keeps its breaks.
export function typeText(doc: Doc, id: number, value: string, caret: number): Doc {
  const i = at(doc, id), b = doc.blocks[i];
  if (!b) return doc;
  if (b.kind === 'code' || !/\n/.test(value)) return patch(doc, id, { text: value });
  const lines = value.split(/\r?\n/);
  const before = value.slice(0, caret).split(/\r?\n/);
  const added = lines.slice(1).map((text, k): DocBlock => ({ id: doc.next + k, kind: continues(b.kind), text }));
  const blocks = put(patch(doc, id, { text: lines[0] }).blocks, i + 1, ...added);
  return { blocks, next: doc.next + added.length, caret: { id: before.length === 1 ? id : added[before.length - 2].id, at: before[before.length - 1].length } };
}

// Enter: splits the line at the caret. On an empty list line it ends the list instead.
export function splitBlock(doc: Doc, id: number, pos: number): Doc {
  const i = at(doc, id), b = doc.blocks[i];
  if (!b) return doc;
  if (!b.text && b.kind !== 'text') return { ...patch(doc, id, { kind: 'text' }), caret: { id, at: 0 } };
  const fresh: DocBlock = { id: doc.next, kind: continues(b.kind), text: b.text.slice(pos) };
  // At the very start of a line the line moves down whole, so a heading stays a heading.
  if (pos === 0 && b.text) return { blocks: put(doc.blocks, i, { ...fresh, text: '' }), next: doc.next + 1, caret: { id, at: 0 } };
  return { blocks: put(patch(doc, id, { text: b.text.slice(0, pos) }).blocks, i + 1, fresh), next: doc.next + 1, caret: { id: fresh.id, at: 0 } };
}

// Backspace at the start of a line: first back to plain text, then joined to the line above.
export function joinBlock(doc: Doc, id: number): Doc {
  const i = at(doc, id), b = doc.blocks[i], prev = doc.blocks[i - 1];
  if (!b) return doc;
  if (b.kind !== 'text') return { ...patch(doc, id, { kind: 'text' }), caret: { id, at: 0 } };
  if (!prev) return doc;
  if (!isLine(prev.kind)) return { ...doc, blocks: doc.blocks.filter((x) => x !== prev), caret: { id, at: 0 } };
  const joined = patch(doc, prev.id, { text: prev.text + b.text });
  return { ...joined, blocks: joined.blocks.filter((x) => x.id !== id), caret: { id: prev.id, at: prev.text.length } };
}

// Turns an empty line into `kind`, or adds `kind` under a line that has words. There is always a line after it to go on typing.
function place(doc: Doc, i: number, kind: BlockKind, fill: Partial<DocBlock>, all: boolean): Doc {
  const here = doc.blocks[i];
  const reuse = here && isLine(here.kind) && !here.text;
  const id = reuse ? here.id : doc.next;
  const made: DocBlock = { id, kind, text: '', ...(kind === 'toggle' ? { open: true, detail: '' } : {}), ...fill };
  let next = reuse ? doc.next : doc.next + 1;
  let blocks = reuse ? doc.blocks.map((b, k) => (k === i ? made : b)) : put(doc.blocks, i + 1, made);
  const after = blocks[blocks.indexOf(made) + 1];
  if (!after || (!isLine(kind) && !isLine(after.kind))) {
    blocks = put(blocks, blocks.indexOf(made) + 1, { id: next, kind: 'text', text: '' });
    next += 1;
  }
  const caret = isLine(kind) ? { id, at: all ? 'all' as const : 0 } : { id: blocks[blocks.indexOf(made) + 1].id, at: 0 };
  return { blocks, next, caret };
}

// A pick from the "/" menu: the typed "/query" goes, the block arrives.
export function chooseBlock(doc: Doc, id: number, kind: BlockKind, from: number, to: number): Doc {
  const i = at(doc, id);
  if (i < 0) return doc;
  const { text } = doc.blocks[i];
  const rest = text.slice(0, from) + text.slice(to);
  return place(patch(doc, id, { text: rest.trim() ? rest.trimEnd() : '' }), i, kind, {}, false);
}

// A pick from the buttons: after the line in use, or at the end of the page, with words in it so a tap shows something.
export function addBlock(doc: Doc, after: number | null, kind: BlockKind, fill: Partial<DocBlock>): Doc {
  const i = after === null ? -1 : at(doc, after);
  return place(doc, i < 0 ? doc.blocks.length - 1 : i, kind, fill, true);
}

// ---------- Projects: one set of tasks ----------

export type Status = 'To do' | 'In progress' | 'Done';
export const STATUSES: Status[] = ['To do', 'In progress', 'Done'];
export const nextStatus = (s: Status): Status => STATUSES[(STATUSES.indexOf(s) + 1) % STATUSES.length];

export const STAGES = ['Design', 'Development', 'QA'];
export interface Task { id: string; title: string; owner: string; status: Status; start: number; end: number; stage: number }

// Where a task sits in the pipeline follows from the same status every other view shows: a team accepts it,
// works on it and hands it off. A done task is past every team, whichever stage it was finished from.
export function pipelineOf(t: Pick<Task, 'status' | 'stage'>): { stage: number; state: string; action: string | null } {
  const last = STAGES.length - 1;
  if (t.status === 'Done') return { stage: last, state: 'Finished', action: null };
  if (t.status === 'To do') return { stage: t.stage, state: t.stage ? `To accept, from ${STAGES[t.stage - 1]}` : 'To accept', action: 'Accept' };
  return { stage: t.stage, state: 'In progress', action: t.stage === last ? 'Finish' : 'Hand off' };
}

// The pipeline's one button. A task handed off waits for the next team, so it goes back to To do until they accept it.
export function advance(t: Task): Task {
  if (t.status === 'Done') return t;
  if (t.status === 'To do') return { ...t, status: 'In progress' };
  return t.stage === STAGES.length - 1 ? { ...t, status: 'Done' } : { ...t, stage: t.stage + 1, status: 'To do' };
}
