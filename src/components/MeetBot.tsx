// Relay Bot introduces itself: pick one of the things it does in the app and it acts it out. The replies are the
// bot's own (demoAnswers.ts).
import { useState } from 'react';
import { demoAnswer } from '../demoAnswers.ts';
import type { Act } from '../three/mascot.ts';
import { Bot3D } from './SiteShots.tsx';

const JOBS: { act: Act; title: string; ask: string; say: string }[] = [
  { act: 'remind', title: 'Reminds you', ask: '/remind me send the deck in 2h', say: demoAnswer('/remind me send the deck in 2h') },
  { act: 'recap', title: 'Sums up a channel', ask: '/summarize', say: demoAnswer('/summarize') },
  { act: 'answer', title: 'Answers from your messages', ask: 'Who is sending the deck?', say: demoAnswer('Who is sending the deck?') },
  { act: 'welcome', title: 'Welcomes new people', ask: 'Sam joined #onboarding', say: 'Welcome, Sam. Your onboarding checklist is on the board.' },
];

export function MeetBot() {
  const [at, setAt] = useState(0);
  const [act, setAct] = useState<{ is: Act; n: number }>({ is: 'wave', n: 0 });
  const pick = (k: number) => { setAt(k); setAct((a) => ({ is: JOBS[k].act, n: a.n + 1 })); };
  return (
    <div className="meetbot">
      <div className="meetbot-stage">
        <p className="meetbot-say" key={at} role="status"><code>{JOBS[at].ask}</code><span>{JOBS[at].say}</span></p>
        <Bot3D act={act} />
      </div>
      <div className="meetbot-copy">
        <h2 className="t2">Relay Bot does the chasing</h2>
        <p className="lede">A teammate in every channel. Pick a job and watch, or give it a poke.</p>
        <div role="group" aria-label="What Relay Bot does">
          {JOBS.map((j, k) => <button key={j.act} type="button" aria-pressed={k === at} onClick={() => pick(k)}><span>{j.title}</span></button>)}
        </div>
      </div>
    </div>
  );
}
