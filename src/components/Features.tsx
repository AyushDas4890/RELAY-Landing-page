import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { Film, Clip, Win, Msg, Bot, Cursor, Day, Feed, Typing, feedOf, typeInto, eraseText, type Build, type Q } from './Film.tsx';
import { ENTER, EXIT, T, arrive, pointAt, typing } from '../motion.ts';
import { Icon } from './Icon.tsx';
import { Cta } from './Cta.tsx';
import { Guides, PageHero, Panel } from './PageParts.tsx';
import { Recording, type ClipName } from './Recordings.tsx';
import { Ledger } from './Ledger.tsx';
import { CtrlK, Seats, SetOff } from './Tryouts.tsx';
import { Band, Closing, PAGE_GLYPHS, SiteFrame, pathOf, scrollToHash, type FeatureRoute } from './Site.tsx';
import { FACTS_TITLE, FEATURE_PAGES, STEPS_TITLE } from '../features.ts';
import '../features.css';

// Point at an element on the canvas: the cursor glides there, then presses it.
const clickAt = (tl: gsap.core.Timeline, q: Q, target: string, at: number | string, dx = 0.5, shift = 0) =>
  pointAt(tl, q, '.fm-canvas', target, at, { dx, shift });
const hold = (tl: gsap.core.Timeline, s: number) => tl.to({}, { duration: s });
// Where the pointer rests before its first move, as a share of the canvas.
const park = (tl: gsap.core.Timeline, q: Q, fx: number, fy: number) => {
  const box = q('.fm-cursor')[0].closest('.fm-canvas') as HTMLElement;
  return tl.set(q('.fm-cursor'), { x: box.offsetWidth * fx, y: box.offsetHeight * fy, scale: 1 }, 0);
};
// "Ken is typing" shows above the composer for a moment.
const types = (tl: gsap.core.Timeline, q: Q, line: string, at: number | string, cycles = 2) => {
  tl.to(q(line), { autoAlpha: 1, duration: 0.2, ease: ENTER }, at);
  typing(tl, q(`${line} i`), '<', cycles);
  return tl.to(q(line), { autoAlpha: 0, duration: 0.2, ease: EXIT }, '>');
};

// ======================= Overview =======================

function OverviewMock() {
  return (
    <>
      <Win channel="launch" topic="Launch prep for v2" actions={<><span className="fm-icon-btn"><Icon n="headphones" /></span><span className="fm-chip-btn ov-recap"><Icon n="clock" size={14} /> Recap</span></>}>
        <Feed>
          <Day />
          <Msg who="Maya" c="#f0642f" l="M" text="Morning. v2 ships today, so keep everything in here" />
          <Msg who="Ken" c="#b3264a" l="K" text="Release notes are drafted" />
          <Msg who="Priya" c="#8a3a66" l="P" text="QA is on the last two checks" />
          <Msg who="Maya" c="#f0642f" l="M" text="Launch copy is ready for review" />
          <Msg className="ov-m2" who="Ken" c="#b3264a" l="K" text="Looks great. One question on pricing">
            <span className="fm-replies ov-replies"><Icon n="message" size={14} /> 2 replies</span>
          </Msg>
          <Msg className="ov-m3" who="Priya" c="#8a3a66" l="P" text="We ship at 4 PM if QA passes" />
          <Msg className="ov-m4" who="You" c="#2a1a16" l="Y" text={<><span className="fm-mention">@Priya</span> can you confirm QA by 3?</>} />
          <Bot className="ov-recap-msg">
            <p className="fm-recap"><b>Recap of #launch</b><span>Copy is approved, pricing stays the same, Priya owns QA, ship at 4 PM.</span></p>
          </Bot>
        </Feed>
        <Typing who="Priya" className="ov-t1" />
        <Typing who="Relay Bot" className="ov-t2" />
        <div className="fm-composer"><span className="ov-draft" /><i className="fm-caret" /></div>
        <aside className="fm-thread ov-thread">
          <header><b>Thread</b><small># launch</small></header>
          <Msg who="Ken" c="#b3264a" l="K" text="Looks great. One question on pricing" />
          <div className="fm-thread-rule">2 replies</div>
          <Msg className="ov-r1" who="Maya" c="#f0642f" l="M" text="Pricing stays the same as v1" />
          <Msg className="ov-r2" who="Ken" c="#b3264a" l="K" text="Perfect, thanks" />
          <div className="fm-composer"><span className="fm-placeholder">Reply in thread</span></div>
        </aside>
      </Win>
      <Cursor />
    </>
  );
}

const overviewBuild: Build = (q) => {
  const tl = gsap.timeline();
  const feed = feedOf(q);
  park(tl, q, 0.7, 0.72)
    .set(q('.ov-m2, .ov-m3, .ov-m4, .ov-recap-msg, .ov-t1, .ov-t2, .ov-r1, .ov-r2'), { autoAlpha: 0 }, 0)
    .set(q('.ov-thread'), { xPercent: 110 }, 0);
  feed.start(tl, '.ov-m2');
  // Messages arrive in order.
  tl.addLabel('c0', 0);
  feed.rise(tl, 0.5, '.ov-m3');
  arrive(tl, q('.ov-m2'), '<');
  types(tl, q, '.ov-t1', '+=0.2');
  feed.rise(tl, '<', '.ov-m4');
  arrive(tl, q('.ov-m3'), '<');
  hold(tl, 1.2);
  // Opening the replies slides the thread in beside the channel.
  tl.addLabel('c1');
  clickAt(tl, q, '.ov-replies', 'c1', 0.5, feed.y('.ov-m4'));
  tl.to(q('.ov-thread'), { xPercent: 0, duration: T.panel, ease: ENTER });
  arrive(tl, q('.ov-r1, .ov-r2'), '-=0.2', 0.6);
  hold(tl, 1.4);
  tl.addLabel('s1')
    .to(q('.ov-thread'), { xPercent: 110, duration: T.exit + 0.1, ease: EXIT });
  // A mention is typed, sent, and lands in the channel.
  tl.addLabel('c2');
  clickAt(tl, q, '.fm-composer', 'c2', 0.2);
  typeInto(tl, q('.ov-draft')[0], '@Priya can you confirm QA by 3?', '>');
  eraseText(tl, q('.ov-draft')[0], '@Priya can you confirm QA by 3?', '+=0.35');
  feed.rise(tl, '<', '.ov-recap-msg');
  arrive(tl, q('.ov-m4'), '<');
  hold(tl, 1.2);
  // Recap: the bot types, then its summary lands.
  tl.addLabel('c3');
  clickAt(tl, q, '.ov-recap', 'c3');
  types(tl, q, '.ov-t2', '>');
  feed.rise(tl, '<');
  arrive(tl, q('.ov-recap-msg'), '<');
  hold(tl, 2.4);
  return tl;
};

// ======================= Huddles =======================

function HuddleMock() {
  return (
    <>
      <Win channel="design" topic="Product and brand design" actions={<span className="fm-chip-btn hd-start"><Icon n="headphones" size={14} /> Huddle</span>}>
        <Feed>
          <Day />
          <Msg who="Priya" c="#8a3a66" l="P" text="Step 1 of onboarding is signed off" />
          <Msg who="Ken" c="#b3264a" l="K" text="Step 2 still needs a clearer headline" />
          <Msg who="Maya" c="#f0642f" l="M" text="Can we look at the onboarding flow together?" />
          <Msg who="Ken" c="#b3264a" l="K" text="Sure, starting a huddle" />
          <Msg className="hd-ken" who="Ken" c="#b3264a" l="K" text="I will update the step 2 copy today" />
          <Bot className="hd-note">
            <p className="fm-recap"><b>Huddle notes · 18 min with Ken, Maya, Priya</b><span>1 message shared during the huddle.</span><span>Action items: Ken: I will update the step 2 copy today</span></p>
          </Bot>
        </Feed>
        <div className="fm-composer"><span className="fm-placeholder">Message #design</span></div>
        <div className="fm-call">
          <div className="fm-screen hd-screen">
            <div className="fm-screen-label"><Icon n="monitor" size={14} /> Ken is sharing</div>
            <div className="fm-screen-doc">
              <small>Onboarding · Step 2 of 4</small>
              <b>Invite your team</b>
              <span className="fm-screen-field">name@company.com</span>
              <span className="fm-screen-btn">Send invites</span>
            </div>
          </div>
          <div className="fm-huddle hd-bar">
            <div className="fm-huddle-people">
              <i className="fm-ring hd-ring" />
              {[['#b3264a', 'K', 'hd-p1', 'Ken'], ['#f0642f', 'M', 'hd-p2', 'Maya'], ['#8a3a66', 'P', 'hd-p3', 'Priya']].map(([c, l, k, n]) => (
                <span key={k} className={`fm-person ${k}`}><i style={{ background: c }}>{l}</i><small>{n}</small></span>
              ))}
            </div>
            <div className="fm-huddle-controls">
              <span className="fm-ctl"><Icon n="mic" size={14} /> <span className="fm-ctl-word">Mute</span></span>
              <span className="fm-ctl hd-share"><Icon n="monitor" size={14} /> Share screen</span>
              <span className="fm-ctl leave hd-leave">Leave</span>
            </div>
          </div>
        </div>
      </Win>
      <Cursor />
    </>
  );
}

const huddleBuild: Build = (q) => {
  const tl = gsap.timeline();
  const people = q('.fm-person') as HTMLElement[];
  const ringX = (i: number) => (people[i] ? people[i].offsetLeft + people[i].offsetWidth / 2 - 26 : 0);
  // While the call is docked over the feed, messages sit above it.
  const feed = feedOf(q);
  const bar = (q('.hd-bar')[0] as HTMLElement).offsetHeight + 4;
  park(tl, q, 0.55, 0.45)
    .set(q('.hd-bar'), { autoAlpha: 0, y: 24 }, 0)
    .set(q('.hd-p1, .hd-p2, .hd-p3, .hd-ken, .hd-note, .hd-ring'), { autoAlpha: 0 }, 0)
    .set(q('.hd-ring'), { x: ringX(0) }, 0)
    .set(q('.hd-screen'), { autoAlpha: 0, scale: 0.98, y: 8 }, 0);
  feed.start(tl, '.hd-ken');
  // One click and the huddle bar rises with you in it.
  tl.addLabel('c0', 0);
  clickAt(tl, q, '.hd-start', 0.5);
  feed.rise(tl, '>', '.hd-ken', bar);
  tl.to(q('.hd-bar'), { autoAlpha: 1, y: 0, duration: T.panel, ease: ENTER }, '<')
    .fromTo(q('.hd-p1'), { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: T.enter, ease: ENTER }, '<0.15');
  hold(tl, 1);
  // Teammates join; the speaking ring moves to whoever is talking.
  tl.addLabel('c1')
    .fromTo(q('.hd-p2, .hd-p3'), { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: T.enter, ease: ENTER, stagger: 0.6 }, 'c1+=0.2')
    .to(q('.hd-ring'), { autoAlpha: 1, duration: 0.25, ease: ENTER }, '+=0.2')
    .to(q('.hd-ring'), { x: ringX(1), duration: 0.55, ease: ENTER }, '+=0.9')
    .to(q('.hd-ring'), { x: ringX(2), duration: 0.55, ease: ENTER }, '+=0.9');
  hold(tl, 0.6);
  // Screen share opens in a large tile above the call.
  tl.addLabel('c2')
    .to(q('.hd-ring'), { x: ringX(0), duration: 0.55, ease: ENTER }, 'c2');
  clickAt(tl, q, '.hd-share', 'c2+=0.1');
  tl.to(q('.hd-screen'), { autoAlpha: 1, scale: 1, y: 0, duration: T.panel, ease: ENTER })
    .set(q('.hd-ken'), { autoAlpha: 1 }, '+=0.4');
  feed.rise(tl, '<', '.hd-note', bar);
  hold(tl, 1.6);
  // Leaving ends the call and the notes post in the channel.
  tl.addLabel('c3');
  clickAt(tl, q, '.hd-leave', 'c3');
  tl.to(q('.hd-screen'), { autoAlpha: 0, scale: 0.98, duration: T.exit, ease: EXIT })
    .to(q('.hd-bar'), { autoAlpha: 0, y: 16, duration: T.exit, ease: EXIT }, '<');
  feed.rise(tl, '+=0.2');
  arrive(tl, q('.hd-note'), '<');
  hold(tl, 2.4);
  return tl;
};

// ======================= Workflows =======================

function WorkflowMock() {
  return (
    <>
      <Win channel="incidents" topic="Production issues and on-call" actions={<span className="fm-icon-btn"><Icon n="headphones" /></span>}>
        <Feed>
          <Day />
          <Msg who="Priya" c="#8a3a66" l="P" text="Deploy finished, all checks green" />
          <Msg who="Ken" c="#b3264a" l="K" text="Checkout latency is back to normal" />
          <Msg who="Maya" c="#f0642f" l="M" text="Thanks. Closing that one out" />
          <Msg who="Ken" c="#b3264a" l="K" text="Handover notes are pinned" />
          <Msg who="Priya" c="#8a3a66" l="P" text="Reminder: on-call this week is Ken" />
          <Msg className="wf-trigger" who="Ken" c="#b3264a" l="K" text={<><span className="fm-kw">!incident</span> sev1 checkout is down</>} />
          <Bot className="wf-reply" text="SEV1 declared. Page the on-call now and open a huddle in this channel." />
        </Feed>
        <div className="fm-composer"><span className="wf-draft" /><i className="fm-caret" /></div>
      </Win>
      <div className="fm-scrim wf-scrim" />
      <div className="fm-modal wf-modal">
        <b className="fm-title">New workflow</b>
        <div className="fm-row wf-when"><label>Name</label><span className="fm-input wf-name" /></div>
        <div className="fm-row wf-when"><label>Trigger</label>
          <div className="fm-seg"><i className="fm-seg-fill wf-kwfill" /><span className="wf-kw">Keyword</span><span>Join</span><span>Schedule</span></div>
        </div>
        <div className="fm-row wf-word"><label>Keyword</label><span className="fm-input mono wf-key" /></div>
        <div className="fm-row top wf-say"><label>Reply</label><span className="fm-input area wf-text" /></div>
        <div className="fm-branches wf-if">
          <span className="fm-branch-add wf-add">Add a branch</span>
          <div className="fm-branch wf-branch">
            <div><b>If the message contains</b><span className="fm-input mono sm wf-cond" /></div>
            <div><b>Reply with</b><span className="fm-input area sm wf-alt" /></div>
          </div>
        </div>
        <div className="fm-modal-foot wf-if"><span className="fm-chip-btn">Cancel</span><span className="fm-chip-btn primary wf-save">Publish</span></div>
      </div>
      <Cursor />
    </>
  );
}

const workflowBuild: Build = (q) => {
  const tl = gsap.timeline();
  const feed = feedOf(q);
  park(tl, q, 0.8, 0.4)
    .set(q('.wf-trigger, .wf-reply'), { autoAlpha: 0 }, 0)
    .set(q('.wf-branch'), { autoAlpha: 0, y: 8 }, 0)
    .set(q('.wf-kwfill'), { xPercent: 100 }, 0);
  feed.start(tl, '.wf-trigger');
  // The builder opens over the channel; the trigger segment slides to Keyword.
  tl.addLabel('c0', 0)
    .fromTo(q('.wf-scrim'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4, ease: ENTER }, 0.6)
    .fromTo(q('.wf-modal'), { autoAlpha: 0, y: 16, scale: 0.98 }, { autoAlpha: 1, y: 0, scale: 1, duration: T.panel, ease: ENTER }, 0.7);
  typeInto(tl, q('.wf-name')[0], 'Incident triage', 1.4);
  clickAt(tl, q, '.wf-kw', '>');
  tl.to(q('.wf-kwfill'), { xPercent: 0, duration: 0.4, ease: ENTER }, '-=0.1');
  typeInto(tl, q('.wf-key')[0], '!incident', '>+0.2');
  hold(tl, 0.6);
  tl.addLabel('c1');
  typeInto(tl, q('.wf-text')[0], 'Incident logged. Post impact, start time and owner in this thread.', 'c1+=0.2', 2);
  hold(tl, 0.8);
  // A branch gives sev1 its own answer.
  tl.addLabel('c2');
  clickAt(tl, q, '.wf-add', 'c2');
  tl.to(q('.wf-add'), { autoAlpha: 0, duration: 0.2, ease: EXIT })
    .to(q('.wf-branch'), { autoAlpha: 1, y: 0, duration: T.enter, ease: ENTER }, '<');
  typeInto(tl, q('.wf-cond')[0], 'sev1', '>');
  typeInto(tl, q('.wf-alt')[0], 'SEV1 declared. Page the on-call now and open a huddle.', '>+0.2', 1.6);
  hold(tl, 0.6);
  tl.addLabel('s2');
  clickAt(tl, q, '.wf-save', '>');
  tl.to(q('.wf-modal'), { autoAlpha: 0, y: 8, scale: 0.98, duration: T.exit, ease: EXIT })
    .to(q('.wf-scrim'), { autoAlpha: 0, duration: T.exit, ease: EXIT }, '<');
  // Someone types the keyword; the bot answers a moment later.
  tl.addLabel('c3');
  clickAt(tl, q, '.fm-composer', 'c3', 0.2);
  typeInto(tl, q('.wf-draft')[0], '!incident sev1 checkout is down', '>');
  eraseText(tl, q('.wf-draft')[0], '!incident sev1 checkout is down', '+=0.35');
  feed.rise(tl, '<', '.wf-reply');
  arrive(tl, q('.wf-trigger'), '<');
  feed.rise(tl, '+=0.6');
  arrive(tl, q('.wf-reply'), '<');
  hold(tl, 2.4);
  return tl;
};

// ======================= Search =======================

function SearchMock() {
  return (
    <>
      <Win channel="launch" topic="Launch prep for v2">
        <Feed>
          <Day />
          <Msg who="Ken" c="#b3264a" l="K" text="When do we freeze copy?" />
          <Msg who="Maya" c="#f0642f" l="M" text="Launch copy is ready for review" />
          <Msg who="Ken" c="#b3264a" l="K" text="Pricing stays the same as v1" />
          <Msg className="sr-target" who="Priya" c="#8a3a66" l="P" text="We ship at 4 PM if QA passes"><i className="fm-hl sr-hl" /></Msg>
          <Msg who="Maya" c="#f0642f" l="M" text="Press kit is next" />
        </Feed>
        <div className="fm-composer"><span className="fm-placeholder">Message #launch</span></div>
      </Win>
      <div className="fm-scrim sr-scrim" />
      <div className="fm-keys sr-keys"><kbd className="sr-k1">Ctrl</kbd><kbd className="sr-k2">K</kbd></div>
      <div className="fm-palette sr-palette">
        <div className="fm-palette-input"><Icon n="search" /><span className="sr-q" /><i className="fm-caret" /></div>
        <p className="fm-palette-hint sr-hint">Type to search. End with a question mark to ask.</p>
        <div className="fm-palette-list sr-list">
          <small>Channels</small>
          <div className="fm-res"><span className="fm-res-ico">#</span><span><mark>launch</mark></span></div>
          <small>Pages</small>
          <div className="fm-res"><span className="fm-res-ico"><Icon n="file" size={14} /></span><span><mark>Launch</mark> plan</span></div>
          <small>Messages</small>
          <div className="fm-res"><span className="fm-res-ico"><Icon n="message" size={14} /></span><span><b>Maya</b> in #launch: <mark>Launch</mark> copy is ready for review</span></div>
        </div>
        <div className="fm-palette-list sr-answer">
          <div className="fm-res best"><span className="fm-res-ico blue"><Icon n="message" size={14} /></span><span><b>Best answer</b> from Priya in #launch<em>We ship at 4 PM if QA passes</em></span></div>
          <small>Messages</small>
          <div className="fm-res"><span className="fm-res-ico"><Icon n="message" size={14} /></span><span><b>Ken</b> in #launch: When do we freeze copy?</span></div>
        </div>
      </div>
      <Cursor />
    </>
  );
}

const searchBuild: Build = (q) => {
  const tl = gsap.timeline();
  const feed = feedOf(q);
  // All keyboard until the last step, so the pointer stays out of the way.
  park(tl, q, 0.85, 0.85)
    .set(q('.fm-cursor, .sr-scrim, .sr-palette, .sr-keys, .sr-list, .sr-answer, .sr-hl'), { autoAlpha: 0 }, 0);
  feed.start(tl);
  // Ctrl K: the keys press, the palette opens over the channel.
  tl.addLabel('c0', 0)
    .fromTo(q('.sr-keys'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: T.enter, ease: ENTER }, 0.3)
    .to(q('.sr-k1'), { y: 3, duration: T.feedback, ease: 'power1.out' }, '+=0.3')
    .to(q('.sr-k2'), { y: 3, duration: T.feedback, ease: 'power1.out' }, '+=0.12')
    .to(q('.sr-k1, .sr-k2'), { y: 0, duration: 0.2, ease: ENTER }, '+=0.2')
    .to(q('.sr-scrim'), { autoAlpha: 1, duration: 0.3, ease: ENTER }, '<')
    .fromTo(q('.sr-palette'), { autoAlpha: 0, y: -8, scale: 0.98 }, { autoAlpha: 1, y: 0, scale: 1, duration: T.enter, ease: ENTER }, '<');
  hold(tl, 1);
  // Results narrow as the word is typed.
  tl.addLabel('c1')
    .to(q('.sr-keys'), { autoAlpha: 0, y: 8, duration: 0.25, ease: EXIT }, 'c1');
  typeInto(tl, q('.sr-q')[0], 'launch', 'c1+=0.2', 0.6);
  tl.to(q('.sr-hint'), { autoAlpha: 0, duration: 0.2, ease: EXIT }, '<0.1');
  arrive(tl, q('.sr-list'), '<0.1');
  hold(tl, 1.2);
  // A question puts the best answer on top.
  tl.addLabel('c2')
    .to(q('.sr-list'), { autoAlpha: 0, duration: 0.25, ease: EXIT }, 'c2');
  typeInto(tl, q('.sr-q')[0], 'When do we ship?', 'c2+=0.2', 0.9);
  arrive(tl, q('.sr-answer'), '>+0.1');
  hold(tl, 1.2);
  // Choosing it opens the channel at that message, briefly marked.
  tl.addLabel('c3')
    .to(q('.fm-cursor'), { autoAlpha: 1, duration: 0.2, ease: ENTER }, 'c3');
  clickAt(tl, q, '.sr-answer .best', 'c3');
  tl.to(q('.sr-palette'), { autoAlpha: 0, y: -6, duration: T.exit, ease: EXIT })
    .to(q('.sr-scrim'), { autoAlpha: 0, duration: T.exit, ease: EXIT }, '<')
    .to(q('.sr-hl'), { autoAlpha: 1, duration: 0.3, ease: ENTER })
    .addLabel('s3', '+=1.4')
    .to(q('.sr-hl'), { autoAlpha: 0, duration: 1.2, ease: 'power1.in' }, 's3');
  hold(tl, 0.8);
  return tl;
};

// ======================= Page content =======================

// The film of each page: its timeline, its set and how tall it stands.
const FILMS: Record<FeatureRoute, { build: Build; Mock: () => ReactNode; height: { wide: number; compact: number } }> = {
  overview: { build: overviewBuild, Mock: OverviewMock, height: { wide: 520, compact: 440 } },
  huddles: { build: huddleBuild, Mock: HuddleMock, height: { wide: 520, compact: 460 } },
  workflows: { build: workflowBuild, Mock: WorkflowMock, height: { wide: 520, compact: 520 } },
  search: { build: searchBuild, Mock: SearchMock, height: { wide: 520, compact: 460 } },
};

const NEXT_LABEL: Record<FeatureRoute, string> = { overview: 'Overview', huddles: 'Huddles', workflows: 'Workflows', search: 'Search' };

// What each page's closing bot says.
const MASCOT_SAYS: Record<FeatureRoute, string> = {
  overview: 'Say hi in #general',
  huddles: 'Got five minutes?',
  workflows: 'I will take the busywork',
  search: 'Ask me with a question mark',
};
// Recordings of the real app that show the same feature.
const RECORDED: Partial<Record<FeatureRoute, ClipName[]>> = { overview: ['chat', 'list'], workflows: ['bot'], search: ['search'] };

// A feature page: its picture, the film of the feature in use, the film again one step at a time, and the facts. The
// steps are laid out per page: alternating rows (Overview, Workflows) or a two by two grid (Huddles, Search).
export function FeaturePage({ page, onGetStarted }: { page: FeatureRoute; onGetStarted: () => void }) {
  const def = FEATURE_PAGES[page];
  const { chapters, film: label } = def;
  const { Mock, build, height } = FILMS[page];
  const grid = page === 'huddles' || page === 'search';
  const [factsTitle, factsText] = FACTS_TITLE[page];
  useEffect(() => { scrollToHash(); }, [page]);
  return (
    <SiteFrame route={page} onGetStarted={onGetStarted}>
      <PageHero kicker={def.eyebrow} title={def.title} lede={def.lede} glyph={PAGE_GLYPHS[page]}>
        <div className="actions">
          <Cta onClick={onGetStarted}>Get started</Cta>
          <Cta kind="quiet" onClick={() => scrollToHash('#film', true)}>Watch how it works</Cta>
        </div>
      </PageHero>

      <Panel id="film"><div className="window"><Film key={page} label={label} chapters={chapters} build={build} height={height}><Mock /></Film></div></Panel>

      <Band>
        <div className="head"><h2 className="t2">{STEPS_TITLE[page]}</h2></div>
        <div className={grid ? 'moves is-grid' : 'moves'}>
          {def.details.map((d, k) => (
            <article key={d.title} style={{ '--day': k / (def.details.length - 1) } as CSSProperties}>
              <div className="moves-copy">
                <h3 className="t3">{d.title}</h3>
                <p>{d.text}</p>
              </div>
              <div className="moves-clip"><Clip key={`${page}-${d.chapter}`} build={build} chapter={d.chapter} count={chapters.length} height={d.height}><Mock /></Clip></div>
            </article>
          ))}
        </div>
      </Band>

      {RECORDED[page] && (
        <Band>
          <div className="head"><h2 className="t2">And in the app itself</h2></div>
          <Recording names={RECORDED[page]} />
        </Band>
      )}

      <Band className="is-sand">
        {def.facts ? <Ledger title={factsTitle} text={factsText} rows={def.facts} /> : (
          <div className="tryout">
            <div className="tryout-copy"><h2 className="t2">{factsTitle}</h2><p className="lede">{factsText}</p></div>
            {page === 'huddles' ? <Seats /> : page === 'workflows' ? <SetOff /> : <CtrlK />}
          </div>
        )}
      </Band>

      <Band><Guides path={pathOf(page)} /></Band>

      <Closing {...def.closing} say={MASCOT_SAYS[page]} next={{ to: def.next, label: NEXT_LABEL[def.next] }} onGetStarted={onGetStarted} />
    </SiteFrame>
  );
}
