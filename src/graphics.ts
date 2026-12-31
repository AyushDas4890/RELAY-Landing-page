// Whether this computer has a graphics chip to draw WebGL with. Without one, browsers imitate it on the processor and say
// nothing about it: the pictures come seconds late, or never, and hold up the page. Then the flat versions are shown.
const IMITATION = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** Decides from what the driver calls itself. */
export const isImitation = (renderer: string): boolean => IMITATION.test(renderer);

let answer: boolean | undefined;
export function hasGraphicsChip(): boolean {
  if (answer !== undefined) return answer;
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!gl) return (answer = false);
  // Chrome and Safari give the real name only through the extension; Firefox gives it straight away.
  const plain = String(gl.getParameter(gl.RENDERER)), info = /^webkit/i.test(plain) ? gl.getExtension('WEBGL_debug_renderer_info') : null;
  answer = !isImitation(info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : plain);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return answer;
}
