import { lazy, Suspense, useEffect } from 'react';
import { APP_URL } from '../appUrl.ts';
import { pageMeta } from '../meta.ts';
import { usePageMeta, useRoute } from '../navigation.ts';
import { BoardDemo, HeroDemo, MyTasksDemo, PageDemo, PipelineDemo, ReminderDemo, ThreadDemo } from './HomeDemos.tsx';
import { Board } from './Board.tsx';
import { Day, type Chapter } from './Day.tsx';
import { Hero } from './Hero.tsx';
import { MeetBot } from './MeetBot.tsx';
import { Meeting } from './Meeting.tsx';
import { Cinema } from './Recordings.tsx';
import { Steps, type Step } from './Steps.tsx';
import { Teams } from './Teams.tsx';
import { Band, Closing, SiteFrame, scrollToHash, type Route } from './Site.tsx';
import { MeltCanvas } from '../melt/MeltCanvas.tsx';
import { skylineScene } from '../melt/scenes.ts';
import { SceneCanvas, type Load3D } from '../three/SceneCanvas.tsx';

// Feature pages (with their GSAP films) and the help center load only when someone opens them, so the
// home page ships less script.
const FeaturePage = lazy(() => import('./Features.tsx').then((m) => ({ default: m.FeaturePage })));
const WorkspacePage = lazy(() => import('./Workspace.tsx').then((m) => ({ default: m.WorkspacePage })));
const HelpRoute = lazy(() => import('./HelpRoute.tsx').then((m) => ({ default: m.HelpRoute })));
const MorePage = lazy(() => import('./More.tsx').then((m) => ({ default: m.MorePage })));
const NotFound = lazy(() => import('./NotFound.tsx').then((m) => ({ default: m.NotFound })));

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

// Every claim maps to something shipped: threads, lists (the channel task board), reminders and
// scheduled workflows (Relay Bot), canvases and pages, pipelines, and My tasks.
const CHAPTERS: Chapter[] = [
  { at: 540, title: 'Standup runs itself in a thread', text: 'A weekday workflow posts the standup question. Everyone answers in its thread, so the channel stays readable.', demo: <ThreadDemo /> },
  { at: 570, title: 'Every task has an owner', text: 'Each channel has a task board. Cards show who owns them and move across as work does.', demo: <BoardDemo /> },
  { at: 660, title: 'Follow-ups do not slip', text: 'Type /remind and Relay Bot nudges you on time. It also recaps channels and answers from your messages.', demo: <ReminderDemo /> },
  { at: 840, title: 'Decisions stay on the page', text: 'Write the plan in a page and track owners in a table beside it. Everyone sees the same version.', demo: <PageDemo /> },
  { at: 930, title: 'Work changes hands cleanly', text: 'A pipeline is a line of teams. Design ticks its checklist and hands the item off; Development sees it under Your turn and accepts it, or sends it back with a reason.', demo: <PipelineDemo /> },
  { at: 1020, title: 'Everything you owe, in one list', text: 'My tasks gathers what is assigned to you from channels, pipelines, decisions and databases, grouped by when it is due.', demo: <MyTasksDemo /> },
];

const STEPS: Step[] = [
  { glyph: 'home', title: 'Create the workspace', text: 'Sign in with your GitHub account and give it a name.' },
  { glyph: 'link', title: 'Share the invite link', text: 'People join with one link.' },
  { glyph: 'chat', title: 'Say hello in #general', text: 'Channels, a handbook and Relay Bot are ready.' },
];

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

      <Band id="start"><Steps title="Your Monday starts in three steps" steps={STEPS} /></Band>

      <Closing title="See you in #general" text="Create a workspace, or join one with an invite." say="I saved you a seat" onGetStarted={onGetStarted} />
    </SiteFrame>
  );
}
