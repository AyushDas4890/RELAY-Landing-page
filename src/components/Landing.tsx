import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react';
import { APP_URL } from '../appUrl.ts';
import { whenSettled } from '../frameBudget.ts';
import { HOURS } from '../home.ts';
import { pageMeta } from '../meta.ts';
import { usePageMeta, useRoute } from '../navigation.ts';
import { routeFrom } from '../routes.ts';
import { BoardDemo, HeroDemo, MyTasksDemo, PageDemo, PipelineDemo, ReminderDemo, ThreadDemo } from './HomeDemos.tsx';
import { Board } from './Board.tsx';
import { Day, type Chapter } from './Day.tsx';
import { FirstMinute } from './FirstMinute.tsx';
import { Hero } from './Hero.tsx';
import { MeetBot } from './MeetBot.tsx';
import { Meeting } from './Meeting.tsx';
import { Cinema } from './Recordings.tsx';
import { Teams } from './Teams.tsx';
import { Band, Closing, SiteFrame, scrollToHash, type Route } from './Site.tsx';
import { MeltCanvas } from '../melt/MeltCanvas.tsx';
import { skylineScene } from '../melt/scenes.ts';
import { SceneCanvas, type Load3D } from '../three/SceneCanvas.tsx';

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
  return Object.assign(Page, { fetch: () => { fetch().catch(() => undefined); } });
}
const FeaturePage = page(() => import('./Features.tsx').then((m) => m.FeaturePage));
const WorkspacePage = page(() => import('./Workspace.tsx').then((m) => m.WorkspacePage));
const HelpRoute = page(() => import('./HelpRoute.tsx').then((m) => m.HelpRoute));
const MorePage = page(() => import('./More.tsx').then((m) => m.MorePage));
const NotFound = page(() => import('./NotFound.tsx').then((m) => m.NotFound));

// Which script a route needs; the home page is already here.
function scriptOf(route: Route): { fetch: () => void } | null {
  if (route === 'home' || route === 'reset') return null;
  if (route === 'help') return HelpRoute;
  if (route === 'notfound') return NotFound;
  if (route === 'docs' || route === 'projects') return WorkspacePage;
  if (route === 'templates' || route === 'pricing' || route === 'security' || route === 'changelog') return MorePage;
  return FeaturePage;
}

const AHEAD_MS = 2500;
// Reaching for a link (pointer, focus or finger) fetches its page, so it is ready by the time the page changes. The
// pages most visitors go to next are fetched in a quiet moment after the load, unless the visitor saves data.
function useAhead() {
  useEffect(() => {
    const reach = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (a && a.origin === location.origin) scriptOf(routeFrom(a.pathname))?.fetch();
    };
    const KINDS = ['pointerover', 'focusin', 'touchstart'] as const;
    for (const k of KINDS) document.addEventListener(k, reach, { passive: true });
    const saves = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    let timer = 0;
    const next = (rest: { fetch: () => void }[]) => {
      if (!rest.length) return;
      timer = window.setTimeout(() => void whenSettled().then(() => { rest[0].fetch(); next(rest.slice(1)); }), AHEAD_MS);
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

// The home page tells one story: what Relay is, what it does over one ordinary Monday, how a team sets it up, a board
// and a meeting to try with your own hands, and how to start. The logo's gradient is the clock: peach in the morning,
// night at the foot of the page.

// The demo that goes with each hour, in the order of HOURS.
const DEMOS = [<ThreadDemo />, <BoardDemo />, <ReminderDemo />, <PageDemo />, <PipelineDemo />, <MyTasksDemo />];
const CHAPTERS: Chapter[] = HOURS.map((h, k) => ({ ...h, demo: DEMOS[k] }));

const MORNING = { at: 0.16 };
const town: Load3D = () => import('../three/town.ts').then((m) => (canvas, still) => m.createTown(canvas, still, { time: MORNING }));
const flatTown = skylineScene({ cell: 92, base: 2.4, swing: 0.75, valley: 1.6 });

function Home({ onGetStarted }: Props) {
  useEffect(() => { scrollToHash(); }, []);
  return (
    <SiteFrame route="home" onGetStarted={onGetStarted}>
      <Hero onGetStarted={onGetStarted} />
      <Band className="town" bare>
        <SceneCanvas load={town} fallback={<MeltCanvas make={flatTown} soft={7} />} />
        <HeroDemo />
      </Band>

      <section id="proof"><Day chapters={CHAPTERS} /></section>

      <section className="band is-night" id="recordings"><div className="col"><Cinema /></div></section>

      <Band id="bot"><MeetBot /></Band>

      <Band id="teams"><Teams /></Band>

      <Band id="board"><Board /></Band>

      <Band id="meeting" className="is-sand"><Meeting /></Band>

      <Band id="start"><FirstMinute onGetStarted={onGetStarted} /></Band>

      <Closing title="See you in #general" text="Create a workspace, or join one with an invite." say="I saved you a seat" onGetStarted={onGetStarted} />
    </SiteFrame>
  );
}
