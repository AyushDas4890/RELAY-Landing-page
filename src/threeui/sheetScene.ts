// A sheet of paper hanging on the page from two pins, in 3D. It stirs in a light draft, it can be pulled, and
// a hard enough pull takes a pin out. This file brings three.js, so it is only ever loaded with import().
// Adapted from ThreeUI's Woven Cloth (MIT, see LICENSE in this folder).
import {
  AmbientLight, BufferAttribute, CanvasTexture, DirectionalLight, DoubleSide, Group, LessDepth, Mesh, MeshLambertMaterial,
  PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, WebGLRenderer,
} from 'three';
import { GX, GY, PAPER, PIN_COL, PIN_ROW, SHEET_H, SHEET_W } from './sheetArt.ts';

const N = (GX + 1) * (GY + 1);

const STEP = 0.016, DAMP = 0.982;
// How much further than its resting distance a pin can be pulled before it comes out, in sheet units.
const HOLD = 0.6;
// The camera's distance in pixels. One pixel of the scene is one pixel of the page at the wall.
const EYE = 1500;

const at = (ix: number, iy: number) => ix + iy * (GX + 1);

export interface SheetScene {
  takeDown(): void;
  pinUp(): void;
  resize(): void;
  dispose(): void;
}

interface Options {
  /** Pixels per sheet unit, and the distance from the canvas's top to the sheet's top, in pixels. */
  measure: () => { scale: number; top: number };
  onPin: (pin: 0 | 1, held: boolean) => void;
  onDown: () => void;
  onLost: () => void;
}

export function createSheetScene(host: HTMLElement, art: HTMLCanvasElement, { measure, onPin, onDown, onLost }: Options, startDown = false): SheetScene {
  const canvas = document.createElement('canvas');
  canvas.className = 'ps-live';
  canvas.setAttribute('aria-hidden', 'true');
  // Throws when the browser has no WebGL. The caller keeps the flat sheet then.
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  host.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 100, 4000);
  camera.position.z = EYE;
  // Together these light paper that lies flat at exactly its printed colour; folds go lighter or darker.
  scene.add(new AmbientLight(0xffffff, 1.95));
  const lamp = new DirectionalLight(0xffffff, 1.5);
  lamp.position.set(-0.45, 0.4, 0.8);
  scene.add(lamp);

  const geometry = new PlaneGeometry(SHEET_W, SHEET_H, GX, GY);
  const pos = geometry.attributes.position as BufferAttribute;
  const print = new CanvasTexture(art);
  print.colorSpace = SRGBColorSpace;
  print.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const paper = new MeshLambertMaterial({ map: print, alphaTest: 0.5, side: DoubleSide });
  // The back of the sheet is blank.
  paper.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if (!gl_FrontFacing) diffuseColor.rgb = vec3(${back(PAPER)});`);
  };
  const sheet = new Mesh(geometry, paper);
  // A flat shadow like every other one on the site. It moves away from the sheet as the paper leaves the wall.
  const shade = new ShaderMaterial({
    transparent: true, side: DoubleSide, depthFunc: LessDepth, uniforms: { print: { value: print } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; vec3 p = position; p.xy += vec2(.045, -.055) + vec2(.3, -.36) * p.z; p.z = -.05; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: 'uniform sampler2D print; varying vec2 vUv; void main() { if (texture2D(print, vUv).a < .5) discard; gl_FragColor = vec4(.106, .106, .106, .11); }',
  });
  const shadow = new Mesh(geometry, shade);
  shadow.frustumCulled = sheet.frustumCulled = false;
  const group = new Group();
  group.add(shadow, sheet);
  scene.add(group);

  // ----- the paper -----
  const rest = new Float32Array(pos.array);
  const cur = new Float32Array(rest), prev = new Float32Array(rest);
  const fixed = new Uint8Array(N);
  const pins = [at(PIN_COL, PIN_ROW), at(GX - PIN_COL, PIN_ROW)] as const;
  const held = [true, true];
  const dx = SHEET_W / GX, dy = SHEET_H / GY, dd = Math.hypot(dx, dy);
  // The third list keeps the paper from folding like cloth: it ties every point to the one after next.
  const links: [number, number, number, number][] = [];
  for (let iy = 0; iy <= GY; iy++) for (let ix = 0; ix <= GX; ix++) {
    const a = at(ix, iy);
    if (ix < GX) links.push([a, at(ix + 1, iy), dx, 1]);
    if (iy < GY) links.push([a, at(ix, iy + 1), dy, 1]);
    if (ix < GX && iy < GY) links.push([a, at(ix + 1, iy + 1), dd, 1], [at(ix + 1, iy), at(ix, iy + 1), dd, 1]);
    if (ix < GX - 2) links.push([a, at(ix + 3, iy), dx * 3, 0.6]);
    if (iy < GY - 2) links.push([a, at(ix, iy + 3), dy * 3, 0.6]);
  }

  let time = 0, grabbed = -1, down = false;
  const hand = { x: 0, y: 0 };
  const breeze = { x: 0, y: 0, push: 0 };

  function letGo(pin: 0 | 1) {
    if (!held[pin]) return;
    held[pin] = false;
    fixed[pins[pin]] = 0;
    onPin(pin, false);
  }
  function hang(isDown = false) {
    cur.set(rest);
    prev.set(rest);
    // It is put up a little away from the wall, so it swings in and settles.
    for (let i = 0; i < N; i++) { const z = ((SHEET_H / 2 - rest[i * 3 + 1]) / SHEET_H) ** 2 * 0.5; cur[i * 3 + 2] = prev[i * 3 + 2] = z; }
    grabbed = -1;
    down = isDown;
    group.visible = !isDown;
    ([0, 1] as const).forEach((p) => { held[p] = !isDown; fixed[pins[p]] = isDown ? 0 : 1; onPin(p, !isDown); });
  }

  function step() {
    time += STEP;
    const loose = !held[0] && !held[1];
    const gravity = loose && grabbed < 0 ? -5.2 : -2.4;
    for (let i = 0; i < N; i++) {
      if (fixed[i] || i === grabbed) continue;
      const j = i * 3, u = rest[j] / SHEET_W + 0.5, v = 0.5 - rest[j + 1] / SHEET_H;
      // A draft that comes and goes and is felt most at the free lower edge. Falling paper meets more air.
      const gust = 0.5 + 0.35 * Math.sin(time * 0.43) + 0.15 * Math.sin(time * 1.1 + 2);
      let fz = (0.25 + Math.sin(time * 1.5 - v * 2.4 + u * 1.3)) * v * gust * (loose ? 3.4 : 1.1) - (loose ? 0 : 0.5);
      const fx = Math.sin(time * 2.2 + v * 2) * (loose ? 1.6 : 0.08) * (loose ? 1 : v);
      if (breeze.push > 0.01) {
        const d = (cur[j] - breeze.x) ** 2 + (cur[j + 1] - breeze.y) ** 2;
        fz += breeze.push * Math.exp(-d * 1.6) * v;
      }
      const force = [fx, gravity, fz];
      for (let k = 0; k < 3; k++) {
        const p = cur[j + k];
        cur[j + k] = p + (p - prev[j + k]) * DAMP + force[k] * STEP * STEP;
        prev[j + k] = p;
      }
    }
    breeze.push *= 0.92;
    if (grabbed >= 0) {
      const j = grabbed * 3;
      [hand.x, hand.y, 0.45].forEach((goal, k) => { prev[j + k] = cur[j + k]; cur[j + k] += (goal - cur[j + k]) * 0.35; });
      pins.forEach((p, n) => {
        const r = Math.hypot(rest[j] - rest[p * 3], rest[j + 1] - rest[p * 3 + 1]);
        if (held[n] && Math.hypot(hand.x - cur[p * 3], hand.y - cur[p * 3 + 1]) > r + HOLD) letGo(n as 0 | 1);
      });
    }
    for (let pass = 0; pass < 5; pass++) {
      for (const [a, b, length, stiff] of links) {
        const i = a * 3, j = b * 3;
        const x = cur[j] - cur[i], y = cur[j + 1] - cur[i + 1], z = cur[j + 2] - cur[i + 2];
        const d = Math.sqrt(x * x + y * y + z * z) || 1e-6;
        const ma = fixed[a] || a === grabbed ? 0 : 1, mb = fixed[b] || b === grabbed ? 0 : 1;
        if (!ma && !mb) continue;
        const f = ((d - length) / d / (ma + mb)) * stiff;
        cur[i] += x * f * ma; cur[i + 1] += y * f * ma; cur[i + 2] += z * f * ma;
        cur[j] -= x * f * mb; cur[j + 1] -= y * f * mb; cur[j + 2] -= z * f * mb;
      }
    }
    // The wall is at z = 0.
    let top = -Infinity;
    for (let j = 0; j < N * 3; j += 3) {
      if (cur[j + 2] < 0) { cur[j + 2] = 0; prev[j + 2] = 0; }
      if (cur[j + 1] > top) top = cur[j + 1];
    }
    if (loose && grabbed < 0 && !down && top < floor) { down = true; group.visible = false; onDown(); }
  }

  // ----- drawing -----
  let scale = 100, centre = 0, floor = -10, width = 0, height = 0;
  function resize() {
    const m = measure();
    width = host.clientWidth;
    height = host.clientHeight;
    if (!width || !height) return;
    scale = m.scale;
    centre = height / 2 - m.top - (SHEET_H / 2) * scale;
    floor = (-height / 2 - centre) / scale - 0.3;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = (2 * Math.atan(height / 2 / EYE) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    group.scale.setScalar(scale);
    group.position.y = centre;
    draw();
  }
  function draw() {
    (pos.array as Float32Array).set(cur);
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
    renderer.render(scene, camera);
  }

  let frame = 0, last = 0, owed = 0, seen = true;
  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    owed = Math.min(owed + (now - last) / 1000, STEP * 4);
    last = now;
    let moved = false;
    while (owed >= STEP) { step(); owed -= STEP; moved = true; if (down) break; }
    if (moved) draw();
    if (down) run();
  }
  // It only runs while someone can see it and there is something to see.
  function run() {
    const on = seen && !document.hidden && !down;
    if (on && !frame) { last = performance.now(); owed = 0; frame = requestAnimationFrame(loop); }
    if (!on && frame) { cancelAnimationFrame(frame); frame = 0; }
  }
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
  watch.observe(host);
  document.addEventListener('visibilitychange', run);

  // ----- the pointer -----
  const point = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left - width / 2) / scale, y: (height / 2 - (e.clientY - r.top) - centre) / scale };
  };
  const nearest = (p: { x: number; y: number }) => {
    let best = -1, far = 0.03;
    for (let i = 0; i < N; i++) { const d = (cur[i * 3] - p.x) ** 2 + (cur[i * 3 + 1] - p.y) ** 2; if (d < far) { far = d; best = i; } }
    return best;
  };
  let before = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || down) return;
    const p = point(e);
    if (grabbed >= 0) { hand.x = p.x; hand.y = p.y; return; }
    // A passing pointer stirs the paper.
    breeze.push = Math.min(14, breeze.push + Math.hypot(p.x - before.x, p.y - before.y) * 12);
    breeze.x = p.x;
    breeze.y = p.y;
    before = p;
    canvas.style.cursor = nearest(p) >= 0 ? 'grab' : '';
  };
  const onGrab = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || e.button !== 0 || down) return;
    const p = point(e);
    const i = nearest(p);
    if (i < 0 || fixed[i]) return;
    e.preventDefault();
    grabbed = i;
    hand.x = p.x;
    hand.y = p.y;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  };
  const onRelease = () => { grabbed = -1; canvas.style.cursor = ''; };
  // On a touch screen a drag scrolls the page, so a tap takes the sheet down.
  const onTap = (e: MouseEvent) => {
    if ((e as PointerEvent).pointerType === 'touch' && nearest(point(e as PointerEvent)) >= 0) api.takeDown();
  };
  const onContextLost = (e: Event) => { e.preventDefault(); onLost(); };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onGrab);
  canvas.addEventListener('pointerup', onRelease);
  canvas.addEventListener('pointercancel', onRelease);
  canvas.addEventListener('click', onTap);
  canvas.addEventListener('webglcontextlost', onContextLost);

  let second = 0;
  const api: SheetScene = {
    // One pin, then the other, so the sheet swings before it drops.
    takeDown() {
      const first = held[0] ? 0 : 1;
      letGo(first);
      window.clearTimeout(second);
      if (held[1]) second = window.setTimeout(() => letGo(1), 420);
    },
    pinUp() { window.clearTimeout(second); hang(); run(); },
    resize,
    dispose() {
      window.clearTimeout(second);
      cancelAnimationFrame(frame);
      frame = 0;
      watch.disconnect();
      document.removeEventListener('visibilitychange', run);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      geometry.dispose();
      paper.dispose();
      shade.dispose();
      print.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
  hang(startDown);
  resize();
  run();
  return api;
}

// A hex colour as the linear-light numbers the shader works in.
function back(hex: string) {
  return [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).toFixed(4);
  }).join(', ');
}
