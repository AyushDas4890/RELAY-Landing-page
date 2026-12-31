// The opening screen: the headline, and one crowd of soft pixels that turns from the mark into chat, docs, tasks and a
// calendar. It moves on by itself until the visitor picks a picture, and the pointer carries its loose pixel.
import { useEffect, useRef, useState } from 'react';
import { HERO } from '../home.ts';
import { MeltCanvas } from '../melt/MeltCanvas.tsx';
import { glyphScene, type GlyphControl, type Picture } from '../melt/scenes.ts';
import { scrollToHash } from '../navigation.ts';
import { Cta } from './Cta.tsx';
import { useReducedMotion } from '../reducedMotion.ts';

const PICTURES: { is: Picture; label: string }[] = [
  { is: 'logo', label: 'Relay' }, { is: 'chat', label: 'Chat' }, { is: 'docs', label: 'Docs' }, { is: 'tasks', label: 'Tasks' }, { is: 'calendar', label: 'Calendar' },
];
const EACH_MS = 3400;

export function Hero({ onGetStarted }: { onGetStarted: () => void }) {
  const reduce = useReducedMotion();
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  const control = useRef<GlyphControl>({ show() {} });
  const [make] = useState(() => glyphScene(control.current, 'logo', { fill: 0.7, max: 640 }));
  const next = (by = 1) => setAt((k) => (k + by) % PICTURES.length);
  useEffect(() => { control.current.show(PICTURES[at].is); }, [at]);
  useEffect(() => {
    if (!auto || reduce) return;
    const t = window.setInterval(() => { if (!document.hidden) next(); }, EACH_MS);
    return () => window.clearInterval(t);
  }, [auto, reduce]);
  control.current.onNext = () => { setAuto(false); next(); };
  // The words in the sentence that have a picture light up with it.
  const lede = HERO.lede.split(/\b(chat|docs|tasks|calendar)\b/).map((part) => {
    const k = PICTURES.findIndex((p) => p.is === part);
    return k < 0 ? part : <span key={part} className={`hero-word${at === k ? ' is-on' : ''}`}>{part}</span>;
  });
  return (
    <section className="band hero">
      <div className="col">
        <div className="hero-copy">
          <h1 className="t1">
            {HERO.title.map((line, k) => (
              <span key={line} className="rise"><span style={{ animationDelay: `${0.08 + k * 0.09}s` }}>{line}</span>{' '}</span>
            ))}
          </h1>
          <p className="lede fade" style={{ animationDelay: '.42s' }}>{lede}</p>
          <div className="actions fade" style={{ animationDelay: '.5s' }}>
            <Cta onClick={onGetStarted}>Get started</Cta>
            <Cta kind="quiet" onClick={() => scrollToHash('#proof', true)}>Follow a day in Relay</Cta>
          </div>
        </div>
        <div className="hero-stage"><MeltCanvas make={make} soft={6} relief /></div>
        <div className="hero-tabs" role="group" aria-label="What is in Relay">
          {PICTURES.map((p, k) => (
            <button key={p.is} type="button" aria-pressed={k === at} onClick={() => { setAuto(false); setAt(k); }}>
              {p.label}
              {k === at && auto && !reduce && <i style={{ animationDuration: `${EACH_MS}ms` }} aria-hidden />}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
