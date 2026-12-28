// Pick a team and see its channel as that team would find it: the conversation, what hangs under it, and the parts of
// Relay it is made of. The words are in home.ts.
import { useState } from 'react';
import { TEAMS, TEAMS_TITLE, type Strip } from '../home.ts';
import { Glyph } from './Logo.tsx';
import { Line, Room } from './Room.tsx';

const COLUMNS = ['To do', 'In progress', 'Done'];

function Under({ strip }: { strip: Strip }) {
  if (strip.kind === 'board') return (
    <div className="strip is-board">{COLUMNS.map((c, k) => <div key={c}><small>{c}</small>{strip.cards.filter(([at]) => at === k).map(([, title, who]) => <p key={title}>{title}<small>{who}</small></p>)}</div>)}</div>
  );
  if (strip.kind === 'pipeline') return (
    <div className="strip is-line"><small>{strip.item}</small><ol>{strip.stages.map(([name, state]) => <li key={name} className={`is-${state}`}>{name}<small>{state === 'done' ? 'Handed off' : state === 'now' ? 'Your turn' : 'Next'}</small></li>)}</ol></div>
  );
  return <ul className="strip is-list">{strip.items.map(([text, who, done]) => <li key={text} className={done ? 'is-done' : undefined}><i />{text}<small>{who}</small></li>)}</ul>;
}

export function Teams() {
  const [team, setTeam] = useState(0);
  return (
    <div className="teams">
      <div className="teams-pick">
        <h2 className="t2">{TEAMS_TITLE}</h2>
        <div role="group" aria-label="Pick a team">
          {TEAMS.map((t, k) => (
            <button key={t.team} type="button" aria-pressed={k === team} onClick={() => setTeam(k)}><span>{t.team}</span><Glyph n="arrow" size={28} /></button>
          ))}
        </div>
      </div>
      {/* Every team's channel is laid out, one on top of the other, so picking a team never moves what is below it. */}
      <div className="teams-stage">
        {TEAMS.map((t, k) => (
          <div key={t.team} className={`teams-room${k === team ? ' is-on' : ''}`} aria-hidden={k !== team}>
            <Room channel={t.channel}>
              <div className="room-feed">{t.lines.map(([who, text], i) => <Line key={i} who={who || undefined}>{text}</Line>)}</div>
              <Under strip={t.strip} />
            </Room>
            <dl>{t.rows.map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.text}</dd></div>)}</dl>
          </div>
        ))}
      </div>
    </div>
  );
}
