// What the Docs and Projects pages say, as data: the pages (components/Workspace.tsx) and the plain-text versions the
// build writes (build/pages.ts) share it. Every claim maps to something the app ships today.
import type { GlyphName } from './melt/glyphs.ts';
import type { Route, WorkspaceRoute } from './routes.ts';

export interface Fact { title: string; text: string }
export interface PageDef {
  eyebrow: string;
  title: [string, string];
  lede: string;
  demoTitle: string;
  demoHint: string;
  // How to start, as one sentence set large. A glyph is a picture, a key is something you press.
  start: (string | { glyph: GlyphName } | { key: string })[];
  leadTitle: string;
  restTitle: string;
  closing: { title: string; text: string };
  facts: Fact[];
  // The three facts shown large with a picture (SHOTS), by title. The first one is the biggest.
  lead: [string, string, string];
  mascot: string;
  next: { to: Route; label: string };
}

export const WORKSPACE_PAGES: Record<WorkspaceRoute, PageDef> = {
  docs: {
    eyebrow: 'Docs',
    title: ['Write it down once.', 'Find it later.'],
    lede: 'Pages hold your plans, wikis and meeting notes. Type / on any line to add a heading, a checklist, a table or a whole database.',
    demoTitle: 'Try it: write a page',
    demoHint: 'Every line here can be edited. Type / on an empty line to pick a block, or use the buttons under the page.',
    start: ['Start from a ', { glyph: 'docs' }, ' template or a blank page. Type ', { key: '/' }, ' for headings, to-dos, tables and code. Then share it with ', 'a person, a group or everyone, or publish it ', { glyph: 'globe' }, ' as a read-only link.'],
    leadTitle: 'Three things paper cannot do',
    restTitle: 'Also in Docs',
    closing: { title: 'Write the first line', text: 'The page sits in the same workspace as the conversation about it.' },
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
    mascot: 'Type / to start',
    next: { to: 'projects', label: 'Projects' },
  },
  projects: {
    eyebrow: 'Projects',
    title: ['One list of tasks,', 'eight ways to look at it'],
    lede: 'A project is a table of tasks. Show the same tasks as a board, a calendar, a timeline or a pipeline between teams, and every view stays in step.',
    demoTitle: 'Try it: switch the view',
    demoHint: 'The same four tasks, five ways. Change one and it changes in every view.',
    start: ['Pick a ', { glyph: 'form' }, ' preset or import a CSV. Add the columns you need: status, owner, due date, a formula. Then look at it as a ', { glyph: 'tasks' }, ' board, a ', { glyph: 'calendar' }, ' calendar or a timeline, and save the view you like.'],
    leadTitle: 'Let the table do the asking',
    restTitle: 'Also in Projects',
    closing: { title: 'Put one task on the board', text: 'Give it an owner and a date. My tasks does the remembering.' },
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
    mascot: 'Pick a view',
    next: { to: 'overview', label: 'Overview' },
  },
};
