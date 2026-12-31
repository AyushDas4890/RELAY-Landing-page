// What the three scenes share to stay light: how many pixels to draw, shaders that compile without holding the page up,
// and where an element is on screen without measuring it on every pointer event.
import { BackSide, BufferAttribute, BufferGeometry, MeshDepthMaterial, Scene, WebGLRenderTarget, type Camera, type DirectionalLight, type Material, type Mesh, type WebGLRenderer } from 'three';
import { qualityScale } from '../frameBudget.ts';

/** Pixels in one scene. Integrated graphics fill about this many, lit and shadowed, in half a frame. */
const PIXELS = 1_500_000;
/** Pixel ratio for a canvas of this size: sharp where the scene is small, never over the budget where it is large. */
export const pixelRatio = (w: number, h: number, most: number) => Math.min(devicePixelRatio || 1, most, Math.sqrt(PIXELS / Math.max(1, w * h))) * qualityScale();

/** The material that draws shadow maps. Ours instead of three's own, so that `warm` can compile it ahead of time. */
export const shadowInk = () => new MeshDepthMaterial({ side: BackSide });

const wait = (ms: number) => new Promise<void>((done) => { window.setTimeout(done, ms); });
interface Program { isReady(): boolean }
/** A layer nothing uses but `warm`. */
const SOLO = 7;

/** Compiles every program a scene needs, a material at a time, and waits for the driver between pauses. The scene has
 *  to be complete, with its lights and instance colours, or the first frame would ask for different programs. */
export function* warm(renderer: WebGLRenderer, scene: Scene, camera: Camera, caster: Mesh): Generator<unknown, void> {
  // The shadow pass draws into a target, which makes it a different program from the same material on the screen.
  const target = new WebGLRenderTarget(1, 1), own = caster.material;
  caster.material = caster.customDepthMaterial!;
  renderer.setRenderTarget(target);
  renderer.compile(caster, camera, new Scene());
  renderer.setRenderTarget(null);
  caster.material = own;
  target.dispose();
  yield;
  const done = new Set<Material>(), meshes: Mesh[] = [];
  scene.traverse((o) => { if ((o as Mesh).isMesh) meshes.push(o as Mesh); });
  for (const mesh of meshes) {
    const material = mesh.material as Material;
    if (done.has(material)) continue;
    done.add(material);
    renderer.compile(mesh, camera, scene);
    yield;
  }
  while (!(renderer.info.programs as unknown as Program[]).every((p) => p.isReady())) yield wait(16);
  // The driver does its own share of the work at the first use of each: first the shadow map alone, then one mesh for
  // each material, through a camera that sees nothing else.
  const probe = camera.clone(), lights: DirectionalLight[] = [];
  probe.layers.set(SOLO);
  scene.traverse((o) => { if ((o as DirectionalLight).isLight) { lights.push(o as DirectionalLight); o.layers.enable(SOLO); } });
  const shadows = (on: boolean) => { for (const l of lights) if (l.shadow) { if (on) l.shadow.camera.layers.enable(SOLO); else l.shadow.camera.layers.disable(SOLO); } };
  shadows(true);
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, probe);
  shadows(false);
  yield;
  for (const mesh of meshes) {
    if (!done.delete(mesh.material as Material)) continue;
    const { visible } = mesh;
    mesh.visible = true;
    mesh.layers.enable(SOLO);
    renderer.render(scene, probe);
    mesh.layers.disable(SOLO);
    mesh.visible = visible;
    yield;
  }
  for (const l of lights) l.layers.disable(SOLO);
}

/** An upright block with soft top edges and no underside, for blocks that stand in the ground. The same silhouette as
 *  three's RoundedBoxGeometry with three steps to a corner, for a quarter of the triangles. */
export function standingBlock(width: number, tall: number, radius: number, steps = 3): BufferGeometry {
  const around = 4 * (steps + 1), inner = width / 2 - radius, spots: number[] = [], normals: number[] = [], index: number[] = [];
  const ring = (y: number, lift: number) => {
    const flat = Math.cos(lift), up = Math.sin(lift);
    for (let i = 0; i < around; i++) {
      const corner = Math.floor(i / (steps + 1)), turn = ((corner + (i % (steps + 1)) / steps) * Math.PI) / 2, c = Math.cos(turn), s = Math.sin(turn);
      const cx = corner === 0 || corner === 3 ? inner : -inner, cz = corner < 2 ? inner : -inner;
      spots.push(cx + c * flat * radius, y + up * radius, cz + s * flat * radius);
      normals.push(c * flat, up, s * flat);
    }
  };
  ring(-tall / 2, 0);
  for (let k = 0; k <= steps; k++) ring(tall / 2 - radius, (k / steps) * (Math.PI / 2));
  for (let r = 0; r <= steps; r++) for (let i = 0; i < around; i++) {
    const a = r * around + i, b = r * around + ((i + 1) % around);
    index.push(a, a + around, b, b, a + around, b + around);
  }
  const top = (steps + 1) * around;
  for (let i = 1; i < around - 1; i++) index.push(top, top + i + 1, top + i);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  g.setIndex(index);
  return g;
}

/** Where an element is in the window, measured again only after something scrolled or changed size. */
export function boxOf(el: Element): { get(): DOMRect; stop(): void } {
  let box: DOMRect | null = null;
  const forget = () => { box = null; };
  const sizes = new ResizeObserver(forget);
  sizes.observe(el);
  window.addEventListener('scroll', forget, { capture: true, passive: true });
  window.addEventListener('resize', forget);
  return {
    get: () => (box ??= el.getBoundingClientRect()),
    stop() { sizes.disconnect(); window.removeEventListener('scroll', forget, { capture: true }); window.removeEventListener('resize', forget); },
  };
}
