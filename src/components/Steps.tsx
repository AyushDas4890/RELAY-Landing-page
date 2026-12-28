// A short sequence, set as large type on ruled rows. Each row's picture waits at the end of its rule.
import type { GlyphName } from '../melt/glyphs.ts';
import { Glyph } from './Logo.tsx';

export interface Step { glyph: GlyphName; title: string; text: string }

export function Steps({ title, steps }: { title: string; steps: Step[] }) {
  return (
    <>
      <div className="head"><h2 className="t2">{title}</h2></div>
      <ol className="steps">
        {steps.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p><Glyph n={s.glyph} size={64} /></li>)}
      </ol>
    </>
  );
}

/** Names and what they mean, on ruled lines beside a heading that stays in view. */
export function Ledger({ title, text, rows }: { title: string; text?: string; rows: { title: string; text: string; code?: string }[] }) {
  return (
    <div className="ledger">
      <div className="ledger-head"><h2 className="t2">{title}</h2>{text && <p className="lede">{text}</p>}</div>
      <dl>{rows.map((r) => <div key={r.title}><dt>{r.title}{r.code && <code>{r.code}</code>}</dt><dd>{r.text}</dd></div>)}</dl>
    </div>
  );
}
