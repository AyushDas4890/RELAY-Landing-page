// How a team can set Relay up: pick a team and its three parts light up along one wire. Channels, lists, canvases,
// user groups, reminders and workflows (keyword, join and weekday schedule) are all in the product; see help.ts.
import { useState } from 'react';
import type { GlyphName } from '../melt/glyphs.ts';
import { Glyph } from './Logo.tsx';

const TEAMS: { team: string; rows: { glyph: GlyphName; label: string; text: string }[] }[] = [
  { team: 'Engineering', rows: [
    { glyph: 'chat', label: 'Channel', text: '#eng-standup, one thread a day. Everyone adds three lines.' },
    { glyph: 'tasks', label: 'Board', text: 'To do, In progress, Done. Every card has an owner.' },
    { glyph: 'bolt', label: 'Relay Bot', text: 'A weekday workflow posts the standup prompt at 9:00.' } ] },
  { team: 'Design', rows: [
    { glyph: 'chat', label: 'Channel', text: '#design-crit for feedback, with replies in threads.' },
    { glyph: 'docs', label: 'Canvas', text: 'A canvas holds the decision log beside the chat.' },
    { glyph: 'pipeline', label: 'Pipeline', text: 'Design → Development → QA. Each team accepts the work, or sends it back with a reason.' } ] },
  { team: 'People', rows: [
    { glyph: 'chat', label: 'Channel', text: '#onboarding for every new starter.' },
    { glyph: 'hand', label: 'Relay Bot', text: 'A join workflow welcomes each person to the channel.' },
    { glyph: 'tasks', label: 'Board', text: 'An onboarding checklist with an owner on every step.' } ] },
  { team: 'Support', rows: [
    { glyph: 'chat', label: 'Channel', text: '#support-desk where requests land.' },
    { glyph: 'bolt', label: 'Relay Bot', text: 'A keyword workflow answers common questions at once.' },
    { glyph: 'bell', label: 'Reminder', text: '/remind keeps a follow-up from being forgotten.' } ] },
];

export function Teams() {
  const [team, setTeam] = useState(0);
  return (
    <div className="teams">
      <div className="teams-pick">
        <h2 className="t2">Pick your team, see the setup</h2>
        <div role="group" aria-label="Pick a team">
          {TEAMS.map((t, k) => (
            <button key={t.team} type="button" aria-pressed={k === team} onClick={() => setTeam(k)}>{t.team}<Glyph n="arrow" size={28} /></button>
          ))}
        </div>
      </div>
      {/* Every team's setup is laid out, one on top of the other, so picking a team never moves what is below it. */}
      <div className="teams-stage">
        <span className="teams-wire" aria-hidden><i key={team} /></span>
        {TEAMS.map((t, k) => (
          <ol key={t.team} className={k === team ? 'is-on' : undefined} aria-hidden={k !== team}>
            {t.rows.map((r) => <li key={r.label}><span className="teams-node"><Glyph n={r.glyph} size={92} /></span><div><h3 className="t3">{r.label}</h3><p>{r.text}</p></div></li>)}
          </ol>
        ))}
      </div>
    </div>
  );
}
