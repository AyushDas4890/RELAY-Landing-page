// Runs one melt scene on a canvas that fills its parent. The drawing context exists only while the canvas is near the
// screen, frames run only while it is on it and something moves, and reduced motion gets a single finished frame.
import { useEffect, useRef } from 'react';
import { isScrolling, onQuality, qualityLevel, reportFrame, whenSettled } from '../frameBudget.ts';
import { createMelt, type Melt } from './engine.ts';

export interface Stage {
  readonly w: number;
  readonly h: number;
  readonly melt: Melt;
  /** Reduced motion: draw where things end up, not how they get there. */
  readonly still: boolean;
  /** Ask for frames again after `frame` returned false. */
  wake(): void;
}
export interface Scene {
  /** Draws one frame; seconds on the scene's own clock and since the last frame. False means nothing is moving, true
   *  that it wants every frame, and a number that so many frames a second are enough for now. */
  frame(now: number, dt: number): boolean | number;
  resize?(): void;
  move?(x: number, y: number, e: PointerEvent): void;
  leave?(): void;
  press?(x: number, y: number, e: PointerEvent): void;
}
export type MakeScene = (stage: Stage) => Scene;

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// `make` is read once per mount: keep it stable, and steer a running scene through what it closes over.
export function MeltCanvas({ make, soft, relief, className, host }: { make: MakeScene; soft: number; relief?: boolean; className?: string; host?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const maker = useRef(make);
  useEffect(() => {
    const canvas = ref.current!;
    const parent = canvas.parentElement!;
    const listener = (host ? canvas.closest<HTMLElement>(host) : null) ?? parent;
    interface Run { canvas: HTMLCanvasElement; stage: { w: number; h: number; melt: Melt; still: boolean; wake(): void }; scene: Scene | null }
    let live: Run | null = null;
    // `rate` is how many drawings a second the scene last asked for (0 for all it can get); `fresh` means something
    // happened that has to show in the next frame.
    let visible = false, wanted = false, raf = 0, last = 0, clock = performance.now() / 1000, rate = 0, fresh = false, refit = false, again = true;
    let hand: PointerEvent | null = null;

    const tick = (ms: number) => {
      raf = 0;
      if (!live?.scene || !visible) return;
      // The loop runs on between two drawings, so what it reports is how the page keeps up and not how often it draws.
      reportFrame(ms);
      const gap = ms - last;
      // A scene in full motion draws every frame, or sixty a second where a faster screen has scrolling to keep up with
      // too. One that idles draws less, and an idling relief holds still while the page scrolls past; its clock stops
      // with it, so it goes on from where it was.
      const scrolling = isScrolling(), enough = rate || (scrolling || qualityLevel() ? 60 : Infinity);
      if (last && !(fresh && !scrolling) && (gap < 1000 / enough - 6 || (relief && rate && rate < 60 && scrolling && !fresh))) { raf = requestAnimationFrame(tick); return; }
      const dt = Math.min(1 / 24, last ? gap / 1000 : 1 / 60);
      last = ms;
      clock += dt;
      fresh = false;
      if (refit) { refit = false; live.stage.melt.resize(live.stage.w, live.stage.h); }
      // Where the pointer is on the stage is worked out here, once a frame, when the page's layout is settled.
      if (hand) { live.scene.move?.(...at(hand), hand); hand = null; }
      const more = live.scene.frame(clock, dt);
      rate = more === true ? 0 : +more;
      if (more && !live.stage.still) raf ||= requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => { fresh = true; if (!raf && visible && live?.scene) raf = requestAnimationFrame(tick); };
    const measure = () => {
      if (!live) return;
      const w = parent.clientWidth, h = parent.clientHeight;
      if (!w || !h || (w === live.stage.w && h === live.stage.h)) return;
      live.stage.w = w; live.stage.h = h;
      live.scene?.resize?.();
      // Resizing a canvas empties it, so that waits for the frame that fills it again.
      refit = true;
      wake();
    };
    const start = async () => {
      if (wanted) return;
      wanted = true;
      // Making a drawing context takes a moment of the page's own time, so it waits for a pause in the scrolling.
      await whenSettled(700);
      if (!wanted || live) return;
      // A context that was given back cannot be taken up again, so every run gets its own canvas element.
      const own = document.createElement('canvas');
      own.className = 'melt-surface';
      canvas.insertAdjacentElement('afterend', own);
      let mine: Run | null = null;
      try {
        const melt = createMelt(own, soft, relief);
        mine = live = { canvas: own, stage: { w: parent.clientWidth || 1, h: parent.clientHeight || 1, melt, still: !!melt.flat || reducedMotion(), wake }, scene: null };
        own.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          if (live !== mine) return;
          stop();
          // A driver that restarted once gets one more chance.
          if (again) { again = false; window.setTimeout(() => { if (close) void start(); }, 1000); }
        });
        await mine.stage.melt.ready;
        if (live !== mine) return;
        mine.scene = maker.current(mine.stage);
        refit = true;
        wake();
      } catch (e) {
        if (live !== mine) return;
        // A driver that refuses the shaders leaves the page's own background showing.
        console.warn('Soft pixels are off:', e);
        own.remove();
        stop();
        wanted = true;
      }
    };
    const stop = () => {
      wanted = false;
      cancelAnimationFrame(raf);
      raf = last = 0;
      hand = null;
      const old = live;
      live = null;
      old?.stage.melt.dispose();
      old?.canvas.remove();
    };

    // The page scrolls inside its frame, and a margin only counts against the box named as root.
    const root = canvas.closest('.site-main');
    let close = false;
    const near = new IntersectionObserver((all) => { close = all[all.length - 1].isIntersecting; if (close) void start(); else stop(); }, { root, rootMargin: '900px 0px' });
    const seen = new IntersectionObserver((all) => { visible = all[all.length - 1].isIntersecting; if (visible) wake(); }, { root, rootMargin: '60px 0px' });
    const sizes = new ResizeObserver(measure);
    near.observe(parent);
    seen.observe(parent);
    sizes.observe(parent);
    const lighter = onQuality(() => { refit = true; wake(); });

    const at = (e: PointerEvent) => { const r = parent.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
    const onMove = (e: PointerEvent) => { hand = e; wake(); };
    const onLeave = () => { hand = null; live?.scene?.leave?.(); wake(); };
    const onPress = (e: PointerEvent) => { live?.scene?.press?.(...at(e), e); wake(); };
    listener.addEventListener('pointermove', onMove, { passive: true });
    listener.addEventListener('pointerleave', onLeave);
    listener.addEventListener('pointerdown', onPress, { passive: true });
    return () => {
      near.disconnect(); seen.disconnect(); sizes.disconnect(); lighter();
      listener.removeEventListener('pointermove', onMove);
      listener.removeEventListener('pointerleave', onLeave);
      listener.removeEventListener('pointerdown', onPress);
      stop();
    };
  }, [soft, relief, host]);
  // The mounting mark only; the drawing surface is inserted beside it.
  return <canvas ref={ref} className={`melt${className ? ` ${className}` : ''}`} width={1} height={1} aria-hidden hidden />;
}
