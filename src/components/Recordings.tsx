// Screen recordings of the real app with a sample team (public/video), taken from a local copy of it. The home page
// plays all of them in turn, like a small cinema; a feature page shows its own.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { whenSettled } from '../frameBudget.ts';
import { onScroll, scrollerOf } from '../scroll.ts';
import { useReducedMotion } from '../reducedMotion.ts';

export type ClipName = 'chat' | 'bot' | 'list' | 'docs' | 'projects' | 'search';
// `focus` is where the action is, left to right in percent, for screens that show only part of the frame.
const CLIPS: Record<ClipName, { title: string; text: string; focus: number }> = {
  chat: { title: 'Take it to a thread', text: 'Sam posts, Maya replies in a thread, and Ken and Priya join her there. The channel stays one line long.', focus: 100 },
  bot: { title: 'Set a reminder, get a recap', text: 'One /remind for the launch email, then Recap turns the morning’s standup into three lines.', focus: 38 },
  list: { title: 'Work through the list', text: 'A new task goes in, two get ticked off, and everyone in #launch sees it happen.', focus: 100 },
  docs: { title: 'Write the plan', text: 'Type / for a heading and a checklist. The page saves itself as you go.', focus: 42 },
  projects: { title: 'Move a project along', text: 'The same tasks as a table, a board and a calendar. Drag a card and all three change.', focus: 40 },
  search: { title: 'Ask instead of scrolling', text: 'Ctrl K, a question mark, and the message that answers it. Enter opens the thread.', focus: 50 },
};
const ORDER: ClipName[] = ['chat', 'bot', 'list', 'docs', 'projects', 'search'];

function Video({ name, playing, onEnded, onTime, loop }: { name: ClipName; playing: boolean; onEnded?: () => void; onTime?: (share: number) => void; loop?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current!;
    if (!playing) { v.pause(); return; }
    // Starting a decoder can hold up every frame on the screen for a third of a second, so it waits for a pause in the
    // scrolling. A browser may refuse to start it (data saver, for one); the poster and the play button are still there.
    let off = false;
    void whenSettled(Infinity).then(() => { if (!off) v.play().catch(() => undefined); });
    return () => { off = true; };
  }, [playing, name]);
  return (
    <video ref={ref} muted playsInline loop={loop} preload="none" poster={`/video/${name}.webp`} width={1440} height={900} style={{ '--focus': `${CLIPS[name].focus}%` } as CSSProperties}
      aria-label={`Recording of Relay. ${CLIPS[name].text}`} onEnded={onEnded} onTimeUpdate={(e) => onTime?.(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}>
      <source src={`/video/${name}.mp4`} type="video/mp4" />
      <source src={`/video/${name}.webm`} type="video/webm" />
    </video>
  );
}

// True while a good part of the element is on screen.
function useOnScreen<T extends HTMLElement>(share: number) {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold: share });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [share]);
  return [ref, on] as const;
}

const PlayIcon = ({ on }: { on: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 14 14" aria-hidden>{on ? <><rect x="2" y="1" width="3.5" height="12" rx="1" fill="currentColor" /><rect x="8.5" y="1" width="3.5" height="12" rx="1" fill="currentColor" /></> : <path d="M3 1.5v11l9.5-5.5z" fill="currentColor" />}</svg>
);

export function Cinema() {
  const reduce = useReducedMotion();
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(reduce);
  const [stage, seen] = useOnScreen<HTMLDivElement>(0.35);
  const bar = useRef<HTMLElement>(null);
  const clip = CLIPS[ORDER[at]], playing = seen && !held;
  const go = (k: number) => { setAt((k + ORDER.length) % ORDER.length); setHeld(false); };

  // The screen lies back and stands up as it scrolls into view, and leans a little toward the pointer.
  useEffect(() => {
    const el = stage.current!, sc = scrollerOf(el);
    if (!sc || reduce) return;
    const rise = onScroll(sc, ({ height }) => Math.min(1, Math.max(0, 1 - (el.getBoundingClientRect().top - height * 0.12) / (height * 0.75))),
      (n) => el.style.setProperty('--rise', String(n)));
    const lean = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--lx', String((e.clientX - r.left) / r.width - 0.5));
      el.style.setProperty('--ly', String((e.clientY - r.top) / r.height - 0.5));
    };
    const rest = () => { el.style.setProperty('--lx', '0'); el.style.setProperty('--ly', '0'); };
    el.addEventListener('pointermove', lean, { passive: true });
    el.addEventListener('pointerleave', rest);
    return () => { rise(); el.removeEventListener('pointermove', lean); el.removeEventListener('pointerleave', rest); };
  }, [reduce, stage]);

  return (
    <div className="cinema">
      <div className="cinema-head">
        <h2 className="t2">Now watch it in the app</h2>
        <p className="lede">Six short recordings of Relay in use, with a sample team.</p>
      </div>
      <div className="cinema-stage" ref={stage}>
        <div className="cinema-screen">
          <Video key={ORDER[at]} name={ORDER[at]} playing={playing} onEnded={() => go(at + 1)} onTime={(t) => bar.current?.style.setProperty('transform', `scaleX(${t})`)} />
        </div>
      </div>
      <div className="cinema-panel">
        <button type="button" className="cinema-play" onClick={() => setHeld(!held)} aria-label={held ? 'Play recording' : 'Pause recording'}><PlayIcon on={!held} /></button>
        <p aria-live="polite"><b>{clip.title}</b> {clip.text}</p>
        <ol aria-label="Recordings">
          {ORDER.map((c, k) => (
            <li key={c}><button type="button" aria-current={k === at || undefined} onClick={() => go(k)}>{CLIPS[c].title}<span aria-hidden>{k === at && <i ref={bar} />}</span></button></li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function Recording({ names }: { names: ClipName[] }) {
  return <div className="recordings" style={{ '--n': names.length } as CSSProperties}>{names.map((n) => <OneRecording key={n} name={n} />)}</div>;
}
function OneRecording({ name }: { name: ClipName }) {
  const reduce = useReducedMotion();
  const [held, setHeld] = useState(reduce);
  const [ref, seen] = useOnScreen<HTMLElement>(0.4);
  return (
    <figure ref={ref}>
      <div className="recording-screen">
        <Video name={name} playing={seen && !held} loop />
        <button type="button" className="cinema-play" onClick={() => setHeld(!held)} aria-label={`${held ? 'Play' : 'Pause'} recording: ${CLIPS[name].title}`}><PlayIcon on={!held} /></button>
      </div>
      <figcaption><b>{CLIPS[name].title}</b> {CLIPS[name].text}</figcaption>
    </figure>
  );
}
