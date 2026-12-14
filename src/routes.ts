// Public site routes, kept free of React so node:test can check them (routes.test.ts).
import type { IconName } from './components/Icon.tsx';

// Public site routes. Each feature in the nav has its own page at a real path
// (Vercel rewrites every path to index.html, and Vite's dev server does the same).
export type FeatureRoute = 'overview' | 'huddles' | 'workflows' | 'search';
// Docs and Projects (pages and databases) are laid out by Workspace.tsx.
export type WorkspaceRoute = 'docs' | 'projects';
// The help center has its own pages under /help/<article>; it is one route here.
// 'reset' is not in the nav. The app owns the password reset page now; an old reset link that lands here
// is passed on to the app with its token (Landing.tsx).
export type Route = 'home' | FeatureRoute | WorkspaceRoute | 'help' | 'reset';

export const PAGES: { route: Exclude<Route, 'home' | 'reset'>; label: string; path: string; blurb: string; icon: IconName }[] = [
  { route: 'overview', label: 'Overview', path: '/overview', blurb: 'Channels, threads, mentions and recaps', icon: 'message' },
  { route: 'docs', label: 'Docs', path: '/docs', blurb: 'Pages, wikis and whiteboards', icon: 'file' },
  { route: 'projects', label: 'Projects', path: '/projects', blurb: 'Tasks as a table, board, calendar, timeline or pipeline', icon: 'layout' },
  { route: 'huddles', label: 'Huddles', path: '/huddles', blurb: 'Quick calls in any channel or DM', icon: 'headphones' },
  { route: 'workflows', label: 'Workflows', path: '/workflows', blurb: 'Welcomes, answers and reminders', icon: 'zap' },
  { route: 'search', label: 'Search', path: '/search', blurb: 'Ctrl K across every message and person', icon: 'search' },
  { route: 'help', label: 'Help', path: '/help', blurb: 'Guides for every part of Relay', icon: 'bookmark' },
];

const RESET_PATH = '/reset';
export const routeFrom = (path: string): Route => {
  if (/^\/help(\/|$)/.test(path)) return 'help';
  const clean = path.replace(/\/+$/, '');
  if (clean === RESET_PATH) return 'reset';
  return PAGES.find((p) => p.path === clean)?.route ?? 'home';
};
export const pathOf = (r: Route) => (r === 'reset' ? RESET_PATH : PAGES.find((p) => p.route === r)?.path ?? '/');

// The notebook opening plays only on the home page, and only once per browser session; a link to any
// other page opens that page straight away. `seen` is the session flag (App.tsx stores it).
export const introWanted = (path: string, seen: boolean): boolean => path === '/' && !seen;
