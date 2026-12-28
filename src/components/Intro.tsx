// The opening: loose pixels gather into the mark on ruled paper, then run out to fill the window, and the page is
// behind them. It plays on the home page once per visit (routes.ts). A click, a key, the wheel or the Skip button ends
// it early; reduced motion, a link to one section and a tab opened in the background never see it.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MeltCanvas, reducedMotion } from '../melt/MeltCanvas.tsx';
import { glyphScene } from '../melt/scenes.ts';
import { wipeTo } from './PageWipe.tsx';

const PLAY_MS = 1650;

export function Intro({ onDone }: { onDone: () => void }) {
  const [skip] = useState(() => !!location.hash || document.hidden || reducedMotion());
  const [make] = useState(() => glyphScene({ show() {} }, 'logo', { fill: 0.66 }));
  const mark = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);
  const finish = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    const r = mark.current?.getBoundingClientRect();
    wipeTo(r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 }, onDone);
  }, [onDone]);

  // Before the first paint, so skipping never shows an empty screen.
  useLayoutEffect(() => { if (skip) onDone(); }, [skip, onDone]);
  useEffect(() => {
    if (skip) return;
    const timer = window.setTimeout(finish, PLAY_MS);
    // Browser shortcuts stay the browser's.
    const onKey = (e: KeyboardEvent) => { if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key !== 'Tab' && e.key !== 'Shift') finish(); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', finish, { passive: true });
    window.addEventListener('touchmove', finish, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', finish);
      window.removeEventListener('touchmove', finish);
    };
  }, [skip, finish]);

  if (skip) return null;
  return (
    <div className="intro" onClick={finish} role="presentation">
      <i className="intro-rule is-l" /><i className="intro-rule is-r" /><i className="intro-rule is-t" /><i className="intro-rule is-b" />
      <div className="intro-lockup">
        <div className="intro-mark" ref={mark}><MeltCanvas make={make} soft={4} relief /></div>
        <div className="intro-word" aria-hidden>{[...'Relay'].map((c, i) => <span key={i} style={{ animationDelay: `${0.62 + i * 0.045}s` }}>{c}</span>)}</div>
      </div>
      <button type="button" className="intro-skip" onClick={(e) => { e.stopPropagation(); finish(); }}>Skip intro</button>
    </div>
  );
}
