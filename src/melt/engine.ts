// The melt: Relay's soft pixels, drawn the way the logo is made. Every cell is a blurred box added into one field,
// and the shape is wherever the field passes one half. Boxes that share an edge add up to a perfectly straight one,
// a corner on its own rounds off, two corners that meet leave a fillet, and two that only touch keep a thin neck.
// Two passes of plain WebGL2: cells into a field texture, then the field into colour. No library.
// The second pass has two forms: flat, and a relief that walks each pixel's ray through the field as if it were a solid
// slab, so the same shapes can be turned in space, lit, and throw a shadow on the page.
import { hasGraphicsChip } from '../graphics.ts';
import { qualityScale } from '../frameBudget.ts';

export interface Stop { at: number; color: string }
export type Palette = Stop[];

// The logo's gradient, read off the artwork: on light paper, and its darker cut for a night background.
export const DAY: Palette = [
  { at: 0, color: '#ffb880' }, { at: 0.26, color: '#ff7c38' }, { at: 0.45, color: '#fa5f31' },
  { at: 0.62, color: '#f14344' }, { at: 0.8, color: '#de3762' }, { at: 1, color: '#d95a8e' },
];
export const NIGHT: Palette = [
  { at: 0, color: '#d98a4e' }, { at: 0.26, color: '#fa7733' }, { at: 0.45, color: '#fa5f31' },
  { at: 0.62, color: '#f04243' }, { at: 0.8, color: '#d22c54' }, { at: 1, color: '#96174b' },
];
const STOPS = 6;

export const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export function mixPalettes(a: Palette, b: Palette, t: number): Palette {
  const hex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return a.map((s, i) => {
    const p = rgb(s.color), q = rgb(b[i].color);
    return { at: s.at + (b[i].at - s.at) * t, color: `#${p.map((v, k) => hex(v + (q[k] - v) * t)).join('')}` };
  });
}

// One cell: its centre and half size in CSS pixels, where its top and bottom edge fall on the palette (0 to 1),
// how far it is lifted toward white, and its weight in the field (cells sharing one spot split it between them).
export const FLOATS = 8;
export class CellBuffer {
  data: Float32Array;
  count = 0;
  constructor(size = 64) { this.data = new Float32Array(size * FLOATS); }
  clear() { this.count = 0; }
  push(cx: number, cy: number, hw: number, hh: number, top: number, bottom: number, lift = 0, weight = 1) {
    if (hw <= 0 || hh <= 0 || weight <= 0) return;
    const at = this.count * FLOATS;
    if (at + FLOATS > this.data.length) { const grown = new Float32Array(this.data.length * 2); grown.set(this.data); this.data = grown; }
    // Written one by one: a list here would be thrown away for every cell of every frame.
    const d = this.data;
    d[at] = cx; d[at + 1] = cy; d[at + 2] = hw; d[at + 3] = hh; d[at + 4] = top; d[at + 5] = bottom; d[at + 6] = lift; d[at + 7] = weight;
    this.count++;
  }
}

const FIELD_VERTEX = `#version 300 es
layout(location=0) in vec2 corner; layout(location=1) in vec4 box; layout(location=2) in vec4 look;
uniform vec2 uSize; uniform float uSoft;
out vec2 vAt; flat out vec4 vBox; flat out vec4 vLook;
void main() {
  vec2 at = box.xy + corner * (box.zw + uSoft * 5.);
  vAt = at - box.xy; vBox = box; vLook = look;
  vec2 clip = at / uSize * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);
}`;
const FIELD_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt; flat in vec4 vBox; flat in vec4 vLook; uniform float uSoft; out vec4 color;
vec2 rise(vec2 x) { return 1. / (1. + exp(-x / uSoft)); }
void main() {
  vec2 f = rise(vAt + vBox.zw) - rise(vAt - vBox.zw);
  float field = f.x * f.y * vLook.w;
  float t = mix(vLook.x, vLook.y, clamp(vAt.y / vBox.w * .5 + .5, 0., 1.));
  color = vec4(t, vLook.z, 0., 1.) * field;
}`;
const SHAPE_VERTEX = `#version 300 es
layout(location=0) in vec2 corner; out vec2 uv;
void main() { uv = corner * .5 + .5; gl_Position = vec4(corner, 0., 1.); }`;
const SHAPE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; uniform sampler2D uField; uniform vec4 uStops[${STOPS}]; out vec4 color;
void main() {
  vec4 f = texture(uField, uv);
  float edge = max(fwidth(f.a) * .75, .004);
  // A little under one half, so cells that only touch keep a neck as wide as the logo's.
  float shape = smoothstep(.42 - edge, .42 + edge, f.a);
  if (shape <= 0.) discard;
  float t = f.r / max(f.a, .001);
  vec3 c = uStops[0].rgb;
  for (int i = 1; i < ${STOPS}; i++) c = mix(c, uStops[i].rgb, smoothstep(0., 1., clamp((t - uStops[i - 1].a) / (uStops[i].a - uStops[i - 1].a), 0., 1.)));
  c = mix(c, vec3(1.), clamp(f.g / max(f.a, .001), 0., 1.));
  color = vec4(c * shape, shape);
}`;

// The field as a slab: `thick` is half its depth and `lift` how far a lifted cell stands out, both in CSS pixels.
// Texture reads name their level (textureLod): a plain read inside a loop makes Direct3D unroll the whole loop, which
// takes far longer to compile.
const RELIEF_HEAD = `#version 300 es
precision highp float;
in vec2 uv; uniform sampler2D uField; uniform vec2 uSize; uniform mat3 uTurn; uniform vec4 uBox;
uniform float uThick, uGround, uSoft; out vec4 color;
const vec3 LIGHT = normalize(vec3(-.5, .72, .95));
vec4 at(vec2 p) { return textureLod(uField, p / uSize + .5, 0.); }
`;
// The page behind: a wall the slab stands off from, darkened where the slab is between it and the light. It is one wide
// blur, so it is worked out on a small texture of its own and read back between samples.
const SHADOW_FRAGMENT = `${RELIEF_HEAD}
void main() {
  float away = max(uSize.x, uSize.y) * 2.2, r = uSoft * 3. + uGround * .32, shade = 0.;
  vec3 sun = uTurn * LIGHT, wall = uTurn * vec3((uv - .5) * uSize * (1. + (uThick + uGround) / away), -uThick - uGround);
  vec2 q = (wall - sun * (wall.z / sun.z)).xy, out2 = max(uBox.xy - q, q - uBox.zw);
  color = vec4(0.);
  if (max(out2.x, out2.y) > r + uSoft * 2.5) return;
  for (int i = 0; i < 28; i++) { float g = float(i) * 2.4, d = sqrt((float(i) + .5) / 28.) * r; shade += smoothstep(.1, .8, at(q + vec2(cos(g), sin(g)) * d).a); }
  color = vec4(shade / 28.);
}`;
const RELIEF_FRAGMENT = `${RELIEF_HEAD}
uniform sampler2D uShadow; uniform vec4 uStops[${STOPS}]; uniform float uLift, uHigh, uEdge, uShade;
const float CUT = .42;
float top(vec4 f) {
  float e = clamp((f.a - CUT) / .4, 0., 1.);
  return f.a < CUT ? -uThick : uThick - uEdge * (1. - sqrt(1. - (1. - e) * (1. - e))) + uLift * f.g / max(f.a, .001);
}
vec3 tint(float t) {
  vec3 c = uStops[0].rgb;
  for (int i = 1; i < ${STOPS}; i++) c = mix(c, uStops[i].rgb, smoothstep(0., 1., clamp((t - uStops[i - 1].a) / (uStops[i].a - uStops[i - 1].a), 0., 1.)));
  return c;
}
void main() {
  float shade = textureLod(uShadow, uv, 0.).r * uShade;
  vec4 back = vec4(vec3(.36, .13, .07) * shade, shade);
  color = back;
  float away = max(uSize.x, uSize.y) * 2.2;
  vec3 eye = uTurn * vec3(0., 0., away), ray = uTurn * normalize(vec3((uv - .5) * uSize, -away));
  float a = (uHigh - eye.z) / ray.z, b = (-uThick - eye.z) / ray.z, least = (b - a) / 44.;
  // Only the stretch of the ray over the box around the cells can meet anything, and most rays have none.
  vec2 dir = mix(ray.xy, vec2(1e-5), lessThan(abs(ray.xy), vec2(1e-5)));
  vec2 one = (uBox.xy - eye.xy) / dir, two = (uBox.zw - eye.xy) / dir, near = min(one, two), far = max(one, two);
  a = max(a, max(near.x, near.y)); b = min(b, min(far.x, far.y));
  if (a >= b) return;

  // The field itself tells how far off the shape is: it falls away as 1 / (1 + e^(distance / soft)). So the ray takes
  // that distance in one stride (seven tenths of it, as corners read further off than they are), and above the
  // shape a stride that a slope of one and a half could not reach.
  float t = a, before = a, most = 0., run = max(length(ray.xy), 1e-4), fall = abs(ray.z);
  vec3 p = eye + ray * a, best = p; bool hit = false; vec4 f;
  for (int i = 0; i < 46; i++) {
    p = eye + ray * t;
    f = at(p.xy);
    if (f.a > most) { most = f.a; best = p; }
    float go;
    if (f.a > CUT) {
      float gap = p.z - top(f);
      if (gap <= 0.) { hit = true; break; }
      go = gap / (fall + 1.5 * run);
    } else go = uSoft * .7 * (log((1. - f.a) / max(f.a, .002)) - .33) / run;
    if (t >= b) break;
    before = t;
    t = min(t + max(go, least), b);
  }
  if (hit) {
    float lo = before, hi = t;
    for (int i = 0; i < 5; i++) { float m = (lo + hi) * .5; p = eye + ray * m; f = at(p.xy); if (f.a > CUT && p.z <= top(f)) hi = m; else lo = m; }
    p = eye + ray * hi;
  } else p = best;
  float cover = hit ? 1. : smoothstep(CUT - .09, CUT, most);
  if (cover <= 0.) return;

  f = at(p.xy);
  float e = max(1.6, uSoft * .3);
  vec4 r = at(p.xy + vec2(e, 0.)), l = at(p.xy - vec2(e, 0.)), u = at(p.xy + vec2(0., e)), d = at(p.xy - vec2(0., e));
  vec3 n = normalize(vec3(top(l) - top(r), top(d) - top(u), 2. * e)), sun = uTurn * LIGHT;
  // On the sides the slope is endless; there the field itself says which way is out.
  vec2 out2 = vec2(l.a - r.a, d.a - u.a);
  float side = smoothstep(CUT + .1, CUT + .03, f.a);
  if (dot(out2, out2) > 1e-8) n = normalize(mix(n, normalize(vec3(out2, 0.)), side));
  if (dot(n, ray) > 0.) n = normalize(n - ray * dot(n, ray) * 1.01);
  // Toward the light in a few steps, for the shadow one part throws on another.
  float lit = 1., key = max(dot(n, sun), 0.);
  if (key > 0.) for (int i = 1; i < 11; i++) {
    vec3 s = p + n * 2.5 + sun * (float(i) * uThick * .22);
    if (s.z > uHigh) break;
    vec4 g = at(s.xy);
    // How far inside the shape the point is, over how far it has come: near misses darken a little, so edges are soft.
    float into = g.a > CUT - .16 ? smoothstep(-uEdge * .5, uEdge * .5, top(g) - s.z) * smoothstep(CUT - .16, CUT + .1, g.a) : 0.;
    lit = min(lit, 1. - into * .8);
  }
  float deep = clamp((p.z + uThick) / (2. * uThick), 0., 1.);
  // Worked out so that a face square to the viewer comes out in the palette's own colour.
  float glow = (.34 + .3 * max(n.y * .6 + n.z * .5 + .3, 0.) * mix(.55, 1., deep) + .62 * key * lit) / (.34 + .3 * .8 + .62 * LIGHT.z);
  vec3 c = tint(f.r / max(f.a, .001));
  c = mix(c * c * vec3(1.02, .9, .95), c, clamp(glow, 0., 1.)) * mix(.62, 1., clamp(glow, 0., 1.)) * max(glow, 1.);
  float shine = pow(max(dot(reflect(ray, n), sun), 0.), 26.) * lit;
  c += vec3(1., .86, .72) * shine * .2 + vec3(1., .62, .42) * pow(1. - max(dot(n, -ray), 0.), 4.) * .16;
  color = vec4(min(c, 1.), 1.) * cover + back * (1. - cover);
}`;

/** How a relief slab stands: its turn about the two axes, its depth, and how dark its shadow falls (0 for none). */
export interface Pose { x: number; y: number; thick: number; lift: number; shade: number }

export interface Melt {
  /** Drawn without a graphics chip: finished pictures only, because moving ones would hold up the page. */
  readonly flat?: boolean;
  pose?: Pose;
  /** Settles once the shaders are built, and fails if the driver refuses them. Nothing is drawn before that. */
  readonly ready: Promise<void>;
  resize(width: number, height: number): void;
  palette(p: Palette): void;
  /** Softness of the corners in CSS pixels. A corner's radius comes out near 3.5 times this. */
  soft: number;
  draw(cells: CellBuffer): void;
  dispose(): void;
}

// Building is only asked for here. The driver does it on threads of its own, and asking for the result before it is
// there would stop the page until it is.
function program(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram {
  const p = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(p);
  return p;
}

let building = 0;
/** True while some canvas is still building its shaders. The page wipe stays closed over that. */
export const meltsBuilding = () => building > 0;

async function built(gl: WebGL2RenderingContext, programs: WebGLProgram[]) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  building++;
  try {
    // A lost context answers "done" to everything, so this always ends.
    do await new Promise((next) => setTimeout(next, 12));
    while (parallel && !gl.isContextLost() && !programs.every((p) => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR)));
    if (gl.isContextLost()) throw new Error('the drawing context was lost');
    for (const p of programs) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'melt shader did not link');
  } finally { building--; }
}

// Without WebGL2 the cells are still drawn, as separate rounded squares on a 2D canvas.
function flatMelt(canvas: HTMLCanvasElement, soft: number): Melt {
  const g = canvas.getContext('2d')!;
  let ratio = 1, height = 1, stops: Palette = DAY;
  return {
    soft,
    ready: Promise.resolve(),
    flat: true,
    resize(w, h) { ratio = Math.min(devicePixelRatio || 1, 2); height = h; canvas.width = w * ratio; canvas.height = h * ratio; },
    palette(p) { stops = p; },
    draw(cells) {
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      const at = (t: number) => (stops.find((s) => s.at >= t) ?? stops[STOPS - 1]).color;
      for (let i = 0; i < cells.count; i++) {
        const [x, y, hw, hh, top, bottom] = cells.data.subarray(i * FLOATS, i * FLOATS + FLOATS);
        if (y - hh > height) continue;
        g.fillStyle = at((top + bottom) / 2);
        g.beginPath();
        g.roundRect(x - hw, y - hh, hw * 2, hh * 2, Math.min(this.soft * 3, hw, hh));
        g.fill();
      }
    },
    dispose() {},
  };
}

export function createMelt(canvas: HTMLCanvasElement, soft: number, relief = false): Melt {
  const gl = hasGraphicsChip() ? canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' }) : null;
  if (!gl) return flatMelt(canvas, soft);
  const fine = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  const field = program(gl, FIELD_VERTEX, FIELD_FRAGMENT), shape = program(gl, SHAPE_VERTEX, relief ? RELIEF_FRAGMENT : SHAPE_FRAGMENT);
  const shadow = relief ? program(gl, SHAPE_VERTEX, SHADOW_FRAGMENT) : null;
  const vao = gl.createVertexArray(), quad = gl.createBuffer(), cellsBuffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, cellsBuffer);
  for (const [slot, offset] of [[1, 0], [2, 16]]) {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, FLOATS * 4, offset);
    gl.vertexAttribDivisor(slot, 1);
  }
  const plate = () => {
    const texture = gl.createTexture(), target = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return { texture, target, w: 0, h: 0 };
  };
  const fit = (p: ReturnType<typeof plate>, w: number, h: number, float: boolean) => {
    if (p.w === w && p.h === h) return;
    p.w = w; p.h = h;
    gl.bindTexture(gl.TEXTURE_2D, p.texture);
    if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, p.target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, p.texture, 0);
  };
  const fieldPlate = plate(), shadowPlate = shadow && plate();
  let width = 1, height = 1, stops = DAY, on = false;
  // Where each program keeps its settings. Asking waits for the build, so it is done once that is over.
  const spots = (p: WebGLProgram) => {
    const spot = (name: string) => gl.getUniformLocation(p, name);
    return { stops: spot('uStops'), size: spot('uSize'), turn: spot('uTurn'), box: spot('uBox'), thick: spot('uThick'), lift: spot('uLift'), high: spot('uHigh'), edge: spot('uEdge'), ground: spot('uGround'), shade: spot('uShade'), soft: spot('uSoft'), shadow: spot('uShadow') };
  };
  type Spots = ReturnType<typeof spots>;
  let inField: Spots, inShape: Spots, inShadow: Spots | null = null;
  const turn = new Float32Array(9), box = new Float32Array(4);
  const paint = () => { gl.useProgram(shape); gl.uniform4fv(inShape.stops, stops.flatMap((s) => [...rgb(s.color), s.at])); };
  const melt: Melt = {
    soft,
    pose: relief ? { x: 0, y: 0, thick: 30, lift: 0, shade: 0.3 } : undefined,
    ready: built(gl, shadow ? [field, shape, shadow] : [field, shape]).then(() => {
      inField = spots(field); inShape = spots(shape); inShadow = shadow && spots(shadow);
      on = true;
      paint();
      gl.uniform1i(inShape.shadow, 1);
    }),
    resize(w, h) {
      width = Math.max(1, w); height = Math.max(1, h);
      // The relief costs more per pixel, so it settles for fewer of them on dense screens and large stages. A slow
      // computer gets fewer still, but never so few that edges turn to steps; flat shapes are cheap and give up less.
      const slow = relief ? Math.max(qualityScale(), 0.62) : Math.sqrt(qualityScale());
      const ratio = Math.min(devicePixelRatio || 1, relief ? 1.6 : 2, Math.sqrt((relief ? 1_000_000 : 2_600_000) / (width * height))) * slow;
      const cw = Math.max(1, Math.round(width * ratio)), ch = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== cw) canvas.width = cw;
      if (canvas.height !== ch) canvas.height = ch;
    },
    palette(p) { stops = p; if (on) paint(); },
    draw(cells) {
      if (!on) return;
      // The field has no detail finer than its softness, so a few samples across that are enough; the shapes are read
      // back between them.
      const grain = Math.min(1, Math.max(0.2, 2.6 / melt.soft));
      fit(fieldPlate, Math.ceil(width * grain), Math.ceil(height * grain), fine);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(vao);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fieldPlate.target);
      gl.viewport(0, 0, fieldPlate.w, fieldPlate.h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (cells.count) {
        gl.useProgram(field);
        gl.uniform2f(inField.size, width, height);
        gl.uniform1f(inField.soft, melt.soft);
        gl.bindBuffer(gl.ARRAY_BUFFER, cellsBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, cells.data, gl.DYNAMIC_DRAW, 0, cells.count * FLOATS);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, cells.count);
        gl.disable(gl.BLEND);
      }
      gl.bindTexture(gl.TEXTURE_2D, fieldPlate.texture);
      if (cells.count && melt.pose && inShadow && shadowPlate) {
        const { x, y, thick, lift, shade } = melt.pose, cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), d = cells.data, pad = melt.soft * 1.5;
        // The inverse of the slab's turn: it is the eye that moves round.
        turn[0] = cy; turn[1] = sx * sy; turn[2] = cx * sy; turn[3] = 0; turn[4] = cx; turn[5] = -sx; turn[6] = -sy; turn[7] = sx * cy; turn[8] = cx * cy;
        // The box around all cells, from the middle of the stage with up as up, and how high the highest one stands.
        let left = Infinity, right = -Infinity, up = -Infinity, down = Infinity, most = 0;
        for (let i = 0, end = cells.count * FLOATS; i < end; i += FLOATS) {
          left = Math.min(left, d[i] - d[i + 2]); right = Math.max(right, d[i] + d[i + 2]);
          up = Math.max(up, height / 2 - d[i + 1] + d[i + 3]); down = Math.min(down, height / 2 - d[i + 1] - d[i + 3]);
          most = Math.max(most, d[i + 6]);
        }
        box[0] = left - width / 2 - pad; box[1] = down - pad; box[2] = right - width / 2 + pad; box[3] = up + pad;
        gl.activeTexture(gl.TEXTURE1);
        fit(shadowPlate, Math.ceil(width / 4), Math.ceil(height / 4), false);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.useProgram(shadow);
        set(inShadow, thick);
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadowPlate.target);
        gl.viewport(0, 0, shadowPlate.w, shadowPlate.h);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
        gl.bindTexture(gl.TEXTURE_2D, shadowPlate.texture);
        gl.useProgram(shape);
        set(inShape, thick);
        gl.uniform1f(inShape.lift, lift); gl.uniform1f(inShape.high, thick + lift * most); gl.uniform1f(inShape.edge, Math.min(thick * 0.9, melt.soft * 2.2)); gl.uniform1f(inShape.shade, shade);
      } else gl.useProgram(shape);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      // The instanced attributes are not read here, but a zero-length buffer behind them would be an error.
      if (cells.count) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
    },
    dispose() {
      on = false;
      for (const p of [field, shape, shadow]) gl.deleteProgram(p);
      for (const p of [fieldPlate, shadowPlate]) if (p) { gl.deleteTexture(p.texture); gl.deleteFramebuffer(p.target); }
      gl.deleteBuffer(quad);
      gl.deleteBuffer(cellsBuffer);
      gl.deleteVertexArray(vao);
      // Browsers keep only so many contexts alive; hand this one back now instead of at garbage collection.
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
  function set(u: Spots, thick: number) {
    gl!.uniform2f(u.size, width, height);
    gl!.uniformMatrix3fv(u.turn, false, turn);
    gl!.uniform4fv(u.box, box);
    gl!.uniform1f(u.thick, thick); gl!.uniform1f(u.ground, thick * 1.1); gl!.uniform1f(u.soft, melt.soft);
  }
  // Whoever is waiting on it hears about a failure; this keeps one that was given up early from counting as unhandled.
  melt.ready.catch(() => {});
  return melt;
}
