// The home page's product demos, built from Astryx parts with scripted sample data. Four type sizes only
// (display and heading come from the page, body is the default Text, small is type="supporting").
// The hero demo opens on a conversation already in place, loops one real workflow under it, and answers what
// the visitor types. Relay Bot's robot lives in it as the bot's avatar: it turns to focus while the bot is
// typing and smiles on a reply. The proof demos are complete from first paint and play one change, once,
// when they scroll into view. Reduced motion shows every end state at once. Everything moves with transform
// and opacity only.
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { gsap } from 'gsap';
import { Card } from '@astryxdesign/core/Card';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { StackItem } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Token } from '@astryxdesign/core/Token';
import { Divider } from '@astryxdesign/core/Divider';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Button } from '@astryxdesign/core/Button';
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { CHIPS, demoAnswer } from '../demoAnswers.ts';
import { LogoMark } from './Logo.tsx';
import { Icon, type IconName } from './Icon.tsx';
import { BotFace, Robot } from './Robot.tsx';

export function useReducedMotion() {
  const [reduce, setReduce] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduce(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduce;
}

// True once the element has been at least half on screen. Stays true: the proof demos play once.
function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen] as const;
}

function Person({ name }: { name: string }) {
  // The bot shows its own face; people show their initials.
  return name === 'Relay Bot' ? <BotFace size={26} /> : <Avatar name={name} size="sm" tooltip={false} />;
}

function Msg({ who, time, children, extra }: { who: string; time: string; children?: ReactNode; extra?: ReactNode }) {
  return (
    <HStack gap={2} vAlign="start">
      <Person name={who} />
      <VStack gap={0.5} className="home-msg">
        <HStack gap={2} vAlign="center"><Text weight="semibold">{who}</Text><Text type="supporting">{time}</Text></HStack>
        {children && <Text>{children}</Text>}
        {extra}
      </VStack>
    </HStack>
  );
}

function BotRow({ time, children, extra }: { time?: string; children: ReactNode; extra?: ReactNode }) {
  return (
    <Card variant="purple" padding={3}>
      <HStack gap={2} vAlign="start">
        <Person name="Relay Bot" />
        <VStack gap={0.5} className="home-msg">
          <HStack gap={2} vAlign="center"><Text weight="semibold">Relay Bot</Text>{time && <Text type="supporting">{time}</Text>}</HStack>
          <Text>{children}</Text>
          {extra}
        </VStack>
      </HStack>
    </Card>
  );
}

const Replies = ({ n }: { n: number }) => <Text type="supporting" color="accent" weight="semibold">{n === 1 ? '1 reply' : `${n} replies`} in thread</Text>;

function Dots({ who }: { who: string }) {
  return <span className="home-dots" role="img" aria-label={`${who} is typing`}><i /><i /><i /></span>;
}

// ---- Hero: a few minutes in #product-team ----

// The script, as steps after the opening conversation: typing the /remind, sending it, the bot thinking and
// answering, /summarize, the bot thinking and answering. [seconds from the start]
const BEATS = [1.6, 3.9, 4.5, 5.7, 8.4, 9, 10.4] as const;
const [TYPING, SENT, THINK_1, ACK, ASK, THINK_2, SUMMARY] = [1, 2, 3, 4, 5, 6, 7];
const LOOP = 18;
const COMMAND = '/remind me send the deck in 2h';

interface Typed { id: number; text: string; bot?: boolean }

// The channel's List tab, beside the chat where the window is wide enough to hold it.
const LIST: [string, string, 'yellow' | 'gray', string][] = [
  ['Pricing page', 'Priya', 'yellow', 'In progress'],
  ['Send the Q3 deck', 'Maya', 'gray', 'To do'],
  ['Launch post', 'Ken', 'gray', 'To do'],
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// Relay Bot's robot lives behind the window's top edge. It crawls along the frame, stops, waves, ducks down
// behind the window, looks at the cursor, and glances at each message as it lands. Its job: it is the bot
// teammate, so it turns to whatever the bot is about to answer. It holds still while `playing` is off (paused
// or off screen) and under reduced motion.
function useBotWalker(stage: RefObject<HTMLElement | null>, reduce: boolean, playing: boolean) {
  const lookAt = useRef<(x: number, y: number) => void>(() => {});
  const live = useRef(playing);
  const sync = useRef(() => {});
  useEffect(() => { live.current = playing; sync.current(); }, [playing]);
  const busyUntil = useRef(0);
  useLayoutEffect(() => {
    const root = stage.current;
    if (!root || reduce) return;
    const bot = root.querySelector<HTMLElement>('.site-bot')!;
    const head = root.querySelector<HTMLElement>('.site-bot .nx-bot-head')!;
    const face = root.querySelector<HTMLElement>('.site-bot .nx-face')!;
    const turn = gsap.quickTo(head, 'rotation', { duration: 0.5, ease: 'power3.out' });
    const fx = gsap.quickTo(face, 'x', { duration: 0.4, ease: 'power3.out' });
    const fy = gsap.quickTo(face, 'y', { duration: 0.4, ease: 'power3.out' });
    lookAt.current = (x, y) => {
      const h = head.getBoundingClientRect();
      const dx = x - (h.left + h.width / 2), dy = y - (h.top + h.height / 2);
      const flip = Number(gsap.getProperty(bot, 'scaleX')) < 0 ? -1 : 1;
      turn(clamp((dx / 25) * flip, -16, 16));
      fx(clamp((dx / 40) * flip, -6, 6));
      fy(clamp(dy / 40, -3, 5));
    };
    const onMove = (e: PointerEvent) => { if (live.current && performance.now() > busyUntil.current) lookAt.current(e.clientX, e.clientY); };
    window.addEventListener('pointermove', onMove);
    let tl: gsap.core.Timeline | null = null;
    let width = -1;
    const build = () => {
      if (root.clientWidth === width) return;
      width = root.clientWidth;
      tl?.kill();
      bot.classList.remove('is-waving');
      const span = Math.max(0, width - bot.offsetWidth - 24);
      const steps = 9, stride = span / steps;
      const wave = (on: boolean) => () => { bot.classList.toggle('is-waving', on); };
      const t = gsap.timeline({ repeat: -1, defaults: { ease: 'sine.inOut' } });
      t.set(bot, { x: 12, y: 0, rotation: 0, scaleX: 1 });
      const walk = (dir: 1 | -1) => {
        t.set(bot, { scaleX: dir });
        for (let i = 0; i < steps; i++) {
          t.to(bot, { x: `+=${dir * stride}`, duration: 0.8, ease: 'power1.inOut' })
            .to(bot, { y: -6, duration: 0.3, ease: 'power1.out' }, '<')
            .to(bot, { y: 0, duration: 0.45, ease: 'bounce.out' }, '>');
        }
      };
      walk(1);
      t.set(bot, { scaleX: 1 })
        .call(wave(true), [], '+=0.3')
        .to({}, { duration: 2.2 })
        .call(wave(false))
        .to(bot, { y: 30, rotation: -6, duration: 0.7, ease: 'back.out(1.4)' }, '+=0.2')
        .to({}, { duration: 1.6 })
        .to(bot, { y: 0, rotation: 0, duration: 0.6, ease: 'power2.inOut' });
      walk(-1);
      t.set(bot, { scaleX: 1 }).to({}, { duration: 1.2 });
      tl = t.paused(!live.current);
    };
    build();
    const idle = gsap.to(root.querySelector('.site-bot .nx-bot-inner'), { y: -3, duration: 1.6, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    sync.current = () => { tl?.paused(!live.current); idle.paused(!live.current); };
    sync.current();
    const ro = new ResizeObserver(() => build());
    ro.observe(root);
    return () => { ro.disconnect(); tl?.kill(); idle.kill(); bot.classList.remove('is-waving'); window.removeEventListener('pointermove', onMove); lookAt.current = () => {}; sync.current = () => {}; };
  }, [stage, reduce]);
  // Glance at the newest message and hold the look a moment before the cursor wins again.
  return (el: HTMLElement | null) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    busyUntil.current = performance.now() + 1400;
    lookAt.current(r.left + r.width / 3, r.top + r.height / 2);
  };
}

export function HeroDemo() {
  const reduce = useReducedMotion();
  const narrow = useMediaQuery('(max-width: 720px)');
  const roomy = useMediaQuery('(min-width: 1240px)');
  const [beat, setBeat] = useState(0);
  const [typed, setTyped] = useState(0);
  const [leaving, setLeaving] = useState(false); // the loop's messages fade before it starts over
  const [mine, setMine] = useState<Typed[]>([]);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const [taken, setTaken] = useState(false); // the visitor asked something: the script is over
  const [held, setHeld] = useState(false); // paused with the button
  const [focused, setFocused] = useState(false); // the visitor is in the input: do not type over them
  const [visible, setVisible] = useState(false);
  const id = useRef(0);
  const answer = useRef(0);
  const feed = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const height = useRef(0);
  const stage = useRef<HTMLDivElement>(null);
  const script = useRef<gsap.core.Timeline | null>(null);
  const running = visible && !held;
  const glance = useBotWalker(stage, reduce, running);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(stage.current!);
    return () => io.disconnect();
  }, []);
  useEffect(() => () => window.clearTimeout(answer.current), []);

  // One GSAP timeline, so pausing is one call and a hidden tab stops it for free.
  useEffect(() => {
    if (reduce || taken) return;
    const tl = gsap.timeline({ repeat: -1, paused: true, onRepeat: () => { setLeaving(false); setBeat(0); setTyped(0); } });
    BEATS.forEach((at, k) => tl.call(() => setBeat(k + 1), [], at));
    const chars = { n: 0 };
    tl.to(chars, { n: COMMAND.length, duration: 1.9, ease: 'none', onUpdate: () => setTyped(Math.round(chars.n)) }, BEATS[0]);
    tl.call(() => setLeaving(true), [], LOOP - 0.35).to({}, { duration: 0.35 });
    script.current = tl;
    return () => { tl.kill(); script.current = null; };
  }, [reduce, taken]);
  const play = running && !focused;
  useEffect(() => { script.current?.paused(!play); }, [play, reduce, taken]);

  const send = (text?: string) => {
    const q = (text ?? draft).trim();
    if (!q || thinking) return;
    setTaken(true);
    setDraft('');
    setMine((l) => [...l, { id: id.current++, text: q }]);
    setThinking(true);
    answer.current = window.setTimeout(() => {
      setMine((l) => [...l, { id: id.current++, text: demoAnswer(q), bot: true }]);
      setThinking(false);
    }, 900);
  };

  const at = reduce || taken ? SUMMARY : beat;
  const typing = at === TYPING && !focused && !draft;
  const botBusy = thinking || at === THINK_1 || at === THINK_2;
  const last = mine[mine.length - 1];

  // The conversation sits against the composer. When a line lands, everything above it slides up by its height.
  useLayoutEffect(() => {
    const f = feed.current!, l = list.current!;
    const by = l.offsetHeight - height.current;
    const first = height.current === 0;
    height.current = l.offsetHeight;
    f.scrollTop = f.scrollHeight;
    if (!first && by && !reduce) gsap.fromTo(l, { y: by }, { y: 0, duration: 0.45, ease: 'power3.out', overwrite: true });
  }, [at, mine.length, thinking, reduce]);
  useEffect(() => {
    if (reduce || at === 0) return;
    glance(list.current?.lastElementChild as HTMLElement | null);
  }, [at, mine.length, reduce]); // eslint-disable-line react-hooks/exhaustive-deps

  const fresh = `home-fresh${leaving && !taken ? ' is-leaving' : ''}`;
  return (
    <div ref={stage} className={`site-stage${running ? '' : ' is-held'}`}>
    <div className="site-bot" aria-hidden><Robot mood={botBusy ? 'focus' : 'happy'} /></div>
    <Card padding={0} elevation="high" className="home-window" role="group" aria-label="Relay demo with sample data: the #product-team channel">
      <HStack gap={2} vAlign="center" justify="between" paddingInline={3} paddingBlock={2} className="home-chrome">
        <HStack gap={2} vAlign="center"><LogoMark size={16} /><Text weight="semibold">Relay HQ</Text></HStack>
        <HStack gap={2} vAlign="center">
          <Text type="supporting"># product-team</Text>
          {!reduce && <Button label={held ? 'Play demo' : 'Pause demo'} size="sm" variant="ghost" onClick={() => setHeld(!held)}>{held ? 'Play' : 'Pause'}</Button>}
        </HStack>
      </HStack>
      <Divider />
      <HStack gap={0} vAlign="stretch" className="home-body">
        {!narrow && (
          <VStack gap={1} padding={3} width={200} className="home-side">
            <Text type="supporting">Channels</Text>
            <Text color="secondary"># general</Text>
            <Text weight="semibold"># product-team</Text>
            <Text color="secondary"># design-crit</Text>
            <Text type="supporting">Direct messages</Text>
            <HStack gap={2} vAlign="center"><BotFace size={22} /><Text color="secondary">Relay Bot</Text></HStack>
            <HStack gap={2} vAlign="center"><Avatar name="Maya Chen" size="xsm" tooltip={false} /><Text color="secondary">Maya, Ken, Priya</Text></HStack>
          </VStack>
        )}
        <StackItem size="fill" className="home-main">
          <VStack gap={0} height="100%">
            <div ref={feed} className="home-feed" tabIndex={0} role="group" aria-label="Messages in #product-team">
              <VStack ref={list} gap={3} className="home-feed-list">
                {!narrow && <div className="home-day"><Text type="supporting">Monday</Text></div>}
                {!narrow && <Msg who="Priya Nair" time="8:58 AM">Morning. The launch plan is on the Canvas tab.</Msg>}
                <Msg who="Ken Ito" time="9:02 AM">Who is sending the Q3 deck to the client?</Msg>
                <Msg who="Maya Chen" time="9:04 AM" extra={<Replies n={1} />}>I am. Before Friday.</Msg>
                <Msg who="Priya Nair" time="9:06 AM">Pricing page copy is ready for review.</Msg>
                {at >= SENT && <div className={fresh}><Msg who="Maya Chen" time="9:08 AM"><code className="home-code">{COMMAND}</code></Msg></div>}
                {at === THINK_1 && <Dots who="Relay Bot" />}
                {at >= ACK && <div className={fresh}><BotRow time="9:08 AM">Got it. I’ll remind you to “send the deck” in 2h.</BotRow></div>}
                {at >= ASK && <div className={fresh}><Msg who="Ken Ito" time="9:10 AM"><code className="home-code">/summarize</code></Msg></div>}
                {at === THINK_2 && <Dots who="Relay Bot" />}
                {at >= SUMMARY && <div className={fresh}><BotRow time="9:10 AM">Summary: Maya sends the Q3 deck before Friday. The pricing page copy is ready for review.</BotRow></div>}
                {mine.map((m) => <div key={m.id} className="home-fresh">{m.bot ? <BotRow time="now">{m.text}</BotRow> : <Msg who="You" time="now">{m.text}</Msg>}</div>)}
                {thinking && <Dots who="Relay Bot" />}
              </VStack>
            </div>
            {/* The scripted loop stays silent for screen readers; only an answer to the visitor is announced. */}
            <VisuallyHidden as="div" role="status">{last?.bot ? <span key={last.id}>Relay Bot: {last.text}</span> : null}</VisuallyHidden>
            <HStack gap={2} paddingInline={3} paddingBlock={2} className="home-chips" role="group" aria-label="Sample questions">
              {CHIPS.map((q) => <Button key={q} label={q} size="sm" variant="secondary" onClick={() => send(q)} />)}
            </HStack>
            <HStack gap={2} vAlign="center" padding={3} className="home-compose">
              <StackItem size="fill" className="home-field" onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
                <TextInput label="Ask Relay Bot, with sample answers" isLabelHidden size="lg" autoComplete="off" enterKeyHint="send" placeholder={typing ? '' : 'Ask Relay Bot something'}
                  value={draft} onChange={(v) => setDraft(v)} onEnter={() => send()} />
                {typing && <span className="home-ghost" aria-hidden>{COMMAND.slice(0, typed)}<span className="home-caret" /></span>}
              </StackItem>
              <Button label="Send" size="lg" variant="primary" isIconOnly icon={<Icon n="send" size={16} />} onClick={() => send()} />
            </HStack>
          </VStack>
        </StackItem>
        {roomy && (
          <VStack gap={2} padding={3} width={232} className="home-side home-list">
            <Text type="supporting">List</Text>
            {LIST.map(([task, who, color, status]) => (
              <Card key={task} padding={3}>
                <VStack gap={1} hAlign="start">
                  <Text weight="semibold">{task}</Text>
                  <HStack gap={2} vAlign="center"><Token size="sm" color={color} label={status} /><Text type="supporting">{who}</Text></HStack>
                </VStack>
              </Card>
            ))}
          </VStack>
        )}
      </HStack>
    </Card>
    </div>
  );
}

// ---- Proof: six moments of the day, each showing the one change that tells it ----

// Set by a section that decides itself when a demo plays (Day.tsx): true plays it, false rests it. Null leaves it to
// the demo, which plays when it scrolls into view.
export const DemoPlay = createContext<boolean | null>(null);

// `on` is false while the demo rests in its opening state and true once its change should play. The card is a
// picture to assistive tech (the label tells the story) and inert, so its sample buttons cannot take focus.
function Shell({ children, label }: { children: (on: boolean) => ReactNode; label: string }) {
  const reduce = useReducedMotion();
  const narrow = useMediaQuery('(max-width: 720px)');
  const [ref, seen] = useInView<HTMLDivElement>();
  const [play, setPlay] = useState(true);
  const told = useContext(DemoPlay);
  const again = useRef(0);
  useEffect(() => () => window.clearTimeout(again.current), []);
  const replay = () => { setPlay(false); window.clearTimeout(again.current); again.current = window.setTimeout(() => setPlay(true), 450); };
  return (
    <div ref={ref}>
      <VStack gap={2} hAlign="end">
        <div className="home-shell" role="img" aria-label={label}>
          <Card padding={narrow ? 4 : 5} elevation="low" inert width="100%">
            <VStack gap={4}>{children(reduce || (told ?? (seen && play)))}</VStack>
          </Card>
        </div>
        {!reduce && told === null && <Button label="Replay" size="sm" variant="ghost" onClick={replay} />}
      </VStack>
    </div>
  );
}

// Two states of one spot in the same grid cell, so the change never moves what is around it. `at` is the beat
// (in 0.3s units) it waits.
function Swap({ on, at, from, to, end = false }: { on: boolean; at: number; from: ReactNode; to: ReactNode; end?: boolean }) {
  return <div className={`home-swap${on ? ' is-on' : ''}${end ? ' is-end' : ''}`} style={{ '--at': at } as CSSProperties}><div>{from}</div><div>{to}</div></div>;
}

// The standup runs as one thread, so the channel stays short. The last reply lands.
export function ThreadDemo() {
  return (
    <Shell label="A standup thread: Relay Bot posts the question and Ken, Maya and Priya reply under it">
      {(on) => (
        <>
          <BotRow time="9:00 AM" extra={<Swap on={on} at={6} from={<Replies n={2} />} to={<Replies n={3} />} />}>Standup time. Yesterday, today, blockers.</BotRow>
          <VStack gap={3} className="home-thread">
            <Msg who="Ken Ito" time="9:04 AM">Yesterday: export fix. Today: release notes. Blockers: none.</Msg>
            <Msg who="Maya Chen" time="9:05 AM">Yesterday: launch plan. Today: press kit. Blockers: none.</Msg>
            <Msg who="Priya Nair" time="9:07 AM" extra={<Swap on={on} at={6} from={<Dots who="Priya" />} to={<Text>Today: pricing page. Blockers: none.</Text>} />} />
          </VStack>
        </>
      )}
    </Shell>
  );
}

// You set a reminder for a channel and Relay Bot confirms it. Two hours later it posts there. The bot's words
// follow the app's own replies.
export function ReminderDemo() {
  return (
    <Shell label="At 11:00 AM Maya types /remind #launch ship notes in 2h. Relay Bot confirms it, and posts it in #launch at 1:00 PM">
      {(on) => (
        <>
          <Msg who="Maya Chen" time="11:00 AM"><code className="home-code">/remind #launch ship notes in 2h</code></Msg>
          <BotRow time="11:00 AM">Done. I’ll post “ship notes” in #launch at 1:00 PM.</BotRow>
          <Swap on={on} at={4}
            from={<HStack gap={2} vAlign="center" className="home-wait"><Icon n="clock" size={16} /><Text type="supporting">Waiting until 1:00 PM</Text></HStack>}
            to={<BotRow time="1:00 PM in #launch">ship notes</BotRow>} />
        </>
      )}
    </Shell>
  );
}

const done = <Token size="sm" color="green" label="Done" />;
const doing = <Token size="sm" color="yellow" label="In progress" />;
const ROWS: [string, string, (on: boolean) => ReactNode][] = [
  ['Final design review', 'Maya', () => done],
  ['Launch post', 'Ken', (on) => <Swap on={on} at={4} from={doing} to={done} end />],
  ['Pricing page', 'Priya', () => doing],
];

// Decisions written on the page, next to a table that everyone sees change.
export function PageDemo() {
  return (
    <Shell label="A page with a launch plan, a decision and a table of owners. Ken’s launch post changes from In progress to Done">
      {(on) => (
        <>
          <HStack gap={2} vAlign="center"><Icon n="file" size={16} /><Text weight="semibold">Launch plan</Text></HStack>
          <Text>Decision: we keep the two-step invite.</Text>
          <VStack gap={0}>
            {ROWS.map(([task, who, status]) => (
              <VStack key={task} gap={0}>
                <Divider />
                <HStack gap={2} vAlign="center" justify="between" paddingBlock={3}>
                  <Text>{task}</Text>
                  <HStack gap={2} vAlign="center" className="home-tag"><Text type="supporting">{who}</Text>{status(on)}</HStack>
                </HStack>
              </VStack>
            ))}
          </VStack>
        </>
      )}
    </Shell>
  );
}

const COLUMNS = ['To do', 'In progress', 'Done'];
// Task, owner, column, row. Press kit starts in To do and moves one column over.
const CARDS: [string, string, number, number][] = [
  ['Pricing page', 'Priya', 1, 2],
  ['Press kit', 'Maya', 1, 3],
  ['Release notes', 'Ken', 2, 2],
  ['Export fix', 'Ken', 3, 2],
  ['Design review', 'Priya', 3, 3],
];

// A channel's task board: every card has an owner, and one moves across.
export function BoardDemo() {
  return (
    <Shell label="A task board with three columns, every card showing its owner. Maya’s press kit moves from To do to In progress">
      {(on) => (
        <div className="home-board">
          {COLUMNS.map((c, k) => <div key={c} style={{ gridColumn: k + 1, gridRow: 1 }}><Text type="supporting" weight="semibold">{c}</Text></div>)}
          {CARDS.map(([task, who, col, row]) => (
            <div key={task} className={task === 'Press kit' ? `home-mover${on ? ' is-on' : ''}` : undefined} style={{ gridColumn: col, gridRow: row }}>
              <Card padding={3} variant="muted" height="100%" className="home-task">
                <VStack gap={1}><Text>{task}</Text><HStack gap={1} vAlign="center"><Avatar name={who} size="xsm" tooltip={false} /><Text type="supporting">{who}</Text></HStack></VStack>
              </Card>
            </div>
          ))}
        </div>
      )}
    </Shell>
  );
}

// ---- Pipelines: work handed from one team to the next ----

const LINE = ['Design', 'Development', 'QA'];

// The pipeline as a line of teams. Design is filled from the start; Development fills when it accepts.
function Line({ on }: { on: boolean }) {
  return (
    <HStack gap={1} vAlign="center" className="home-line">
      {LINE.map((s, k) => (
        <StackItem key={s} size="fill">
          <VStack gap={1}>
            <span data-k={k} className={`home-line-seg${k === 0 || (on && k === 1) ? ' is-on' : ''}`} style={{ '--at': k ? 5 : 0 } as CSSProperties} />
            <Text type="supporting">{k + 1}. {s}</Text>
          </VStack>
        </StackItem>
      ))}
    </HStack>
  );
}

// Design ticked its checklist and handed the item off; Development sees it under Your turn and accepts it.
export function PipelineDemo() {
  return (
    <Shell label="A pipeline: Design hands the pricing page to Development, and Ken accepts it from Your turn">
      {(on) => (
        <>
          <Line on={on} />
          <Card padding={3} variant="muted">
            <VStack gap={1}>
              <HStack gap={2} vAlign="center" justify="between"><Text weight="semibold">Pricing page</Text><span className="home-tag"><Token size="sm" color="green" label="2 of 2 checks" /></span></HStack>
              <Text type="supporting">Design · Priya</Text>
            </VStack>
          </Card>
          <Msg who="Priya Nair" time="3:30 PM">Handed it to Development: “Copy is final.”</Msg>
          <Card padding={3}>
            <VStack gap={2}>
              <HStack gap={2} vAlign="center" justify="between">
                <Text weight="semibold">Your turn</Text>
                <Swap on={on} at={5} end from={<Token size="sm" color="blue" label="To accept" />} to={<Token size="sm" color="green" label="Accepted" />} />
              </HStack>
              <Text type="supporting">Pricing page · from Design</Text>
              <Swap on={on} at={5}
                from={<HStack gap={2}><Button label="Accept" size="sm" variant="primary" className={on ? 'home-press' : undefined} /><Button label="Send back" size="sm" variant="secondary" /></HStack>}
                to={<Text>Ken accepted it. Development has it now.</Text>} />
            </VStack>
          </Card>
        </>
      )}
    </Shell>
  );
}

// ---- My tasks: everything assigned to you, wherever it lives ----

// Title, where it lives, its icon, and how the slip lies before it is gathered in: x, y (px) and tilt (deg).
type Slip = [string, string, IconName, [number, number, number]];
const MY_TASKS: [string, Slip[]][] = [
  ['Overdue', [['Update the changelog', '#product-team list', 'message', [-10, 3, -2]]]],
  ['Today', [['Pricing page', 'Website launch pipeline · Development', 'send', [10, -3, 1.6]], ['Pick the launch date', 'Decision', 'check', [-8, 4, -1.4]]]],
  ['Next 7 days', [['QA pass', 'Launch tracker database', 'database', [10, -4, 2]]]],
];

// Slips from four places straighten into one list.
export function MyTasksDemo() {
  let beat = 2;
  return (
    <Shell label="My tasks: work from channels, pipelines, decisions and databases in one list, grouped by when it is due">
      {(on) => (
        <>
          {MY_TASKS.map(([group, rows]) => (
            <VStack key={group} gap={2}>
              <Text type="supporting" weight="semibold">{group}</Text>
              {rows.map(([title, where, icon, [x, y, r]]) => (
                <div key={title} className={`home-slip${on ? ' is-on' : ''}`} style={{ '--at': beat++, '--x': `${x}px`, '--y': `${y}px`, '--r': `${r}deg` } as CSSProperties}>
                  <Card padding={3} variant="muted">
                    <HStack gap={3} vAlign="center" justify="between">
                      <HStack gap={3} vAlign="center"><Icon n={icon} size={16} /><VStack gap={0}><Text>{title}</Text><Text type="supporting">{where}</Text></VStack></HStack>
                      {group === 'Overdue' && <span className="home-tag"><Token size="sm" color="red" label="Overdue" /></span>}
                    </HStack>
                  </Card>
                </div>
              ))}
            </VStack>
          ))}
        </>
      )}
    </Shell>
  );
}
