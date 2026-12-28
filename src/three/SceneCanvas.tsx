// Runs one three.js scene on a canvas that fills its parent. three.js and the scene load only when the canvas comes
// near the screen; it renders only while on screen; reduced motion gets a single finished frame. Where it cannot run
// (no WebGL, or the script does not arrive) the fallback stays.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { reducedMotion } from '../melt/MeltCanvas.tsx';

export interface Scene3D {
  resize(width: number, height: number): void;
  frame(now: number, dt: number): void;
  move?(x: number, y: number, e: PointerEvent): void;
  leave?(): void;
  press?(x: number, y: number, e: PointerEvent): void;
  dispose(): void;
}
export type Load3D = () => Promise<(canvas: HTMLCanvasElement, still: boolean) => Scene3D>;

export function SceneCanvas({ load, fallback, className }: { load: Load3D; fallback?: ReactNode; className?: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const loader = useRef(load);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = holder.current!, parent = el.parentElement!;
    let scene: Scene3D | null = null, canvas: HTMLCanvasElement | null = null, wanted = false, visible = false, raf = 0, last = 0, dead = false;
    const still = reducedMotion();
    const tick = (ms: number) => {
      raf = 0;
      if (!scene || !visible) return;
      const now = ms / 1000, dt = Math.min(1 / 30, last ? now - last : 1 / 60);
      last = now;
      scene.frame(now, dt);
      if (!still) raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (!raf && scene && visible) { last = 0; raf = requestAnimationFrame(tick); } };
    const measure = () => { if (scene && el.clientWidth && el.clientHeight) { scene.resize(el.clientWidth, el.clientHeight); wake(); } };
    const stop = () => { wanted = false; cancelAnimationFrame(raf); raf = 0; scene?.dispose(); scene = null; canvas?.remove(); canvas = null; };
    const start = async () => {
      if (wanted) return;
      wanted = true;
      try {
        const make = await loader.current();
        if (!wanted || dead) return;
        canvas = document.createElement('canvas');
        el.append(canvas);
        scene = make(canvas, still);
        canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); });
        el.classList.add('is-live');
        measure();
      } catch (e) {
        console.warn('This 3D scene stays off:', e);
        stop();
        if (!dead) setFailed(true);
      }
    };
    // The page scrolls inside the app shell, and a margin only counts against the box named as root.
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) void start(); else stop(); }, { root: el.closest('.astryx-layout-content'), rootMargin: '700px 0px' });
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); });
    const sizes = new ResizeObserver(measure);
    for (const o of [near, seen, sizes]) o.observe(el);
    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
    const onMove = (e: PointerEvent) => scene?.move?.(...at(e), e), onLeave = () => scene?.leave?.(), onPress = (e: PointerEvent) => scene?.press?.(...at(e), e);
    parent.addEventListener('pointermove', onMove, { passive: true });
    parent.addEventListener('pointerleave', onLeave);
    parent.addEventListener('pointerdown', onPress, { passive: true });
    return () => {
      dead = true;
      for (const o of [near, seen, sizes]) o.disconnect();
      parent.removeEventListener('pointermove', onMove);
      parent.removeEventListener('pointerleave', onLeave);
      parent.removeEventListener('pointerdown', onPress);
      stop();
    };
  }, []);
  return <div ref={holder} className={`scene3d${className ? ` ${className}` : ''}`} aria-hidden>{failed && fallback}</div>;
}
