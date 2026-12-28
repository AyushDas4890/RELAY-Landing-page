// Relay's picture alphabet: small bitmaps, drawn in soft pixels like the logo. The same bitmap becomes cells for the
// live melt (engine.ts) and a rounded outline for a still SVG icon. Free of the DOM, so node:test can check it.

export interface Rect { x: number; y: number; w: number; h: number }

// The mark, traced from the artwork: 299 by 274, the loose pixel top left and the counter as a second path.
export const LOGO_SIZE = { w: 299, h: 274 };
export const LOGO_PATH = 'M17 0H39Q56 0 56 17V51Q57 70 75 70H90Q108 70 108 52V18Q108 0 126 0H201Q219 0 219 18V50Q221 70 240 70H279Q299 70 299 90V131Q299 150 280 150H237Q219 150 219 168V185Q220 203 238 203H279Q299 203 299 223V254Q299 274 279 274H234Q214 274 214 254V227Q214 207 195 207H139Q121 207 121 226V254Q121 274 101 274H61Q43 274 43 256V92Q43 83 48 75Q44 65 32 65H17Q0 65 0 48V17Q0 0 17 0ZM120 80Q103 80 103 97V138Q103 155 120 155H179Q196 155 196 138V97Q196 80 179 80Z';
// The mark as a character (Relay Bot): the same outline taken apart, so the legs can walk, the counter can hold an eye
// and the loose pixel can be a hand. Same coordinates as LOGO_PATH.
const COUNTER = 'M120 80Q103 80 103 97V138Q103 155 120 155H179Q196 155 196 138V97Q196 80 179 80Z';
export const BOT = {
  body: `M61 70H90Q108 70 108 52V18Q108 0 126 0H201Q219 0 219 18V50Q221 70 240 70H279Q299 70 299 90V131Q299 150 280 150H237Q219 150 219 168V196Q219 214 201 214H61Q43 214 43 196V88Q43 70 61 70Z`,
  counter: COUNTER,
  legs: ['M43 180H121V256Q121 274 103 274H61Q43 274 43 256Z', 'M176 180H219V190Q220 203 236 203H281Q299 203 299 221V256Q299 274 281 274H232Q214 274 214 256V214H176Z'],
  hand: { x: 0, y: 0, w: 56, h: 65 },
  eye: { x: 103, y: 80, w: 93, h: 75 },
};
// The same mark as blocks that share edges, for the live version. The loose pixel comes first.
export const LOGO_RECTS: Rect[] = [
  { x: 0, y: 0, w: 56, h: 66 },
  { x: 108, y: 0, w: 55.5, h: 70 }, { x: 163.5, y: 0, w: 55.5, h: 70 },
  { x: 43, y: 70, w: 60, h: 43 }, { x: 43, y: 113, w: 60, h: 42 },
  { x: 103, y: 70, w: 93, h: 10 },
  { x: 196, y: 70, w: 51, h: 40 }, { x: 247, y: 70, w: 52, h: 40 }, { x: 196, y: 110, w: 51, h: 40 }, { x: 247, y: 110, w: 52, h: 40 },
  { x: 43, y: 155, w: 60, h: 52 }, { x: 103, y: 155, w: 58, h: 52 }, { x: 161, y: 155, w: 58, h: 52 }, { x: 196, y: 150, w: 23, h: 5 },
  { x: 43, y: 207, w: 39, h: 67 }, { x: 82, y: 207, w: 39, h: 67 },
  { x: 219, y: 203, w: 40, h: 36 }, { x: 259, y: 203, w: 40, h: 36 }, { x: 214, y: 207, w: 5, h: 67 }, { x: 219, y: 239, w: 40, h: 35 }, { x: 259, y: 239, w: 40, h: 35 },
];

const GLYPHS = {
  chat: ['#######', '#######', '#.#.#.#', '#######', '#######', '.##....', '.#.....'],
  docs: ['####.', '#####', '#...#', '#####', '#..##', '#####'],
  tasks: ['.....##', '#...##.', '##.##..', '.###...', '..#....'],
  calendar: ['.#...#.', '#######', '#.#.#.#', '#######', '#.#.#.#', '#######'],
  pipeline: ['##....', '##....', '####..', '..##..', '..####', '....##', '....##'],
  huddle: ['.#####.', '##...##', '#.....#', '##...##', '##...##', '##...##'],
  bolt: ['..##.', '.##..', '#####', '..##.', '.##..', '.#...'],
  search: ['.###..', '#...#.', '#...#.', '#...#.', '.####.', '....##'],
  help: ['####.', '#..##', '..##.', '..#..', '.....', '..#..'],
  home: ['..##..', '.####.', '######', '##..##', '##..##'],
  link: ['####..', '#..#..', '#.####', '####.#', '..#..#', '..####'],
  hand: ['..#.#.', '#.#.#.', '#.####', '######', '.#####', '..###.'],
  clock: ['.####.', '##.###', '##.###', '##..##', '######', '.####.'],
  people: ['##..#.', '##..#.', '......', '###.##', '###.##'],
  form: ['######', '#.#..#', '######', '#.#..#', '######'],
  globe: ['..###..', '.#.#.#.', '#######', '#..#..#', '#######', '.#.#.#.', '..###..'],
  heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  bell: ['..##..', '.####.', '.####.', '######', '......', '..##..'],
  screen: ['######', '#....#', '#....#', '######', '..##..', '.####.'],
  arrow: ['#..', '##.', '.##', '##.', '#..'],
} satisfies Record<string, string[]>;
export type GlyphName = keyof typeof GLYPHS;
export const GLYPH_NAMES = Object.keys(GLYPHS) as GlyphName[];
export const bitmapOf = (name: GlyphName): string[] => GLYPHS[name];

// 5 by 7 letters for words made of soft pixels.
const LETTERS: Record<string, string[]> = {
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'], E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'], A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'], 0: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  4: ['#...#', '#...#', '#...#', '#####', '....#', '....#', '....#'],
};
export function wordBitmap(word: string): string[] {
  const letters = [...word.toUpperCase()].map((c) => LETTERS[c]);
  return Array.from({ length: 7 }, (_, y) => letters.map((l) => l[y]).join('.'));
}

export const cellsOf = (bitmap: string[]): Rect[] =>
  bitmap.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [{ x, y, w: 1, h: 1 }] : [])));
export const sizeOf = (bitmap: string[]) => ({ w: Math.max(...bitmap.map((r) => r.length)), h: bitmap.length });

// The outline of a bitmap with every corner turned on an arc of radius r (in cells), as an SVG path. Cells that only
// touch at a corner stay joined by a neck, as the loose pixel is to the logo.
export function softPath(bitmap: string[], r = 0.4): string {
  const on = (x: number, y: number) => bitmap[y]?.[x] === '#';
  // Directed edges with the shape on the right-hand side, keyed by where they start.
  const from = new Map<string, [number, number][]>();
  const edge = (x: number, y: number, dx: number, dy: number) => { const k = `${x},${y}`; from.set(k, [...(from.get(k) ?? []), [dx, dy]]); };
  for (const { x, y } of cellsOf(bitmap)) {
    if (!on(x, y - 1)) edge(x, y, 1, 0);
    if (!on(x + 1, y)) edge(x + 1, y, 0, 1);
    if (!on(x, y + 1)) edge(x + 1, y + 1, -1, 0);
    if (!on(x - 1, y)) edge(x, y + 1, 0, -1);
  }
  const f = (v: number) => String(Math.round(v * 1000) / 1000);
  let path = '';
  for (const start of [...from.keys()]) {
    while (from.get(start)?.length) {
      const corners: { x: number; y: number; inn: [number, number]; out: [number, number] }[] = [];
      let [x, y] = start.split(',').map(Number);
      const first = from.get(start)!.pop()!;
      let dir = first;
      do {
        x += dir[0]; y += dir[1];
        const here = from.get(`${x},${y}`) ?? [];
        // Back at the start with nothing left to follow: the loop closes on the edge it began with.
        let next = first;
        if (here.length) {
          // Where two cells touch at a corner, turn left, so the outline runs on into the neighbour.
          const left: [number, number] = [dir[1], -dir[0]];
          const pick = here.length > 1 ? Math.max(0, here.findIndex((d) => d[0] === left[0] && d[1] === left[1])) : 0;
          next = here.splice(pick, 1)[0];
        }
        if (next[0] !== dir[0] || next[1] !== dir[1]) corners.push({ x, y, inn: dir, out: next });
        dir = next;
      } while (dir !== first);
      corners.forEach((c, i) => {
        path += `${i ? 'L' : 'M'}${f(c.x - c.inn[0] * r)} ${f(c.y - c.inn[1] * r)}Q${f(c.x)} ${f(c.y)} ${f(c.x + c.out[0] * r)} ${f(c.y + c.out[1] * r)}`;
      });
      path += 'Z';
    }
  }
  return path;
}

// Pairs a crowd of n cells with the blocks of the next shape. The nearest cell takes each block; cells left over
// double up, each carrying part of the block's weight, so a shape never bulges where they share a spot.
export function assign(from: { x: number; y: number }[], to: Rect[]): { rect: Rect; weight: number }[] {
  const free = new Set(from.map((_, i) => i));
  const taker = new Array<number>(from.length).fill(-1);
  const claim = (block: number) => {
    const cx = to[block].x + to[block].w / 2, cy = to[block].y + to[block].h / 2;
    let best = -1, near = Infinity;
    for (const i of free) {
      const d = (from[i].x - cx) ** 2 + (from[i].y - cy) ** 2;
      if (d < near) { near = d; best = i; }
    }
    if (best >= 0) { free.delete(best); taker[best] = block; }
  };
  to.forEach((_, b) => claim(b));
  for (let b = 0; free.size; b = (b + 1) % to.length) claim(b);
  const share = new Array<number>(to.length).fill(0);
  taker.forEach((b) => { share[b]++; });
  return taker.map((b) => ({ rect: to[b], weight: 1 / share[b] }));
}
