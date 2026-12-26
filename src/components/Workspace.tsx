// The Docs and Projects pages: the pages-and-databases side of Relay. Each page says what the feature is in
// one sentence, lets the visitor try it (DocsDemo.tsx, ProjectsDemo.tsx), gives three steps to start, and lists what is included.
// Every claim maps to something the app ships today (pages, blocks, databases, views, calendar, whiteboards).
import { useEffect, type ReactNode } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Icon, type IconName } from './Icon.tsx';
import { RouteLink, SiteFrame, SiteSection, scrollToHash, type Route, type WorkspaceRoute } from './Site.tsx';
import { Mascot } from './SiteShots.tsx';
import { DocsDemo } from './DocsDemo.tsx';
import { ProjectsDemo } from './ProjectsDemo.tsx';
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
  // The three facts shown large with a picture (SHOTS), by title. The first one is the biggest.
  lead: [string, string, string];
  notes: { left: MarginNote; right: MarginNote };
  mascot: string;
  next: { to: Route; label: string };
}

const DEFS: Record<WorkspaceRoute, PageDef> = {
  docs: {
    eyebrow: 'Docs',
    title: <>Write it down once.<br />Find it later.</>,
    lede: 'Pages hold your plans, wikis and meeting notes. Type / on any line to add a heading, a checklist, a table or a whole database.',
    demoTitle: 'Try it: write a page',
    demoHint: 'Every line here can be edited. Type / on an empty line to pick a block, or use the buttons under the page.',
    steps: [
      ['Start from a template', 'Meeting notes, Project plan, Wiki home and more. Or start blank.'],
      ['Type / to add blocks', 'Headings, to-dos, toggles, callouts, code, columns and tables.'],
      ['Share it', 'With a person, a group or the whole workspace. Or publish a read-only link.'],
    ],
    facts: [
      { icon: 'text', title: 'A block for everything', text: 'Text, three heading sizes, lists, to-dos, toggles, quotes, callouts, code, columns, images and a table of contents.' },
      { icon: 'users', title: 'Write together', text: 'Several people edit one page at the same time and see who else is there.' },
      { icon: 'message', title: 'Comments and suggestions', text: 'Comment on a block, reply, resolve. People who can only comment can suggest edits.' },
      { icon: 'clock', title: 'Version history', text: 'Preview any of the last 25 versions of a page and restore one in a click.' },
      { icon: 'verified', title: 'Verified pages', text: 'Mark a page as checked for 90 days, so people know it is still right.' },
      { icon: 'bell', title: 'Mentions and reminders', text: 'Mention a person, a page or a date. Pick a date to get a reminder in your Inbox.' },
      { icon: 'building', title: 'Teamspaces', text: 'A space per team with its own pages and members: open, closed or private.' },
      { icon: 'shapes', title: 'Whiteboards', text: 'Shapes, sticky notes, arrows, frames and a pen, with everyone’s cursor live on the board.' },
      { icon: 'sparkles', title: 'Page assistant', text: 'Summary, key points and action items for the page you are on, and answers to questions about it.' },
      { icon: 'globe', title: 'Share or publish', text: 'View, comment or edit access per person or group, or a public read-only web link.' },
      { icon: 'transfer', title: 'Import and export', text: 'Bring in Markdown and CSV files, turn a channel canvas into a page, export a page as Markdown.' },
      { icon: 'trash', title: 'Trash and favorites', text: 'Restore a deleted page from Trash. Star the pages you open every day.' },
    ],
    lead: ['Write together', 'Version history', 'Share or publish'],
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
    demoHint: 'The same four tasks, five ways. Change one and it changes in every view.',
    steps: [
      ['Pick a preset', 'Tasks, Projects, Notes, Reading list or People directory. Or import a CSV.'],
      ['Add the columns you need', 'Status, owner, due date, tags, numbers, formulas and links to other tables.'],
      ['Choose a view', 'Table, board, calendar or timeline. Save it for everyone, or keep it to yourself.'],
    ],
    facts: [
      { icon: 'layout', title: 'Eight views', text: 'Table, board, list, gallery, calendar, timeline, chart and feed, on the same data.' },
      { icon: 'columns', title: 'Over 20 column types', text: 'Status, person, date, select, number, formula, relation, rollup, button and more.' },
      { icon: 'filter', title: 'Filters and sorts', text: 'Show only what matters, such as “due this week” or “status is not Done”.' },
      { icon: 'zap', title: 'Automations', text: 'When a row is added or a value changes, set another value or notify someone.' },
      { icon: 'form', title: 'Forms', text: 'Teammates fill in a form inside Relay, or anyone answers from a public link without an account. Each answer becomes a new row.' },
      { icon: 'calendar', title: 'One calendar', text: 'Month, week and day views of every dated item you can see. Drag to reschedule, or subscribe from Google Calendar, Outlook or Apple Calendar.' },
      { icon: 'checkSquare', title: 'My tasks', text: 'Everything assigned to you, from databases, channels, pipelines and decisions, grouped by when it is due.' },
      { icon: 'repeat', title: 'Rows that repeat', text: 'Make a row template repeat daily, weekly or monthly, and break big rows into sub-items.' },
      { icon: 'checklist', title: 'A task list in every channel', text: 'To do, In progress, Done, with an owner and a due date on each task.' },
      { icon: 'send', title: 'Hand work between teams', text: 'Pipelines move work through stages, each owned by a team. The next team accepts it or sends it back, and Your turn shows what your team needs to do.' },
      { icon: 'flag', title: 'Decisions you can find', text: 'Turn a message into a decision with an owner, a due date and a status.' },
    ],
    lead: ['My tasks', 'Automations', 'Forms'],
    notes: {
      left: { tint: 'pink', tilt: -5, fixing: 'tape', kicker: 'Board · In progress', title: 'Pricing page', lines: ['Priya · due Wed'] },
      right: { tint: 'blue', tilt: 4, fixing: 'clip', kicker: 'Timeline', title: 'Launch v2', lines: ['Mon to Fri'] },
    },
    mascot: 'Pick a view',
    next: { to: 'overview', label: 'Overview' },
  },
};

// ---------- "What you get": the facts that lead each page, each with a small piece of the product ----------
// These are pictures of the app, so they are hidden from assistive technology; the text beside each says the same.

const Lines = ({ children }: { children: ReactNode }) => <div className="wk-shot" aria-hidden>{children}</div>;
const Caret = ({ name, tint }: { name: string; tint: NoteTint }) => <span className={`wk-cursor nb-${tint}`}><i>{name}</i></span>;

const SHOTS: Record<string, () => ReactNode> = {
  'Write together': () => (
    <Lines>
      <b className="wk-shot-title">Support notes for Friday</b>
      <p>Prices do not change, so existing plans carry over<Caret name="Priya" tint="pink" /></p>
      <p>The FAQ is ready. Billing questions go to #support<Caret name="Ken" tint="blue" /></p>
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
      <span className="wk-rule"><small>When</small> Status changes to <em className="nb-green">Done</em></span>
      <span className="wk-rule-line" />
      <span className="wk-rule"><small>Then</small> Notify <em className="nb-purple">Maya</em></span>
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

const STEP_TINTS: NoteTint[] = ['yellow', 'pink', 'green'];

export function WorkspacePage({ page, go, onGetStarted }: { page: WorkspaceRoute; go: (r: Route) => void; onGetStarted: () => void }) {
  const def = DEFS[page];
  const lead = def.lead.map((t) => def.facts.find((f) => f.title === t)!);
  const rest = def.facts.filter((f) => !def.lead.includes(f.title));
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
              <Text color="secondary">{def.demoHint}</Text>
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

      <SiteSection gap={6}>
        <Heading level={2} type="display-3" weight="semibold">What you get</Heading>
        <div className="wk-leads">
          {lead.map((f, k) => (
            <article key={f.title} className={`wk-lead ${['nb-yellow', 'nb-blue', 'nb-green'][k]}`}>
              <div className="wk-lead-top">{SHOTS[f.title]()}</div>
              <div className="wk-lead-text"><Heading level={3}><Icon n={f.icon} size={20} /> {f.title}</Heading><Text color="secondary">{f.text}</Text></div>
            </article>
          ))}
        </div>
        <dl className="wk-ledger">
          {rest.map((f) => <div key={f.title}><dt><Icon n={f.icon} size={18} /> {f.title}</dt><dd>{f.text}</dd></div>)}
        </dl>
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
