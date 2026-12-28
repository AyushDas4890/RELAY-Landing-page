// The end of the home page: the three things a new team does, done here instead of described. Whatever is typed or
// pressed on the left happens in the workspace on the right.
import { useEffect, useRef, useState } from 'react';
import { STEPS, STEPS_TEXT, STEPS_TITLE } from '../home.ts';
import { Cta } from './Cta.tsx';
import { LogoMark } from './Logo.tsx';
import { Composer, Feed, Line, Room } from './Room.tsx';

const ANSWER_MS = 700;

export function FirstMinute({ onGetStarted }: { onGetStarted: () => void }) {
  const [name, setName] = useState('');
  const [joined, setJoined] = useState(false);
  const [draft, setDraft] = useState('');
  const [said, setSaid] = useState<[who: string, text: string][]>([]);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const called = name.trim() || 'Your workspace';
  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    setSaid((s) => [...s, ['You', text]]);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaid((s) => [...s, joined ? ['Ken', 'Morning! The link worked first time.'] : ['Relay Bot', 'Hello. It is only the two of us so far. Share the link and somebody will answer.']]), ANSWER_MS);
  };
  const greeted = said.some(([who]) => who === 'You');
  return (
    <div className="first">
      <div className="first-copy">
        <h2 className="t2">{STEPS_TITLE}</h2>
        <p className="lede">{STEPS_TEXT}</p>
        <ol>
          <li className={name.trim() ? 'is-done' : undefined}>
            <h3 className="t3"><label htmlFor="first-name">{STEPS.name.title}</label></h3>
            <p>{STEPS.name.text}</p>
            <input id="first-name" type="text" placeholder="Northside" maxLength={24} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
          </li>
          <li className={joined ? 'is-done' : undefined}>
            <h3 className="t3">{STEPS.invite.title}</h3>
            <p>{STEPS.invite.text}</p>
            <button type="button" className="first-share" aria-pressed={joined} onClick={() => setJoined(!joined)}>{joined ? 'Ken and Priya are in' : 'Share it with Ken and Priya'}</button>
          </li>
          <li className={greeted ? 'is-done' : undefined}>
            <h3 className="t3">{STEPS.hello.title}</h3>
            <p>{STEPS.hello.text}</p>
          </li>
        </ol>
      </div>
      <div className="first-stage">
        <Room channel="general" title={<span className="room-ws"><LogoMark size={20} />{called}</span>}
          foot={<>
            <Composer label="Message #general" placeholder="Say hello" value={draft} onChange={setDraft} onSend={send} />
            <div className="first-real"><span>{greeted ? 'That was the whole setup.' : 'What you type here stays on this page.'}</span>{greeted && <Cta onClick={onGetStarted}>Do it for real</Cta>}</div>
          </>}>
          <Feed count={said.length + (joined ? 2 : 0)}>
            <Line>{name.trim() ? `You created ${called}` : 'A new workspace, waiting for its name'}</Line>
            {joined && <><Line>Ken joined the channel</Line><Line>Priya joined the channel</Line></>}
            {said.map(([who, text], k) => <Line key={k} who={who}>{text}</Line>)}
          </Feed>
        </Room>
      </div>
    </div>
  );
}
