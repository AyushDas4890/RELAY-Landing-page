// One ordinary Monday, told by the scroll. On a wide screen the section holds still while the clock runs from nine to
// five, the sun (the logo's loose pixel) crosses the sky, and each hour hands over to the next. On a phone, a short
// window or with reduced motion the same hours are a plain list.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { MeltCanvas } from '../melt/MeltCanvas.tsx';
import { clamp, dayScene, smooth, type DayControl } from '../melt/scenes.ts';
import { SceneCanvas, type Load3D } from '../three/SceneCanvas.tsx';
import { DemoPlay, useReducedMotion } from './HomeDemos.tsx';

/** `at` is minutes after midnight. */
export interface Chapter { at: number; title: string; text: string; demo: ReactNode }

const clock = (m: number) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const half = (m: number) => (m < 720 ? 'AM' : 'PM');

const HOURS = Array.from({ length: 9 }, (_, i) => ((i + 9 + 11) % 12) + 1);

// A clock of rolling strips, set by hand so a scroll never re-renders the page.
function RollingClock({ face }: { face: { set(minutes: number): void } }) {
  const hour = useRef<HTMLSpanElement>(null), tens = useRef<HTMLSpanElement>(null), ones = useRef<HTMLSpanElement>(null), noon = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    face.set = (m) => {
      // Digits rest on their number and roll over late in the minute.
      const one = Math.floor(m) % 10 + smooth(((m % 1) - 0.4) / 0.6), carry = clamp(one - 9), ten = (Math.floor(m / 10) % 6) + carry;
      const roll = clamp(ten - 5), h = Math.floor(m / 60) - 9 + roll;
      const to = (el: HTMLElement | null, n: number) => { if (el) el.style.transform = `translateY(${-n}em)`; };
      to(ones.current, one); to(tens.current, ten); to(hour.current, h); to(noon.current, clamp(m - 719));
      // Ten, eleven and twelve need room for two digits; the strip opens for them and closes again.
      hour.current?.parentElement?.style.setProperty('--two', String(clamp(h) * clamp(4 - h)));
    };
    face.set(540);
  }, [face]);
  const strip = (ref: typeof hour, items: (string | number)[], wide = false) => <span className={wide ? 'roll is-hour' : 'roll'}><span ref={ref}>{items.map((d, i) => <i key={i}>{d}</i>)}</span></span>;
  return (
    <div className="day-clock" aria-hidden>
      {strip(hour, HOURS, true)}<b>:</b>{strip(tens, [0, 1, 2, 3, 4, 5, 0])}{strip(ones, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0])}
      <span className="day-noon">{strip(noon, ['AM', 'PM'])}</span>
    </div>
  );
}

const Heading = () => <div className="day-head"><h2 className="t2">How a team runs on Relay, one ordinary Monday</h2></div>;

function PinnedDay({ chapters }: { chapters: Chapter[] }) {
  const root = useRef<HTMLDivElement>(null), track = useRef<HTMLOListElement>(null), pin = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [control] = useState<DayControl>(() => ({ at: 0 }));
  const [make] = useState(() => dayScene(control));
  const [town] = useState<Load3D>(() => () => import('../three/town.ts').then((m) => (canvas, still) => m.createTown(canvas, still, { time: control, day: true })));
  const [face] = useState(() => ({ set(_: number) {} }));
  const count = chapters.length;
  const main = () => root.current!.closest<HTMLElement>('.astryx-layout-content')!;
  useEffect(() => {
    const el = root.current!, sc = main();
    const on = () => {
      const r = el.getBoundingClientRect(), view = sc.clientHeight, top = r.top - sc.getBoundingClientRect().top;
      const p = clamp(-top / (r.height - view)) * count;
      const k = Math.min(count - 1, Math.floor(p)), f = p - k;
      // Each hour holds, then the clock runs on to the next one.
      const run = k < count - 1 ? smooth((f - 0.62) / 0.38) : 0;
      const from = chapters[k].at, to = chapters[Math.min(count - 1, k + 1)].at;
      face.set(from + (to - from) * run);
      const along = (k + run) / (count - 1);
      control.at = along * 0.86 + 0.07;
      pin.current!.style.setProperty('--day', String(along));
      setActive(run > 0.55 ? k + 1 : k);
    };
    on();
    sc.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { sc.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, [chapters, count, control, face]);
  const jump = (k: number) => {
    const el = root.current!, sc = main(), view = sc.clientHeight;
    const top = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop;
    sc.scrollTo({ top: top + ((k + 0.25) / count) * (el.offsetHeight - view), behavior: 'smooth' });
  };
  return (
    <div className="day" ref={root} style={{ height: `${count * 78 + 100}vh` }}>
      <div className="day-pin" ref={pin}>
        <SceneCanvas load={town} fallback={<MeltCanvas make={make} soft={6} />} />
        <div className="col">
          <div className="day-left">
            <Heading />
            <RollingClock face={face} />
            <div className="day-texts">
              {chapters.map((c, k) => (
                <div key={c.title} className={`day-text${k === active ? ' is-on' : k < active ? ' is-past' : ''}`}><h3 className="t3">{c.title}</h3><p>{c.text}</p></div>
              ))}
            </div>
          </div>
          <div className="day-demos">
            {chapters.map((c, k) => (
              <div key={c.title} className={`day-demo${k === active ? ' is-on' : k < active ? ' is-past' : ''}`} aria-hidden={k !== active}><DemoPlay.Provider value={k === active}>{c.demo}</DemoPlay.Provider></div>
            ))}
          </div>
          <ol className="day-track" ref={track} aria-label="Hours of the day">
            <i aria-hidden />
            {chapters.map((c, k) => (
              <li key={c.title}><button type="button" className={k <= active ? 'is-done' : undefined} aria-current={k === active ? 'step' : undefined} aria-label={`${clock(c.at)} ${half(c.at)}: ${c.title}`} onClick={() => jump(k)}><span>{clock(c.at)}</span></button></li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

function ListedDay({ chapters }: { chapters: Chapter[] }) {
  return (
    <div className="day-list band"><div className="col">
      <Heading />
      {chapters.map((c, k) => (
        <article key={c.title} style={{ '--day': k / (chapters.length - 1) } as React.CSSProperties}>
          <p className="day-time">{clock(c.at)} <small>{half(c.at)}</small></p>
          <h3 className="t3">{c.title}</h3>
          <p>{c.text}</p>
          <div className="day-list-demo">{c.demo}</div>
        </article>
      ))}
    </div></div>
  );
}

export function Day({ chapters }: { chapters: Chapter[] }) {
  const roomy = useMediaQuery('(min-width: 1000px) and (min-height: 660px)');
  const reduce = useReducedMotion();
  return roomy && !reduce ? <PinnedDay chapters={chapters} /> : <ListedDay chapters={chapters} />;
}
