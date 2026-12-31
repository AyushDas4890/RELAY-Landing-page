// The change between pages: soft pixels fill the window from where you pressed, the page swaps behind them, and they
// clear. Anything that stops it (reduced motion, no WebGL, a second press) just changes the page. The canvas is made
// once, when the page has gone quiet after loading, and kept, so a press has nothing to wait for.
import { useEffect, useRef } from 'react';
import { onQuality, reportFrame } from '../frameBudget.ts';
import { createMelt, meltsBuilding, type Melt } from '../melt/engine.ts';
import { reducedMotion, type Scene } from '../melt/MeltCanvas.tsx';
import { wipeScene } from '../melt/scenes.ts';

type Point = { x: number; y: number };
let run: ((from: Point, change: () => void) => void) | null = null;

export function wipeTo(from: Point, change: () => void) {
  if (!run || reducedMotion() || document.hidden) change(); else run(from, change);
}

const GIVE_UP_MS = 1100;
const SOFT = 8;

interface Surface { canvas: HTMLCanvasElement; melt: Melt; ready: boolean; w: number; h: number }
interface Job { from: Point; change: (() => void) | null; scene: Scene | null }

function wiper(host: HTMLElement) {
  let surface: Surface | null = null, job: Job | null = null, raf = 0, timer = 0, last = 0, tries = 0, refused = false, dead = false;

  const flush = () => { const change = job?.change; if (job) job.change = null; change?.(); };
  const end = () => { cancelAnimationFrame(raf); raf = 0; window.clearTimeout(timer); host.hidden = true; job = null; };
  const size = (s: Surface) => {
    if (s.w === innerWidth && s.h === innerHeight) return;
    s.w = innerWidth; s.h = innerHeight;
    s.melt.resize(s.w, s.h);
  };
  const drop = () => { const old = surface; surface = null; old?.melt.dispose(); old?.canvas.remove(); };
  const make = () => {
    if (surface || refused || dead) return;
    tries++;
    const canvas = document.createElement('canvas');
    canvas.className = 'melt-surface';
    host.append(canvas);
    let melt: Melt;
    // Where even that much is refused, pages change plainly.
    try { melt = createMelt(canvas, SOFT); } catch (e) { console.warn('The page wipe is off:', e); refused = true; canvas.remove(); if (job) { flush(); end(); } return; }
    // Without a graphics chip the curtain would stutter over the page it hides.
    if (melt.flat) { refused = true; canvas.remove(); if (job) { flush(); end(); } return; }
    const mine: Surface = surface = { canvas, melt, ready: false, w: 0, h: 0 };
    const lose = (e?: unknown) => {
      if (surface !== mine) return;
      drop();
      if (e) { console.warn('The page wipe is off:', e); refused = true; }
      // Whatever it was in the middle of, the page behind it must not stay covered, nor the visitor on the old one.
      if (job) { flush(); end(); }
    };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lose(); if (tries < 3) window.setTimeout(make, 1000); });
    mine.melt.ready.then(() => { if (surface === mine) { mine.ready = true; size(mine); begin(); } }, lose);
  };
  const tick = (ms: number) => {
    raf = 0;
    if (!job?.scene) return;
    if (last) reportFrame(ms);
    const dt = Math.min(1 / 30, last ? Math.max(0, ms - last) / 1000 : 1 / 60);
    last = ms;
    if (job.scene.frame(ms / 1000, dt)) raf ||= requestAnimationFrame(tick);
  };
  const begin = () => {
    if (!job || job.scene || !surface?.ready) return;
    const mine = job;
    size(surface);
    job.scene = wipeScene({ from: job.from, onCovered: flush, onDone: () => { if (job === mine) end(); }, ready: () => !meltsBuilding() })({ w: surface.w, h: surface.h, melt: surface.melt, still: false, wake() {} });
    last = 0;
    // The first frame is drawn before the canvas shows, so nothing of the last wipe is left on it.
    tick(performance.now());
    host.hidden = false;
  };

  const idle = window.setTimeout(() => { if ('requestIdleCallback' in window) requestIdleCallback(make, { timeout: 500 }); else make(); }, 60);
  const lighter = onQuality(() => { if (surface?.ready) { surface.w = 0; if (!job) size(surface); } });
  return {
    run(from: Point, change: () => void) {
      if (refused || job?.change) { flush(); change(); return; }
      end();
      job = { from, change, scene: null };
      const mine = job;
      make();
      begin();
      // If no frame ever comes, the visitor still gets the page they asked for.
      timer = window.setTimeout(() => { if (job === mine && job.change) { flush(); end(); } }, GIVE_UP_MS);
    },
    dispose() { dead = true; window.clearTimeout(idle); lighter(); flush(); end(); drop(); },
  };
}

export function PageWipe() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reducedMotion()) return;
    const w = wiper(host.current!);
    run = w.run;
    return () => { run = null; w.dispose(); };
  }, []);
  return <div className="wipe" ref={host} aria-hidden hidden />;
}
