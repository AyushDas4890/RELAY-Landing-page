// The artwork printed on the pinned sheet: paper, torn lower edge and lettering, drawn once on a 2D canvas.
// It is the texture of the 3D sheet, and it is also what is shown when there is no 3D.
// Adapted from ThreeUI's Woven Cloth (MIT, see LICENSE in this folder).

// The sheet's size in its own units; the page decides how many pixels one unit is.
export const SHEET_W = 3.4;
export const SHEET_H = 4;
const PX = 300;

// The sheet's grid, and the column and row the two pins go through. PIN_X and PIN_Y are the same place in sheet
// units: sideways from the middle, and down from the top.
export const GX = 30;
export const GY = 36;
export const PIN_COL = 3;
export const PIN_ROW = 1;
export const PIN_X = SHEET_W / 2 - (PIN_COL * SHEET_W) / GX;
export const PIN_Y = (PIN_ROW * SHEET_H) / GY;

const INK = '#1b1b1b';
export const PAPER = '#ffc0d7';

// A small repeatable generator, so the fibres and the torn edge are the same on every visit.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function tornEdge(w: number, h: number) {
  const r = rng(20260826);
  const control = Array.from({ length: 26 }, r);
  return (x: number) => {
    const f = (x / w) * 24, i = Math.floor(f), t = f - i;
    const base = control[i] + (control[i + 1] - control[i]) * (t * t * (3 - 2 * t));
    return h - 4 - base * 22 - (Math.sin(x * 0.19) * 0.16 + Math.sin(x * 0.061 + 1.7) * 0.24 + 0.4) * 10;
  };
}

export async function paintSheet(canvas: HTMLCanvasElement) {
  // The lettering is drawn with the site's own fonts, so they have to be there first. Without them the
  // fallback is used, which is still readable.
  await document.fonts.load('60px "Patrick Hand"').catch(() => undefined);
  const w = SHEET_W * PX, h = SHEET_H * PX;
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  if (!c) return;
  const hand = (size: number) => `${size}px "Patrick Hand", "Comic Neue", cursive`;

  const edge = tornEdge(w, h);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(w, 0);
  for (let x = w; x >= 0; x -= 2) c.lineTo(x, edge(x));
  c.closePath();
  c.fillStyle = PAPER;
  c.fill();
  c.clip();

  const fibre = rng(90210);
  for (let i = 0; i < 260; i++) {
    const x = fibre() * w, y = fibre() * h, len = 20 + fibre() * 90, angle = (fibre() - 0.5) * 1.2, bow = (fibre() - 0.5) * 26;
    c.strokeStyle = fibre() > 0.4 ? `rgba(255,255,255,${0.1 + fibre() * 0.16})` : `rgba(120,30,70,${0.03 + fibre() * 0.04})`;
    c.lineWidth = 1 + fibre() * 1.6;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + (Math.cos(angle) * len) / 2 + bow, y + (Math.sin(angle) * len) / 2 - bow, x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    c.stroke();
  }

  // The perforated top edge every note on the site has.
  c.fillStyle = 'rgba(255,255,255,.95)';
  for (let x = 42; x < w - 30; x += 39) { c.beginPath(); c.arc(x, 78, 8.4, 0, Math.PI * 2); c.fill(); }

  c.fillStyle = INK;
  c.textBaseline = 'alphabetic';
  c.font = '500 36px ui-monospace, Consolas, monospace';
  c.fillText('Every Monday, 10:00', 92, 222);
  c.font = hand(156);
  c.fillText('Status meeting', 88, 372);
  c.font = hand(64);
  c.fillText('Everyone. One hour.', 92, 462);

  c.strokeStyle = 'rgba(27,27,27,.2)';
  c.lineWidth = 4;
  c.setLineDash([22, 18]);
  c.beginPath(); c.moveTo(92, 534); c.lineTo(w - 92, 534); c.stroke();
  c.setLineDash([]);

  c.font = hand(72);
  ['1. What did you do?', '2. What will you do?', '3. Could this be a message?'].forEach((line, i) => c.fillText(line, 92, 652 + i * 118));

  // Someone circled the last question. Two loops, as a pen does it.
  c.strokeStyle = INK;
  c.lineWidth = 6.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(120, 838);
  c.bezierCurveTo(330, 786, 760, 788, 884, 840);
  c.bezierCurveTo(980, 890, 820, 944, 480, 944);
  c.bezierCurveTo(180, 944, 30, 916, 62, 866);
  c.bezierCurveTo(84, 824, 300, 800, 470, 800);
  c.stroke();
}
