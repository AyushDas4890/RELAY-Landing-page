// The change between pages: soft pixels fill the window from where you pressed, the page swaps behind them, and they
// clear. Anything that stops it (reduced motion, no WebGL, a second press) just changes the page.
import { useCallback, useEffect, useRef, useState } from 'react';
import { MeltCanvas, reducedMotion, type MakeScene } from '../melt/MeltCanvas.tsx';
import { wipeScene } from '../melt/scenes.ts';

type Point = { x: number; y: number };
let run: ((from: Point, change: () => void) => void) | null = null;

export function wipeTo(from: Point, change: () => void) {
  if (!run || reducedMotion() || document.hidden) change(); else run(from, change);
}

const GIVE_UP_MS = 1100;

export function PageWipe() {
  const [job, setJob] = useState<{ id: number; make: MakeScene } | null>(null);
  const pending = useRef<(() => void) | null>(null);
  const count = useRef(0);
  const timer = useRef(0);
  const flush = useCallback(() => { const change = pending.current; pending.current = null; change?.(); }, []);
  useEffect(() => {
    run = (from, change) => {
      if (pending.current) { flush(); change(); return; }
      pending.current = change;
      const id = ++count.current;
      const done = () => setJob((j) => (j?.id === id ? null : j));
      setJob({ id, make: wipeScene({ from, onCovered: flush, onDone: done }) });
      // If no frame ever comes, the visitor still gets the page they asked for.
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => { if (pending.current && count.current === id) { flush(); done(); } }, GIVE_UP_MS);
    };
    return () => { run = null; window.clearTimeout(timer.current); };
  }, [flush]);
  return job && <div className="wipe" key={job.id} aria-hidden><MeltCanvas make={job.make} soft={8} /></div>;
}
