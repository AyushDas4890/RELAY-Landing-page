// Relay Bot in three dimensions: the mark itself, awake. Its counter holds one eye with a lid, its legs are the R's own,
// and its hand is the loose pixel, held by nothing. It breathes, blinks, watches the pointer, hops when pressed, and acts out what the bot does with a prop made of the site's own
// pictures. Everything moves on springs, so a new act can interrupt the last one at any point.
import {
  AmbientLight, BufferAttribute, CanvasTexture, DirectionalLight, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Path, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, Scene, ShadowMaterial, Shape, SRGBColorSpace, Vector3, WebGLRenderer, type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DAY } from '../melt/engine.ts';
import { BOT, LOGO_SIZE, bitmapOf, cellsOf, sizeOf, type GlyphName } from '../melt/glyphs.ts';
import type { Scene3D } from './SceneCanvas.tsx';

export type Act = 'wave' | 'remind' | 'recap' | 'answer' | 'welcome' | 'hop';
export interface MascotControl { act(a: Act): void }
const PROPS: Partial<Record<Act, GlyphName>> = { remind: 'bell', recap: 'docs', answer: 'chat', welcome: 'hand' };

// Lays the logo's gradient down a shape, between two of its own heights. It is a picture, not a colour per corner, so
// it stays even across faces with few corners.
function wash(g: BufferGeometry, top: number, bottom: number, from = 0, to = 1): BufferGeometry {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set([0.5, 1 - (from + ((top - p.getY(i)) / (top - bottom)) * (to - from))], i * 2);
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  return g;
}
function gradient(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 512;
  const g = c.getContext('2d')!, fill = g.createLinearGradient(0, 0, 0, 512);
  for (const s of DAY) fill.addColorStop(s.at, s.color);
  g.fillStyle = fill;
  g.fillRect(0, 0, 4, 512);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
// The mark's coordinates to the scene's: 100 to one, upright, with the middle of the body at the origin.
const X = (x: number) => (x - 171) / 100, Y = (y: number) => (112 - y) / 100;
function trace<T extends Path>(into: T, d: string): T {
  let x = 0, y = 0;
  for (const [, op, rest] of d.matchAll(/([MHVLQZ])([^MHVLQZ]*)/g)) {
    const n = rest.trim().split(/[\s,]+/).map(Number);
    if (op === 'M') { [x, y] = n; into.moveTo(X(x), Y(y)); }
    else if (op === 'H') { x = n[0]; into.lineTo(X(x), Y(y)); }
    else if (op === 'V') { y = n[0]; into.lineTo(X(x), Y(y)); }
    else if (op === 'Q') { into.quadraticCurveTo(X(n[0]), Y(n[1]), X(n[2]), Y(n[3])); [x, y] = [n[2], n[3]]; }
  }
  return into;
}
function solid(d: string, depth: number, hole?: string): ExtrudeGeometry {
  const shape = trace(new Shape(), d);
  if (hole) shape.holes.push(trace(new Path(), hole));
  const round = 0.09, g = new ExtrudeGeometry(shape, { depth: depth - round * 2, bevelEnabled: true, bevelThickness: round, bevelSize: round, bevelOffset: -round, bevelSegments: 5, curveSegments: 10 });
  g.translate(0, 0, -depth / 2 + round);
  return g;
}
class Spring {
  x: number; to: number; v = 0; k: number; c: number;
  constructor(x: number, k = 120, c = 13) { this.x = this.to = x; this.k = k; this.c = c; }
  step(dt: number) { this.v += ((this.to - this.x) * this.k - this.v * this.c) * dt; this.x += this.v * dt; return this.x; }
}

export function createMascot(canvas: HTMLCanvasElement, still: boolean, control: MascotControl, night = false): Scene3D {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), camera = new PerspectiveCamera(27, 1, 0.1, 60);
  const key = new DirectionalLight('#fff1e2', 2.7);
  key.position.set(-4, 8, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -4, near: 1, far: 24 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; key.shadow.radius = 7;
  const rim = new DirectionalLight('#ffb27c', night ? 2.4 : 0.8);
  rim.position.set(5, 3, -5);
  scene.add(key, rim, new AmbientLight('#ffe9dc', night ? 1.15 : 1.55));

  const paint = gradient(), clay = new MeshStandardMaterial({ map: paint, roughness: 0.58 }), ink = new MeshStandardMaterial({ color: '#1d1210', roughness: 0.25 }), pearl = new MeshStandardMaterial({ color: '#fffaf3', emissive: '#fff1e4', emissiveIntensity: 0.28, roughness: 0.35 }), glint = new MeshStandardMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: 0.6 });
  const made: BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, r: number, material: MeshStandardMaterial, tone?: [number, number]) => {
    const g = new RoundedBoxGeometry(w, h, d, 6, r);
    if (tone) wash(g, h / 2, -h / 2, ...tone);
    made.push(g);
    const m = new Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    return m;
  };

  const top = Y(0), foot = Y(LOGO_SIZE.h), DEEP = 0.95;
  const piece = (g: BufferGeometry) => { made.push(wash(g, top, foot)); const m = new Mesh(g, clay); m.castShadow = m.receiveShadow = true; return m; };
  const bot = new Group(), torso = new Group();
  torso.add(piece(solid(BOT.body, DEEP, BOT.counter)));
  // The eye fills the counter, a little back from the face; the pupil slides on it and the lid comes down over both.
  const eye = BOT.eye, ex = X(eye.x + eye.w / 2), ey = Y(eye.y + eye.h / 2);
  const white = box(1.06, 0.88, 0.5, 0.12, pearl), pupil = new Group(), dark = box(0.4, 0.46, 0.26, 0.125, ink), dot = box(0.13, 0.14, 0.09, 0.042, glint);
  white.position.set(ex, ey, 0.02);
  dark.castShadow = dot.castShadow = white.castShadow = false;
  dot.position.set(-0.07, 0.09, 0.1);
  white.receiveShadow = false;
  pupil.add(dark, dot);
  const lid = new Group(), shutter = box(1.02, 0.86, 0.16, 0.06, clay, [0.34, 0.46]);
  shutter.position.y = -0.43;
  shutter.castShadow = false;
  lid.position.set(ex, ey + 0.41, 0.33);
  lid.add(shutter);
  torso.add(white, pupil, lid);
  // Each leg swings from its own hip.
  const legs = BOT.legs.map((d, k) => {
    const hip = new Group(), leg = piece(solid(d, DEEP * 0.68)), at = k ? [200, 195] : [82, 190];
    hip.position.set(X(at[0]), Y(at[1]), 0);
    leg.position.set(-X(at[0]), -Y(at[1]), 0);
    hip.add(leg);
    bot.add(hip);
    return hip;
  });
  bot.add(torso);
  const hand = box(0.56, 0.65, 0.62, 0.17, clay, [0, 0.24]);
  scene.add(bot, hand);

  // Props: the site's pictures as little solid things, one block per pixel.
  const props = new Map<Act, Group>();
  for (const [act, glyph] of Object.entries(PROPS) as [Act, GlyphName][]) {
    const bitmap = bitmapOf(glyph), { w, h } = sizeOf(bitmap), size = 1.05 / Math.max(w, h), g = new Group();
    for (const cell of cellsOf(bitmap)) {
      const at = cell.y / h, m = box(size * 1.02, size * 1.02, size * 1.3, size * 0.24, clay, [at * 0.9, Math.min(1, at * 0.9 + 0.12)]);
      m.position.set((cell.x + 0.5 - w / 2) * size, (h / 2 - cell.y - 0.5) * size, 0);
      g.add(m);
    }
    g.visible = false;
    scene.add(g);
    props.set(act, g);
  }

  const floor = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ color: night ? '#000' : '#5a2010', opacity: night ? 0.5 : 0.22 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = foot;
  floor.receiveShadow = true;
  scene.add(floor);

  const yaw = new Spring(0, 60, 11), pitch = new Spring(0, 60, 11), roll = new Spring(0, 90, 10), up = new Spring(0, 90, 7), squash = new Spring(0, 260, 13), spin = new Spring(0, 34, 9), shut = new Spring(0, 300, 26);
  const HX = X(28) - 0.05, HY = Y(33) + 0.06;
  const hx = new Spring(HX, 90, 11), hy = new Spring(HY, 90, 11), hz = new Spring(0, 90, 11), held = new Spring(0, 150, 13);
  let act: Act | null = null, since = 9, blink = 1.5, w = 1, h = 1, look = { x: 0, y: 0 }, height = 0, fall = 0, turns = 0;
  const jump = (v: number) => { if (height <= 0.02) { fall = v; squash.v -= 5; } };
  control.act = (a) => {
    act = a; since = 0;
    if (a === 'hop') { jump(7.6); turns += Math.PI * 2; spin.to = turns; } else jump(a === 'welcome' ? 6 : 4.2);
    held.x = 0; held.v = 0;
    for (const [k, g] of props) g.visible = k === a;
  };
  // Watches the pointer wherever it is in the window, not only over its own stage.
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    look = { x: Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (innerWidth * 0.45))), y: Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * 0.45) / (innerHeight * 0.5))) };
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  const spot = new Vector3();

  return {
    resize(width, height2) {
      w = width; h = height2;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const near = Math.tan((camera.fov * Math.PI) / 360);
      camera.position.set(0, 0.9, Math.max(2.6 / near, 2.45 / (near * camera.aspect)) + 0.5);
      camera.lookAt(0, 0.42, 0);
      camera.updateProjectionMatrix();
    },
    press() { control.act('hop'); },
    frame(now, dt) {
      since += dt;
      if (act && since > (act === 'hop' ? 1.2 : 3.6)) { act = null; for (const g of props.values()) held.to = g.visible ? 0 : held.to; }
      const talking = act && act !== 'hop' && act !== 'wave';
      held.to = talking ? 1 : 0;

      // A hop is a throw: it leaves the ground at a speed and lands with a squash.
      if (height > 0 || fall > 0) {
        fall -= 24 * dt; height += fall * dt;
        if (height <= 0) { height = 0; squash.v -= Math.min(9, -fall * 0.9); fall = 0; }
      }
      const air = Math.min(1, height * 1.4), breath = still ? 0 : Math.sin(now * 2.1) * 0.018;
      yaw.to = still ? 0.3 : look.x * 0.6; pitch.to = look.y * 0.14 + (act === 'recap' ? 0.08 : 0);
      roll.to = act === 'wave' || act === 'welcome' ? 0.09 : act === 'answer' ? -0.07 : 0;
      for (const s of [yaw, pitch, roll, squash, spin, shut, held]) s.step(dt);
      if (still) { yaw.x = yaw.to; held.x = 0; }
      const flat = squash.x * 0.12 + breath;
      bot.position.y = height;
      bot.rotation.y = yaw.x + spin.x;
      torso.rotation.set(pitch.x, 0, roll.x);
      torso.scale.set(1 - flat * 0.6, 1 + flat, 1 - flat * 0.6);
      torso.position.y = flat * 1.1;
      legs.forEach((l, i) => { l.rotation.x = air * (i ? 0.55 : -0.4); l.scale.y = 1 + flat * 0.8; });

      // The eye: a blink every few seconds, half shut with pleasure on a wave, darting along the lines of a recap.
      if ((blink -= dt) < 0) { blink = 2.4 + Math.random() * 3.6; shut.x = 1; }
      shut.to = act === 'wave' || act === 'welcome' ? 0.42 : act === 'recap' ? 0.24 : 0;
      const read = act === 'recap' ? Math.sin(since * 5) * 0.16 : 0;
      pupil.position.set(ex + (still ? 0.06 : look.x * 0.2) + read, ey - look.y * 0.12, 0.2);
      pupil.scale.setScalar(1 + air * 0.16);
      lid.scale.y = Math.max(0.001, Math.min(1, shut.x));
      lid.visible = shut.x > 0.02;

      // The hand floats by the shoulder, waves, or carries the prop up.
      const swing = act === 'wave' || act === 'welcome' ? Math.sin(since * 9) * 0.55 * Math.max(0, 1 - since / 2.8) : 0;
      hx.to = HX + swing * 0.7 - (talking ? 0.12 : 0); hy.to = HY + (act === 'wave' ? 0.34 : talking ? -0.2 : 0) + height * 1.05 + Math.sin(now * 1.6) * 0.05; hz.to = talking ? 0.35 : 0;
      if (still) { hx.x = hx.to; hy.x = HY; hz.x = 0; } else { hx.step(dt); hy.step(dt); hz.step(dt); }
      spot.set(hx.x, hy.x, hz.x).applyAxisAngle(bot.up, yaw.x);
      hand.position.copy(spot);
      hand.rotation.set(0, yaw.x + spin.x, swing * -0.5 + (still ? 0 : Math.sin(now * 1.1) * 0.05));
      for (const [k, g] of props) {
        if (!g.visible) continue;
        if (!talking && held.x < 0.02) { g.visible = false; continue; }
        g.scale.setScalar(Math.max(0.001, held.x));
        g.position.set(spot.x, spot.y + 0.3 + held.x * 0.78, spot.z);
        g.rotation.set(0, -0.25 + Math.sin(now * 1.4) * 0.22 + (1 - held.x) * 3, k === 'remind' ? Math.sin(since * 16) * 0.32 * Math.max(0, 1 - since / 2) : 0);
      }
      renderer.render(scene, camera);
    },
    dispose() {
      window.removeEventListener('pointermove', onMove);
      for (const g of made) g.dispose();
      for (const m of [clay, ink, pearl, glint, floor.material as ShadowMaterial]) m.dispose();
      floor.geometry.dispose();
      paint.dispose();
      key.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
