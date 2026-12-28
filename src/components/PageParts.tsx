// What the inner pages share: an opening with the page's own picture in live pixels, and the panel its demo stands in.
import { useRef, useState, type ReactNode } from 'react';
import { MeltCanvas } from '../melt/MeltCanvas.tsx';
import { glyphScene, skylineScene, type GlyphControl } from '../melt/scenes.ts';
import type { GlyphName } from '../melt/glyphs.ts';
import { SceneCanvas, type Load3D } from '../three/SceneCanvas.tsx';
import { GUIDES, GUIDES_TITLE } from '../guides.ts';
import { Band } from './Site.tsx';

export type Title = [string, string];

export function PageHero({ kicker, title, lede, glyph, children }: { kicker: string; title: Title | string; lede: string; glyph: GlyphName; children?: ReactNode }) {
  const control = useRef<GlyphControl>({ show() {} });
  const mark = useRef(false);
  const [make] = useState(() => glyphScene(control.current, glyph, { fill: 0.66, max: 520 }));
  // A press turns the page's picture into the mark and back.
  control.current.onNext = () => { mark.current = !mark.current; control.current.show(mark.current ? 'logo' : glyph); };
  return (
    <section className="band page-hero">
      <div className="col">
        <div className="page-copy">
          <p className="kicker fade">{kicker}</p>
          <h1 className="t1">{(typeof title === 'string' ? [title] : title).map((line, k) => <span key={line} className="rise"><span style={{ animationDelay: `${0.05 + k * 0.09}s` }}>{line}</span>{' '}</span>)}</h1>
          <p className="lede fade" style={{ animationDelay: '.3s' }}>{lede}</p>
          {children && <div className="fade" style={{ animationDelay: '.38s' }}>{children}</div>}
        </div>
        <div className="page-stage"><MeltCanvas make={make} soft={5} relief /></div>
      </div>
    </section>
  );
}

/** The help articles that go with a page, on ruled lines like a Ledger. */
export function Guides({ path }: { path: string }) {
  return (
    <div className="ledger">
      <div className="ledger-head"><h2 className="t2">{GUIDES_TITLE}</h2></div>
      <ul className="guides">{GUIDES[path].map(([slug, title]) => <li key={slug}><a href={`/help/${slug}`}>{title}</a></li>)}</ul>
    </div>
  );
}

export function Panel({ id, children }: { id?: string; children: ReactNode }) {
  const [make] = useState(() => skylineScene({ cell: 92, base: 3, swing: 0.8, valley: 2.2 }));
  const [town] = useState<Load3D>(() => () => import('../three/town.ts').then((m) => (canvas, still) => m.createTown(canvas, still, { time: { at: 0.4 } })));
  return (
    <Band id={id} className="panel" bare>
      <SceneCanvas load={town} fallback={<MeltCanvas make={make} soft={7} />} />
      <div className="panel-in">{children}</div>
    </Band>
  );
}
