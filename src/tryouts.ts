// The rules behind the parts of the Huddles, Workflows and Search pages you can use (components/Tryouts.tsx), without
// React so node:test can check them. They follow the app: six people to a huddle, notes after two minutes, one
// condition to a workflow, and the best answer on top when a search ends in a question mark.
import { RECIPES } from './recipes.ts';

// ---------- Huddles ----------

export const SEATS = 6;
export const NOTES_AFTER_MIN = 2;

/** What Relay Bot posts when the call ends, or null when it was too short for notes. */
export const huddleNotes = (people: string[], minutes: number): string | null =>
  minutes < NOTES_AFTER_MIN || !people.length ? null : `Huddle notes · ${minutes} min with ${people.join(', ')}`;

// ---------- Workflows ----------

/** The workflow a message sets off and what Relay Bot answers. Null when nothing listens for it. */
export function workflowReply(message: string): { name: string; reply: string } | null {
  const words = message.toLowerCase().split(/[^a-z0-9!]+/);
  for (const r of RECIPES) {
    if (!r.when.startsWith('!') || !words.includes(r.when)) continue;
    const condition = r.also?.[0].split(' ')[1];
    return { name: r.name, reply: condition && words.includes(condition) ? r.also![1] : r.reply };
  }
  return null;
}

// ---------- Search ----------

export interface Said { id: number; who: string; channel: string; text: string; /** Words a question might use instead. */ about?: string }

// Two channels of the same sample team the other demos use, oldest first.
export const SAID: Said[] = [
  { id: 1, who: 'Maya', channel: 'launch', text: 'v2 ships Friday, so everything about it goes in here' },
  { id: 2, who: 'Ken', channel: 'launch', text: 'Pricing stays the same as v1', about: 'price cost much change' },
  { id: 3, who: 'Priya', channel: 'launch', text: 'We ship at 4 PM if QA passes', about: 'when time release launch' },
  { id: 4, who: 'Sam', channel: 'launch', text: 'QA is on the last two checks', about: 'testing left ready' },
  { id: 5, who: 'Maya', channel: 'launch', text: 'I am sending the Q3 deck to the client before Friday', about: 'who has owns slides' },
  { id: 6, who: 'Priya', channel: 'design', text: 'Step 1 of onboarding is signed off', about: 'approved done' },
  { id: 7, who: 'Ken', channel: 'design', text: 'Step 2 still needs a shorter headline', about: 'blocked missing onboarding what' },
  { id: 8, who: 'Sam', channel: 'design', text: 'Lunch is on the third floor today', about: 'food eat where' },
];

export interface Found { answer?: Said; channels: string[]; people: string[]; messages: Said[] }

const wordsOf = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const SMALL = new Set('a an and are at be do does for i in is it of on or the to we was will'.split(' '));

export function searchSaid(query: string): Found {
  const words = wordsOf(query);
  if (!words.length) return { channels: [], people: [], messages: [] };
  const asks = query.trim().endsWith('?');
  const all = (m: Said) => words.every((w) => wordsOf(m.text).some((t) => t.startsWith(w)));
  const telling = words.filter((w) => !SMALL.has(w));
  const score = (m: Said) => telling.reduce((n, w) => n + (wordsOf(m.text).some((t) => t === w || (w.length > 3 && t.startsWith(w))) ? 2 : wordsOf(m.about ?? '').includes(w) ? 1 : 0), 0);
  const best = asks ? [...SAID].sort((a, b) => score(b) - score(a) || b.id - a.id)[0] : undefined;
  const starts = (name: string) => words.some((w) => name.toLowerCase().startsWith(w));
  return {
    answer: best && score(best) > 0 ? best : undefined,
    channels: [...new Set(SAID.map((m) => m.channel))].filter(starts),
    people: [...new Set(SAID.map((m) => m.who))].filter(starts),
    // Newest first, as in the app.
    messages: SAID.filter(all).reverse(),
  };
}

/** The message with the ones said around it in its channel. */
export function around(id: number): Said[] {
  const m = SAID.find((x) => x.id === id)!, room = SAID.filter((x) => x.channel === m.channel), i = room.indexOf(m);
  return room.slice(Math.max(0, i - 1), i + 2);
}
