// The scenes the soft pixels play. Each is a small simulation on springs that fills a cell buffer every frame.
import { CellBuffer, DAY, NIGHT, mixPalettes } from './engine.ts';
import { LOGO_RECTS, LOGO_SIZE, assign, bitmapOf, cellsOf, sizeOf, wordBitmap, type GlyphName, type Rect } from './glyphs.ts';
import type { MakeScene, Scene, Stage } from './MeltCanvas.tsx';

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// A value on a spring. `k` is stiffness, `c` damping; both per second.
class Spring {
  x: number;
  to: number;
  v = 0;
  constructor(x: number) { this.x = this.to = x; }
  step(dt: number, k: number, c: number) {
    // Two half steps keep stiff springs steady at 30 frames a second.
    for (let i = 0; i < 2; i++) { this.v += ((this.to - this.x) * k - this.v * c) * dt / 2; this.x += this.v * dt / 2; }
    return Math.abs(this.v) > 0.5 || Math.abs(this.to - this.x) > 0.1;
  }
  jump(x: number) { this.x = this.to = x; this.v = 0; }
}

// ---------- One crowd of pixels, every picture ----------

export type Picture = GlyphName | 'logo';
export interface GlyphControl { show(p: Picture): void; onNext?: () => void }

interface Shape { rects: Rect[]; w: number; h: number; loose: Rect }
function shapeOf(p: Picture): Shape {
  if (p === 'logo') return { rects: LOGO_RECTS.slice(1), ...LOGO_SIZE, loose: LOGO_RECTS[0] };
  const bitmap = bitmapOf(p), size = sizeOf(bitmap);
  const rects = cellsOf(bitmap);
  // Every picture keeps the logo's loose pixel, held by a corner of its first cell.
  const top = rects[0];
  return { rects, ...size, loose: { x: top.x - 1, y: top.y - 1, w: 1, h: 1 } };
}

const CROWD = 46;
class Walker {
  x = new Spring(0); y = new Spring(0); w = new Spring(0); h = new Spring(0); weight = new Spring(1);
  wait = 0; next: [number, number, number, number, number] | null = null;
}

// The hero picture. The crowd reshapes into whatever is asked for, the loose pixel leads the way, and a pointer over
// the stage takes the loose pixel along: that is the baton.
export function glyphScene(control: GlyphControl, start: Picture, opts: { fill?: number; max?: number; spin?: number } = {}): MakeScene {
  let picture = start;
  let apply: (animate: boolean) => void = () => {};
  control.show = (p) => { picture = p; apply(true); };
  return (stage: Stage): Scene => {
    const cells = new CellBuffer(64);
    const crowd = Array.from({ length: CROWD }, () => new Walker());
    const baton = new Walker();
    let top = 0, bottom = 1, hover: { x: number; y: number } | null = null, unit = 1, kick = 0;
    // The slab's turn, in radians: it leans toward the pointer, and swings round when the picture changes.
    const turnX = new Spring(0.5), turnY = new Spring(stage.still ? -0.42 : opts.spin ?? -1.3);
    let side = 1;
    const layout = (animate: boolean) => {
      const s = shapeOf(picture);
      const room = Math.min(stage.w, stage.h, opts.max ?? Infinity) * (opts.fill ?? 0.74);
      const scale = room / Math.max(s.w, s.h);
      unit = scale * (picture === 'logo' ? 56 : 1);
      const ox = (stage.w - s.w * scale) / 2, oy = (stage.h - s.h * scale) / 2;
      top = oy; bottom = oy + s.h * scale;
      const place = (r: Rect): [number, number, number, number] => [ox + (r.x + r.w / 2) * scale, oy + (r.y + r.h / 2) * scale, r.w * scale / 2, r.h * scale / 2];
      const rects = s.rects.map((r) => { const [x, y, w, h] = place(r); return { x: x - w, y: y - h, w: w * 2, h: h * 2 }; });
      const jobs = assign(crowd.map((c) => ({ x: c.x.x, y: c.y.x })), rects);
      crowd.forEach((c, i) => {
        const { rect, weight } = jobs[i];
        const goal: Walker['next'] = [rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w / 2, rect.h / 2, weight];
        if (animate && !stage.still) {
          // The change runs down the picture from the baton's corner.
          c.wait = 0.05 + (Math.hypot(goal[0] - ox, goal[1] - oy) / Math.max(1, room)) * 0.32 + (i % 5) * 0.018;
          c.next = goal;
        } else { c.next = null; [c.x, c.y, c.w, c.h, c.weight].forEach((sp, k) => sp.jump(goal[k])); }
      });
      const [bx, by, bw, bh] = place(s.loose);
      const all = [bx, by, bw, bh];
      [baton.x, baton.y, baton.w, baton.h].forEach((sp, k) => { if (animate && !stage.still) sp.to = all[k]; else sp.jump(all[k]); });
      baton.next = [bx, by, bw, bh, 1];
      if (animate) { baton.x.v += (baton.x.x < stage.w / 2 ? 1 : -1) * unit * 9; baton.y.v -= unit * 7; kick = 1; side = -side; turnY.v += side * 7.5; turnX.v += 2.4; }
      stage.wake();
    };
    apply = layout;
    layout(false);
    if (!stage.still) {
      // First sight: the crowd starts scattered and pulls together.
      crowd.forEach((c, i) => {
        const goal = [c.x.x, c.y.x, c.w.x, c.h.x, c.weight.x] as NonNullable<Walker['next']>;
        const a = i * 2.4, r = Math.max(stage.w, stage.h) * (0.3 + (i % 7) * 0.05);
        c.x.jump(stage.w / 2 + Math.cos(a) * r); c.y.jump(stage.h / 2 + Math.sin(a) * r);
        c.w.jump(unit * 0.2); c.h.jump(unit * 0.2); c.weight.jump(1);
        c.next = goal; c.wait = 0.1 + (i % 11) * 0.035;
      });
    }
    return {
      resize: () => layout(false),
      move(x, y) { hover = { x, y }; },
      leave() { hover = null; },
      press() { control.onNext?.(); },
      frame(now, dt) {
        cells.clear();
        const span = Math.max(1, bottom - top);
        const tone = (y: number) => clamp((y - top) / span);
        kick *= Math.exp(-dt * 3);
        let busy = !!hover || kick > 0.02;
        const reach = unit * 2.1;
        for (const c of crowd) {
          if (c.next) {
            busy = true;
            if ((c.wait -= dt) <= 0) {
              [c.x.to, c.y.to, c.w.to, c.h.to, c.weight.to] = c.next;
              c.next = null;
            }
          }
          if (!stage.still) {
            busy = +c.x.step(dt, 95, 13.5) + +c.y.step(dt, 95, 13.5) > 0 || busy;
            c.w.step(dt, 170, 20); c.h.step(dt, 170, 20); c.weight.step(dt, 120, 22);
          }
          // Cells lean away from the pointer and dip a little in the middle of a change.
          let px = 0, py = 0;
          if (hover) {
            const dx = c.x.x - hover.x, dy = c.y.x - hover.y, d = Math.hypot(dx, dy) || 1;
            const push = Math.max(0, 1 - d / reach) ** 2 * unit * 0.5;
            px = (dx / d) * push; py = (dy / d) * push;
          }
          const breathe = stage.still ? 0 : Math.sin(now * 1.1 + c.x.to * 0.018 + c.y.to * 0.03) * unit * 0.006;
          const y = c.y.x + py;
          // In relief, cells rise in a slow wave, stand up around the pointer and jump out mid change.
          let lift = 0;
          if (stage.melt.pose) {
            lift = stage.still ? 0 : (Math.sin(now * 1.25 - (c.x.x + y) / unit * 0.62) * 0.5 + 0.5) ** 3 * 0.55 + kick * 0.5;
            if (hover) lift += Math.max(0, 1 - Math.hypot(c.x.x - hover.x, c.y.x - hover.y) / (reach * 1.3)) * 0.9;
          }
          cells.push(c.x.x + px, y, c.w.x + breathe, c.h.x + breathe, tone(y - c.h.x), tone(y + c.h.x), clamp(lift, 0, 1), clamp(c.weight.x, 0, 1));
        }
        const home = baton.next!;
        const bob = stage.still ? 0 : (Math.sin(now * 1.7) * 0.5 + 0.5) * unit * 0.16;
        if (!stage.still) {
          baton.x.to = hover ? hover.x : home[0] - bob * 0.7;
          baton.y.to = hover ? hover.y : home[1] - bob;
          baton.x.step(dt, hover ? 260 : 60, hover ? 24 : 9); baton.y.step(dt, hover ? 260 : 60, hover ? 24 : 9);
          baton.w.to = home[2]; baton.h.to = home[3];
          baton.w.step(dt, 170, 20); baton.h.step(dt, 170, 20);
        }
        cells.push(baton.x.x, baton.y.x, baton.w.x, baton.h.x, tone(baton.y.x - baton.h.x), tone(baton.y.x + baton.h.x), stage.melt.pose ? (hover ? 1 : 0.4 + bob / unit) : 0);
        stage.melt.soft = Math.max(1.4, unit * 0.088);
        if (stage.melt.pose) {
          // At rest it stands a little turned and drifts; radians are small numbers, so the springs run on them times 100.
          turnY.to = hover ? ((hover.x / stage.w) - 0.5) * 1.1 : -0.36 + Math.sin(now * 0.45) * 0.16;
          turnX.to = hover ? ((hover.y / stage.h) - 0.5) * 0.9 : 0.2 + Math.cos(now * 0.37) * 0.07;
          if (!stage.still) { turnY.step(dt, 34, 7); turnX.step(dt, 34, 7); } else { turnY.jump(-0.36); turnX.jump(0.2); }
          const pose = stage.melt.pose;
          pose.x = turnX.x; pose.y = turnY.x; pose.thick = unit * 0.42; pose.lift = unit * 0.55; pose.shade = 0.34;
          if (Math.abs(turnY.v) + Math.abs(turnX.v) > 0.3) busy = true;
        }
        stage.melt.draw(cells);
        // At rest it only breathes and drifts, which half the frames show just as well.
        return busy || 30;
      },
    };
  };
}

// ---------- A skyline that listens ----------

// Columns of soft pixels standing on the floor of the stage, stepping up and down in whole cells. The pointer raises
// them, and now and then one column tosses a pixel to another.
export function skylineScene(opts: { cell: number; base: number; swing: number; night?: boolean; from?: number; to?: number; valley?: number }): MakeScene {
  return (stage) => {
    const cells = new CellBuffer(64);
    let cols: Spring[] = [], cell = opts.cell, hover: { x: number; y: number } | null = null;
    let toss: { a: number; b: number; t: number; y0: number } | null = null, nextToss = 0;
    if (opts.night) stage.melt.palette(NIGHT);
    const wave = (i: number, now: number) => {
      const n = cols.length, u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
      const w = Math.sin(i * 0.9 + now * 0.32) + Math.sin(i * 0.37 - now * 0.21 + 2) * 0.8 + Math.sin(i * 2.3 + 1) * 0.6;
      // `valley` keeps the middle low, where something stands in front.
      const sides = opts.valley ? Math.abs(u) ** 1.6 * opts.valley : 0;
      return Math.max(0.5, Math.round((opts.base + sides + w * opts.swing) * 2) / 2);
    };
    const build = () => {
      const n = Math.max(5, Math.round(stage.w / opts.cell));
      cell = stage.w / n;
      cols = Array.from({ length: n }, (_, i) => { return new Spring(cols[i]?.x ?? 0); });
      if (stage.still) cols.forEach((s, i) => s.jump(wave(i, 0) * cell));
    };
    build();
    return {
      resize: build,
      move(x, y) { hover = { x, y }; },
      leave() { hover = null; },
      frame(now, dt) {
        cells.clear();
        const { w, h } = stage, from = opts.from ?? 0, to = opts.to ?? 1;
        const tone = (y: number) => from + clamp(y / h) * (to - from);
        cols.forEach((s, i) => {
          let level = wave(i, stage.still ? 0 : now);
          if (hover) {
            const near = Math.exp(-(((i + 0.5) * cell - hover.x) ** 2) / (2 * (cell * 1.5) ** 2));
            const wanted = clamp((h - hover.y) / cell + 0.4, 0, h / cell);
            level = lerp(level, Math.max(level, Math.round(wanted * 2) / 2), near);
          }
          if (toss && (toss.a === i || toss.b === i)) level += toss.a === i ? -0.5 : 0;
          s.to = level * cell;
          if (!stage.still) s.step(dt, 70, 10.5);
          const tall = Math.max(0, s.x);
          // The foot sits below the edge, so the floor is one straight line.
          // The outer columns run on past the sides for the same reason.
          const out = i === 0 ? -cell / 2 : i === cols.length - 1 ? cell / 2 : 0;
          cells.push((i + 0.5) * cell + out, h - tall / 2 + cell / 2, cell / 2 + Math.abs(out), tall / 2 + cell / 2, tone(h - tall), tone(h + cell));
        });
        if (!stage.still) {
          if (!toss && now > nextToss) {
            const a = Math.floor(Math.random() * cols.length), hop = (3 + Math.floor(Math.random() * 3)) * (Math.random() < 0.5 ? -1 : 1);
            const b = a + hop;
            if (b >= 0 && b < cols.length) toss = { a, b, t: 0, y0: cols[a].x };
            else nextToss = now + 0.1;
          }
          if (toss) {
            toss.t += dt / 1.25;
            const t = toss.t, x = lerp(toss.a, toss.b, t) + 0.5;
            const y = lerp(toss.y0, cols[toss.b].x, t) + Math.sin(t * Math.PI) * cell * 2.6;
            cells.push(x * cell, h - y - cell * 0.3, cell * 0.36, cell * 0.36, tone(h - y - cell * 0.6), tone(h - y));
            if (t >= 1) { cols[toss.b].v -= cell * 5; toss = null; nextToss = now + 0.9 + Math.random() * 1.6; }
          }
        }
        stage.melt.soft = cell * 0.085;
        stage.melt.draw(cells);
        return hover ? true : 60;
      },
    };
  };
}

// ---------- One working day ----------

export interface DayControl { at: number }

// The day section's backdrop: a low town, and the baton as the sun. `at` runs from 0 (nine) to 1 (five), and the
// palette turns from the logo's daylight cut to its night one on the way.
export function dayScene(control: DayControl): MakeScene {
  return (stage) => {
    const cells = new CellBuffer(64);
    let at = control.at, cols: Spring[] = [], cell = 80, painted = -1;
    const plan = [2, 2.5, 1.5, 1, 1.5, 0.5, 1, 2, 1, 0.5, 1.5, 1, 2, 3, 2.5, 1.5, 2, 1];
    const build = () => {
      const n = Math.max(6, Math.round(stage.w / clamp(stage.w / 16, 48, 92)));
      cell = stage.w / n;
      cols = Array.from({ length: n }, (_, i) => new Spring(plan[i % plan.length] * cell * 0.5));
    };
    build();
    return {
      resize: build,
      frame(now, dt) {
        at += (control.at - at) * (stage.still ? 1 : 1 - Math.exp(-dt * 7));
        if (Math.abs(at - painted) > 0.004) { painted = at; stage.melt.palette(mixPalettes(DAY, NIGHT, smooth((at - 0.55) / 0.45) * 0.8)); }
        cells.clear();
        const { w, h } = stage;
        // One tone for one height, so neighbours never show a seam.
        const tone = (y: number) => clamp(0.26 + at * 0.4 + ((y - (h - cell * 2.6)) / (cell * 3.6)) * 0.42);
        const sunX = lerp(-0.02, 1.02, at) * w;
        const sunY = h * 0.94 - Math.sin(clamp(at, 0, 1) * Math.PI) * h * 0.74 - cell * 0.4;
        cols.forEach((s, i) => {
          const x = (i + 0.5) * cell;
          // Windows of the town rise a little as the sun passes over.
          const lift = Math.exp(-((x - sunX) ** 2) / (2 * (cell * 1.6) ** 2)) * 0.7;
          s.to = (0.7 + plan[i % plan.length] * 0.42 + lift + Math.sin(now * 0.5 + i * 1.7) * 0.06) * cell;
          if (!stage.still) s.step(dt, 60, 11);
          const out = i === 0 ? -cell / 2 : i === cols.length - 1 ? cell / 2 : 0;
          cells.push(x + out, h - s.x / 2 + cell / 2, cell / 2 + Math.abs(out), s.x / 2 + cell / 2, tone(h - s.x), tone(h + cell));
        });
        const sun = cell * 0.62;
        cells.push(sunX, sunY, sun, sun, lerp(0.02, 0.5, at), lerp(0.24, 0.8, at));
        stage.melt.soft = cell * 0.085;
        stage.melt.draw(cells);
        return 60;
      },
    };
  };
}

// ---------- A word you can run your hand through ----------

export function wordScene(word: string, opts: { night?: boolean; pad?: number } = {}): MakeScene {
  const blocks = cellsOf(wordBitmap(word)), size = sizeOf(wordBitmap(word));
  return (stage) => {
    const cells = new CellBuffer(128);
    const dots = blocks.map((b, i) => ({ b, x: new Spring(0), y: new Spring(0), wait: b.x * 0.03 + (i % 3) * 0.03, born: 0 }));
    const baton = { x: new Spring(0), y: new Spring(0) };
    let cell = 10, ox = 0, oy = 0, hover: { x: number; y: number } | null = null;
    if (opts.night) stage.melt.palette(NIGHT);
    const measure = () => {
      const pad = opts.pad ?? 0;
      cell = Math.min((stage.w - pad * 2) / size.w, stage.h / (size.h + 0.4));
      ox = (stage.w - cell * size.w) / 2; oy = stage.h - cell * size.h;
      baton.x.jump(ox - cell); baton.y.jump(oy);
    };
    measure();
    return {
      resize: measure,
      move(x, y) { hover = { x, y }; },
      leave() { hover = null; },
      frame(now, dt) {
        cells.clear();
        const tall = cell * size.h, tone = (y: number) => clamp((y - oy) / tall), reach = cell * 3.4;
        const cx = baton.x.x, cy = baton.y.x;
        // With nobody at the wheel the baton runs its lap along the word by itself.
        const lap = (now * 0.09) % 1;
        baton.x.to = hover ? hover.x : ox + cell * (size.w * lap);
        baton.y.to = hover ? hover.y : oy + tall * (0.5 + Math.sin(now * 1.3) * 0.5);
        if (!hover && Math.abs(baton.x.to - baton.x.x) > stage.w * 0.7) baton.x.jump(baton.x.to);
        if (!stage.still) { baton.x.step(dt, hover ? 240 : 40, hover ? 24 : 12); baton.y.step(dt, hover ? 240 : 40, hover ? 24 : 12); }
        for (const d of dots) {
          if ((d.wait -= dt) > 0 && !stage.still) continue;
          d.born = stage.still ? 1 : Math.min(1, d.born + dt * 2.6);
          const x = ox + (d.b.x + 0.5) * cell, y = oy + (d.b.y + 0.5) * cell;
          const dx = x - cx, dy = y - cy, far = Math.hypot(dx, dy) || 1;
          const push = stage.still ? 0 : Math.max(0, 1 - far / reach) ** 2 * cell * 1.5;
          d.x.to = (dx / far) * push; d.y.to = (dy / far) * push;
          d.x.step(dt, 130, 9); d.y.step(dt, 130, 9);
          const half = (cell / 2) * smooth(d.born), py = y + d.y.x + (1 - smooth(d.born)) * cell * 2;
          cells.push(x + d.x.x, py, half, half, tone(py - half), tone(py + half));
        }
        if (!stage.still) cells.push(baton.x.x, baton.y.x, cell * 0.5, cell * 0.5, 0, 0.16, 0.1);
        stage.melt.soft = Math.max(1.2, cell * 0.085);
        stage.melt.draw(cells);
        return hover ? true : 60;
      },
    };
  };
}

// ---------- Changing pages ----------

export interface Wipe { from: { x: number; y: number }; onCovered(): void; onDone(): void; ready(): boolean }

// The whole window fills with soft pixels, outward from where the visitor pressed, holds while the page behind it
// changes, and empties the same way. Putting up a new page can take a few long frames, so it stays closed until frames
// come quickly again and `ready` agrees, but never more than PATIENCE longer.
export function wipeScene({ from, onCovered, onDone, ready }: Wipe): MakeScene {
  const FILL = 0.46, HOLD = 0.14, PATIENCE = 0.5;
  return (stage) => {
    const cells = new CellBuffer(320);
    let t = 0, covered = false, done = false, before = 0, quick = 0, held = 0;
    return {
      frame(now, dt) {
        cells.clear();
        quick = now - before < 0.03 ? quick + 1 : 0;
        before = now;
        // The clock stands still at the end of the hold while the page is not there yet.
        if (covered && t + dt > FILL + HOLD && t <= FILL + HOLD && held < PATIENCE && (quick < 3 || !ready())) held += dt; else t += dt;
        const opening = t > FILL + HOLD;
        const cell = clamp(stage.w / 12, 64, 124), nx = Math.ceil(stage.w / cell), ny = Math.ceil(stage.h / cell);
        const far = Math.hypot(Math.max(from.x, stage.w - from.x), Math.max(from.y, stage.h - from.y));
        const u = opening ? (t - FILL - HOLD) / (FILL * 1.25) : t / FILL;
        // One ring of cells past each edge, so the window's own border never shows as a rounded one.
        for (let y = -1; y <= ny; y++) for (let x = -1; x <= nx; x++) {
          const cx = (x + 0.5) * cell, cy = (y + 0.5) * cell;
          const wait = clamp(Math.hypot(cx - from.x, cy - from.y) / far, 0, 1.05) * 0.6 + (((x + 2) * 7 + (y + 2) * 13) % 5) * 0.02;
          const p = smooth((u - wait) / 0.3), half = (cell / 2) * (opening ? 1 - p : p);
          cells.push(cx, cy, half, half, clamp((cy - half) / stage.h), clamp((cy + half) / stage.h));
        }
        stage.melt.soft = cell * 0.085;
        stage.melt.draw(cells);
        if (!covered && t >= FILL) { covered = true; onCovered(); }
        if (!done && opening && u >= 1.02) { done = true; onDone(); }
        return !done;
      },
    };
  };
}
