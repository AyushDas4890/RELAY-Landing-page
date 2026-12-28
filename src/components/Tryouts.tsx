// The last part of the Huddles, Workflows and Search pages: the feature's own rules, to try by hand (tryouts.ts).
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { RECIPES } from '../recipes.ts';
import { SAID, SEATS, around, huddleNotes, searchSaid, workflowReply, type Said } from '../tryouts.ts';
import { Icon } from './Icon.tsx';
import { Composer, Feed, Line, Room } from './Room.tsx';

// ---------- Huddles: six seats ----------

const CREW = ['You', 'Ken', 'Maya', 'Priya', 'Sam', 'Noor'];

export function Seats() {
  const [sitting, setSitting] = useState<string[]>(['You', 'Ken']);
  const [minutes, setMinutes] = useState(18);
  const toggle = (who: string) => setSitting((s) => (s.includes(who) ? s.filter((x) => x !== who) : [...s, who]));
  const people = CREW.filter((c) => sitting.includes(c)), full = people.length === SEATS;
  const notes = huddleNotes(people, minutes);
  return (
    <div className="seats">
      <div className="seats-row" role="group" aria-label="Seats in the huddle">
        {CREW.map((who, k) => (
          <button key={who} type="button" aria-pressed={sitting.includes(who)} style={{ '--at': k / (SEATS - 1) } as React.CSSProperties} onClick={() => toggle(who)}>
            <b aria-hidden>{sitting.includes(who) ? who.slice(0, 1) : ''}</b><span>{who}</span>
          </button>
        ))}
      </div>
      <div className="seats-time">
        <label htmlFor="seats-min">{minutes} min{full && <small>Every seat is taken. A seventh person reads the notes.</small>}</label>
        <input id="seats-min" type="range" min={1} max={45} value={minutes} style={{ '--fill': `${((minutes - 1) / 44) * 100}%` } as React.CSSProperties} aria-valuetext={`${minutes} minutes`} onChange={(e) => setMinutes(+e.target.value)} />
      </div>
      <Room channel="design" aside="after you hang up">
        <div className="room-feed" role="status">
          {notes ? <Line who="Relay Bot">{notes}</Line> : <Line>{people.length ? 'Under 2 minutes, so nothing is posted' : 'Nobody sat down, so there was no huddle'}</Line>}
        </div>
      </Room>
    </div>
  );
}

// ---------- Workflows: say the word ----------

const STANDUP = RECIPES[0];
const WORDS = RECIPES.flatMap((r) => (r.when.startsWith('!') ? [r.when, ...(r.also ? [r.also[0]] : [])] : []));
const MONDAY = 'Skip to Monday, 9:30';

export function SetOff() {
  const [draft, setDraft] = useState('');
  const [log, setLog] = useState<{ who?: string; text: string; tag?: string }[]>([{ who: 'Ken', text: 'Quiet in here today' }]);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const add = (...lines: typeof log) => setLog((l) => [...l, ...lines].slice(-12));
  const say = (text: string) => {
    if (!text.trim()) return;
    setDraft('');
    add({ who: 'You', text: text.trim() });
    const hit = workflowReply(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => add(hit ? { who: 'Relay Bot', text: hit.reply, tag: hit.name } : { text: 'No workflow listens for that, so Relay Bot stays quiet' }), 600);
  };
  return (
    <Room channel="ops" aside="a sample channel" foot={<>
      <div className="room-keys" role="group" aria-label="Triggers">
        {WORDS.map((w) => <button key={w} type="button" onClick={() => say(w)}><code>{w}</code></button>)}
        <button type="button" onClick={() => add({ text: 'Monday, 9:30 AM' }, { who: 'Relay Bot', text: STANDUP.reply, tag: STANDUP.name })}>{MONDAY}</button>
      </div>
      <Composer label="Message #ops" placeholder="Try !incident checkout is down, sev1" value={draft} onChange={setDraft} onSend={() => say(draft)} />
    </>}>
      <Feed count={log.length}>{log.map((l, k) => <Line key={k} who={l.who} tag={l.tag}>{l.text}</Line>)}</Feed>
    </Room>
  );
}

// ---------- Search: Ctrl K, here ----------

const ASK = ['When do we ship?', 'Who has the deck?', 'What is blocked?', 'friday'];

const Hit = ({ m, best, onOpen }: { m: Said; best?: boolean; onOpen: (id: number) => void }) => (
  <li><button type="button" className={best ? 'is-best' : undefined} onClick={() => onOpen(m.id)}><span>{best && <small>Best answer</small>}{m.text}</span><small>{m.who} in #{m.channel}</small></button></li>
);

export function CtrlK() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const searching = query.trim() !== '', found = searchSaid(query);
  // Before anything is typed, the list is simply everything that was said.
  const rest = searching ? found.messages.filter((m) => m.id !== found.answer?.id) : [...SAID].reverse();
  const nothing = searching && !found.answer && !rest.length && !found.people.length && !found.channels.length;
  const ask = (q: string) => { setQuery(q); setOpen(null); input.current?.focus(); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      input.current?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      input.current?.focus({ preventScroll: true });
      input.current?.select();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const at = open === null ? null : SAID.find((m) => m.id === open)!;
  return (
    <div className="room ctrlk">
      <div className="ctrlk-field">
        <Icon n="search" size={22} />
        <input ref={input} type="text" aria-label="Search the sample workspace" placeholder="Search, or ask with a ?" value={query} autoComplete="off" spellCheck={false} onChange={(e) => { setQuery(e.target.value); setOpen(null); }}
          onKeyDown={(e) => { const first = found.answer ?? rest[0]; if (e.key === 'Enter' && first) setOpen(first.id); if (e.key === 'Escape') ask(''); }} />
        <kbd>Ctrl K</kbd>
      </div>
      {at ? (
        <div className="room-feed" role="status">
          <Line>#{at.channel}</Line>
          {around(at.id).map((m) => <div key={m.id} className={m.id === at.id ? 'ctrlk-here' : undefined}><Line who={m.who}>{m.text}</Line></div>)}
          <button type="button" className="ctrlk-back" onClick={() => { setOpen(null); input.current?.focus(); }}>Back to the results</button>
        </div>
      ) : (
        <div className="ctrlk-found">
          {!searching && <div className="room-keys" role="group" aria-label="Searches to try">{ASK.map((q) => <button key={q} type="button" onClick={() => ask(q)}>{q}</button>)}</div>}
          {(found.people.length > 0 || found.channels.length > 0) && <p className="ctrlk-names">{found.channels.map((c) => <span key={c}># {c}</span>)}{found.people.map((w) => <span key={w}><Avatar name={w} size="xsm" tooltip={false} />{w}</span>)}</p>}
          <ul>{found.answer && <Hit m={found.answer} best onOpen={setOpen} />}{rest.map((m) => <Hit key={m.id} m={m} onOpen={setOpen} />)}</ul>
          {nothing && <p className="room-event">Nobody has said anything like that in here</p>}
        </div>
      )}
    </div>
  );
}
