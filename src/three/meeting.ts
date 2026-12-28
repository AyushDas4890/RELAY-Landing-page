// The Monday meeting as a wall of soft blocks. The pointer knocks blocks out of it; enough of them and the rest comes
// down, tumbles and settles, then every block climbs back turned round: the back of the wall is the thread that
// replaces the meeting.
import {
  AmbientLight, DirectionalLight, Euler, Group, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Plane,
  PlaneGeometry, Quaternion, Raycaster, Scene, ShadowMaterial, SRGBColorSpace, Texture, Vector2, Vector3, WebGLRenderer, BufferAttribute, BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Scene3D } from './SceneCanvas.tsx';
import { pixelRatio, shadowInk, warm } from './stage.ts';

export type MeetingState = 'up' | 'falling' | 'thread';
export interface MeetingControl { set(up: boolean): void; onState(s: MeetingState): void }

const COLS = 12, ROWS = 5, FLOOR = -2.5;
const DISPLAY = '"Familjen Grotesk", "Figtree", sans-serif', BODY = 'Figtree, sans-serif';

// Both faces of the wall and the three plain colours of the other sides, in one picture: with a single material a block
// is one thing to draw instead of six. Each block shows its own piece of each face. The faces are painted at 2400 by
// 1000 and scaled down to fit.
const SHEET = { w: 1536, h: 1296, scale: 1536 / 2400, back: 648, plain: 1292 }, PLAIN = ['#ffb27c', '#ff8a48', '#e23f4c'];
type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void;
function paintOn(g: CanvasRenderingContext2D, top: number, paint: Paint) {
  g.save();
  g.setTransform(SHEET.scale, 0, 0, SHEET.scale, 0, top);
  paint(g, 2400, 1000);
  g.restore();
}
const front: Paint = (g, w, h) => {
  const fill = g.createLinearGradient(0, 0, 0, h);
  for (const [at, c] of [[0, '#ff8a48'], [0.35, '#fa5f31'], [0.6, '#f14344'], [1, '#d63560']] as const) fill.addColorStop(at, c);
  g.fillStyle = fill;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#fffaf5';
  g.font = `600 58px ${DISPLAY}`;
  g.fillText('Every Monday, 10:00 to 11:00', 110, 150);
  g.textAlign = 'right';
  g.fillText('Everyone', w - 110, 150);
  g.textAlign = 'left';
  g.font = `500 270px ${DISPLAY}`;
  if ('letterSpacing' in g) g.letterSpacing = '-11px';
  g.fillText('Weekly status', 96, 640);
  g.fillText('meeting', 96, 880);
};
const LINES = [['Ken', 'Yesterday: export fix. Today: release notes.', '#ff8a48'], ['Maya', 'Yesterday: launch plan. Today: press kit.', '#f14344'], ['Priya', 'Today: pricing page. Blockers: none.', '#c22a55']] as const;
const back: Paint = (g, w, h) => {
  g.fillStyle = '#fff4e9';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#6a574e';
  g.font = `500 54px ${BODY}`;
  g.fillText('# product-team, 3 replies', 110, 122);
  // One reply to a row of blocks, so no line of text runs along a joint.
  LINES.forEach(([who, text, color], i) => {
    const middle = (i + 1.5) * (h / ROWS);
    g.fillStyle = color;
    g.beginPath(); g.roundRect(100, middle - 66, 132, 132, 38); g.fill();
    g.fillStyle = '#fffaf5';
    g.font = `500 78px ${DISPLAY}`;
    g.textAlign = 'center';
    g.fillText(who[0], 166, middle + 26);
    g.textAlign = 'left';
    g.fillStyle = '#1d1210';
    g.font = `600 74px ${DISPLAY}`;
    g.fillText(who, 280, middle + 24);
    g.font = `400 70px ${BODY}`;
    g.fillText(text, 520, middle + 24);
  });
};

interface Block { mesh: Mesh; home: Vector3; v: Vector3; spin: Vector3; mode: 'wall' | 'loose' | 'climb'; wait: number; facing: Quaternion }

export function createMeeting(canvas: HTMLCanvasElement, still: boolean, control: MeetingControl): Scene3D {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  // While the wall stands its shadow hardly moves: every second frame is enough.
  renderer.shadowMap.autoUpdate = false;
  const scene = new Scene(), camera = new PerspectiveCamera(28, 1, 0.1, 80), wall = new Group();
  scene.add(wall);

  const key = new DirectionalLight('#fff3e4', 2.5);
  key.position.set(-6, 10, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 34 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; key.shadow.radius = 3;
  scene.add(key, new AmbientLight('#fff0e6', 1.55));
  const floor = new Mesh(new PlaneGeometry(60, 40), new ShadowMaterial({ color: '#5a2010', opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR;
  floor.receiveShadow = true;
  scene.add(floor);

  const sheet = document.createElement('canvas');
  sheet.width = SHEET.w; sheet.height = SHEET.h;
  // Not turned over on the way in, which is the slow part of sending a picture; the blocks read it from the top down.
  const map = new Texture();
  map.flipY = false;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const skin = new MeshStandardMaterial({ map, roughness: 0.62 }), ink = shadowInk(), shape = new RoundedBoxGeometry(0.985, 0.985, 0.985, 3, 0.15);
  const UPRIGHT = new Quaternion(), ROUND = new Quaternion().setFromEuler(new Euler(0, Math.PI, 0));

  const blocks: Block[] = Array.from({ length: COLS * ROWS }, (_, i) => {
    const c = i % COLS, r = Math.floor(i / COLS);
    // Every block has the same shape and its own piece of the picture.
    const geometry = new BufferGeometry(), spot = shape.attributes.position, uv = new BufferAttribute(new Float32Array(spot.count * 2), 2);
    geometry.setAttribute('position', spot); geometry.setAttribute('normal', shape.attributes.normal); geometry.setAttribute('uv', uv);
    for (const g of shape.groups) {
      const side = g.materialIndex!, near = side === 4;
      for (let k = g.start; k < g.start + g.count; k++) {
        // Right and left, top, bottom: the middle of a plain patch.
        if (side < 4) { uv.setXY(k, ((side < 2 ? 1 : side === 2 ? 0 : 2) + 0.5) / 3, SHEET.plain / SHEET.h); continue; }
        // Taken from where each corner is, not from the box's own mapping, so letters run on across the joints. The wall
        // turns as a whole when it comes back, so the far face reads its columns the other way.
        const down = ((r + 0.5 - spot.getY(k)) / ROWS) * 1000 * SHEET.scale + (near ? 0 : SHEET.back);
        uv.setXY(k, ((near ? c : COLS - 1 - c) + 0.5 + (near ? 1 : -1) * spot.getX(k)) / COLS, down / SHEET.h);
      }
    }
    const mesh = new Mesh(geometry, skin);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.customDepthMaterial = ink;
    const home = new Vector3(c - (COLS - 1) / 2, (ROWS - 1) / 2 - r, 0);
    mesh.position.copy(home);
    wall.add(mesh);
    return { mesh, home, v: new Vector3(), spin: new Vector3(), mode: 'wall', wait: 0, facing: UPRIGHT };
  });

  let state: MeetingState = 'up', since = 0, loose = 0, w = 1, h = 1, lean = 0, last: Vector3 | null = null, frames = 0;
  const ray = new Raycaster(), face = new Plane(new Vector3(0, 0, 1), -0.5), ndc = new Vector2(), hit = new Vector3(), turn = new Quaternion(), gap = new Vector3(), aim = new Vector3(), euler = new Euler();
  const standing = (b: Block) => b.mode === 'wall' && b.wait <= 0;
  const say = (s: MeetingState) => { if (s === state) return; state = s; since = 0; control.onState(s); };
  const drop = (b: Block, vx: number, vy: number, vz: number) => {
    if (b.mode !== 'wall') return;
    b.mode = 'loose'; loose++;
    b.v.set(vx + (Math.random() - 0.5) * 2, vy + Math.random() * 2, vz + 0.6 + Math.random() * 2);
    b.spin.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(11);
  };
  const collapse = () => {
    if (state !== 'up') return;
    say('falling');
    for (const b of blocks) if (b.mode === 'wall') b.wait = (b.home.y + 2) * 0.05 + Math.random() * 0.22 + 0.001;
  };
  // Every block home again: turned to the thread, or to the meeting.
  const climb = (facing: Quaternion, quick: boolean) => {
    for (const b of blocks) {
      b.mode = 'climb'; b.facing = facing;
      b.wait = quick ? 0 : (b.home.x + COLS / 2) * 0.045 + (ROWS / 2 - b.home.y) * 0.03;
      if (still) { place(b); b.mode = 'wall'; }
    }
    loose = 0;
  };
  const goal = (b: Block) => aim.set(b.facing === ROUND ? -b.home.x : b.home.x, b.home.y, 0);
  const place = (b: Block) => { b.mesh.position.copy(goal(b)); b.mesh.quaternion.copy(b.facing); };
  control.set = (up) => {
    if (up) { climb(UPRIGHT, still); say('up'); } else if (still) { climb(ROUND, true); say('thread'); } else collapse();
    // Nothing else would draw the new side: with reduced motion no frames run.
    if (still && frames) draw();
  };
  const poke = (x: number, y: number, reach: number, force: number) => {
    if (state !== 'up' || still) return;
    ndc.set((x / w) * 2 - 1, 1 - (y / h) * 2);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(face, hit)) return;
    const vx = last ? (hit.x - last.x) * force : 0, vy = last ? (hit.y - last.y) * force : 0, moved = last ? hit.distanceTo(last) : 1;
    last = hit.clone();
    if (force && moved < 0.05) return;
    for (const b of blocks) if (b.mode === 'wall' && Math.hypot(b.mesh.position.x - hit.x, b.mesh.position.y - hit.y) < reach) drop(b, Math.max(-9, Math.min(9, vx)), Math.max(-6, Math.min(8, vy)), 1);
    if (loose > blocks.length * 0.2) collapse();
  };

  const draw = () => { renderer.shadowMap.needsUpdate = still || state === 'falling' || frames % 2 === 0; frames++; renderer.render(scene, camera); };

  return {
    *prepare() {
      // Drawn on the processor, or the picture would have to come back from the graphics card on its way to WebGL.
      const g = sheet.getContext('2d', { willReadFrequently: true })!;
      PLAIN.forEach((color, i) => { g.fillStyle = color; g.fillRect((i * SHEET.w) / 3, SHEET.plain - 4, SHEET.w / 3 + 1, 8); });
      paintOn(g, 0, front);
      yield;
      paintOn(g, SHEET.back, back);
      yield;
      yield createImageBitmap(sheet).then((ready) => { map.image = ready; map.needsUpdate = true; });
      renderer.initTexture(map);
      yield;
      yield* warm(renderer, scene, camera, blocks[0].mesh);
    },
    calm: () => lean === 0 && blocks.every(standing),
    resize(width, height) {
      w = width; h = height;
      renderer.setPixelRatio(pixelRatio(w, h, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Far enough back that the whole wall fits, however narrow the screen.
      const half = Math.tan((camera.fov * Math.PI) / 360);
      camera.position.set(0, 1.5, Math.max(7.9 / (half * camera.aspect), 3.7 / half) + 0.5);
      camera.lookAt(0, -0.25, 0);
      camera.updateProjectionMatrix();
    },
    move(x, y, e) {
      lean = (x / w) * 2 - 1;
      // A finger scrolling past does no damage; a press does.
      if (e.pointerType === 'mouse') poke(x, y, 0.62, 16);
    },
    leave() { lean = 0; last = null; },
    press(x, y) { last = null; poke(x, y, 1.35, 0); },
    frame(now, dt) {
      since += dt;
      const steps = 2, d = dt / steps;
      if (!blocks.every(standing)) for (let s = 0; s < steps; s++) {
        for (const b of blocks) {
          const p = b.mesh.position;
          if (b.wait > 0) {
            b.wait -= d;
            if (b.wait <= 0 && b.mode === 'wall') drop(b, 0, 0, 0);
            if (b.wait > 0) continue;
          }
          if (b.mode === 'loose') {
            b.v.y -= 21 * d;
            p.addScaledVector(b.v, d);
            const speed = b.spin.length();
            if (speed > 0.01) b.mesh.quaternion.premultiply(turn.setFromAxisAngle(gap.copy(b.spin).divideScalar(speed), speed * d));
            if (p.y < FLOOR + 0.5) {
              p.y = FLOOR + 0.5;
              if (b.v.y < 0) b.v.y *= -0.34;
              b.v.x *= 0.9; b.v.z *= 0.9;
              // The rubble stays on the stage.
              if (Math.abs(p.x) > 7.4) b.v.x -= Math.sign(p.x) * 9 * d;
              if (p.z > 1.8) b.v.z -= 9 * d;
              b.spin.multiplyScalar(0.86);
              settle(b, d);
            }
          } else if (b.mode === 'climb') {
            goal(b);
            b.v.addScaledVector(gap.copy(aim).sub(p), 74 * d).multiplyScalar(Math.exp(-12.5 * d));
            p.addScaledVector(b.v, d);
            b.mesh.quaternion.slerp(b.facing, 1 - Math.exp(-7.5 * d));
            if (p.distanceTo(aim) < 0.004 && b.v.length() < 0.02) { place(b); b.v.set(0, 0, 0); b.mode = 'wall'; }
          }
        }
        // Blocks push each other apart as if they were round, which is near enough at this size and speed.
        for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
          const a = blocks[i], b = blocks[j];
          if (a.mode !== 'loose' || b.mode !== 'loose') continue;
          gap.copy(b.mesh.position).sub(a.mesh.position);
          const far = gap.length() || 0.01;
          if (far >= 1.04) continue;
          gap.divideScalar(far);
          const deep = (1.04 - far) * 0.5, closing = Math.min(0, b.v.dot(gap) - a.v.dot(gap));
          a.mesh.position.addScaledVector(gap, -deep); b.mesh.position.addScaledVector(gap, deep);
          a.v.addScaledVector(gap, closing * 0.55); b.v.addScaledVector(gap, -closing * 0.55);
          a.spin.multiplyScalar(0.985); b.spin.multiplyScalar(0.985);
        }
      }
      if (state === 'falling' && since > 2.1) { climb(ROUND, false); say('thread'); }
      const free = still ? 0 : 1, sway = state === 'falling' ? 0 : 1;
      wall.rotation.y += ((lean * 0.16 + Math.sin(now * 0.4) * 0.05) * free * sway - wall.rotation.y) * (still ? 1 : 1 - Math.exp(-dt * 4));
      draw();
    },
    dispose() {
      for (const b of blocks) b.mesh.geometry.dispose();
      shape.dispose(); skin.dispose(); ink.dispose(); map.dispose();
      (map.image as ImageBitmap | null)?.close?.();
      floor.geometry.dispose();
      (floor.material as ShadowMaterial).dispose();
      key.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };

  // A block that has nearly stopped rolls onto its nearest face instead of balancing on an edge.
  function settle(b: Block, d: number) {
    const e = euler.setFromQuaternion(b.mesh.quaternion), q = Math.PI / 2;
    turn.setFromEuler(e.set(Math.round(e.x / q) * q, e.y, Math.round(e.z / q) * q));
    b.mesh.quaternion.slerp(turn, 1 - Math.exp(-9 * d));
  }
}
