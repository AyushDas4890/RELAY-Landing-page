// One reader for everything that follows the scroll (the nav's line, the day, the cinema). A scroll event comes at
// most once a frame, before anything has changed the page, so every part is measured first, while that costs nothing,
// and only then does any of them write. A part whose number has not changed writes nothing at all.

/** The scrolling box: where its top edge is in the window, its height, how far it has scrolled and how far it can. */
export interface View { top: number; height: number; y: number; room: number }
interface Part { read: (v: View) => number; write: (n: number) => void; last: number }

const following = new Map<HTMLElement, { parts: Set<Part>; on: () => void }>();

/** The page scrolls inside AppShell's main, not the window. */
export const scrollerOf = (el: Element) => el.closest<HTMLElement>('.astryx-layout-content');

function update(main: HTMLElement, parts: Iterable<Part>) {
  const view: View = { top: main.getBoundingClientRect().top, height: main.clientHeight, y: main.scrollTop, room: main.scrollHeight - main.clientHeight };
  const news = [...parts].map((p) => [p, p.read(view)] as const);
  for (const [p, n] of news) if (n !== p.last) { p.last = n; p.write(n); }
}

/** Calls `write` with what `read` measures, now and whenever scrolling or resizing changes it. Returns the way to stop. */
export function onScroll(main: HTMLElement, read: Part['read'], write: Part['write']): () => void {
  let group = following.get(main);
  if (!group) {
    const parts = new Set<Part>();
    group = { parts, on: () => update(main, parts) };
    following.set(main, group);
    main.addEventListener('scroll', group.on, { passive: true });
    window.addEventListener('resize', group.on);
  }
  const { parts, on } = group, part: Part = { read, write, last: NaN };
  parts.add(part);
  update(main, [part]);
  return () => {
    parts.delete(part);
    if (parts.size) return;
    following.delete(main);
    main.removeEventListener('scroll', on);
    window.removeEventListener('resize', on);
  };
}
