import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { Film, Clip, Win, Msg, Bot, Cursor, Day, Feed, Typing, feedOf, typeInto, eraseText, type Build, type Chapter, type Q } from './Film.tsx';
import { ENTER, EXIT, T, arrive, pointAt, typing } from '../motion.ts';
import { Icon } from './Icon.tsx';
import { Cta } from './Cta.tsx';
import { PageHero, Panel, type Title } from './PageParts.tsx';
import { Recording, type ClipName } from './Recordings.tsx';
import { Ledger } from './Steps.tsx';
import { Band, Closing, PAGE_GLYPHS, SiteFrame, scrollToHash, type FeatureRoute } from './Site.tsx';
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

const OVERVIEW_CHAPTERS: Chapter[] = [
  { title: 'Post in a channel', text: 'Every team and project gets a channel. Messages land in order, with names and times, for everyone in it.' },
  { title: 'Branch into a thread', text: 'Reply to one message and the side conversation moves into a thread, so the channel stays readable.' },
  { title: 'Mention a teammate', text: 'Type @ and a name. That person gets notified, and the mention stands out in the message.' },
  { title: 'Get the recap', text: 'Press Recap and Relay Bot sums up what was said, so anyone catching up reads one message first.' },
];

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

const HUDDLE_CHAPTERS: Chapter[] = [
  { title: 'Start a huddle', text: 'Press the headphones in any channel header, or type /huddle. The call starts in that channel straight away.', brief: 'Press the headphones, or type /huddle.' },
  { title: 'Teammates join', text: 'Anyone in the channel can join, up to six at a time. A ring shows who is speaking.', brief: 'Up to six at a time. A ring shows who is speaking.' },
  { title: 'Share your screen', text: 'One click puts your screen in front of everyone, in a large tile with your name on it.', brief: 'One click puts your screen in front of everyone.' },
  { title: 'Notes land in the channel', text: 'When a huddle of 2 minutes or more ends, Relay Bot posts how long it ran, who joined, and any action items written in the chat.', brief: 'How long it ran, who joined, and any action items.' },
];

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

const WORKFLOW_CHAPTERS: Chapter[] = [
  { title: 'Pick a trigger', text: 'A workflow starts on a keyword like !incident, when someone joins a channel, or on a schedule such as weekdays at 9:30.', brief: 'A keyword, someone joining, or a set time.' },
  { title: 'Write the reply', text: 'Say what Relay Bot should post, in the channel where the workflow fired. Keyword replies open a thread people can answer.', brief: 'What Relay Bot posts when it fires.' },
  { title: 'Add a branch', text: 'Give one condition a different answer. If the message contains sev1, the bot escalates instead.', brief: 'A different answer when a word like sev1 appears.' },
  { title: 'Watch it run', text: 'Someone types the keyword and the bot posts the reply. Nobody has to find it and paste it in.', brief: 'Someone types the keyword and the bot answers.' },
];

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
        <h4>New workflow</h4>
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

const SEARCH_CHAPTERS: Chapter[] = [
  { title: 'Press Ctrl K', text: 'From anywhere in Relay, Ctrl K (⌘K on a Mac) opens search over everything you can see.' },
  { title: 'Type to filter', text: 'People, channels, pages and messages narrow down with every letter you type.' },
  { title: 'Ask a question', text: 'End your search with a question mark and Relay puts the message that best answers it on top.' },
  { title: 'Jump to the message', text: 'Pick a result and Relay opens the channel or thread right at that message.' },
];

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

// `height` sizes the step's clip to its story: from 400px wide up, and on narrower screens (see Clip).
interface Detail { chapter: number; height: [number, number]; title: string; text: string; points: string[] }
interface Fact { title: string; text: string }
interface PageDef {
  eyebrow: string;
  title: Title;
  lede: string;
  film: { label: string; chapters: Chapter[]; build: Build; Mock: () => ReactNode; height: { wide: number; compact: number } };
  details: Detail[];
  facts: Fact[];
  next: FeatureRoute;
}

const PAGE_DEFS: Record<FeatureRoute, PageDef> = {
  overview: {
    eyebrow: 'Overview',
    title: ['Every conversation,', 'in one calm place'],
    lede: 'Relay is team chat built around channels, with threads, huddles, canvases and a bot that posts recaps and reminders.',
    film: { label: 'A morning in #launch', chapters: OVERVIEW_CHAPTERS, build: overviewBuild, Mock: OverviewMock, height: { wide: 520, compact: 440 } },
    details: [
      { chapter: 0, height: [340, 340], title: 'One room per team, project or topic', text: 'Public channels anyone can find, private channels for the few who need them, and direct messages for everything in between.', points: ['Public and private channels', 'Direct messages, one to one or in a small group', 'Starred channels and custom sidebar sections'] },
      { chapter: 1, height: [360, 400], title: 'Side conversations stay on the side', text: 'Reply to any message to start a thread. The channel shows a reply count, and the full discussion opens in a panel beside it.', points: ['Reply counts on the parent message', 'Thread panel next to the channel', 'Pin and save any message'] },
      { chapter: 2, height: [340, 340], title: 'Reach the right person', text: 'An @mention notifies that teammate and shows up in their Activity view, so a question does not get buried.', points: ['@mentions and reactions in Activity', 'Per-channel notification levels', 'Do not disturb for 30 minutes up to a day'] },
      { chapter: 3, height: [340, 380], title: 'Catch up in one message', text: 'Recap sums up a channel in one message. The same bot answers questions, sends reminders and posts huddle notes.', points: ['Channel recaps and thread summaries', 'Daily recaps and file summaries', 'Answers from your own messages'] },
    ],
    facts: [
      { title: 'History you can search', text: 'Scroll back as far as you like. Messages stay unless an admin sets a retention period.' },
      { title: 'Huddles', text: 'Voice, camera and screen share from any channel.' },
      { title: 'Canvases', text: 'Keep the plan next to the conversation about it.' },
      { title: 'Tasks with an owner', text: 'Every task has a status, an assignee and a due date.' },
      { title: 'Workflows', text: 'The bot replies to a keyword, a join or the clock.' },
      { title: 'Reminders', text: 'Schedule a message, or type /remind.' },
      { title: 'Search that answers', text: 'Press Ctrl K and end with a question mark.' },
      { title: 'Private when it needs to be', text: 'Private channels, guests and user groups.' },
      { title: 'Admin controls', text: 'Custom roles, invites and moderation.' },
    ],
    next: 'huddles',
  },
  huddles: {
    eyebrow: 'Huddles',
    title: ['Talk it through', 'without leaving the channel'],
    lede: 'A huddle is a quick call that lives inside a channel. Start one in a click, turn on your camera or share your screen, and Relay Bot posts the notes when you hang up.',
    film: { label: 'A huddle in #design', chapters: HUDDLE_CHAPTERS, build: huddleBuild, Mock: HuddleMock, height: { wide: 520, compact: 460 } },
    details: [
      { chapter: 0, height: [340, 360], title: 'One click from any conversation', text: 'The headphones button sits in every channel header. Typing /huddle in the composer does the same. The sidebar marks the channel as live so others can find you.', points: ['Headphones button in the channel header', '/huddle from the message composer', 'Live indicator in the sidebar and the Huddles view'] },
      { chapter: 1, height: [340, 360], title: 'Up to six voices, peer to peer', text: 'Audio travels directly between browsers over WebRTC. Speaking rings and level meters show who is talking.', points: ['Up to 6 people in a huddle', 'Direct browser-to-browser audio', 'Mute and unmute in one click'] },
      { chapter: 2, height: [440, 480], title: 'Show the work instead of describing it', text: 'Share your screen and everyone in the huddle sees it in a large tile, with your name on it. Stop sharing any time without leaving.', points: ['Full screen, window or tab', 'Shown to everyone in the huddle', 'Stop sharing without hanging up'] },
      { chapter: 3, height: [440, 440], title: 'The notes post themselves', text: 'When a huddle of 2 minutes or more ends (or one with chat during the call), Relay Bot posts its length, who joined, and any message from the huddle that reads like an action item.', points: ['Duration and participants', 'Messages shared during the huddle', 'Action items picked from the chat'] },
    ],
    facts: [
      { title: 'Up to 6 people', text: 'Sized for a working session.' },
      { title: 'Peer to peer', text: 'WebRTC audio straight between browsers.' },
      { title: 'Screen share', text: 'One click, visible to everyone in the call.' },
      { title: 'Camera and mute', text: 'Turn your camera on, or mute in one click.' },
      { title: 'Chat alongside', text: 'The channel keeps working during the call.' },
      { title: 'Automatic notes', text: 'Posted after a huddle of 2 minutes or more.' },
    ],
    next: 'workflows',
  },
  workflows: {
    eyebrow: 'Workflows',
    title: ['Hand the busywork', 'to Relay Bot'],
    lede: 'Workflows let the bot welcome people, run standups, triage incidents and answer the questions that keep coming up.',
    film: { label: 'Building an incident workflow', chapters: WORKFLOW_CHAPTERS, build: workflowBuild, Mock: WorkflowMock, height: { wide: 520, compact: 520 } },
    details: [
      { chapter: 0, height: [320, 320], title: 'Three ways to start', text: 'Fire on a keyword in any channel or one channel, when someone joins a channel, or at a set time, with an option for weekdays only.', points: ['Keyword, like !standup or !it', 'Someone joins a channel', 'Schedule, such as weekdays at 9:30'] },
      { chapter: 1, height: [320, 340], title: 'Write the reply once', text: 'Write the message the bot should send. It answers in the channel where the trigger happened, so people can reply right there.', points: ['Posted by Relay Bot in the channel', 'Turn any workflow on or off', 'Edit or delete from the Workflow Builder'] },
      { chapter: 2, height: [420, 460], title: 'A different answer when it matters', text: 'Add a condition and a second reply. If the triggering message contains a word, like sev1 or password, the bot sends that reply instead.', points: ['One condition per workflow', 'Matches words in the message', 'Escalate, route or redirect'] },
      { chapter: 3, height: [340, 360], title: 'It runs for the whole team', text: 'Once published, the workflow runs for everyone. Nobody has to remember the template, the on-call rota or the reset link.', points: ['Runs for the whole workspace', 'Works in threads and channels', 'Pairs with /remind and scheduled messages'] },
    ],
    facts: [
      { title: 'Standup check-in', text: 'Keyword !standup asks the three standup questions.' },
      { title: 'Daily standup', text: 'Weekdays at 9:30 in #general.' },
      { title: 'Incident triage', text: '!incident, with a sev1 branch that escalates.' },
      { title: 'IT help desk', text: '!it, with a branch for password resets.' },
      { title: 'Celebrate wins', text: '!win gets a cheer from Relay Bot.' },
      { title: 'Reminders', text: '/remind me stretch in 10m, and scheduled messages.' },
    ],
    next: 'search',
  },
  search: {
    eyebrow: 'Search',
    title: ['Find anything', 'from one shortcut'],
    lede: 'Ctrl K searches every channel, person, page and message you can see. Ask a question and Relay puts the best answer on top.',
    film: { label: 'Searching #launch', chapters: SEARCH_CHAPTERS, build: searchBuild, Mock: SearchMock, height: { wide: 520, compact: 460 } },
    details: [
      { chapter: 0, height: [380, 340], title: 'Opens from anywhere', text: 'Ctrl K on Windows and Linux, ⌘K on a Mac, or the search bar at the top of the app. It opens over whatever you are doing and closes with Escape.', points: ['Ctrl K or ⌘K from anywhere', 'Search bar in the top bar', 'Escape to close'] },
      { chapter: 1, height: [380, 400], title: 'People, channels, docs and messages together', text: 'Results narrow with every letter: people and channels by name, then pages, files and the newest matching messages across the workspace.', points: ['People and channels by name', 'Pages, files and messages by their text', 'Newest messages first'] },
      { chapter: 2, height: [320, 360], title: 'Ask, and get the message that answers', text: 'End a search with a question mark. Relay compares your question with what people have said and puts the best answer at the top.', points: ['Works on any question ending in ?', 'Answers from your own conversations', 'Shows who said it and where'] },
      { chapter: 3, height: [320, 320], title: 'Straight to the message', text: 'Pick any result and Relay opens that channel or thread at the message, so you see it with the conversation around it.', points: ['Opens threads in place', 'Keeps the surrounding context', 'Save messages for later with the star'] },
    ],
    facts: [
      { title: 'Ctrl K / ⌘K', text: 'Opens from anywhere in the app.' },
      { title: 'People and channels', text: 'Jump to a DM or channel by name.' },
      { title: 'Every message', text: 'Search covers the whole history, not just what is on screen.' },
      { title: 'Best answer', text: 'Ask with a question mark.' },
      { title: 'Saved for later', text: 'Star a message to keep it in Later.' },
      { title: 'Pinned messages', text: 'Keep the important ones at hand.' },
    ],
    next: 'overview',
  },
};

const NEXT_LABEL: Record<FeatureRoute, string> = { overview: 'Overview', huddles: 'Huddles', workflows: 'Workflows', search: 'Search' };

// What each page's closing bot says.
const MASCOT_SAYS: Record<FeatureRoute, string> = {
  overview: 'Say hi in #general',
  huddles: 'Got five minutes?',
  workflows: 'I will take the busywork',
  search: 'Ask me with a question mark',
};
// Triggers for the workflow recipes, in the order of the workflow facts.
const RECIPE_CODES = ['!standup', 'Weekdays 9:30', '!incident', '!it', '!win', '/remind'];
// The keys that go with a search fact, in the order of the search facts.
const SEARCH_KEYS = ['Ctrl K', '', '', '?', '', ''];

// Recordings of the real app that show the same feature.
const RECORDED: Partial<Record<FeatureRoute, ClipName[]>> = { overview: ['chat', 'list'], workflows: ['bot'], search: ['search'] };

const STEPS_TITLE: Record<FeatureRoute, string> = { overview: 'How Relay works, step by step', huddles: 'From a click to the notes', workflows: 'Build one in four moves', search: 'From shortcut to answer' };
const FACTS_TITLE: Record<FeatureRoute, [string, string]> = {
  overview: ['Everything on from day one', 'Nothing to switch on first. This is what your organisation gets.'],
  huddles: ['Huddles at a glance', ''],
  workflows: ['Recipes teams start with', 'Each one is a trigger and a reply. Copy the trigger, change the words, publish.'],
  search: ['Search at a glance', ''],
};

// A feature page: its picture, the film of the feature in use, the film again one step at a time, and the facts. The
// steps are laid out per page: alternating rows (Overview, Workflows) or a two by two grid (Huddles, Search).
export function FeaturePage({ page, onGetStarted }: { page: FeatureRoute; onGetStarted: () => void }) {
  const def = PAGE_DEFS[page];
  const { Mock, build, chapters, height, label } = def.film;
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
                <ul className="points">{d.points.map((pt) => <li key={pt}>{pt}</li>)}</ul>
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

      <Band id={page === 'overview' ? 'pricing' : undefined} className="is-sand">
        <Ledger title={factsTitle} text={factsText} rows={def.facts.map((f, k) => ({ ...f, code: page === 'workflows' ? RECIPE_CODES[k] : page === 'search' ? SEARCH_KEYS[k] : '' }))} />
      </Band>

      <Closing title="Try it with your team" text="Every feature is on from day one. Or read about the next part of Relay." say={MASCOT_SAYS[page]} next={{ to: def.next, label: NEXT_LABEL[def.next] }} onGetStarted={onGetStarted} />
    </SiteFrame>
  );
}
