import { startTransition, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { gsap } from 'gsap';
import type { Chapter } from '../features.ts';
import { Icon } from './Icon.tsx';
import { ENTER, EXIT, T, inSteps, reduceMotion, typeText, setText } from '../motion.ts';
import { WIDE, canvasWidth, chapterSpan, stillAt } from '../canvas.ts';

// Motion-graphic "films" of the product. Each film is a mock of the real UI and a GSAP timeline with one
// label per chapter ('c0', 'c1', …) and, where a chapter's last frame is not its best one, a label for the
// moment that is ('s2'). The same markup and timeline drive the full player (all chapters, with controls)
// and short clips (one chapter), so a page explains a feature once and then zooms into each step.
// The mock is laid out at the size it is shown at (see canvas.ts), so timelines measure, never assume.

export type { Chapter };
export type Q = (selector: string) => Element[];
export type Build = (q: Q) => gsap.core.Timeline;
type Tl = gsap.core.Timeline;
type Probe = HTMLElement & { _tl?: Tl }; // console handle for checking frames: el._tl.seek('c2')

const marks = (t: Tl) => ({ labels: t.labels, duration: t.duration() });

// The canvas width for a frame, re-measured as the frame resizes. 0 until the first measurement.
function useCanvas(fit: RefObject<HTMLDivElement | null>): number {
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = fit.current!;
    const size = () => {
      const cw = canvasWidth(el.clientWidth);
      el.style.setProperty('--s', String(el.clientWidth / cw));
      setW(cw);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);
  return w;
}

// Keyed by width: a new width is a new layout, so the mock starts clean and its timeline is built again.
function Canvas({ fit, w, h, chapter, children }: { fit: RefObject<HTMLDivElement | null>; w: number; h: number; chapter?: number; children: ReactNode }) {
  return (
    <div className="fm-fit" ref={fit} style={{ height: `calc(var(--s, 1) * ${h}px)` }}>
      {w > 0 && <div key={w} className={`fm-canvas${w < WIDE ? ' is-compact' : ''}`} data-ch={chapter} style={{ width: w, height: h }}>{children}</div>}
    </div>
  );
}

// Builds a timeline and renders it to the end and back, so its opening state shows before it plays.
function prime(build: Build, canvas: Element): Tl {
  const t = build(gsap.utils.selector(canvas));
  return t.pause().progress(1).progress(0);
}

export function Film({ chapters, build, label, height, children }: { chapters: Chapter[]; build: Build; label: string; height: { wide: number; compact: number }; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const fit = useRef<HTMLDivElement>(null);
  const tl = useRef<Tl | null>(null);
  const reset = useRef<gsap.core.Tween | null>(null);
  const at = useRef<number | null>(null);
  const heldByViewer = useRef(false);
  const visible = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [chap, setChap] = useState(0);
  const w = useCanvas(fit);
  const count = chapters.length;

  useLayoutEffect(() => {
    if (!w) return;
    const el = root.current! as Probe;
    const canvas = el.querySelector('.fm-canvas')!;
    const fills = el.querySelectorAll<HTMLElement>('.fm-chap i');
    let t!: Tl;
    const ctx = gsap.context(() => { t = prime(build, canvas); }, el);
    let last = -1;
    const show = () => {
      const now = t.time();
      for (let i = 0; i < count; i++) {
        const [a, b] = chapterSpan(marks(t), i, count);
        fills[i]?.style.setProperty('transform', `scaleX(${Math.min(1, Math.max(0, (now - a) / (b - a)))})`);
        if (now >= a && now < b && i !== last) { last = i; setChap(i); }
      }
    };
    t.eventCallback('onUpdate', show);
    // The last frame fades out, the film resets while invisible, and the first frame fades back in.
    t.eventCallback('onComplete', () => {
      reset.current = gsap.to(canvas, { autoAlpha: 0, duration: T.reset, ease: EXIT, delay: 1.2, onComplete: () => {
        t.pause(0);
        show();
        reset.current = gsap.to(canvas, { autoAlpha: 1, duration: T.reset, ease: ENTER, delay: 0.2, onComplete: () => {
          reset.current = null;
          if (!heldByViewer.current && visible.current) t.play(); else setPlaying(false);
        } });
      } });
    });
    tl.current = t;
    el._tl = t;
    // Reduced motion: no autoplay; the first chapter shows as a finished still. A resize carries on from
    // the same moment.
    t.seek(at.current ?? (reduceMotion() ? stillAt(marks(t), 0, count) : 0));
    show();
    if (at.current !== null && visible.current && !heldByViewer.current && !reduceMotion()) t.play();
    return () => { at.current = t.time(); reset.current?.kill(); reset.current = null; ctx.revert(); t.kill(); tl.current = null; };
  }, [build, count, w]);

  // Plays while on screen, pauses when scrolled away; a pause from the viewer sticks.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
      if (!tl.current || heldByViewer.current || reduceMotion()) return;
      if (e.isIntersecting) tl.current.play(); else tl.current.pause();
      setPlaying(e.isIntersecting);
    }, { threshold: 0.35 });
    io.observe(fit.current!);
    return () => io.disconnect();
  }, []);

  // Stopping, starting or jumping cancels a reset fade, so the frame on screen is the real one.
  const settle = () => {
    reset.current?.kill();
    reset.current = null;
    gsap.set(root.current!.querySelector('.fm-canvas'), { autoAlpha: 1 });
    return tl.current!;
  };
  const toggle = () => {
    const t = settle();
    heldByViewer.current = playing;
    if (playing) t.pause(); else if (t.progress() === 1) t.restart(); else t.play();
    setPlaying(!playing);
  };
  // With reduced motion a chapter button shows that chapter's still instead of playing it.
  const jump = (i: number) => {
    const t = settle();
    if (reduceMotion()) { t.pause(stillAt(marks(t), i, count), false); setPlaying(false); return; }
    heldByViewer.current = false;
    t.seek(`c${i}`).play();
    setPlaying(true);
  };

  return (
    <figure className="fm-film" ref={root} aria-label={label} data-playing={playing || undefined}>
      <div className="fm-stage" aria-hidden><Canvas fit={fit} w={w} h={w < WIDE ? height.compact : height.wide}>{children}</Canvas></div>
      <figcaption className="fm-panel">
        <div className="fm-controls">
          <button type="button" className="fm-play" onClick={toggle} aria-label={`${playing ? 'Pause' : 'Play'} film: ${label}`}>
            {playing ? <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><rect x="2" y="1" width="3.5" height="12" rx="1" fill="currentColor" /><rect x="8.5" y="1" width="3.5" height="12" rx="1" fill="currentColor" /></svg>
              : <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M3 1.5v11l9.5-5.5z" fill="currentColor" /></svg>}
          </button>
          <ol className="fm-chaps" aria-label="Chapters">
            {chapters.map((c, i) => (
              <li key={c.title}>
                <button type="button" className={`fm-chap ${i === chap ? 'on' : ''}`} onClick={() => jump(i)} aria-current={i === chap ? 'step' : undefined} aria-label={`Chapter ${i + 1} of ${count}: ${c.title}`}>
                  <span className="fm-bar"><i /></span>
                  <span className="fm-chap-title">{c.title}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        {/* Announced only while the film is stopped; reading out every chapter as it plays would interrupt. */}
        <p className="fm-caption" aria-live={playing ? 'off' : 'polite'}><b>{chapters[chap].title}.</b> {chapters[chap].text}</p>
      </figcaption>
    </figure>
  );
}

// One chapter of a film, for the detail sections under the player. It is mounted well before it reaches the
// screen, plays through once when most of it is in view, then rests on its finished frame. Scrolling it
// away rewinds it for the next visit. `height` is the canvas height from 400px wide up, and below that.
// Building a timeline measures and styles every part of the mock, too much for one frame of a scroll, so it is done
// over several, on a canvas that stays blank until it is ready (features.css).
export function Clip({ build, chapter, count, height, children }: { build: Build; chapter: number; count: number; height: [number, number]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const fit = useRef<HTMLDivElement>(null);
  const run = useRef<gsap.core.Tween | null>(null);
  const visible = useRef(false);
  const [near, setNear] = useState(false);
  const w = useCanvas(fit);
  const shown = near ? w : 0;

  useLayoutEffect(() => {
    if (!shown) return;
    const el = root.current! as Probe;
    const ctx = gsap.context(() => undefined, el);
    let t!: Tl;
    const later = (f: () => void) => () => { ctx.add(f); };
    const stop = inSteps([
      () => undefined, // the frame that lays the mock out has enough to do
      later(() => { t = build(gsap.utils.selector(el.querySelector('.fm-canvas')!)).pause(); }),
      // To the end a stretch at a time and back, so its opening state is set (see `prime`).
      ...[0.15, 0.3, 0.5, 0.75, 1, 0].map((p) => later(() => { t.progress(p); })),
      later(() => {
        const still = stillAt(marks(t), chapter, count);
        el._tl = t;
        el.dataset.ready = '';
        if (reduceMotion()) { t.seek(still); return; }
        const [a] = chapterSpan(marks(t), chapter, count);
        t.seek(a);
        run.current = t.tweenFromTo(a, still, { paused: true, ease: 'none' });
        if (visible.current) run.current.play();
      }),
    ]);
    return () => { stop(); run.current = null; delete el.dataset.ready; ctx.revert(); };
  }, [build, chapter, count, shown]);

  useEffect(() => {
    const el = root.current!;
    // The page scrolls inside the app shell, and a margin only counts against the observer's own root.
    const nearby = new IntersectionObserver(([e]) => { if (e.isIntersecting) { startTransition(() => setNear(true)); nearby.disconnect(); } }, { root: el.closest('.astryx-layout-content'), rootMargin: '900px 0px' });
    const inView = new IntersectionObserver(([e]) => {
      visible.current = e.intersectionRatio >= 0.6;
      if (visible.current) run.current?.play();
      else if (!e.isIntersecting) run.current?.pause(0);
    }, { threshold: [0, 0.6] });
    nearby.observe(el);
    inView.observe(el);
    return () => { nearby.disconnect(); inView.disconnect(); };
  }, []);

  return <div className="fm-clip" ref={root} aria-hidden><Canvas fit={fit} w={shown} h={height[w < 400 ? 1 : 0]} chapter={chapter}>{children}</Canvas></div>;
}

// ---- Mock UI kit: small pieces of Relay's own interface, drawn at canvas scale. ----

export const Av = ({ c, l, className = '' }: { c: string; l: string; className?: string }) => (
  <i className={`fm-av ${className}`} style={{ background: c }}>{l}</i>
);

export function Msg({ who, c, l, text, className = '', children }: { who: string; c: string; l: string; text?: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <div className={`fm-msg ${className}`}>
      <Av c={c} l={l} />
      <div><b>{who}</b>{text !== undefined && <p>{text}</p>}{children}</div>
    </div>
  );
}

export function Bot({ text, className = '', children }: { text?: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <div className={`fm-msg bot ${className}`}>
      <i className="fm-av bot"><Icon n="zap" size={14} /></i>
      <div><b>Relay Bot <em>app</em></b>{text !== undefined && <p>{text}</p>}{children}</div>
    </div>
  );
}

export const Cursor = () => (
  // Wrapped, because GSAP moves a bare SVG to the end of the document and back to measure it, twice restyling the page.
  <span className="fm-cursor mo-cursor" aria-hidden>
    <svg width="20" height="22" viewBox="0 0 18 20">
      <path d="M2 1.5v14.2l3.9-3.5 2.7 6.1 2.6-1.1-2.6-6h5.6z" fill="#1d1210" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  </span>
);

// The channel's messages, stacked up from the composer. `feedOf` below moves the stack as they land.
export const Feed = ({ children }: { children: ReactNode }) => <div className="fm-feed"><div className="fm-stack">{children}</div></div>;

export const Day = () => <div className="fm-day"><span>Today</span></div>;

export const Typing = ({ who, className }: { who: string; className: string }) => (
  <div className={`fm-typing ${className}`}><i /><i /><i /><span>{who} is typing</span></div>
);

// Keeps a feed anchored to the composer like a real one. Messages still to come hold their place in the
// layout, so the stack sits pushed down by their height and rises as each one lands. A message that no
// longer fits whole under the channel header fades out instead of being cut in half.
// `next` is the first message still to come; `lift` makes room for something docked over the feed.
export function feedOf(q: Q) {
  const stack = q('.fm-stack')[0] as HTMLElement;
  const box = stack.parentElement!;
  const css = getComputedStyle(box);
  const gap = parseFloat(getComputedStyle(stack).rowGap);
  const room = box.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom) - stack.offsetHeight;
  const rows = [...stack.children] as HTMLElement[];
  const y = (next?: string, lift = 0) => (next ? stack.offsetHeight - (q(next)[0] as HTMLElement).offsetTop + gap : 0) - lift;
  const cut = (to: number) => rows.filter((r) => room + r.offsetTop + to < -4);
  return {
    y,
    start(tl: Tl, next?: string, lift?: number) {
      tl.set(stack, { y: y(next, lift) }, 0);
      const gone = cut(y(next, lift));
      if (gone.length) tl.set(gone, { autoAlpha: 0 }, 0);
    },
    rise(tl: Tl, at: number | string, next?: string, lift?: number) {
      tl.to(stack, { y: y(next, lift), duration: T.enter, ease: ENTER }, at);
      const gone = cut(y(next, lift));
      if (gone.length) tl.to(gone, { autoAlpha: 0, duration: 0.3, ease: ENTER }, '<');
    },
  };
}

// The app window every film is staged in: title bar, sidebar, channel header.
export function Win({ channel, topic, actions, children, side = true }: { channel: string; topic?: string; actions?: ReactNode; children: ReactNode; side?: boolean }) {
  return (
    <div className="fm-win">
      <div className="fm-win-bar"><i /><i /><i /><span>Relay</span></div>
      <div className={`fm-win-body ${side ? '' : 'no-side'}`}>
        {side && (
          <aside className="fm-side">
            <b>Relay HQ</b>
            {['launch', 'design', 'general', 'incidents'].map((c) => <span key={c} className={`fm-side-ch ${c === channel ? 'on' : ''}`} data-ch={c}># {c}</span>)}
            <em>Direct messages</em>
            <span><Av c="#f0642f" l="M" className="sm" />Maya</span>
            <span><Av c="#b3264a" l="K" className="sm" />Ken</span>
            <span><Av c="#8a3a66" l="P" className="sm" />Priya</span>
          </aside>
        )}
        <section className="fm-main">
          <header className="fm-head"><div><b># {channel}</b>{topic && <small>{topic}</small>}</div><div className="fm-head-actions">{actions}</div></header>
          {children}
        </section>
      </div>
    </div>
  );
}

// Typed text and cleared drafts, rendered by the timeline so scrubbing and chapter jumps stay correct.
export const typeInto = (tl: Tl, el: Element | undefined, text: string, at: number | string, duration = text.length * 0.045) => typeText(tl, el, text, at, duration);
export const eraseText = (tl: Tl, el: Element | undefined, text: string, at: number | string) => setText(tl, el, text, '', at);
