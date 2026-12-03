// Ink dots that swell at the crossings of the squared paper around the pointer.
// Adapted from ThreeUI's Dot Matrix Background (MIT, see LICENSE in this folder).
import { useEffect, useRef, createElement } from 'react';

// The size of the paper's squares (--nb-cell in notebook.css).
const CELL = 24;

const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';
const FRAGMENT = `
precision highp float;
uniform vec2 uSize, uOrigin, uMouse;
uniform float uRatio, uTime, uAmount;
void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uRatio;
  vec2 id = floor((px - uOrigin) / ${CELL}. + .5);
  vec2 crossing = id * ${CELL}. + uOrigin;
  float near = exp(-dot(crossing - uMouse, crossing - uMouse) / 14000.);
  float pulse = sin(uTime * 1.6 + id.x * .7 + id.y * .5) * .5 + .5;
  float radius = near * uAmount * (2.1 + pulse * 1.5);
  float alpha = smoothstep(radius + .6, radius - .6, distance(px, crossing)) * step(.25, radius) * min(1., near * 1.6) * uAmount;
  gl_FragColor = vec4(vec3(.25, .47, .745) * alpha * .6, alpha * .6);
}`;

export function GridInk() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, host = canvas?.parentElement;
    if (!canvas || !host || !matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
    if (!gl) return;
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.bindAttribLocation(program, 0, 'p');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl.getUniformLocation(program, name);
    const size = u('uSize'), origin = u('uOrigin'), mouse = u('uMouse'), ratio = u('uRatio'), time = u('uTime'), amount = u('uAmount');

    const resize = () => {
      const r = Math.min(devicePixelRatio || 1, 2), box = host.getBoundingClientRect(), page = host.closest('.site-page')?.getBoundingClientRect() ?? box;
      canvas.width = Math.max(1, Math.round(box.width * r));
      canvas.height = Math.max(1, Math.round(box.height * r));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform1f(ratio, r);
      // The paper's lines start 1px above and left of the page, and are 1px wide.
      gl.uniform2f(origin, page.left - box.left - 0.5, page.top - box.top - 0.5);
    };
    let x = 0, y = 0, goalX = 0, goalY = 0, level = 0, until = 0, frame = 0;
    const draw = (now: number) => {
      const wanted = now < until ? 1 : 0;
      x += (goalX - x) * 0.14;
      y += (goalY - y) * 0.14;
      level += (wanted - level) * 0.06;
      gl.uniform2f(mouse, x, y);
      gl.uniform1f(time, now / 1000);
      gl.uniform1f(amount, level);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // Once the ink has dried there is nothing to draw until the pointer moves again.
      frame = wanted || level > 0.01 ? requestAnimationFrame(draw) : 0;
    };
    const onMove = (e: PointerEvent) => {
      const box = host.getBoundingClientRect();
      goalX = e.clientX - box.left;
      goalY = e.clientY - box.top;
      until = performance.now() + 1400;
      if (!frame) { x = goalX; y = goalY; frame = requestAnimationFrame(draw); }
    };
    const watch = new ResizeObserver(resize);
    watch.observe(host);
    host.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      host.removeEventListener('pointermove', onMove);
      gl.deleteProgram(program);
    };
  }, []);
  return createElement('canvas', { ref, className: 'nb-grid-ink', 'aria-hidden': true });
}
