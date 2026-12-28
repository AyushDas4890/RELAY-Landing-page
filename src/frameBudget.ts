// Whether this computer keeps up. Every canvas on the site reports its frames here; when they come too slowly for a
// while, the quality level drops for all of them at once, and it does not climb back, so nothing flickers between two
// looks. It also knows when the page is being scrolled, so that heavy one-off work (compiling shaders, building a
// scene) can wait for a pause.

/** Share of the full pixel count per side, by level. */
const SCALES = [1, 0.8, 0.62, 0.5] as const;
const WINDOW = 20; // frames looked at before deciding
const SLOW_MS = 21; // under about 48 frames a second

/** Decides from frame times alone: feed it milliseconds, it answers true when it is time to drop a level. */
export function createJudge() {
  let times: number[] = [];
  return (ms: number): boolean => {
    // A gap that long is a tab switch or a page change, not a slow frame.
    if (ms > 400) { times = []; return false; }
    times.push(ms);
    if (times.length < WINDOW) return false;
    const middle = [...times].sort((a, b) => a - b)[WINDOW / 2];
    times = [];
    return middle > SLOW_MS;
  };
}

let level = 0, lastStamp = 0;
let judge = createJudge();
const listeners = new Set<() => void>();

/** Call with the requestAnimationFrame time from every drawing loop. Several calls in one frame count once. */
export function reportFrame(stamp: number) {
  if (stamp === lastStamp) return;
  const ms = stamp - lastStamp, first = lastStamp === 0;
  lastStamp = stamp;
  if (first || level === SCALES.length - 1 || !judge(ms)) return;
  level++;
  judge = createJudge();
  for (const tell of [...listeners]) tell();
}

/** 0 is full quality, 3 is the lightest. */
export const qualityLevel = () => level;
/** Multiply a canvas's pixel ratio by this. */
export const qualityScale = () => SCALES[level];
/** Called when the level drops; returns the unsubscribe. */
export function onQuality(tell: () => void): () => void { listeners.add(tell); return () => { listeners.delete(tell); }; }

const QUIET_MS = 140;
let scrolledAt = -Infinity;
if (typeof window !== 'undefined') window.addEventListener('scroll', () => { scrolledAt = performance.now(); }, { capture: true, passive: true });
export const isScrolling = () => performance.now() - scrolledAt < QUIET_MS;

/** Resolves at the next pause in scrolling, or after `patience` ms if there is none. */
export const whenSettled = (patience = 1500): Promise<void> => new Promise((done) => {
  const since = performance.now();
  const look = () => { if (!isScrolling() || performance.now() - since > patience) done(); else window.setTimeout(look, 60); };
  look();
});
