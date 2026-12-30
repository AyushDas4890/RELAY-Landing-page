// The Docs and Projects pages: the pages-and-databases side of Relay. Each page says what the feature is in
// one sentence, lets the visitor try it (DocsDemo.tsx, ProjectsDemo.tsx), gives three steps to start, and lists what is included.
// Every claim maps to something the app ships today (pages, blocks, databases, views, calendar, whiteboards).
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { Avatar } from '@astryxdesign/core/Avatar';
import type { GlyphName } from '../melt/glyphs.ts';
import { Cta } from './Cta.tsx';
import { Icon, type IconName } from './Icon.tsx';
import { Recording } from './Recordings.tsx';
import { Ledger, Steps } from './Steps.tsx';
import { PageHero, Panel, type Title } from './PageParts.tsx';
import { Band, Closing, PAGE_GLYPHS, SiteFrame, scrollToHash, type Route, type WorkspaceRoute } from './Site.tsx';
import { DocsDemo } from './DocsDemo.tsx';
import { ProjectsDemo } from './ProjectsDemo.tsx';
import '../workspace.css';

interface Fact { title: string; text: string }
interface PageDef {
  eyebrow: string;
  title: Title;
  lede: string;
  demoTitle: string;
  demoHint: string;
  steps: [string, string][];
  stepGlyphs: [GlyphName, GlyphName, GlyphName];
  facts: Fact[];
  // The three facts shown large with a picture (SHOTS), by title. The first one is the biggest.
  lead: [string, string, string];
  mascot: string;
  next: { to: Route; label: string };
}

const DEFS: Record<WorkspaceRoute, PageDef> = {
  docs: {
    eyebrow: 'Docs',
    title: ['Write it down once.', 'Find it later.'],
    lede: 'Pages hold your plans, wikis and meeting notes. Type / on any line to add a heading, a checklist, a table or a whole database.',
    demoTitle: 'Try it: write a page',
    demoHint: 'Every line here can be edited. Type / on an empty line to pick a block, or use the buttons under the page.',
    steps: [
      ['Start from a template', 'Meeting notes, Project plan, Wiki home and more. Or start blank.'],
      ['Type / to add blocks', 'Headings, to-dos, toggles, callouts, code, columns and tables.'],
      ['Share it', 'With a person, a group or the whole workspace. Or publish a read-only link.'],
    ],
    facts: [
      { title: 'A block for everything', text: 'Text, three heading sizes, lists, to-dos, toggles, quotes, callouts, code, columns, images and a table of contents.' },
      { title: 'Write together', text: 'Several people edit one page at the same time and see who else is there.' },
      { title: 'Comments and suggestions', text: 'Comment on a block, reply, resolve. People who can only comment can suggest edits.' },
      { title: 'Version history', text: 'Preview any of the last 25 versions of a page and restore one in a click.' },
      { title: 'Verified pages', text: 'Mark a page as checked for 90 days, so people know it is still right.' },
      { title: 'Mentions and reminders', text: 'Mention a person, a page or a date. Pick a date to get a reminder in your Inbox.' },
      { title: 'Teamspaces', text: 'A space per team with its own pages and members: open, closed or private.' },
      { title: 'Whiteboards', text: 'Sticky notes, mind maps, flowcharts and live kanban boards, with voting, a shared timer and everyone’s cursor.' },
      { title: 'Page assistant', text: 'Summary, key points and action items for the page you are on, and answers to questions about it.' },
      { title: 'Share or publish', text: 'View, comment or edit access per person or group, or a public read-only web link.' },
      { title: 'Import and export', text: 'Bring in Markdown and CSV files, turn a channel canvas into a page, export a page as Markdown.' },
      { title: 'Trash and favorites', text: 'Restore a deleted page from Trash. Star the pages you open every day.' },
    ],
    lead: ['Write together', 'Version history', 'Share or publish'],
    stepGlyphs: ['docs', 'form', 'globe'],
    mascot: 'Type / to start',
    next: { to: 'projects', label: 'Projects' },
  },
  projects: {
    eyebrow: 'Projects',
    title: ['Every task, shown', 'the way you need it'],
    lede: 'A project is a table of tasks. Show the same tasks as a board, a calendar, a timeline or a pipeline between teams, and every view stays in step.',
    demoTitle: 'Try it: switch the view',
    demoHint: 'The same four tasks, five ways. Change one and it changes in every view.',
    steps: [
      ['Pick a preset', 'Tasks, Projects, Notes, Reading list or People directory. Or import a CSV.'],
      ['Add the columns you need', 'Status, owner, due date, tags, numbers, formulas and links to other tables.'],
      ['Choose a view', 'Table, board, calendar or timeline. Save it for everyone, or keep it to yourself.'],
    ],
    facts: [
      { title: 'Eight views', text: 'Table, board, list, gallery, calendar, timeline, chart and feed, on the same data.' },
      { title: 'Over 20 column types', text: 'Status, person, date, select, number, formula, relation, rollup, button and more.' },
      { title: 'Filters and sorts', text: 'Show only what matters, such as “due this week” or “status is not Done”.' },
      { title: 'Automations', text: 'When a row is added or a value changes, set another value or notify someone.' },
      { title: 'Forms', text: 'Teammates fill in a form inside Relay, or anyone answers from a public link without an account. Each answer becomes a new row.' },
      { title: 'One calendar', text: 'Month, week and day views of every dated item you can see. Drag to reschedule, or subscribe from Google Calendar, Outlook or Apple Calendar.' },
      { title: 'My tasks', text: 'Everything assigned to you, from databases, channels, pipelines and decisions, grouped by when it is due.' },
      { title: 'Rows that repeat', text: 'Make a row template repeat daily, weekly or monthly, and break big rows into sub-items.' },
      { title: 'A task list in every channel', text: 'To do, In progress, Done, with an owner and a due date on each task.' },
      { title: 'Hand work between teams', text: 'Pipelines move work through stages, each owned by a team. The next team accepts it or sends it back, and Your turn shows what your team needs to do.' },
      { title: 'Decisions you can find', text: 'Turn a message into a decision with an owner, a due date and a status.' },
    ],
    lead: ['My tasks', 'Automations', 'Forms'],
    stepGlyphs: ['form', 'tasks', 'calendar'],
    mascot: 'Pick a view',
    next: { to: 'overview', label: 'Overview' },
  },
};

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
  const def = DEFS[page];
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
        <Steps title="Start in three steps" steps={def.steps.map(([title, text], k) => ({ title, text, glyph: def.stepGlyphs[k] }))} />
      </Band>

      <Band>
        <div className="head"><h2 className="t2">And in the app itself</h2></div>
        <Recording names={[page]} />
      </Band>

      <Band className="is-sand">
        <div className="head"><h2 className="t2">What you get</h2></div>
        <div className="wk-leads">
          {lead.map((f, k) => (
            <article key={f.title} className="wk-lead" style={{ '--day': k / 2 } as CSSProperties}>
              <div className="wk-lead-top">{SHOTS[f.title]()}</div>
              <div className="wk-lead-text"><h3 className="t3">{f.title}</h3><p>{f.text}</p></div>
            </article>
          ))}
        </div>
      </Band>

      <Band><Ledger title="And the rest" rows={rest} /></Band>

      <Closing title="Try it with your team" text="Docs, projects and chat share one workspace, so the plan sits next to the conversation about it." say={def.mascot} next={def.next} onGetStarted={onGetStarted} />
    </SiteFrame>
  );
}
