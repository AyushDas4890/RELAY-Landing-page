// The pages around the product: Templates, Pricing, Security and What's new. Their words live in more.ts.
import { useEffect, useRef, useState } from 'react';
import { MeltCanvas } from '../melt/MeltCanvas.tsx';
import { wordScene } from '../melt/scenes.ts';
import { CHANGES, PRICING, SECURITY, TEMPLATES, type Template } from '../more.ts';
import type { MoreRoute } from '../routes.ts';
import { Cta } from './Cta.tsx';
import { PageHero } from './PageParts.tsx';
import { Ledger } from './Steps.tsx';
import { Band, Closing, SiteFrame, scrollToHash } from './Site.tsx';
import '../more.css';

interface Props { onGetStarted: () => void }

function Sheet({ t }: { t: Template }) {
  return (
    <div className={`tp-sheet is-${t.kind}`}>
      <h3 className="t3">{t.name}</h3>
      {t.kind === 'page' && <div className="tp-lines">{t.lines.map(([kind, text], k) => <p key={k} className={`tp-${kind}`} style={{ animationDelay: `${k * 45}ms` }}>{text}</p>)}</div>}
      {t.kind === 'table' && (
        // Wide tables scroll inside the sheet, so the frame takes focus for the arrow keys.
        <div className="tp-table" tabIndex={0} role="region" aria-label={`${t.name} table`}><table>
          <thead><tr>{t.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{t.rows.map((r, k) => <tr key={r[0]} style={{ animationDelay: `${k * 70}ms` }}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
        </table></div>
      )}
      {t.kind === 'pipeline' && <ol className="tp-stages">{t.stages.map((s, k) => <li key={s.name} style={{ animationDelay: `${k * 90}ms` }}><b>{s.name}</b>{s.checks.map((c) => <span key={c}>{c}</span>)}</li>)}</ol>}
      {t.kind === 'workflow' && <dl className="tp-flow">{[[t.when, t.reply], ...(t.also ? [t.also] : [])].map(([when, reply], k) => <div key={when} style={{ animationDelay: `${k * 160}ms` }}><dt>{when}</dt><dd><b>Relay Bot</b>{reply}</dd></div>)}</dl>}
    </div>
  );
}

function TemplatePicker() {
  const [at, setAt] = useState<[number, number]>([0, 0]);
  const stage = useRef<HTMLDivElement>(null);
  const group = TEMPLATES[at[0]], template = group.items[at[1]];
  const pick = (g: number, k: number) => {
    setAt([g, k]);
    // On a phone the sheet is under the list, so bring it into view.
    if (window.matchMedia('(max-width: 960px)').matches) stage.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  return (
    <div className="tp">
      <div className="tp-list">
        {TEMPLATES.map((g, gi) => (
          <div key={g.group} role="group" aria-label={g.group}>
            <h2>{g.group}</h2>
            {g.items.map((t, k) => <button key={t.name} type="button" aria-pressed={at[0] === gi && at[1] === k} onClick={() => pick(gi, k)}>{t.name}</button>)}
          </div>
        ))}
      </div>
      <div className="tp-stage" ref={stage}>
        <div role="status"><p className="tp-about"><b>{template.text}</b> {group.note}</p></div>
        <Sheet key={template.name} t={template} />
      </div>
    </div>
  );
}

function Templates({ onGetStarted }: Props) {
  return (
    <SiteFrame route="templates" onGetStarted={onGetStarted}>
      <PageHero kicker="Templates" title={['Skip the', 'blank page']} lede="Pages, databases, pipelines and workflows that come with Relay. Pick one to see what is inside." glyph="docs" />
      <Band className="tp-band" bare><div className="col"><TemplatePicker /></div></Band>
      <Closing title="Start from one of these" text="Every template is in the app from the first day." say="Agenda’s ready" next={{ to: 'docs', label: 'Docs' }} onGetStarted={onGetStarted} />
    </SiteFrame>
  );
}

function Pricing({ onGetStarted }: Props) {
  const [make] = useState(() => wordScene('free'));
  return (
    <SiteFrame route="pricing" onGetStarted={onGetStarted}>
      <section className="band price">
        <div className="col">
          <div className="price-word"><MeltCanvas make={make} soft={6} /></div>
          <div className="price-copy">
            <h1 className="t2">Relay is free for the whole team</h1>
            <p className="lede">One plan with every feature on. No seat limits, and nothing held back behind an upgrade.</p>
            <div className="actions"><Cta onClick={onGetStarted}>Get started</Cta><Cta kind="quiet" href="/security">See how your data is handled</Cta></div>
          </div>
          <dl className="price-in">{PRICING.included.map((r) => <div key={r.title}><dt>{r.title}</dt><dd>{r.text}</dd></div>)}</dl>
        </div>
      </section>
      <Band className="is-sand"><Ledger title="Before you ask" rows={PRICING.questions} /></Band>
      <Closing title="Bring everyone" text="The tenth person costs the same as the first." say="Zero plus zero is zero" next={{ to: 'overview', label: 'Overview' }} onGetStarted={onGetStarted} />
    </SiteFrame>
  );
}

function Security({ onGetStarted }: Props) {
  return (
    <SiteFrame route="security" onGetStarted={onGetStarted}>
      <PageHero kicker="Security and privacy" title={['Know who', 'sees what']} lede="Plain answers about your messages, what admins can do, and what happens to your data when you leave." glyph="people">
        <div className="actions"><Cta href="#who-sees">Who can see what</Cta><Cta kind="quiet" href="#privacy">Your data</Cta></div>
      </PageHero>
      {SECURITY.map((s, k) => <Band key={s.id} id={s.id} className={k === 1 ? 'is-sand' : undefined}><Ledger title={s.title} text={s.text} rows={s.rows} /></Band>)}
      <Closing title="Still have a question?" text="The help center has a guide for each of these, for members and for admins." say="I only repeat what you can read" next={{ to: 'help', label: 'Help center' }} onGetStarted={onGetStarted} />
    </SiteFrame>
  );
}

function Changelog({ onGetStarted }: Props) {
  return (
    <SiteFrame route="changelog" onGetStarted={onGetStarted}>
      <PageHero kicker="What’s new" title="Relay, lately" lede="The changes you would notice, newest first." glyph="calendar" />
      {CHANGES.map((m) => (
        <Band key={m.month} className="log">
          <h2 className="t2">{m.month}</h2>
          <ol>{m.items.map((c) => <li key={c.title}><span className="log-day">{c.day}</span><div><h3 className="t3">{c.title}</h3><p>{c.text}</p></div></li>)}</ol>
        </Band>
      ))}
      <Closing title="Try the latest" text="Relay runs in the browser, so you already have the newest version." say="Fresh out of the oven" next={{ to: 'templates', label: 'Templates' }} onGetStarted={onGetStarted} />
    </SiteFrame>
  );
}

const VIEWS = { templates: Templates, pricing: Pricing, security: Security, changelog: Changelog };
export function MorePage({ page, onGetStarted }: Props & { page: MoreRoute }) {
  useEffect(() => { scrollToHash(); }, [page]);
  const View = VIEWS[page];
  return <View onGetStarted={onGetStarted} />;
}
