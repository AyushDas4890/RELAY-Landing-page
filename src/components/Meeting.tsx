// The Monday status meeting, as a wall of blocks to knock down (three/meeting.ts). The button does the same without a
// pointer, and with reduced motion or without WebGL it swaps the meeting for the thread.
import { useState } from 'react';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { SceneCanvas, type Load3D } from '../three/SceneCanvas.tsx';
import type { MeetingControl, MeetingState } from '../three/meeting.ts';
import { Cta } from './Cta.tsx';

const LINES: [string, string][] = [
  ['Ken', 'Yesterday: export fix. Today: release notes.'],
  ['Maya', 'Yesterday: launch plan. Today: press kit.'],
  ['Priya', 'Today: pricing page. Blockers: none.'],
];

export function Meeting() {
  const [state, setState] = useState<MeetingState>('up');
  const touch = useMediaQuery('(pointer: coarse)');
  // Until the scene takes over `set`, the button works on the flat stand-in.
  const [control] = useState<MeetingControl>(() => ({ set: (up) => setState(up ? 'up' : 'thread'), onState: setState }));
  const [load] = useState<Load3D>(() => async () => {
    // The words are drawn onto the blocks, so their typeface has to be here first.
    const [m] = await Promise.all([import('../three/meeting.ts'), document.fonts.load('500 40px "Familjen Grotesk"'), document.fonts.load('400 40px Figtree')]);
    return (canvas, still) => { control.onState('up'); return m.createMeeting(canvas, still, control); };
  });
  const up = state === 'up';
  return (
    <div className="meet">
      <div className="meet-head">
        <h2 className="t2">Take the Monday meeting down</h2>
        <div>
          <p className="lede">{up ? (touch ? 'Tap it a few times, or use the button.' : 'Run your pointer through it.') : 'Everyone posts three lines in #product-team instead.'}</p>
          <Cta kind="quiet" onClick={() => control.set(!up)}>{up ? 'Take it down' : 'Put it back'}</Cta>
        </div>
      </div>
      <div className={`meet-stage is-${state}`} role="img" aria-label={up ? 'A calendar entry: weekly status meeting, every Monday from 10:00 to 11:00, everyone' : `A thread in #product-team. ${LINES.map(([who, text]) => `${who}: ${text}`).join(' ')}`}>
        <SceneCanvas load={load} fallback={
          <div className="meet-flat">{up ? <><span>Every Monday, 10:00 to 11:00</span><b>Weekly status meeting</b></> : LINES.map(([who, text]) => <p key={who}><strong>{who}</strong> {text}</p>)}</div>
        } />
      </div>
    </div>
  );
}
