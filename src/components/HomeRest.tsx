// The home page under its first screen. It tells one story: what Relay does over one ordinary Monday, how a team sets it
// up, a board and a meeting to try with your own hands, and how to start. The logo's gradient is the clock: peach in
// the morning, night at the foot of the page. Loaded after the first screen (Landing.tsx).
import { Fragment, startTransition, useEffect, useState, type ReactNode } from 'react';
import { HOURS } from '../home.ts';
import { BoardDemo, HeroDemo, MyTasksDemo, PageDemo, PipelineDemo, ReminderDemo, ThreadDemo } from './HomeDemos.tsx';
import { Board } from './Board.tsx';
import { Day, type Chapter } from './Day.tsx';
import { FirstMinute } from './FirstMinute.tsx';
import { MeetBot } from './MeetBot.tsx';
import { Meeting } from './Meeting.tsx';
import { Cinema } from './Recordings.tsx';
import { Teams } from './Teams.tsx';
import { MeltCanvas } from '../melt/MeltCanvas.tsx';
import { skylineScene } from '../melt/scenes.ts';
import { SceneCanvas, type Load3D } from '../three/SceneCanvas.tsx';
import { Band, Closing, scrollToHash } from './Site.tsx';

// The demo that goes with each hour, in the order of HOURS.
const DEMOS = [<ThreadDemo />, <BoardDemo />, <ReminderDemo />, <PageDemo />, <PipelineDemo />, <MyTasksDemo />];
const CHAPTERS: Chapter[] = HOURS.map((h, k) => ({ ...h, demo: DEMOS[k] }));

const MORNING = { at: 0.16 };
const town: Load3D = () => import('../three/town.ts').then((m) => (canvas, still) => m.createTown(canvas, still, { time: MORNING }));
const flatTown = skylineScene({ cell: 92, base: 2.4, swing: 0.75, valley: 1.6 });

const parts = (onGetStarted: () => void): ReactNode[] => [
  <Band className="town" bare>
    <SceneCanvas load={town} fallback={<MeltCanvas make={flatTown} soft={7} />} />
    <HeroDemo />
  </Band>,
  <section id="proof"><Day chapters={CHAPTERS} /></section>,
  <section className="band is-night" id="recordings"><div className="col"><Cinema /></div></section>,
  <Band id="bot"><MeetBot /></Band>,
  <Band id="teams"><Teams /></Band>,
  <Band id="board"><Board /></Band>,
  <Band id="meeting" className="is-sand"><Meeting /></Band>,
  <Band id="start"><FirstMinute onGetStarted={onGetStarted} /></Band>,
  <Closing title="See you in #general" text="Create a workspace, or join one with an invite." say="I saved you a seat" onGetStarted={onGetStarted} />,
];

// How long the browser rests between two parts, so that a tap or a scroll gets its turn.
const REST_MS = 50;

export function HomeRest({ onGetStarted }: { onGetStarted: () => void }) {
  const all = parts(onGetStarted);
  // The page is long, and laying it out in one go holds a phone up for a second. So its parts arrive one by one, unless
  // the address points into the page.
  const [count, setCount] = useState(() => (location.hash ? all.length : 1));
  const done = count >= all.length;
  useEffect(() => {
    if (done) return;
    const timer = window.setTimeout(() => startTransition(() => setCount((n) => n + 1)), REST_MS);
    return () => window.clearTimeout(timer);
  }, [count, done]);
  // A link to one part of the page can only be followed once that part is here.
  useEffect(() => { scrollToHash(); }, []);
  return (
    <>
      {all.slice(0, count).map((part, k) => <Fragment key={k}>{part}</Fragment>)}
      {!done && <div style={{ minHeight: '200vh' }} aria-busy="true" />}
    </>
  );
}
