// The Docs and Projects pages: the pages-and-databases side of Relay. Each page says what the feature is in
// one sentence, lets the visitor try one small thing, gives three steps to start, and lists what is included.
// Every claim maps to something the app ships today (pages, blocks, databases, views, calendar, whiteboards).
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { Icon, type IconName } from './Icon.tsx';
import { RouteLink, SiteFrame, SiteSection, scrollToHash, type Route, type WorkspaceRoute } from './Site.tsx';
import { Mascot } from './SiteShots.tsx';
import { MarginNotes, StickyNote, type MarginNote, type NoteTint } from './Notebook.tsx';
import '../workspace.css';

interface Fact { icon: IconName; title: string; text: string }
interface PageDef {
  eyebrow: string;
  title: ReactNode;
  lede: string;
  demoTitle: string;
  demoHint: string;
  steps: [string, string][];
  facts: Fact[];
  notes: { left: MarginNote; right: MarginNote };
  mascot: string;
  next: { to: Route; label: string };
}

const DEFS: Record<WorkspaceRoute, PageDef> = {
  docs: {
    eyebrow: 'Docs',
    title: <>Write it down once.<br />Find it later.</>,
    lede: 'Pages hold your plans, wikis and meeting notes. Type / on any line to add a heading, a checklist, a table or a whole database.',
    demoTitle: 'Try it: add a block',
    demoHint: 'Pick a block below. In Relay you type / and choose it from a menu.',
    steps: [
      ['Start from a template', 'Meeting notes, Project plan, Wiki home and more. Or start blank.'],
      ['Type / to add blocks', 'Headings, to-dos, toggles, callouts, code, columns and tables.'],
      ['Share it', 'With a person, a group or the whole workspace. Or publish a read-only link.'],
    ],
    facts: [
      { icon: 'file', title: 'A block for everything', text: 'Text, three heading sizes, lists, to-dos, toggles, quotes, callouts, code, columns, images and a table of contents.' },
      { icon: 'users', title: 'Write together', text: 'Several people edit one page at the same time and see who else is there.' },
      { icon: 'message', title: 'Comments and suggestions', text: 'Comment on a block, reply, resolve. People who can only comment can suggest edits.' },
      { icon: 'clock', title: 'Version history', text: 'Preview any of the last 25 versions of a page and restore one in a click.' },
      { icon: 'check', title: 'Verified pages', text: 'Mark a page as checked for 90 days, so people know it is still right.' },
      { icon: 'bell', title: 'Mentions and reminders', text: 'Mention a person, a page or a date. Pick a date to get a reminder in your Inbox.' },
      { icon: 'building', title: 'Teamspaces', text: 'A space per team with its own pages and members: open, closed or private.' },
      { icon: 'grid', title: 'Whiteboards', text: 'Shapes, sticky notes, arrows, frames and a pen, with everyone’s cursor live on the board.' },
      { icon: 'sparkles', title: 'Page assistant', text: 'Summary, key points and action items for the page you are on, and answers to questions about it.' },
      { icon: 'globe', title: 'Share or publish', text: 'View, comment or edit access per person or group, or a public read-only web link.' },
      { icon: 'layout', title: 'Import and export', text: 'Bring in Markdown and CSV files, turn a channel canvas into a page, export a page as Markdown.' },
      { icon: 'trash', title: 'Trash and favorites', text: 'Restore a deleted page from Trash. Star the pages you open every day.' },
    ],
    notes: {
      left: { tint: 'yellow', tilt: -4, fixing: 'tape', kicker: 'Type /', title: 'Add any block', lines: ['Heading, to-do, table…'] },
      right: { tint: 'green', tilt: 3, fixing: 'pin', lined: true, kicker: 'Verified · 90 days', title: 'How we work', lines: ['Checked by Maya'] },
    },
    mascot: 'Type / to start',
    next: { to: 'projects', label: 'Projects' },
  },
  projects: {
    eyebrow: 'Projects',
    title: <>Every task, shown<br />the way you need it</>,
    lede: 'A project is a table of tasks. Show the same tasks as a board, a calendar, a timeline or a pipeline between teams, and every view stays in step.',
    demoTitle: 'Try it: switch the view',
    demoHint: 'The same four tasks, five ways. Pick a view.',
    steps: [
      ['Pick a preset', 'Tasks, Projects, Notes, Reading list or People directory. Or import a CSV.'],
      ['Add the columns you need', 'Status, owner, due date, tags, numbers, formulas and links to other tables.'],
      ['Choose a view', 'Table, board, calendar or timeline. Save it for everyone, or keep it to yourself.'],
    ],
    facts: [
      { icon: 'layout', title: 'Eight views', text: 'Table, board, list, gallery, calendar, timeline, chart and feed, on the same data.' },
      { icon: 'database', title: 'Over 20 column types', text: 'Status, person, date, select, number, formula, relation, rollup, button and more.' },
      { icon: 'search', title: 'Filters and sorts', text: 'Show only what matters, such as “due this week” or “status is not Done”.' },
      { icon: 'zap', title: 'Automations', text: 'When a row is added or a value changes, set another value or notify someone.' },
      { icon: 'checkSquare', title: 'Forms', text: 'Teammates fill in a form inside Relay, or anyone answers from a public link without an account. Each answer becomes a new row.' },
      { icon: 'calendar', title: 'One calendar', text: 'Month, week and day views of every dated item you can see. Drag to reschedule, or subscribe from Google Calendar, Outlook or Apple Calendar.' },
      { icon: 'checkSquare', title: 'My tasks', text: 'Everything assigned to you, from databases, channels, pipelines and decisions, grouped by when it is due.' },
      { icon: 'zap', title: 'Rows that repeat', text: 'Make a row template repeat daily, weekly or monthly, and break big rows into sub-items.' },
      { icon: 'message', title: 'A task list in every channel', text: 'To do, In progress, Done, with an owner and a due date on each task.' },
      { icon: 'send', title: 'Hand work between teams', text: 'Pipelines move work through stages, each owned by a team. The next team accepts it or sends it back, and Your turn shows what your team needs to do.' },
      { icon: 'flag', title: 'Decisions you can find', text: 'Turn a message into a decision with an owner, a due date and a status.' },
    ],
    notes: {
      left: { tint: 'pink', tilt: -5, fixing: 'tape', kicker: 'Board · In progress', title: 'Pricing page copy', lines: ['Priya · due Fri'] },
      right: { tint: 'blue', tilt: 4, fixing: 'clip', kicker: 'Timeline', title: 'Launch v2', lines: ['Mon to Thu'] },
    },
    mascot: 'Pick a view',
    next: { to: 'overview', label: 'Overview' },
  },
};

// ---------- Docs demo: a small page that grows as you pick blocks ----------

type BlockKind = 'heading' | 'todo' | 'toggle' | 'callout' | 'table' | 'divider';
const BLOCKS: { kind: BlockKind; label: string; icon: IconName }[] = [
  { kind: 'heading', label: 'Heading', icon: 'pencil' },
  { kind: 'todo', label: 'To-do', icon: 'checkSquare' },
  { kind: 'toggle', label: 'Toggle', icon: 'chevron' },
  { kind: 'callout', label: 'Callout', icon: 'megaphone' },
  { kind: 'table', label: 'Table view', icon: 'layout' },
  { kind: 'divider', label: 'Divider', icon: 'more' },
];

function DocBlock({ kind }: { kind: BlockKind }) {
  const [done, setDone] = useState(false);
  const [open, setOpen] = useState(false);
  switch (kind) {
    case 'heading': return <h4 className="wk-h">Next steps</h4>;
    case 'todo': return (
      <label className="wk-todo"><input type="checkbox" checked={done} onChange={() => setDone(!done)} /> <span className={done ? 'is-done' : undefined}>Send the launch email</span></label>
    );
    case 'toggle': return (
      <div className="wk-toggle">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}><span className={`wk-caret ${open ? 'is-open' : ''}`}><Icon n="chevron" size={12} /></span> Why Friday?</button>
        {open && <p>QA signs off on Thursday, so Friday leaves a day to spare.</p>}
      </div>
    );
    case 'callout': return <p className="wk-callout"><span aria-hidden>💡</span> Pricing stays the same as v1.</p>;
    case 'table': return (
      <table className="wk-table"><thead><tr><th>Task</th><th>Owner</th><th>Status</th></tr></thead>
        <tbody><tr><td>Pricing page</td><td>Priya</td><td><span className="wk-tag is-progress">In progress</span></td></tr>
          <tr><td>Release notes</td><td>Ken</td><td><span className="wk-tag is-todo">To do</span></td></tr></tbody></table>
    );
    default: return <hr className="wk-hr" />;
  }
}

function DocsDemo() {
  const [blocks, setBlocks] = useState<{ id: number; kind: BlockKind }[]>([]);
  const next = useRef(0);
  // Keeps the last six, so the demo page never grows past the card.
  const add = (kind: BlockKind) => setBlocks((b) => [...b.slice(-5), { id: next.current++, kind }]);
  return (
    <div className="wk-demo">
      <div className="wk-page" aria-live="polite">
        <span className="wk-icon" aria-hidden>🧭</span>
        <h3 className="wk-title">Launch plan</h3>
        <p className="wk-text">We ship v2 on Friday. This page is the plan, and it stays up to date.</p>
        {blocks.map((b) => <div key={b.id} className="wk-added"><DocBlock kind={b.kind} /></div>)}
        <p className="wk-slash"><span className="wk-caret-line" aria-hidden />Type / for blocks</p>
      </div>
      <div className="wk-picker" role="group" aria-label="Add a block">
        {BLOCKS.map((b) => <Button key={b.kind} size="sm" variant="secondary" label={b.label} icon={<Icon n={b.icon} size={14} />} onClick={() => add(b.kind)} />)}
        {blocks.length > 0 && <Button size="sm" variant="ghost" label="Start over" onClick={() => setBlocks([])} />}
      </div>
    </div>
  );
}

// ---------- Projects demo: one set of tasks, four views ----------

type View = 'table' | 'board' | 'calendar' | 'timeline' | 'pipeline';
const VIEWS: [View, string][] = [['table', 'Table'], ['board', 'Board'], ['calendar', 'Calendar'], ['timeline', 'Timeline'], ['pipeline', 'Pipeline']];
type Status = 'To do' | 'In progress' | 'Done';
const TASKS: { title: string; owner: string; status: Status; start: number; end: number; tint: NoteTint }[] = [
  { title: 'Pricing page', owner: 'Priya', status: 'In progress', start: 0, end: 2, tint: 'pink' },
  { title: 'Release notes', owner: 'Ken', status: 'To do', start: 2, end: 3, tint: 'blue' },
  { title: 'QA pass', owner: 'Sam', status: 'To do', start: 3, end: 4, tint: 'green' },
  { title: 'Launch email', owner: 'Maya', status: 'Done', start: 4, end: 4, tint: 'yellow' },
];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
// Sub-items nest under their parent row; a row template can repeat on its own.
const SUBS: Record<string, { title: string; owner: string; status: Status }[]> = {
  'Pricing page': [{ title: 'Hero copy', owner: 'Priya', status: 'Done' }, { title: 'Plan table', owner: 'Ken', status: 'In progress' }],
};
// A pipeline: each stage belongs to a team; work is handed off and the next team accepts it.
const LINE_STAGES = ['Design', 'Development', 'QA'];
const LINE_ITEMS: { title: string; at: number; state: string; tint: NoteTint }[] = [
  { title: 'Pricing page', at: 0, state: 'In progress · Priya', tint: 'pink' },
  { title: 'Release notes', at: 1, state: 'To accept · from Design', tint: 'blue' },
  { title: 'QA pass', at: 2, state: 'In progress · Sam', tint: 'green' },
  { title: 'Launch email', at: 2, state: 'Ready to finish · Maya', tint: 'yellow' },
];
const STATUSES: Status[] = ['To do', 'In progress', 'Done'];
const tagClass = (s: Status) => `wk-tag ${s === 'Done' ? 'is-done' : s === 'In progress' ? 'is-progress' : 'is-todo'}`;

function ProjectsDemo() {
  const [view, setView] = useState<View>('table');
  return (
    <div className="wk-demo">
      <div className="wk-picker" role="group" aria-label="View">
        {VIEWS.map(([v, label]) => <Button key={v} size="sm" variant={v === view ? 'primary' : 'secondary'} label={label} aria-pressed={v === view} onClick={() => setView(v)} />)}
      </div>
      <div className="wk-view" aria-live="polite" key={view}>
        {view === 'table' && (
          <table className="wk-table"><thead><tr><th>Task</th><th>Owner</th><th>Status</th><th>Due</th></tr></thead>
            <tbody>
              {TASKS.map((t) => (
                <Fragment key={t.title}>
                  <tr><td>{t.title}</td><td>{t.owner}</td><td><span className={tagClass(t.status)}>{t.status}</span></td><td>{DAYS[t.end]}</td></tr>
                  {(SUBS[t.title] ?? []).map((u, k) => (
                    <tr key={u.title} className="wk-sub" style={{ '--k': k } as CSSProperties}><td>↳ {u.title}</td><td>{u.owner}</td><td><span className={tagClass(u.status)}>{u.status}</span></td><td>{DAYS[t.end]}</td></tr>
                  ))}
                </Fragment>
              ))}
              <tr className="wk-sub wk-repeat"><td>Weekly update</td><td>Maya</td><td><span className={tagClass('To do')}>To do</span></td><td>Every Mon</td></tr>
            </tbody></table>
        )}
        {view === 'board' && (
          <div className="wk-board">
            {STATUSES.map((s) => (
              <div key={s} className="wk-col"><span className={tagClass(s)}>{s}</span>
                {TASKS.filter((t) => t.status === s).map((t) => <div key={t.title} className={`wk-card nb-${t.tint}`}><b>{t.title}</b><small>{t.owner}</small></div>)}
              </div>
            ))}
          </div>
        )}
        {view === 'calendar' && (
          <div className="wk-cal">
            {DAYS.map((d, i) => (
              <div key={d} className="wk-day"><small>{d}</small>
                {TASKS.filter((t) => t.end === i).map((t) => <div key={t.title} className={`wk-chip nb-${t.tint}`}>{t.title}</div>)}
              </div>
            ))}
          </div>
        )}
        {view === 'pipeline' && (
          <div className="wk-line">
            {LINE_STAGES.map((st, i) => (
              <div key={st} className="wk-station" style={{ '--k': i } as CSSProperties}>
                <span className="wk-track" data-k={i} />
                <small>{i + 1}. {st}</small>
                {LINE_ITEMS.filter((x) => x.at === i).map((x) => (
                  <div key={x.title} className={`wk-card nb-${x.tint}`}><b>{x.title}</b><small>{x.state}</small></div>
                ))}
              </div>
            ))}
          </div>
        )}
        {view === 'timeline' && (
          <div className="wk-timeline">
            <div className="wk-tl-head">{DAYS.map((d) => <small key={d}>{d}</small>)}</div>
            {TASKS.map((t) => (
              <div key={t.title} className="wk-tl-row">
                <span className={`wk-bar nb-${t.tint}`} style={{ gridColumn: `${t.start + 1} / ${t.end + 2}` }}>{t.title} · {t.owner}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- The page ----------

const STEP_TINTS: NoteTint[] = ['yellow', 'pink', 'green'];

export function WorkspacePage({ page, go, onGetStarted }: { page: WorkspaceRoute; go: (r: Route) => void; onGetStarted: () => void }) {
  const def = DEFS[page];
  const wide = useMediaQuery('(min-width: 860px)');
  useEffect(() => { scrollToHash(); }, [page]);
  return (
    <SiteFrame route={page} onGetStarted={onGetStarted}>
      <MarginNotes {...def.notes} />
      <SiteSection paddingBlockStart={10} paddingBlockEnd={6} gap={8}>
        <VStack gap={4} hAlign="center" className="site-rise">
          <Text color="secondary" weight="medium">{def.eyebrow}</Text>
          <Heading level={1} type="display-2" weight="semibold" justify="center" textWrap="balance">{def.title}</Heading>
          <Text type="large" color="secondary" justify="center" textWrap="balance">{def.lede}</Text>
          <HStack gap={3} wrap="wrap" justify="center">
            <Button label="Get started" variant="primary" size="lg" onClick={onGetStarted} />
            <Button label="Try it below" variant="secondary" size="lg" onClick={() => scrollToHash('#try', true)} />
          </HStack>
        </VStack>
        <Card id="try" padding={5} elevation="high" className="site-film">
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>{def.demoTitle}</Heading>
              <Text type="supporting">{def.demoHint}</Text>
            </VStack>
            {page === 'docs' ? <DocsDemo /> : <ProjectsDemo />}
          </VStack>
        </Card>
      </SiteSection>

      <SiteSection gap={6}>
        <Heading level={2} type="display-3" weight="semibold" justify="center">Start in three steps</Heading>
        <div className="nb-steps">
          {def.steps.map(([title, text], k) => (
            <StickyNote key={title} tint={STEP_TINTS[k]} tilt={[-3, 2, -1.5][k]} fixing={(['pin', 'tape', 'clip'] as const)[k]} className="nb-step">
              <span className="nb-step-num">{k + 1}</span>
              <span className="nb-step-title">{title}</span>
              <span className="nb-step-text">{text}</span>
            </StickyNote>
          ))}
        </div>
      </SiteSection>

      <SiteSection gap={4}>
        <Heading level={2} type="display-3" weight="semibold">What you get</Heading>
        <Grid columns={wide ? 3 : 1} gap={3}>
          {def.facts.map((f) => (
            <Card key={f.title} padding={4}>
              <HStack gap={3} vAlign="start">
                <Text color="secondary"><Icon n={f.icon} size={16} /></Text>
                <VStack gap={0.5}><Text weight="medium">{f.title}</Text><Text type="supporting">{f.text}</Text></VStack>
              </HStack>
            </Card>
          ))}
        </Grid>
      </SiteSection>

      <SiteSection paddingBlockStart={8} gap={4}>
        <Card padding={8} className="site-cta">
          <HStack gap={8} vAlign="center" justify="between" wrap="wrap">
            <VStack gap={3} hAlign="start" maxWidth={520}>
              <Heading level={2} type="display-3" weight="semibold">Try it with your team</Heading>
              <Text color="secondary">Docs, projects and chat share one workspace, so the plan sits next to the conversation about it.</Text>
              <HStack gap={4} wrap="wrap" vAlign="center">
                <Button label="Get started" variant="primary" size="lg" onClick={onGetStarted} />
                <RouteLink to={def.next.to} go={go} className="site-next">Next: {def.next.label} →</RouteLink>
              </HStack>
            </VStack>
            <Mascot say={def.mascot} />
          </HStack>
        </Card>
      </SiteSection>
    </SiteFrame>
  );
}
