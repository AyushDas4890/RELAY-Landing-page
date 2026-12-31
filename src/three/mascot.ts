// Relay Bot in three dimensions: a small round robot with a screen for a face. The logo's loose pixel floats over its
// head as an antenna and the mark sits on its chest. It breathes, blinks, watches the pointer, hops when pressed, and
// acts out what the bot does with a prop made of the site's own pictures. Everything moves on springs, so a new act can
// interrupt the last one at any point.
import {
  AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, DirectionalLight, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  Path, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, Shape, SRGBColorSpace, Vector3, WebGLRenderer, type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DAY } from '../melt/engine.ts';
import { LOGO_PATH, LOGO_SIZE, bitmapOf, cellsOf, sizeOf, type GlyphName } from '../melt/glyphs.ts';
import type { Scene3D } from './SceneCanvas.tsx';
import { boxOf, pixelRatio, shadowInk, warm } from './stage.ts';

export type Act = 'wave' | 'remind' | 'recap' | 'answer' | 'welcome' | 'hop';
export interface MascotControl { act(a: Act): void }
const PROPS: Partial<Record<Act, GlyphName>> = { remind: 'bell', recap: 'docs', answer: 'chat', welcome: 'heart' };

// Lays the logo's gradient down a shape, between two of its own heights. It is a picture, not a colour per corner, so
// it stays even across faces with few corners.
function wash(g: BufferGeometry, top: number, bottom: number, from = 0, to = 1): BufferGeometry {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set([0.5, 1 - (from + ((top - p.getY(i)) / (top - bottom)) * (to - from))], i * 2);
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  return g;
}
function picture(w: number, h: number): { g: CanvasRenderingContext2D; map: CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const map = new CanvasTexture(c);
  // `willReadFrequently` keeps the drawing on the processor: these pictures go to WebGL, and fetching one back from the
  // graphics card first held it up for a tenth of a second.
  map.colorSpace = SRGBColorSpace;
  return { g: c.getContext('2d', { willReadFrequently: true })!, map };
}
function trace<T extends Path>(into: T, d: string, X: (x: number) => number, Y: (y: number) => number): T {
  let x = 0, y = 0;
  for (const [, op, rest] of d.matchAll(/([MHVQ])([^MHVQZ]*)/g)) {
    const n = rest.trim().split(/[\s,]+/).map(Number);
    if (op === 'M') { [x, y] = n; into.moveTo(X(x), Y(y)); }
    else if (op === 'H') { x = n[0]; into.lineTo(X(x), Y(y)); }
    else if (op === 'V') { y = n[0]; into.lineTo(X(x), Y(y)); }
    else { into.quadraticCurveTo(X(n[0]), Y(n[1]), X(n[2]), Y(n[3])); [x, y] = [n[2], n[3]]; }
  }
  return into;
}
class Spring {
  x: number; to: number; v = 0; k: number; c: number;
  constructor(x: number, k = 120, c = 13) { this.x = this.to = x; this.k = k; this.c = c; }
  step(dt: number) { this.v += ((this.to - this.x) * this.k - this.v * this.c) * dt; this.x += this.v * dt; return this.x; }
}

const FACE = { w: 640, h: 400 }, FACE_SCALE = 0.8;
interface Look { x: number; y: number; open: number; joy: number; talk: number }
// The face on the screen: two round eyes that can close or curl up with joy, a smile that opens when it talks, and
// two warm pixels for cheeks.
function drawFace(g: CanvasRenderingContext2D, f: Look) {
  g.setTransform(FACE_SCALE, 0, 0, FACE_SCALE, 0, 0);
  g.clearRect(0, 0, FACE.w, FACE.h);
  const cx = FACE.w / 2 + f.x * 46, cy = FACE.h * 0.45 + f.y * 30;
  g.lineCap = 'round';
  g.fillStyle = g.strokeStyle = '#ffe3c2';
  g.shadowColor = '#ff8a48';
  g.shadowBlur = 26 * FACE_SCALE;
  for (const side of [-1, 1]) {
    const x = cx + side * 122;
    if (f.joy > 0.5) {
      const rise = 46 * (f.joy - 0.5) * 2;
      g.lineWidth = 27;
      g.beginPath(); g.moveTo(x - 43, cy + 20); g.quadraticCurveTo(x, cy + 20 - rise * 1.9, x + 43, cy + 20); g.stroke();
    } else {
      const h = Math.max(16, 118 * f.open * (1 - f.joy)), w = 84 + (1 - f.open) * 14;
      g.beginPath(); g.roundRect(x - w / 2, cy - h / 2, w, h, Math.min(w, h) / 2); g.fill();
    }
  }
  g.lineWidth = 17;
  g.beginPath();
  const my = cy + 72, open = f.talk * 34;
  if (open > 3) { g.moveTo(cx - 34, my); g.quadraticCurveTo(cx, my + 14 + open * 2, cx + 34, my); g.closePath(); g.fill(); }
  g.moveTo(cx - 34, my); g.quadraticCurveTo(cx, my + 34, cx + 34, my); g.stroke();
  g.shadowBlur = 0;
  g.fillStyle = 'rgba(255, 112, 104, .85)';
  for (const side of [-1, 1]) { g.beginPath(); g.roundRect(cx + side * 214 - 26, cy + 58, 52, 34, 13); g.fill(); }
  // A blink should not wipe the glint: it belongs to the glass.
  g.fillStyle = '#fffaf3';
  if (f.joy <= 0.5 && f.open > 0.6) for (const side of [-1, 1]) { g.beginPath(); g.roundRect(cx + side * 122 - 28, cy - 42, 24, 30, 11); g.fill(); }
}

export function createMascot(canvas: HTMLCanvasElement, still: boolean, control: MascotControl, night = false): Scene3D {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  // Its shadow is soft enough to be drawn anew for every second frame.
  renderer.shadowMap.autoUpdate = false;
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 0.1, 60);
  const key = new DirectionalLight('#fff3e6', 2.1);
  key.position.set(-4, 8, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4.5, bottom: -3.5, near: 1, far: 24 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.035; key.shadow.radius = 3.5;
  const rim = new DirectionalLight('#ff9a62', night ? 3.2 : 1.6);
  rim.position.set(5, 3, -5);
  scene.add(key, rim, new AmbientLight('#ffe6d6', night ? 1.45 : 2.1));

  const face = picture(FACE.w * FACE_SCALE, FACE.h * FACE_SCALE), paint = picture(4, 512);
  const fill = paint.g.createLinearGradient(0, 0, 0, 512);
  for (const s of DAY) fill.addColorStop(s.at, s.color);
  paint.g.fillStyle = fill;
  paint.g.fillRect(0, 0, 4, 512);
  const shell = new MeshPhysicalMaterial({ color: '#fffaf4', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const clay = new MeshStandardMaterial({ map: paint.map, roughness: 0.5 });
  const glass = new MeshPhysicalMaterial({ color: '#241318', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 });
  const glow = new MeshBasicMaterial({ map: face.map, transparent: true, depthWrite: false });
  const joint = new MeshStandardMaterial({ color: '#4a2a2a', roughness: 0.6 });
  const floorShade = new ShadowMaterial({ color: night ? '#000' : '#5a2010', opacity: night ? 0.5 : 0.22 });
  const materials: Material[] = [shell, clay, glass, glow, joint, floorShade], made: BufferGeometry[] = [], ink = shadowInk();
  const part = (g: BufferGeometry, material: Material, x = 0, y = 0, z = 0) => {
    made.push(g);
    const m = new Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    m.customDepthMaterial = ink;
    m.position.set(x, y, z);
    return m;
  };
  // Steps to a corner go by how large the corner is on screen.
  const box = (w: number, h: number, d: number, r: number, steps = 5) => new RoundedBoxGeometry(w, h, d, steps, r);
  // A rounded panel, its edges turned over.
  const panel = (w: number, h: number, r: number, depth: number) => {
    const s = new Shape(), x = -w / 2, y = -h / 2, round = 0.07;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: round, bevelSize: round, bevelOffset: -round, bevelSegments: 5, curveSegments: 14 });
  };

  const bot = new Group(), torso = new Group(), head = new Group();
  const pixel = part(wash(box(0.46, 0.46, 0.46, 0.14), 0.23, -0.23, 0.02, 0.36), clay);
  head.add(pixel);
  head.position.y = 0.42;
  torso.add(head);
  // Arms hang from the shoulders; the left one, on the viewer's left, is the one that waves and holds things up.
  const arms = [-1, 1].map((side) => { const g = new Group(); g.position.set(side * 0.78, 0.02, 0.05); torso.add(g); return g; });
  const legs = [-1, 1].map((side) => { const g = new Group(); g.position.set(side * 0.38, -0.86, 0); bot.add(g); return g; });
  bot.add(torso);
  scene.add(bot);
  const FOOT = -1.48, floor = part(new PlaneGeometry(40, 40), floorShade, 0, FOOT, 0);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
  scene.add(floor);
  const props = new Map<Act, Mesh>();

  // Its body, a few parts at a time.
  function* build(): Generator<unknown, void> {
    // Head: a soft block, most of the character, with ear cups for huddles.
    head.add(part(box(2.6, 2, 1.9, 0.82, 8), shell, 0, 1, 0));
    yield;
    const screen = part(new PlaneGeometry(2, 1.25), glow, 0, 0.98, 1.04), ear = wash(box(0.34, 0.86, 0.86, 0.16), 0.43, -0.43, 0.2, 0.6);
    screen.castShadow = screen.receiveShadow = false;
    head.add(part(panel(2.12, 1.4, 0.5, 0.12), glass, 0, 0.98, 0.84), screen, part(ear, clay, -1.36, 0.98, 0), part(ear, clay, 1.36, 0.98, 0));
    head.add(part(box(0.13, 0.3, 0.13, 0.06, 3), joint, 0, 2.08, 0));
    yield;
    torso.add(part(box(0.62, 0.3, 0.6, 0.14), joint, 0, 0.36, 0), part(box(1.5, 1.24, 1.16, 0.5, 7), shell, 0, -0.28, 0));
    // The mark, small, on its chest.
    const [outline, counter] = LOGO_PATH.split('Z').filter(Boolean), unit = 0.62 / LOGO_SIZE.w;
    const X = (x: number) => (x - LOGO_SIZE.w / 2) * unit, Y = (y: number) => (LOGO_SIZE.h / 2 - y) * unit;
    const badge = trace(new Shape(), outline, X, Y);
    badge.holes.push(trace(new Path(), counter, X, Y));
    torso.add(part(wash(new ExtrudeGeometry(badge, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 3, curveSegments: 6 }), 0.29, -0.29), clay, 0, -0.24, 0.565));
    yield;
    const sleeve = box(0.36, 0.72, 0.38, 0.17), hand = wash(box(0.44, 0.42, 0.44, 0.18), 0.2, -0.2, 0.4, 0.66);
    for (const arm of arms) arm.add(part(sleeve, shell, 0, -0.26, 0), part(hand, clay, 0, -0.68, 0));
    const shin = box(0.3, 0.42, 0.32, 0.13, 4), foot = wash(box(0.62, 0.4, 0.8, 0.18), 0.2, -0.2, 0.6, 0.92);
    for (const leg of legs) leg.add(part(shin, joint, 0, -0.1, 0), part(foot, clay, 0, -0.42, 0.09));
    yield;
    for (const kind of Object.keys(PROPS) as Act[]) { prop(kind); yield; }
  }
  // Props: the site's pictures as little solid things, one block per pixel, all blocks of a picture in one mesh.
  function prop(kind: Act) {
    const bitmap = bitmapOf(PROPS[kind]!), { w, h } = sizeOf(bitmap), size = 0.95 / Math.max(w, h), cells = cellsOf(bitmap);
    const one = box(size * 1.02, size * 1.02, size * 1.4, size * 0.2, 2), from = one.attributes.position.array, facing = one.attributes.normal.array, n = one.attributes.position.count;
    const spots = new Float32Array(cells.length * n * 3), normals = new Float32Array(cells.length * n * 3), uv = new Float32Array(cells.length * n * 2);
    cells.forEach((cell, c) => {
      const x = (cell.x + 0.5 - w / 2) * size, y = (h / 2 - cell.y - 0.5) * size, top = (cell.y / h) * 0.9, bottom = Math.min(1, top + 0.12);
      normals.set(facing, c * n * 3);
      for (let i = 0; i < n; i++) {
        const k = c * n + i, up = from[i * 3 + 1];
        spots[k * 3] = from[i * 3] + x; spots[k * 3 + 1] = up + y; spots[k * 3 + 2] = from[i * 3 + 2];
        uv[k * 2] = 0.5; uv[k * 2 + 1] = 1 - (top + ((size / 2 - up) / size) * (bottom - top));
      }
    });
    one.dispose();
    const g = new BufferGeometry();
    for (const [name, list, wide] of [['position', spots, 3], ['normal', normals, 3], ['uv', uv, 2]] as const) g.setAttribute(name, new BufferAttribute(list, wide));
    const mesh = part(g, clay);
    mesh.visible = act === kind;
    scene.add(mesh);
    props.set(kind, mesh);
  }

  const yaw = new Spring(0, 60, 11), pitch = new Spring(0, 60, 11), roll = new Spring(0, 70, 9), squash = new Spring(0, 260, 13), spin = new Spring(0, 34, 9);
  const open = new Spring(1, 420, 30), joy = new Spring(0, 260, 26), raise = new Spring(0.16, 90, 10), other = new Spring(0.16, 90, 10), held = new Spring(0, 150, 13);
  let act: Act | null = null, since = 9, blink = 1.5, w = 1, h = 1, height = 0, fall = 0, turns = 0, frames = 0, rests = false;
  const look = { x: 0, y: 0 }, drawn = { x: 9, y: 9, open: 9, joy: 9, talk: 9 }, springs = [yaw, pitch, roll, squash, spin, open, joy, raise, other, held];
  const jump = (v: number) => { if (height <= 0.02) { fall = v; squash.v -= 5; } };
  control.act = (a) => {
    act = a; since = 0; rests = false;
    if (a === 'hop') { jump(7.4); turns += Math.PI * 2; spin.to = turns; } else jump(a === 'welcome' ? 5.6 : 3.8);
    held.x = 0; held.v = 0;
    for (const [k, g] of props) g.visible = k === a;
  };
  // Watches the pointer wherever it is in the window, not only over its own stage.
  const place = boxOf(canvas);
  const onMove = (e: PointerEvent) => {
    const r = place.get();
    look.x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (innerWidth * 0.45)));
    look.y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * 0.4) / (innerHeight * 0.5)));
    rests = false;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  const spot = new Vector3();

  return {
    *prepare() {
      yield* build();
      renderer.initTexture(paint.map);
      yield* warm(renderer, scene, camera, pixel);
    },
    resize(width, height2) {
      w = width; h = height2;
      renderer.setPixelRatio(pixelRatio(w, h, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const near = Math.tan((camera.fov * Math.PI) / 360);
      camera.position.set(0, 1.5, Math.max(3.4 / near, 2.6 / (near * camera.aspect)) + 0.8);
      camera.lookAt(0, 1.5, 0);
      camera.updateProjectionMatrix();
    },
    press() { control.act('hop'); },
    calm: () => rests,
    frame(now, dt) {
      since += dt;
      if (act && since > (act === 'hop' ? 1.3 : 3.8)) act = null;
      const showing = act !== null && act !== 'hop' && act !== 'wave', waving = act === 'wave' || act === 'welcome';
      held.to = showing ? 1 : 0;

      // A hop is a throw: it leaves the ground at a speed and lands with a squash.
      if (height > 0 || fall > 0) {
        fall -= 24 * dt; height += fall * dt;
        if (height <= 0) { height = 0; squash.v -= Math.min(9, -fall * 0.9); fall = 0; }
      }
      const air = Math.min(1, height * 1.4), breath = still ? 0 : Math.sin(now * 2.1);
      yaw.to = still ? 0.3 : look.x * 0.55;
      pitch.to = still ? 0 : look.y * 0.2 + (act === 'recap' ? 0.1 : 0);
      roll.to = act === 'answer' ? -0.16 : waving ? 0.1 : act === 'remind' ? 0.07 : still ? 0 : Math.sin(now * 0.7) * 0.035;
      // The held arm comes right up; the other lifts for balance when it hops.
      raise.to = act === 'wave' ? 2.5 : showing ? 1.95 : 0.16 + air * 1.1;
      other.to = 0.16 + air * 1.3 + (act === 'welcome' ? 0.7 : 0);
      joy.to = waving || act === 'hop' ? 1 : 0;
      if ((blink -= dt) < 0) { blink = 2.4 + Math.random() * 3.4; open.x = 0; }
      open.to = act === 'recap' ? 0.72 : 1;
      let speed = 0;
      for (const s of springs) { s.step(dt); speed = Math.max(speed, Math.abs(s.v)); }
      rests = !act && height === 0 && speed < 0.25;
      if (still) yaw.x = yaw.to;

      const flat = squash.x * 0.12;
      bot.position.y = height;
      bot.rotation.y = yaw.x * 0.55 + spin.x;
      torso.scale.set(1 - flat * 0.6, 1 + flat + breath * 0.008, 1 - flat * 0.6);
      torso.position.y = flat * 0.9;
      // The head turns further than the body, as a neck would let it.
      head.rotation.set(pitch.x, yaw.x * 0.5, roll.x);
      head.position.y = 0.42 + breath * 0.018;
      const swing = waving ? Math.sin(since * 10) * 0.32 * Math.max(0, 1 - since / 3.2) : 0;
      arms[0].rotation.set(0, 0, -raise.x + swing);
      arms[1].rotation.set(0, 0, other.x);
      legs.forEach((l, i) => { l.rotation.x = air * (i ? 0.45 : -0.35); });
      pixel.position.set(0, 2.52 + (still ? 0 : Math.sin(now * 1.9) * 0.05) + air * 0.12, 0);
      pixel.rotation.set(0, still ? 0.4 : now * 0.7, 0);

      const read = act === 'recap' ? Math.sin(since * 5) * 0.8 : 0;
      // The face is a picture that has to be sent to the graphics card, so only when it looks different.
      const looks: Look = { x: (still ? 0.3 : look.x) + read, y: still ? 0 : look.y, open: Math.max(0, Math.min(1, open.x)), joy: Math.max(0, Math.min(1, joy.x)), talk: act && act !== 'hop' && since < 1.7 ? Math.abs(Math.sin(since * 11)) : 0 };
      if (Math.abs(looks.x - drawn.x) + Math.abs(looks.y - drawn.y) + Math.abs(looks.open - drawn.open) + Math.abs(looks.joy - drawn.joy) + Math.abs(looks.talk - drawn.talk) > 0.012) {
        Object.assign(drawn, looks);
        drawFace(face.g, looks);
        face.map.needsUpdate = true;
      }

      bot.updateMatrixWorld(true);
      arms[0].localToWorld(spot.set(0, -0.95, 0));
      for (const [k, g] of props) {
        if (!g.visible) continue;
        if (!showing && held.x < 0.02) { g.visible = false; continue; }
        g.scale.setScalar(Math.max(0.001, held.x));
        g.position.set(spot.x - 0.3, spot.y + 0.1 + held.x * 0.5, spot.z + 0.35);
        g.rotation.set(0, 0.2 + Math.sin(now * 1.4) * 0.22 + (1 - held.x) * 3, k === 'remind' ? Math.sin(since * 16) * 0.32 * Math.max(0, 1 - since / 2) : 0);
      }
      renderer.shadowMap.needsUpdate = frames++ % 2 === 0;
      renderer.render(scene, camera);
    },
    dispose() {
      window.removeEventListener('pointermove', onMove);
      place.stop();
      for (const g of made) g.dispose();
      for (const m of [...materials, ink]) m.dispose();
      face.map.dispose(); paint.map.dispose();
      key.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
