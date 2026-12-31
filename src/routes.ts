// Public site routes, kept free of React so node:test can check them (routes.test.ts).
import type { IconName } from './components/Icon.tsx';

// Public site routes. Each one is a real path: the build writes an HTML file per page (build/pages.ts), and
// any other path gets the 404 page.
export type FeatureRoute = 'overview' | 'huddles' | 'workflows' | 'search';
// Docs and Projects (pages and databases) are laid out by Workspace.tsx.
export type WorkspaceRoute = 'docs' | 'projects';
// The pages around the product (More.tsx).
export type MoreRoute = 'templates' | 'pricing' | 'security' | 'changelog';
// The help center has its own pages under /help/<article>; it is one route here.
// 'reset' is not in the nav. The app owns the password reset page now; an old reset link that lands here
// is passed on to the app with its token (Landing.tsx). 'notfound' is every path that is none of the others.
export type Route = 'home' | FeatureRoute | WorkspaceRoute | MoreRoute | 'help' | 'reset' | 'notfound';

export const PAGES: { route: Exclude<Route, 'home' | 'reset' | 'notfound' | MoreRoute>; label: string; path: string; blurb: string; icon: IconName }[] = [
  { route: 'overview', label: 'Overview', path: '/overview', blurb: 'Channels, threads, mentions and recaps', icon: 'message' },
  { route: 'docs', label: 'Docs', path: '/docs', blurb: 'Pages, wikis and whiteboards', icon: 'file' },
  { route: 'projects', label: 'Projects', path: '/projects', blurb: 'Tasks as a table, board, calendar, timeline or pipeline', icon: 'layout' },
  { route: 'huddles', label: 'Huddles', path: '/huddles', blurb: 'Quick calls in any channel or DM', icon: 'headphones' },
  { route: 'workflows', label: 'Workflows', path: '/workflows', blurb: 'Welcomes, answers and reminders', icon: 'zap' },
  { route: 'search', label: 'Search', path: '/search', blurb: 'Ctrl K across every message and person', icon: 'search' },
  { route: 'help', label: 'Help', path: '/help', blurb: 'Guides for every part of Relay', icon: 'bookmark' },
];

export const MORE: { route: MoreRoute; label: string; path: string }[] = [
  { route: 'templates', label: 'Templates', path: '/templates' },
  { route: 'pricing', label: 'Pricing', path: '/pricing' },
  { route: 'security', label: 'Security', path: '/security' },
  { route: 'changelog', label: 'What’s new', path: '/changelog' },
];
const ALL = [...PAGES, ...MORE];

/** Where the app lives, unless VITE_APP_URL says otherwise. */
export const DEFAULT_APP_URL = 'https://relayhq-app.pages.dev';

const RESET_PATH = '/reset';
export const routeFrom = (path: string): Route => {
  if (/^\/help(\/|$)/.test(path)) return 'help';
  const clean = path.replace(/\/+$/, '');
  if (clean === '') return 'home';
  if (clean === RESET_PATH) return 'reset';
  return ALL.find((p) => p.path === clean)?.route ?? 'notfound';
};
export const pathOf = (r: Route) => (r === 'reset' ? RESET_PATH : ALL.find((p) => p.route === r)?.path ?? '/');

// The footer's columns. Kept here as data so a test can check that every link goes somewhere real.
export const FOOTER: { title: string; links: [label: string, href: string][] }[] = [
  { title: 'Product', links: PAGES.filter((p) => p.route !== 'help').map((p) => [p.label, p.path]) },
  { title: 'Explore', links: [['A day in Relay', '/#proof'], ['Team setups', '/#teams'], ['Try the task board', '/#board'], ...MORE.filter((p) => p.route !== 'security').map((p): [string, string] => [p.label, p.path])] },
  { title: 'Help', links: [['Help center', '/help'], ['Getting started', '/help/sign-in'], ['Search tips', '/help/search'], ['Troubleshooting', '/help/slow-start']] },
  { title: 'Your data', links: [['Security', '/security'], ['Privacy', '/security#privacy'], ['What admins can see', '/help/what-admins-see'], ['Data retention', '/help/retention-export'], ['Delete your account', '/help/delete-account']] },
];

// The opening plays only on the home page, and only once per browser session; a link to any
// other page opens that page straight away. `seen` is the session flag (App.tsx stores it).
// Phones go straight to the page: there it would only be a wait. boot.js applies the same rule before the first paint.
export const INTRO_FROM_PX = 721;
export const introWanted = (path: string, seen: boolean, width: number): boolean => path === '/' && !seen && width >= INTRO_FROM_PX;
