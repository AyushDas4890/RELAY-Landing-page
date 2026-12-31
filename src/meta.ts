// What each page calls itself: the one source for the tab title and description the app sets while you move
// around (navigation.ts) and for the HTML files the build writes for crawlers and link previews (build/pages.ts).
// Free of React and of help.ts, so the home page's script does not carry the articles: callers pass theirs in.
import type { Article, Block } from './help.ts';
import { MORE, PAGES, routeFrom, type MoreRoute, type Route } from './routes.ts';

export interface PageMeta {
  title: string;
  description: string;
  // Where the page lives. Null for pages that must stay out of search results (reset links, not found).
  canonical: string | null;
}

// Titles say what the page is about in the words people search with; the pages' own headings can be more playful.
const TITLES: Record<Exclude<(typeof PAGES)[number]['route'], 'help'> | Exclude<MoreRoute, 'changelog'>, string> = {
  overview: 'Team chat with channels, threads and recaps',
  docs: 'Team docs, wikis and whiteboards',
  projects: 'Project tracking with board, calendar and timeline views',
  huddles: 'Huddles: quick team calls with screen sharing',
  workflows: 'Workflow automation for team chat',
  search: 'Search every message, page and person',
  templates: 'Templates for meeting notes, projects and standups',
  pricing: 'Pricing: free team chat with no seat limits',
  security: 'Security, privacy and admin controls',
};

const DESCRIPTIONS: Record<(typeof PAGES)[number]['route'], string> = {
  overview: 'Relay is team chat built around channels, with threads, huddles, canvases and a bot teammate that keeps the follow-ups from slipping.',
  docs: 'Pages hold your plans, wikis and meeting notes. Type / on any line to add a heading, a checklist, a table or a whole database.',
  projects: 'A project is a table of tasks. Show the same tasks as a board, a calendar, a timeline or a pipeline between teams, and every view stays in step.',
  huddles: 'A huddle is a quick call that lives inside a channel. Start one in a click, share your screen, and Relay Bot posts the notes when you hang up.',
  workflows: 'Workflows let Relay Bot welcome people, run standups, triage incidents and answer the same question for the hundredth time.',
  search: 'One shortcut searches every channel, person, page and message you can see. Ask a question, and Relay points you to the answer.',
  help: 'Short guides to every part of Relay: signing in, channels, docs, databases, huddles, workflows, notifications, admin roles and your data.',
};

const MORE_DESCRIPTIONS: Record<MoreRoute, string> = {
  templates: 'See what is inside the templates that come with Relay: meeting notes, project plans, task tables, team pipelines and standup workflows.',
  pricing: 'Relay is free for the whole team. One plan with chat, docs, projects, huddles and workflows all on: no seat limits, no paid tier and no card.',
  security: 'Who can read your messages in Relay, what admins can see and control, and what happens to your data when you leave.',
  changelog: 'New features and fixes in Relay, month by month: the changes you would notice, newest first.',
};

const NOT_FOUND: PageMeta = { title: 'Page not found · Relay', description: 'There is no page at this address.', canonical: null };

// Search results show about 155 characters. A help article's summary is one short line, so the article's own opening
// sentences follow it for as long as they fit.
const ROOM = 155;
const linesOf = (b: Block): string[] => ('p' in b ? [b.p] : 'note' in b ? [b.note] : 'ul' in b ? b.ul : 'ol' in b ? b.ol : []);
export function articleDescription({ summary, body }: Pick<Article, 'summary' | 'body'>): string {
  let out = summary;
  for (const sentence of body.flatMap(linesOf).flatMap((line) => line.replaceAll('`', '').split(/(?<=[.?!]) (?=[A-Z])/))) {
    // Nor a question whose answer would be cut off, or a line that shows formatting marks.
    if (out.length + 1 + sentence.length > ROOM || /\?$|\*\*/.test(sentence)) break;
    out += ` ${sentence}`;
  }
  return out;
}

// `article` is the help article at this path, if there is one.
export function pageMeta(path: string, article?: Pick<Article, 'slug' | 'title' | 'summary' | 'body'>): PageMeta {
  const route: Route = routeFrom(path);
  if (route === 'home') {
    return { title: 'Relay: free team chat, docs and tasks in one place', description: "Relay puts your team's chat, docs, tasks and calendar in one place, with a bot that follows up. Free for the whole team, with no seat limits.", canonical: '/' };
  }
  if (route === 'reset') return { title: 'Reset your password · Relay', description: 'This link continues in the Relay app.', canonical: null };
  if (route === 'help' && path.replace(/\/+$/, '') !== '/help') {
    if (!article) return NOT_FOUND;
    return { title: `${article.title} · Relay Help`, description: articleDescription(article), canonical: `/help/${article.slug}` };
  }
  const more = MORE.find((p) => p.route === route);
  if (more) return { title: more.route === 'changelog' ? 'What’s new in Relay' : `${TITLES[more.route]} · Relay`, description: MORE_DESCRIPTIONS[more.route], canonical: more.path };
  const page = PAGES.find((p) => p.route === route);
  if (!page) return NOT_FOUND;
  if (page.route === 'help') return { title: 'Relay Help Center', description: DESCRIPTIONS.help, canonical: page.path };
  return { title: `${TITLES[page.route]} · Relay`, description: DESCRIPTIONS[page.route], canonical: page.path };
}
