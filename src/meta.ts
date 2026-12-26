// What each page calls itself: the one source for the tab title and description the app sets while you move
// around (navigation.ts) and for the HTML files the build writes for crawlers and link previews (build/pages.ts).
// Free of React and of help.ts, so the home page's script does not carry the articles: callers pass theirs in.
import type { Article } from './help.ts';
import { PAGES, routeFrom, type Route } from './routes.ts';

export interface PageMeta {
  title: string;
  heading: string;
  description: string;
  // Where the page lives. Null for pages that must stay out of search results (reset links, not found).
  canonical: string | null;
}

const DESCRIPTIONS: Record<(typeof PAGES)[number]['route'], string> = {
  overview: 'Relay is team chat built around channels, with threads, huddles, canvases and a bot teammate that keeps the follow-ups from slipping.',
  docs: 'Pages hold your plans, wikis and meeting notes. Type / on any line to add a heading, a checklist, a table or a whole database.',
  projects: 'A project is a table of tasks. Show the same tasks as a board, a calendar, a timeline or a pipeline between teams, and every view stays in step.',
  huddles: 'A huddle is a quick call that lives inside a channel. Start one in a click, share your screen, and Relay Bot posts the notes when you hang up.',
  workflows: 'Workflows let Relay Bot welcome people, run standups, triage incidents and answer the same question for the hundredth time.',
  search: 'One shortcut searches every channel, person and message you can see. Ask a question, and Relay points you to the answer.',
  help: 'Short guides to every part of Relay, from signing in to deleting your account.',
};

const NOT_FOUND: PageMeta = { title: 'Page not found · Relay', heading: 'Page not found', description: 'There is no page at this address.', canonical: null };

// `article` is the help article at this path, if there is one.
export function pageMeta(path: string, article?: Pick<Article, 'slug' | 'title' | 'summary'>): PageMeta {
  const route: Route = routeFrom(path);
  if (route === 'home') {
    const heading = 'Relay: team chat, docs and tasks in one place';
    return { title: heading, heading, description: "Relay puts your team's chat, docs, tasks and calendar in one place, with a bot that follows up.", canonical: '/' };
  }
  if (route === 'reset') return { title: 'Reset your password · Relay', heading: 'Reset your password', description: 'This link continues in the Relay app.', canonical: null };
  if (route === 'help' && path.replace(/\/+$/, '') !== '/help') {
    if (!article) return NOT_FOUND;
    return { title: `${article.title} · Relay Help`, heading: article.title, description: article.summary, canonical: `/help/${article.slug}` };
  }
  const page = PAGES.find((p) => p.route === route);
  if (!page) return NOT_FOUND;
  if (page.route === 'help') return { title: 'Relay Help Center', heading: 'Relay Help Center', description: DESCRIPTIONS.help, canonical: page.path };
  const heading = `${page.label}: ${page.blurb}`;
  return { title: `${heading} · Relay`, heading, description: DESCRIPTIONS[page.route], canonical: page.path };
}
