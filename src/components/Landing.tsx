import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { Icon, type IconName } from './Icon.tsx';
import { BoardDemo, HeroDemo, MyTasksDemo, PageDemo, PipelineDemo, ReminderDemo, ThreadDemo } from './HomeDemos.tsx';
import { Mascot } from './SiteShots.tsx';
import { SiteFrame, SiteSection, scrollToHash, type Route } from './Site.tsx';

// Feature pages (with their GSAP films) and the help center load only when someone opens them, so the
// home page ships less script.
const FeaturePage = lazy(() => import('./Features.tsx').then((m) => ({ default: m.FeaturePage })));
const WorkspacePage = lazy(() => import('./Workspace.tsx').then((m) => ({ default: m.WorkspacePage })));
const HelpRoute = lazy(() => import('./HelpRoute.tsx').then((m) => ({ default: m.HelpRoute })));
const NotFound = lazy(() => import('./NotFound.tsx').then((m) => ({ default: m.NotFound })));

// While a page's script loads, the nav is already in place over empty paper.
const PageLoading = ({ route, onGetStarted }: { route: Route; onGetStarted: () => void }) => (
  <SiteFrame route={route} onGetStarted={onGetStarted} footer={false} busy><div style={{ minHeight: '100vh' }} aria-busy="true" /></SiteFrame>
);
import { CancelledMeeting, DashedArrow, Doodle, HeroChecklist, StickyBoard, StickyNote, Underline, type NoteTint } from './Notebook.tsx';
import { PinnedSheet } from './PinnedSheet.tsx';
import { APP_URL } from '../appUrl.ts';
import { pageMeta } from '../meta.ts';
import { usePageMeta, useRoute } from '../navigation.ts';
import { GridInk } from '../threeui/gridInk.ts';

interface Props {
  onGetStarted: () => void;
}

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
        : route === 'docs' || route === 'projects' ? <WorkspacePage key={route} page={route} go={go} onGetStarted={onGetStarted} />
        : <FeaturePage key={route} page={route} go={go} onGetStarted={onGetStarted} />}
    </Suspense>
  );
}

// The home page tells one story in four screens: what Relay is (a team management app), what it does
// on one ordinary Monday, how a team sets it up, and how to start. Type uses four sizes: display-1 for the
// headline, display-3 for every other heading, body, and small (type="supporting").

type Tint = 'purple' | 'green' | 'yellow' | 'blue';

// Every claim maps to something shipped: threads, lists (the channel task board), reminders and
// scheduled workflows (Relay Bot), canvases and pages, pipelines, and My tasks.
// `half` chapters share a row on a wide screen, the later one hung a little lower.
const PROOF: { when: string; tint: Tint; title: string; text: string; demo: ReactNode; half?: true }[] = [
  { when: '9:00 AM', tint: 'purple', title: 'Standup runs itself in a thread', text: 'A weekday workflow posts the standup question. Everyone answers in its thread, so the channel stays readable.', demo: <ThreadDemo /> },
  { when: '9:30 AM', tint: 'green', title: 'Every task has an owner', text: 'Each channel has a task board. Cards show who owns them and move across as work does.', demo: <BoardDemo />, half: true },
  { when: '11:00 AM', tint: 'yellow', title: 'Follow-ups do not slip', text: 'Type /remind and Relay Bot nudges you on time. It also recaps channels and answers from your messages.', demo: <ReminderDemo />, half: true },
  { when: '2:00 PM', tint: 'blue', title: 'Decisions stay on the page', text: 'Write the plan in a page and track owners in a table beside it. Everyone sees the same version.', demo: <PageDemo /> },
  { when: '3:30 PM', tint: 'purple', title: 'Work changes hands cleanly', text: 'A pipeline is a line of teams. Design ticks its checklist and hands the item off; Development sees it under Your turn and accepts it, or sends it back with a reason.', demo: <PipelineDemo />, half: true },
  { when: '5:00 PM', tint: 'green', title: 'Everything you owe, in one list', text: 'My tasks gathers what is assigned to you from channels, pipelines, decisions and databases, grouped by when it is due.', demo: <MyTasksDemo />, half: true },
];

// How a team can set Relay up. Channels, lists, canvases, user groups, reminders and workflows (keyword,
// join and weekday schedule) are all in the product; see help.ts.
const TEAMS: { team: string; tint: Tint; rows: { icon: IconName; label: string; text: string }[] }[] = [
  { team: 'Engineering', tint: 'purple', rows: [
    { icon: 'message', label: 'Channel', text: '#eng-standup, one thread a day. Everyone adds three lines.' },
    { icon: 'checkSquare', label: 'Board', text: 'To do, In progress, Done. Every card has an owner.' },
    { icon: 'zap', label: 'Relay Bot', text: 'A weekday workflow posts the standup prompt at 9:00.' } ] },
  { team: 'Design', tint: 'green', rows: [
    { icon: 'message', label: 'Channel', text: '#design-crit for feedback, with replies in threads.' },
    { icon: 'file', label: 'Canvas', text: 'A canvas holds the decision log beside the chat.' },
    { icon: 'send', label: 'Pipeline', text: 'Design → Development → QA. Each team accepts the work, or sends it back with a reason.' } ] },
  { team: 'People', tint: 'yellow', rows: [
    { icon: 'message', label: 'Channel', text: '#onboarding for every new starter.' },
    { icon: 'zap', label: 'Relay Bot', text: 'A join workflow welcomes each person to the channel.' },
    { icon: 'checkSquare', label: 'Board', text: 'An onboarding checklist with an owner on every step.' } ] },
  { team: 'Support', tint: 'blue', rows: [
    { icon: 'message', label: 'Channel', text: '#support-desk where requests land.' },
    { icon: 'zap', label: 'Relay Bot', text: 'A keyword workflow answers common questions at once.' },
    { icon: 'clock', label: 'Reminder', text: '/remind keeps a follow-up from being forgotten.' } ] },
];

// How each step's note is stuck to the page.
const STEP_NOTES: { tint: NoteTint; tilt: number; fixing: 'pin' | 'tape' | 'clip' }[] = [
  { tint: 'yellow', tilt: -3, fixing: 'pin' },
  { tint: 'pink', tilt: 2, fixing: 'tape' },
  { tint: 'green', tilt: -1.5, fixing: 'clip' },
];

const STEPS: [string, string][] = [
  ['Create the workspace', 'Sign in with email and password, or with Google, GitHub or Microsoft.'],
  ['Share the invite link', 'People join with one link.'],
  ['Say hello in #general', 'Channels, a handbook and Relay Bot are ready.'],
];

function Home({ onGetStarted }: Props) {
  const wide = useMediaQuery('(min-width: 860px)');
  // Wide enough for two chapters side by side (see .site-timeline in notebook.css).
  const pairs = useMediaQuery('(min-width: 1100px)');
  const pad = wide ? 10 : 6;
  const touch = useMediaQuery('(pointer: coarse)');
  const [team, setTeam] = useState(0);
  useEffect(() => { scrollToHash(); }, []);
  // The timeline's line draws itself as the page scrolls: --p goes 0 to 1 across the section.
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = rail.current;
    const sc = document.querySelector<HTMLElement>('.astryx-layout-content');
    if (!el || !sc) return;
    const on = () => {
      const r = el.getBoundingClientRect(), vh = window.innerHeight;
      el.style.setProperty('--p', String(Math.min(1, Math.max(0, (vh * 0.65 - r.top) / r.height))));
    };
    on();
    sc.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { sc.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, []);
  return (
    <SiteFrame route="home" onGetStarted={onGetStarted}>
      <VStack as="section" hAlign="center" className="site-hero">
        <GridInk />
        {/* The notebook around the headline: two notes stuck on the page and a few pen marks. Wide screens only. */}
        <div className="nb-hero-notes">
          <CancelledMeeting enter={0.5} />
          <HeroChecklist enter={0.75} />
          <Doodle kind="asterisk" className="nb-dd-1" />
          <Doodle kind="cross" className="nb-dd-2" />
          <Doodle kind="burst" className="nb-dd-3" />
        </div>
        <SiteSection paddingBlockStart={10} paddingBlockEnd={10} gap={8}>
          <VStack gap={4} hAlign="center" className="site-rise">
            <Heading level={1} type="display-1" weight="semibold" justify="center" textWrap="balance">Team management, <span className="site-mark">minus the meetings.</span></Heading>
            <Text justify="center" color="secondary" textWrap="balance">Relay puts your team’s chat, docs, tasks and calendar in one place, with a bot that follows up.</Text>
            <HStack gap={3} wrap="wrap" justify="center">
              <Button label="Get started" variant="primary" size="lg" onClick={onGetStarted} />
              <Button label="Follow a day in Relay" variant="secondary" size="lg" onClick={() => scrollToHash('#proof', true)} />
            </HStack>
          </VStack>
          <div className="nb-hero-stage">
            <HeroDemo />
            {wide && (
              <div className="nb-hero-aside" aria-hidden>
                <StickyNote tint="yellow" tilt={-4} fixing="tape" enter={1.1} className="nb-hero-note">Ask a question in the box. In Relay, @mention the bot and it answers in the channel</StickyNote>
                <DashedArrow className="nb-hero-arrow" />
              </div>
            )}
          </div>
        </SiteSection>
      </VStack>

      <SiteSection id="proof" gap={8} paddingBlockStart={pad} paddingBlockEnd={pad}>
        <VStack gap={2} hAlign="center">
          <Text type="supporting" justify="center">One ordinary Monday</Text>
          <Heading level={2} type="display-3" weight="semibold" justify="center" textWrap="balance">How a team runs on Relay</Heading>
        </VStack>
        <div className="site-timeline" ref={rail}>
          <div className="site-rail" aria-hidden><i /></div>
          {PROOF.map((p, k) => { const cols = wide && !(pairs && p.half) ? 2 : 1; return (
            <div key={p.title} className={`site-chapter tint-${p.tint}${p.half ? ' is-half' : ''}`}>
              <Grid columns={cols} gap={cols === 2 ? 10 : 5} align="center">
                <VStack gap={2} hAlign="start" className={cols === 2 && k % 2 ? 'site-order-2' : undefined}>
                  <span className="site-time-chip">{p.when}</span>
                  <Heading level={3} type="display-3" weight="semibold">{p.title}</Heading>
                  <Text color="secondary">{p.text}</Text>
                </VStack>
                {p.demo}
              </Grid>
            </div>
          ); })}
        </div>
      </SiteSection>

      <SiteSection id="teams" gap={6} paddingBlockStart={pad} paddingBlockEnd={pad}>
        <VStack gap={2} hAlign="center">
          <Text type="supporting" justify="center">Set it up for your team</Text>
          <Heading level={2} type="display-3" weight="semibold" justify="center" textWrap="balance">Pick your team, see the setup</Heading>
        </VStack>
        <HStack gap={wide ? 2 : 1} wrap="wrap" justify="center" role="group" aria-label="Pick a team">
          {TEAMS.map((t, k) => (
            <Button key={t.team} label={t.team} size="md" variant={k === team ? 'primary' : 'secondary'} aria-pressed={k === team} onClick={() => setTeam(k)} />
          ))}
        </HStack>
        {/* Every team's page is laid out, one on top of the other, so the notebook is as tall as the longest and picking
            a team never moves what is below it. */}
        <div className={`site-chapter site-recipe tint-${TEAMS[team].tint}`}>
          {TEAMS.map((t, k) => (
            <div key={t.team} className={`site-recipe-page${k === team ? ' is-open' : ''}`}>
              {t.rows.map((r) => (
                <div key={r.label}>
                  <span className="site-time-chip"><Icon n={r.icon} size={16} />{r.label}</span>
                  <Text as="p">{r.text}</Text>
                </div>
              ))}
            </div>
          ))}
        </div>
      </SiteSection>

      <SiteSection id="board" gap={6} paddingBlockStart={pad} paddingBlockEnd={pad}>
        <VStack gap={2} hAlign="center">
          <Text type="supporting" justify="center">Try the board</Text>
          <Heading level={2} type="display-3" weight="semibold" justify="center" textWrap="balance">Move a note and the whole channel sees it</Heading>
          <Underline />
        </VStack>
        <Text type="supporting" justify="center" color="secondary">{touch ? 'Tap a note to move it to the next column' : 'Drag a note to another column, or focus one and use the arrow keys'}</Text>
        <StickyBoard />
      </SiteSection>

      <SiteSection id="meeting" gap={6} paddingBlockStart={pad} paddingBlockEnd={pad}>
        <VStack gap={2} hAlign="center">
          <Text type="supporting" justify="center">One thing left on the wall</Text>
          <Heading level={2} type="display-3" weight="semibold" justify="center" textWrap="balance">Take the Monday meeting down</Heading>
        </VStack>
        <PinnedSheet />
      </SiteSection>

      <SiteSection id="start" paddingBlockStart={10} paddingBlockEnd={10} gap={wide ? 10 : 8}>
        <VStack gap={2} hAlign="center">
          <Text type="supporting" justify="center">Your turn</Text>
          <Heading level={2} type="display-3" weight="semibold" justify="center" textWrap="balance">Your Monday starts in three steps</Heading>
        </VStack>
        <div className="nb-steps">
          {STEPS.map(([title, text], k) => (
            <StickyNote key={title} {...STEP_NOTES[k]} className="nb-step">
              <span className="nb-step-num">{k + 1}</span>
              <span className="nb-step-title">{title}</span>
              <span className="nb-step-text">{text}</span>
            </StickyNote>
          ))}
        </div>
        {/* Relay Bot looks over the top of the last card; the arrow comes down from step three. */}
        <div className="nb-close">
          <Mascot say="See you in #general" />
          <DashedArrow flip className="nb-close-arrow" />
          <div className="nb-close-card">
            <Button label="Get started" variant="primary" size="lg" onClick={onGetStarted} />
            <Text type="supporting" justify="center">Create a workspace, or join one with an invite</Text>
          </div>
        </div>
      </SiteSection>
    </SiteFrame>
  );
}
