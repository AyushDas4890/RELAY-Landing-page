// The town: a field of soft blocks that rise and fall, lit by one low sun that throws real shadows. Behind a product
// window it is a landscape the pointer lifts; in the day section the sun is the logo's loose pixel, it crosses the sky
// as the clock runs, and the windows come on in the evening.
import {
  Color, DirectionalLight, Fog, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, SRGBColorSpace, Vector2, Vector3, Plane, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Scene3D } from './SceneCanvas.tsx';

export interface TownOptions {
  /** 0 is nine in the morning, 1 is five in the afternoon; read every frame. */
  time: { at: number };
  /** The day section: a low town with a sun in the sky. Otherwise the blocks open a valley for what stands in front. */
  day?: boolean;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c); };
// Low and high block colours, sky at the horizon and sunlight, at nine, around noon and at dusk.
const HOURS = [
  { low: '#ff8a4a', high: '#ffc08c', deep: '#f4572f', sky: '#ffeedd', sun: '#ffdcb0', power: 2.5 },
  { low: '#f8533a', high: '#ff9b5c', deep: '#e23a4c', sky: '#fbdfd8', sun: '#fff0dc', power: 2.9 },
  { low: '#c22a55', high: '#f2604f', deep: '#8e1c4c', sky: '#f6cfd6', sun: '#ff9d7a', power: 2.2 },
].map((h) => ({ low: new Color(h.low), high: new Color(h.high), deep: new Color(h.deep), sky: new Color(h.sky), sun: new Color(h.sun), power: h.power }));
type Hour = (typeof HOURS)[number];
const mixHour = (t: number, into: Hour): Hour => {
  const a = HOURS[t < 0.5 ? 0 : 1], b = HOURS[t < 0.5 ? 1 : 2], k = t < 0.5 ? t * 2 : t * 2 - 1;
  for (const c of ['low', 'high', 'deep', 'sky', 'sun'] as const) into[c].copy(a[c]).lerp(b[c], k);
  into.power = a.power + (b.power - a.power) * k;
  return into;
};
const noise = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };

export function createTown(canvas: HTMLCanvasElement, still: boolean, { time, day = false }: TownOptions): Scene3D {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(day ? 26 : 30, 1, 0.1, 120);
  const hour = mixHour(time.at, { low: new Color(), high: new Color(), deep: new Color(), sky: new Color(), sun: new Color(), power: 1 });
  scene.fog = new Fog(hour.sky, day ? 24 : 20, day ? 44 : 40);

  // Odd, so a block and not a gap stands on the camera's axis.
  const NX = day ? 41 : 35, NZ = day ? 12 : 16, TALL = 9, count = NX * NZ;
  // One tall rounded block per place, sunk so that only its top shows: the corners keep their radius at any height.
  const blocks = new InstancedMesh(new RoundedBoxGeometry(0.985, TALL, 0.985, 3, 0.2), new MeshStandardMaterial({ roughness: 0.62, metalness: 0 }), count);
  blocks.castShadow = blocks.receiveShadow = true;
  blocks.frustumCulled = false;
  scene.add(blocks);

  const windows = day ? new InstancedMesh(new PlaneGeometry(0.2, 0.26), new MeshBasicMaterial({ color: '#ffe2a8', transparent: true, opacity: 0, fog: true }), 260) : null;
  if (windows) { windows.frustumCulled = false; scene.add(windows); }

  const sunlight = new DirectionalLight('#fff', 2.6);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(2048, 2048);
  Object.assign(sunlight.shadow.camera, { left: -24, right: 24, top: 16, bottom: -16, near: 1, far: 80 });
  sunlight.shadow.bias = -0.0006;
  sunlight.shadow.normalBias = 0.05;
  sunlight.shadow.radius = 5;
  const air = new HemisphereLight('#fff4ea', '#ff7a52', 1.6);
  // A soft light from beside the camera keeps the faces we see in the logo's colours instead of brown.
  const fill = new DirectionalLight('#ffd9c2', 1.5);
  fill.position.set(-3, 5, 16);
  scene.add(sunlight, sunlight.target, air, fill);

  // The baton as the sun: a soft cube that turns as it goes.
  const sun = day ? new Mesh(new RoundedBoxGeometry(1.9, 1.9, 1.9, 5, 0.42), new MeshStandardMaterial({ color: '#ff8a45', emissive: '#ff6a2c', emissiveIntensity: 0.55, roughness: 0.5, fog: false })) : null;
  if (sun) scene.add(sun);

  const at = Array.from({ length: count }, (_, i) => {
    const x = i % NX, z = Math.floor(i / NX);
    return { x: x - (NX - 1) / 2, z: -z, seed: noise(x, z), tower: noise(x * 3.1 + 7, z * 1.7 + 3), h: still ? 0 : -3 - noise(z, x) * 2, v: 0 };
  });
  const m = new Matrix4(), tint = new Color(), ray = new Raycaster(), ground = new Plane(new Vector3(0, 1, 0), 0), point = new Vector3(), ndc = new Vector2();
  let hover: { x: number; z: number } | null = null, w = 1, h = 1, seen = time.at, tilt = 0;

  const rest = (b: (typeof at)[number], now: number) => {
    const wave = Math.sin(b.x * 0.42 + now * 0.5) * 0.35 + Math.sin(b.z * 0.7 - now * 0.36 + b.x * 0.16) * 0.35;
    if (day) {
      // Low at the front and on the left, where the words are; towers at the back right.
      const back = clamp(-b.z / NZ), right = smooth((b.x / NX + 0.5) * 2 - 0.85);
      return 0.15 + b.seed * 0.5 + wave * 0.35 + (b.tower > 0.7 ? (0.25 + 2.1 * right) * (0.35 + back) * 1.2 : 0);
    }
    const side = clamp((Math.abs(b.x) - 5.5) / 9);
    return -0.6 + b.seed * 0.7 + wave * 0.8 + side ** 1.3 * 4.6 + (b.tower > 0.8 ? 0.9 * (0.3 + side) : 0) - b.z * 0.1;
  };

  return {
    resize(width, height) {
      w = width; h = height;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    move(x, y) {
      ndc.set((x / w) * 2 - 1, 1 - (y / h) * 2);
      ray.setFromCamera(ndc, camera);
      hover = ray.ray.intersectPlane(ground, point) ? { x: point.x, z: clamp(point.z, -NZ, 1) } : null;
      tilt = ndc.x;
    },
    leave() { hover = null; tilt = 0; },
    frame(now, dt) {
      seen += (time.at - seen) * (still ? 1 : 1 - Math.exp(-dt * 6));
      mixHour(seen, hour);
      (scene.fog as Fog).color.copy(hour.sky);
      air.color.copy(hour.sky);
      air.intensity = 1.7 - seen * 0.35;
      sunlight.color.copy(hour.sun);
      sunlight.intensity = hour.power;
      // East to west: long shadows at both ends of the day, short ones at noon.
      const arc = (seen - 0.5) * 2, rise = Math.cos(arc * 1.25);
      sunlight.position.set(arc * 22, 4.5 + rise * 13, 7 - NZ / 2);
      sunlight.target.position.set(0, 0, -NZ / 2);

      at.forEach((b, i) => {
        let goal = rest(b, still ? 0 : now);
        if (hover) goal += Math.exp(-((b.x - hover.x) ** 2 + (b.z - hover.z) ** 2) / 5) * (day ? 1.4 : 2.1);
        if (still) b.h = goal;
        else { b.v += ((goal - b.h) * 46 - b.v * 7.5) * dt; b.h += b.v * dt; }
        m.makeTranslation(b.x, b.h - TALL / 2, b.z);
        blocks.setMatrixAt(i, m);
        const high = clamp((b.h + 0.2) / (day ? 3.2 : 5));
        tint.copy(hour.low).lerp(hour.high, high).lerp(hour.deep, b.seed * 0.28 * (1 - high));
        blocks.setColorAt(i, tint);
      });
      blocks.instanceMatrix.needsUpdate = true;
      if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;

      if (windows) {
        const lit = smooth((seen - 0.62) / 0.3);
        (windows.material as MeshBasicMaterial).opacity = lit;
        windows.visible = lit > 0.01;
        let n = 0;
        for (const b of at) {
          if (b.tower <= 0.7 || b.h < 0.75) continue;
          for (let k = 0; k < 4 && n < 260; k++) {
            if (noise(b.x + k * 5.3, b.z - k) < 0.42) continue;
            m.makeTranslation(b.x + (k % 2 ? 0.2 : -0.2), b.h - 0.42 - Math.floor(k / 2) * 0.46, b.z + 0.497);
            windows.setMatrixAt(n++, m);
          }
        }
        windows.count = n;
        windows.instanceMatrix.needsUpdate = true;
      }
      if (sun) {
        const wide = 9 * Math.min(1.45, camera.aspect / 1.2);
        // At nine it is still behind the blocks, so that it rises past the first hour's words instead of sitting on them.
        const early = Math.max(0, 1 - (seen - 0.07) / 0.08);
        sun.position.set(arc * wide, -0.8 + Math.max(0, rise) ** 1.2 * 7.4 - early * 4.5, -NZ - 1);
        sun.rotation.set(seen * 5 + (still ? 0 : now * 0.12), seen * 7 + (still ? 0.6 : now * 0.17), 0);
        const mat = sun.material as MeshStandardMaterial;
        mat.color.copy(hour.high);
        mat.emissive.copy(hour.low);
      }

      const lean = still ? 0 : tilt;
      camera.position.x += ((day ? 0 : lean * 1.6) - camera.position.x) * (still ? 1 : 1 - Math.exp(-dt * 3));
      if (day) { camera.position.y = 5.8; camera.position.z = 20; camera.lookAt(camera.position.x * 0.5, 5.1, -NZ / 2); }
      else { camera.position.y = 8.2; camera.position.z = 15.5; camera.lookAt(camera.position.x * 0.4, 1.7, -NZ / 2 + 1); }
      renderer.render(scene, camera);
    },
    dispose() {
      for (const o of [blocks, windows, sun]) { o?.geometry.dispose(); (o?.material as MeshStandardMaterial | undefined)?.dispose(); }
      blocks.dispose(); windows?.dispose();
      sunlight.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
