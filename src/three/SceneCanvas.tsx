// Runs one three.js scene on a canvas that fills its parent. three.js and the scene load only when the canvas comes
// near the screen, and start in small pieces with a frame of the page between them, so scrolling never waits for a
// scene; it renders only while on screen; reduced motion gets a single finished frame. Where it cannot run (no WebGL,
// or the script does not arrive) the fallback stays.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { hasGraphicsChip } from '../graphics.ts';
import { isScrolling, onQuality, qualityLevel, reportFrame, whenSettled } from '../frameBudget.ts';
import { reducedMotion } from '../melt/MeltCanvas.tsx';

export interface Scene3D {
  /** The slow part of starting (geometry, textures, shaders). The page gets a frame at every `yield`, and a promise that
   *  is yielded is waited for. It may be left unfinished: `dispose` has to cope with a half-built scene. */
  prepare?(): Generator<unknown, void>;
  resize(width: number, height: number): void;
  frame(now: number, dt: number): void;
  /** True while only the idle motion runs, which looks the same with half the frames. */
  calm?(): boolean;
  move?(x: number, y: number, e: PointerEvent): void;
  leave?(): void;
  press?(x: number, y: number, e: PointerEvent): void;
  dispose(): void;
}
export type Load3D = () => Promise<(canvas: HTMLCanvasElement, still: boolean) => Scene3D>;

// Milliseconds between drawn frames, a little short of the real length so that a frame that comes early still counts.
// Idle motion draws 30 a second. The rest follows the screen, or 60 a second where the graphics do not keep up.
const IDLE = 1000 / 30 - 4, CAPPED = 1000 / 60 - 4;

/** Lets the page draw a frame, then goes on. */
const breath = () => new Promise<void>((go) => { requestAnimationFrame(() => { window.setTimeout(go); }); });
// Scenes start one after the other, or two of them would share a frame.
let line: Promise<void> = Promise.resolve();
async function inLine(work: () => Promise<void>) {
  const before = line;
  let next = () => {};
  line = new Promise((go) => { next = go; });
  await before;
  try { await work(); } finally { next(); }
}

export function SceneCanvas({ load, fallback, className }: { load: Load3D; fallback?: ReactNode; className?: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const loader = useRef(load);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = holder.current!, parent = el.parentElement!;
    // `run` stands for one start: once it is another object, or null, whatever the old start was waiting for is void.
    let scene: Scene3D | null = null, canvas: HTMLCanvasElement | null = null, run: object | null = null, live = false, visible = false, raf = 0, last = 0, dead = false;
    let width = el.clientWidth, height = el.clientHeight, fits = false;
    const still = reducedMotion();
    const fit = () => { if (scene && width && height) { scene.resize(width, height); fits = true; } };
    const tick = (ms: number) => {
      raf = 0;
      if (!scene || !live || !visible) return;
      if (!still) { raf = requestAnimationFrame(tick); reportFrame(ms); }
      const calm = !still && fits && last > 0 && (scene.calm?.() ?? false);
      if (fits && last > 0 && !still && ms - last < (calm ? IDLE : qualityLevel() > 0 ? CAPPED : 0)) return;
      // Where the graphics are slow, the idle motion rests while the page moves.
      if (calm && qualityLevel() > 1 && isScrolling()) return;
      // Resizing clears the canvas, so it happens in the frame that draws it again.
      if (!fits) fit();
      if (!fits) return;
      const dt = last ? Math.min(1 / 30, (ms - last) / 1000) : 1 / 60;
      last = ms;
      scene.frame(ms / 1000, dt);
    };
    const wake = () => { if (!raf && live && visible) { last = 0; raf = requestAnimationFrame(tick); } };
    const stop = () => {
      run = null; live = false;
      cancelAnimationFrame(raf); raf = 0;
      el.classList.remove('is-live');
      // Giving the graphics memory back takes a moment as well, so it waits its turn.
      const old = scene;
      scene = null;
      if (old) void whenSettled(1000).then(() => inLine(async () => { await breath(); old.dispose(); }));
      canvas?.remove(); canvas = null;
    };
    const start = async () => {
      if (run) return;
      const mine = run = {}, gone = () => run !== mine;
      // Not worth fetching three.js for: the flat stand-in is all this computer can show in time.
      if (!hasGraphicsChip()) { setFailed(true); return; }
      try {
        const make = await loader.current();
        await inLine(async () => {
          if (gone()) return;
          await whenSettled(250);
          await breath();
          if (gone()) return;
          canvas = document.createElement('canvas');
          canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!gone()) stop(); });
          el.append(canvas);
          scene = make(canvas, still);
          await breath();
          if (gone()) return;
          for (const step of scene.prepare?.() ?? []) {
            await step;
            await breath();
            if (gone()) return;
          }
          fits = false; fit();
          await breath();
          if (gone()) return;
          // The first frame fills the buffers; it is drawn before anybody sees the canvas.
          if (fits) { scene.frame(performance.now() / 1000, 1 / 60); await breath(); }
          if (gone()) return;
          live = true;
          el.classList.add('is-live');
          wake();
        });
      } catch (e) {
        if (gone()) return;
        console.warn('This 3D scene stays off:', e);
        stop();
        if (!dead) setFailed(true);
      }
    };
    // The page scrolls inside its frame, and a margin only counts against the box named as root. A scene starts
    // well ahead, as its pieces take a moment, and ends further out, so that going back and forth does not restart it.
    const root = el.closest('.site-main');
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) void start(); }, { root, rootMargin: '1100px 0px' });
    const far = new IntersectionObserver(([e]) => { if (!e.isIntersecting) stop(); }, { root, rootMargin: '1500px 0px' });
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); });
    const sizes = new ResizeObserver(() => { width = el.clientWidth; height = el.clientHeight; fits = false; wake(); });
    for (const o of [near, far, seen, sizes]) o.observe(el);
    const offQuality = onQuality(() => { fits = false; });
    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
    const onMove = (e: PointerEvent) => { if (live) scene?.move?.(...at(e), e); }, onLeave = () => scene?.leave?.(), onPress = (e: PointerEvent) => { if (live) scene?.press?.(...at(e), e); };
    parent.addEventListener('pointermove', onMove, { passive: true });
    parent.addEventListener('pointerleave', onLeave);
    parent.addEventListener('pointerdown', onPress, { passive: true });
    return () => {
      dead = true;
      for (const o of [near, far, seen, sizes]) o.disconnect();
      offQuality();
      parent.removeEventListener('pointermove', onMove);
      parent.removeEventListener('pointerleave', onLeave);
      parent.removeEventListener('pointerdown', onPress);
      stop();
    };
  }, []);
  return <div ref={holder} className={`scene3d${className ? ` ${className}` : ''}`} aria-hidden>{failed && fallback}</div>;
}
