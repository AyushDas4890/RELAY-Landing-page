import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react';
import { APP_URL } from '../appUrl.ts';
import { whenSettled } from '../frameBudget.ts';
import { pageMeta } from '../meta.ts';
import { usePageMeta, useRoute } from '../navigation.ts';
import { routeFrom } from '../routes.ts';
import { Hero } from './Hero.tsx';
import { SiteFrame, type Route } from './Site.tsx';

// Feature pages (with their GSAP films) and the help center load only when someone reaches for them, so the home page
// ships less script. `fetch` gets a page's script ahead of time. Once it is here the page renders at once, without the
// empty moment that lazy() takes even for a script it already has.
function page<P extends object>(load: () => Promise<ComponentType<P>>) {
  let here: ComponentType<P> | null = null, coming: Promise<{ default: ComponentType<P> }> | null = null;
  // A failed attempt is forgotten, so the click itself tries again.
  const fetch = () => coming ??= load().then((C) => ({ default: here = C }), (e: unknown) => { coming = null; throw e; });
  const Later = lazy(fetch);
  // Decided once per mount: a page that began as one must not turn into the other.
  const Page = (props: P) => { const [Now] = useState(() => here ?? Later); return <Now {...props} />; };
  return Object.assign(Page, { fetch: (): Promise<void> => fetch().then(() => undefined, () => undefined) });
}
const FeaturePage = page(() => import('./Features.tsx').then((m) => m.FeaturePage));
const WorkspacePage = page(() => import('./Workspace.tsx').then((m) => m.WorkspacePage));
const HelpRoute = page(() => import('./HelpRoute.tsx').then((m) => m.HelpRoute));
const MorePage = page(() => import('./More.tsx').then((m) => m.MorePage));
const HomeRest = page(() => import('./HomeRest.tsx').then((m) => m.HomeRest));
const NotFound = page(() => import('./NotFound.tsx').then((m) => m.NotFound));

// Which script a route needs.
function scriptOf(route: Route): { fetch: () => Promise<void> } | null {
  if (route === 'reset') return null;
  if (route === 'home') return HomeRest;
  if (route === 'help') return HelpRoute;
  if (route === 'notfound') return NotFound;
  if (route === 'docs' || route === 'projects') return WorkspacePage;
  if (route === 'templates' || route === 'pricing' || route === 'security' || route === 'changelog') return MorePage;
  return FeaturePage;
}

/** The script the first page needs to show itself (main.tsx waits for it). The home page's first screen needs none. */
export const firstScript = (path: string): Promise<void> | undefined => (path === '/' ? undefined : scriptOf(routeFrom(path))?.fetch());
const AHEAD_MS = 2500;
// Reaching for a link (pointer, focus or finger) fetches its page, so it is ready by the time the page changes. The
// pages most visitors go to next are fetched in a quiet moment after the load, unless the visitor saves data.
function useAhead() {
  useEffect(() => {
    const reach = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (a && a.origin === location.origin) void scriptOf(routeFrom(a.pathname))?.fetch();
    };
    const KINDS = ['pointerover', 'focusin', 'touchstart'] as const;
    for (const k of KINDS) document.addEventListener(k, reach, { passive: true });
    const saves = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    let timer = 0;
    const next = (rest: { fetch: () => Promise<void> }[]) => {
      if (!rest.length) return;
      timer = window.setTimeout(() => void whenSettled().then(() => { void rest[0].fetch(); next(rest.slice(1)); }), AHEAD_MS);
    };
    if (!saves) next([FeaturePage, WorkspacePage, MorePage]);
    return () => { window.clearTimeout(timer); for (const k of KINDS) document.removeEventListener(k, reach); };
  }, []);
}
interface Props {
  onGetStarted: () => void;
}

// While a page's script loads, the nav is already in place over empty paper.
const PageLoading = ({ route, onGetStarted }: { route: Route; onGetStarted: () => void }) => (
  <SiteFrame route={route} onGetStarted={onGetStarted} footer={false} busy><div style={{ minHeight: '100vh' }} aria-busy="true" /></SiteFrame>
);

// The public site: the home page here, and one page per feature in the nav.
export function Landing({ onGetStarted }: Props) {
  const { route, path, go } = useRoute();
  useAhead();
  // Help pages are named after their article, which only their own script knows (HelpRoute.tsx).
  usePageMeta(route === 'help' ? null : pageMeta(path));
  // A reset link pointed at this site belongs to the app: send it there, token and all.
  useEffect(() => { if (route === 'reset') window.location.replace(new URL('/reset' + location.search + location.hash, APP_URL).href); }, [route]);
  if (route === 'reset') return null;
  if (route === 'home') return <Home key="home" onGetStarted={onGetStarted} />;
  // Keyed by route so each page mounts fresh, at the top.
  return (
    <Suspense key={route} fallback={<PageLoading route={route} onGetStarted={onGetStarted} />}>
      {route === 'help' ? <HelpRoute path={path} go={go} onGetStarted={onGetStarted} />
        : route === 'notfound' ? <NotFound onGetStarted={onGetStarted} />
        : route === 'docs' || route === 'projects' ? <WorkspacePage key={route} page={route} onGetStarted={onGetStarted} />
        : route === 'templates' || route === 'pricing' || route === 'security' || route === 'changelog' ? <MorePage key={route} page={route} onGetStarted={onGetStarted} />
        : <FeaturePage key={route} page={route} onGetStarted={onGetStarted} />}
    </Suspense>
  );
}

// The home page. Only its first screen is in the site's own script: a phone shows the headline without waiting for the
// demos and scenes under it, which follow as HomeRest.tsx.
function Home({ onGetStarted }: Props) {
  return (
    <SiteFrame route="home" onGetStarted={onGetStarted}>
      <Hero onGetStarted={onGetStarted} />
      <Suspense fallback={<div style={{ minHeight: '300vh' }} aria-busy="true" />}><HomeRest onGetStarted={onGetStarted} /></Suspense>
    </SiteFrame>
  );
}
