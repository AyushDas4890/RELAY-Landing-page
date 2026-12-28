// The Docs and Projects pages: the pages-and-databases side of Relay. Each page says what the feature is in
// one sentence, lets the visitor try it (DocsDemo.tsx, ProjectsDemo.tsx), says how to start in one sentence, and lists what is included.
// Every claim maps to something the app ships today (pages, blocks, databases, views, calendar, whiteboards).
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Cta } from './Cta.tsx';
import { Icon, type IconName } from './Icon.tsx';
import { Recording } from './Recordings.tsx';
import { Ledger } from './Ledger.tsx';
import { Glyph } from './Logo.tsx';
import { Guides, PageHero, Panel } from './PageParts.tsx';
import { Band, Closing, PAGE_GLYPHS, SiteFrame, pathOf, scrollToHash, type WorkspaceRoute } from './Site.tsx';
import { DocsDemo } from './DocsDemo.tsx';
import { ProjectsDemo } from './ProjectsDemo.tsx';
import { WORKSPACE_PAGES } from '../workspacePages.ts';
import '../workspace.css';

// ---------- "What you get": the facts that lead each page, each with a small piece of the product ----------
// These are pictures of the app, so they are hidden from assistive technology; the text beside each says the same.

type Tone = 'sand' | 'sun' | 'leaf' | 'rose';
const Lines = ({ children }: { children: ReactNode }) => <div className="wk-shot" aria-hidden>{children}</div>;
const Caret = ({ name, tint }: { name: string; tint: Tone }) => <span className={`wk-cursor tone-${tint}`}><i>{name}</i></span>;

const SHOTS: Record<string, () => ReactNode> = {
  'Write together': () => (
    <Lines>
      <b className="wk-shot-title">Support notes for Friday</b>
      <p>Prices do not change, so existing plans carry over<Caret name="Priya" tint="rose" /></p>
      <p>The FAQ is ready. Billing questions go to #support<Caret name="Ken" tint="sun" /></p>
      <span className="wk-shot-foot"><Avatar name="Priya Nair" size={24} tooltip={false} /><Avatar name="Ken Ito" size={24} tooltip={false} /> 2 people here now</span>
    </Lines>
  ),
  'Version history': () => (
    <Lines>
      {([['Today, 10:42', 'Maya', 'Current'], ['Yesterday, 16:05', 'Ken', 'Restore'], ['Monday, 9:30', 'Priya', '']] as const).map(([when, who, tag]) => (
        <span key={when} className={`wk-shot-row${tag === 'Restore' ? ' is-picked' : ''}`}><span>{when}<small>{who}</small></span>{tag && <em>{tag}</em>}</span>
      ))}
    </Lines>
  ),
  'Share or publish': () => (
    <Lines>
      {([['user', 'Maya', 'Full access'], ['users', 'Design team', 'Can comment'], ['globe', 'Public web link', 'Can view']] as const).map(([icon, who, can]) => (
        <span key={who} className="wk-shot-row"><Icon n={icon} size={16} /><span>{who}</span><small>{can}</small></span>
      ))}
    </Lines>
  ),
  'My tasks': () => (
    <Lines>
      {([['Overdue', [['Review the FAQ', '#support', 'Mon']]], ['Today', [['Pricing page', 'Tasks', 'Wed'], ['Accept: Release notes', 'Pipeline', 'Wed']]], ['Next 7 days', [['Launch email', 'Tasks', 'Fri']]]] as const).map(([group, rows]) => (
        <div key={group} className="wk-shot-group"><b className={group === 'Overdue' ? 'is-late' : undefined}>{group}</b>
          {rows.map(([title, from, due]) => <span key={title} className="wk-shot-row"><Icon n="circle" size={16} /><span>{title}<small>{from}</small></span><small>{due}</small></span>)}
        </div>
      ))}
    </Lines>
  ),
  Automations: () => (
    <Lines>
      <span className="wk-rule"><small>When</small> Status changes to <em className="tone-leaf">Done</em></span>
      <span className="wk-rule-line" />
      <span className="wk-rule"><small>Then</small> Notify <em className="tone-rose">Maya</em></span>
    </Lines>
  ),
  Forms: () => (
    <Lines>
      <b className="wk-shot-title">Request a design</b>
      <span className="wk-field"><small>What do you need?</small>Banner for the launch post</span>
      <span className="wk-field"><small>By when?</small>Thursday</span>
    </Lines>
  ),
};

// ---------- The page ----------

export function WorkspacePage({ page, onGetStarted }: { page: WorkspaceRoute; onGetStarted: () => void }) {
  const def = WORKSPACE_PAGES[page];
  const lead = def.lead.map((t) => def.facts.find((f) => f.title === t)!);
  const rest = def.facts.filter((f) => !def.lead.includes(f.title));
  useEffect(() => { scrollToHash(); }, [page]);
  return (
    <SiteFrame route={page} onGetStarted={onGetStarted}>
      <PageHero kicker={def.eyebrow} title={def.title} lede={def.lede} glyph={PAGE_GLYPHS[page]}>
        <div className="actions">
          <Cta onClick={onGetStarted}>Get started</Cta>
          <Cta kind="quiet" onClick={() => scrollToHash('#try', true)}>Try it below</Cta>
        </div>
      </PageHero>

      <Panel id="try">
        <div className="window is-demo">
          <div className="window-head"><h2 className="t3">{def.demoTitle}</h2><p>{def.demoHint}</p></div>
          {page === 'docs' ? <DocsDemo /> : <ProjectsDemo />}
        </div>
      </Panel>

      <Band>
        <p className="start-line">{def.start.map((s, k) => (typeof s === 'string' ? s : 'key' in s ? <kbd key={k}>{s.key}</kbd> : <Glyph key={k} n={s.glyph} size={56} />))}</p>
      </Band>

      <Band>
        <div className="head"><h2 className="t2">And in the app itself</h2></div>
        <Recording names={[page]} />
      </Band>

      <Band className="is-sand">
        <div className="head"><h2 className="t2">{def.leadTitle}</h2></div>
        <div className="wk-leads">
          {lead.map((f, k) => (
            <article key={f.title} className="wk-lead" style={{ '--day': k / 2 } as CSSProperties}>
              <div className="wk-lead-top">{SHOTS[f.title]()}</div>
              <div className="wk-lead-text"><h3 className="t3">{f.title}</h3><p>{f.text}</p></div>
            </article>
          ))}
        </div>
      </Band>

      <Band><Ledger title={def.restTitle} rows={rest} /></Band>

      <Band><Guides path={pathOf(page)} /></Band>

      <Closing {...def.closing} say={def.mascot} next={def.next} onGetStarted={onGetStarted} />
    </SiteFrame>
  );
}
