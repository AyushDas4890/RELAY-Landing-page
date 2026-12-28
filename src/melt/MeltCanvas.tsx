// Runs one melt scene on a canvas that fills its parent. The drawing context exists only while the canvas is near the
// screen, frames run only while it is on it and something moves, and reduced motion gets a single finished frame.
import { useEffect, useRef } from 'react';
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
  /** Draws one frame; seconds since the page opened and since the last frame. False means nothing is moving. */
  frame(now: number, dt: number): boolean;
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
    let live: { canvas: HTMLCanvasElement; stage: { w: number; h: number; melt: Melt; still: boolean; wake(): void }; scene: Scene } | null = null;
    let visible = false, raf = 0, last = 0;

    const tick = (ms: number) => {
      raf = 0;
      if (!live || !visible) return;
      const now = ms / 1000, dt = Math.min(1 / 30, last ? now - last : 1 / 60);
      last = now;
      if (live.scene.frame(now, dt) && !live.stage.still) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };
    const measure = () => {
      if (!live) return;
      const w = parent.clientWidth, h = parent.clientHeight;
      if (!w || !h) return;
      live.stage.w = w; live.stage.h = h;
      live.stage.melt.resize(w, h);
      live.scene.resize?.();
      wake();
    };
    const start = () => {
      if (live) return;
      // A context that was given back cannot be taken up again, so every run gets its own canvas element.
      const own = document.createElement('canvas');
      own.className = 'melt-surface';
      canvas.replaceChildren();
      canvas.insertAdjacentElement('afterend', own);
      try {
        const stage = { w: parent.clientWidth || 1, h: parent.clientHeight || 1, melt: createMelt(own, soft, relief), still: reducedMotion(), wake };
        stage.melt.resize(stage.w, stage.h);
        live = { canvas: own, stage, scene: maker.current(stage) };
      } catch (e) {
        // A driver that refuses the shaders leaves the page's own background showing.
        console.warn('Soft pixels are off:', e);
        own.remove();
        return;
      }
      own.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (live?.canvas === own) stop(); });
      measure();
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      const old = live;
      live = null;
      old?.stage.melt.dispose();
      old?.canvas.remove();
    };

    // The page scrolls inside the app shell, and a margin only counts against the box named as root.
    const root = canvas.closest('.astryx-layout-content');
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) start(); else stop(); }, { root, rootMargin: '500px 0px' });
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); });
    const sizes = new ResizeObserver(measure);
    near.observe(parent);
    seen.observe(parent);
    sizes.observe(parent);

    const at = (e: PointerEvent) => { const r = parent.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
    const onMove = (e: PointerEvent) => { live?.scene.move?.(...at(e), e); wake(); };
    const onLeave = () => { live?.scene.leave?.(); wake(); };
    const onPress = (e: PointerEvent) => { live?.scene.press?.(...at(e), e); wake(); };
    listener.addEventListener('pointermove', onMove, { passive: true });
    listener.addEventListener('pointerleave', onLeave);
    listener.addEventListener('pointerdown', onPress, { passive: true });
    return () => {
      near.disconnect(); seen.disconnect(); sizes.disconnect();
      listener.removeEventListener('pointermove', onMove);
      listener.removeEventListener('pointerleave', onLeave);
      listener.removeEventListener('pointerdown', onPress);
      stop();
    };
  }, [soft, relief, host]);
  // The mounting mark only; the drawing surface is inserted beside it.
  return <canvas ref={ref} className={`melt${className ? ` ${className}` : ''}`} width={1} height={1} aria-hidden hidden />;
}
