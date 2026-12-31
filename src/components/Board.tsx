// The channel board from the product, to try by hand. Cards are dragged, tapped or moved with the arrow keys (rules in
// board.ts), and the mark beside the heading fills up as work gets done.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { COLS, after, beside, labelOf, moveCard, type Col } from '../board.ts';
import { LOGO_PATH, LOGO_SIZE } from '../melt/glyphs.ts';
import { DAY } from '../melt/engine.ts';
import { Glyph } from './Logo.tsx';

type Card = { id: string; title: string; owner: string; col: Col };
const START: Card[] = [
  { id: 'c1', title: 'Pricing page copy', owner: 'Priya Nair', col: 'todo' },
  { id: 'c2', title: 'Q3 deck for the client', owner: 'Maya Chen', col: 'todo' },
  { id: 'c3', title: 'Release notes', owner: 'Ken Ito', col: 'doing' },
  { id: 'c4', title: 'Onboarding checklist', owner: 'Sam Ortiz', col: 'doing' },
  { id: 'c5', title: 'Export fix', owner: 'Ken Ito', col: 'done' },
];
// The card that moved last, and whether a key moved it. A moved card remounts in its new column, so it takes focus back.
type Moved = { id: string; key: boolean } | null;

// Loose pixels thrown from a card that just got done.
const SPARKS = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + 0.3, r = 70 + ((i * 37) % 50); return { x: Math.cos(a) * r * 1.5, y: Math.sin(a) * r - 26, s: 8 + ((i * 5) % 9), c: DAY[i % DAY.length].color }; });
const Burst = () => <span className="bd-burst" aria-hidden>{SPARKS.map((s, i) => (
  <motion.i key={i} style={{ width: s.s, height: s.s, background: s.c }} initial={{ x: 0, y: 0, scale: 1, opacity: 1 }} animate={{ x: s.x, y: [0, s.y, s.y + 46], scale: [1, 1, 0], opacity: 1 }} transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], times: [0, 0.55, 1] }} />
))}</span>;

// How far a card let go at this speed (px/s) would still travel.
const throwOf = (velocity: number) => (velocity / 1000) * (0.995 / (1 - 0.995));

function BoardCard({ card, moved, onOver, onDrop, onStep, onTap }: { card: Card; moved: Moved; onOver: (x: number, y: number) => void; onDrop: (id: string, x: number, y: number, thrown: number) => void; onStep: (id: string, dir: -1 | 1) => void; onTap: (id: string, key: boolean) => void }) {
  const reduce = useReducedMotion();
  // On touch screens dragging a card would trap the page scroll, so cards stay put and a tap moves them.
  const touch = useMediaQuery('(pointer: coarse)');
  const [dragging, setDragging] = useState(false);
  const self = useRef<HTMLButtonElement>(null);
  const focus = moved?.id === card.id;
  useEffect(() => { if (focus) self.current?.focus({ preventScroll: true }); }, [focus]);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); onStep(card.id, 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); onStep(card.id, -1); }
  };
  const point = (e: MouseEvent | TouchEvent | PointerEvent) => ('clientX' in e ? e : e.changedTouches[0]);
  return (
    <motion.button
      ref={self}
      type="button"
      layout={!dragging}
      layoutId={card.id}
      className={`bd-card is-${card.col}${touch ? ' is-touch' : ''}`}
      // detail 0 is Enter, Space or a screen reader's own click; a mouse drags instead.
      onClick={(e) => { if (touch || e.detail === 0) onTap(card.id, e.detail === 0); }}
      onLayoutAnimationComplete={() => { if (focus && moved.key) self.current?.scrollIntoView({ block: 'nearest' }); }}
      aria-label={`${card.title}, owned by ${card.owner}, in ${labelOf(card.col)}. Press Enter to move it to ${labelOf(after(card.col))}, or use the left and right arrow keys.`}
      onKeyDown={onKey}
      style={{ zIndex: dragging ? 10 : 1 }}
      drag={!touch}
      whileTap={touch && !reduce ? { scale: 0.97 } : undefined}
      dragSnapToOrigin
      dragMomentum={false}
      onDragStart={() => setDragging(true)}
      onDrag={(e) => { const p = point(e); onOver(p.clientX, p.clientY); }}
      // A flick lands where it was heading, not where it was let go.
      onDragEnd={(e, info) => { setDragging(false); const p = point(e); onDrop(card.id, p.clientX, p.clientY, throwOf(info.velocity.x)); }}
      whileDrag={{ rotate: reduce ? 0 : -2.5, scale: 1.04, cursor: 'grabbing', boxShadow: '0 24px 48px -16px rgba(60, 20, 10, .35)' }}
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}
    >
      <span className="bd-title">{card.title}</span>
      <span className="bd-owner"><Avatar name={card.owner} size="sm" tooltip={false} /> {card.owner.split(' ')[0]}</span>
      <span className="bd-check" aria-hidden>{card.col === 'done' && <Glyph n="tasks" size={22} />}</span>
      {focus && card.col === 'done' && !reduce && <Burst />}
    </motion.button>
  );
}

function FillingMark({ share }: { share: number }) {
  const id = useId(), { w, h } = LOGO_SIZE;
  return (
    <svg className="bd-mark" viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">{DAY.map((s) => <stop key={s.at} offset={s.at} stopColor={s.color} />)}</linearGradient>
        <clipPath id={`${id}c`}><rect width={w} height={h} style={{ transform: `translateY(${(1 - share) * h}px)`, transition: 'transform .8s cubic-bezier(.16,1,.3,1)' }} /></clipPath>
      </defs>
      <path d={LOGO_PATH} fill="var(--line-2)" />
      <path d={LOGO_PATH} fill={`url(#${id}g)`} clipPath={`url(#${id}c)`} />
    </svg>
  );
}

export function Board() {
  const [cards, setCards] = useState(START);
  const [moved, setMoved] = useState<Moved>(null);
  const [said, setSaid] = useState('');
  const [over, setOver] = useState<Col | null>(null);
  const touch = useMediaQuery('(pointer: coarse)');
  const cols = useRef<Record<Col, HTMLDivElement | null>>({ todo: null, doing: null, done: null });
  const move = (id: string, col: Col, key: boolean) => {
    const next = moveCard(cards, id, col);
    if (next === cards) return;
    setCards(next);
    setMoved({ id, key });
    setSaid(`${next[next.length - 1].title} moved to ${labelOf(col)}. ${next.filter((c) => c.col === 'done').length} of ${next.length} done.`);
  };
  const colOf = (id: string) => cards.find((c) => c.id === id)!.col;
  const colAt = (x: number, y: number) => COLS.find(({ id }) => { const r = cols.current[id]?.getBoundingClientRect(); return r && x >= r.left && x <= r.right && y >= r.top - 40 && y <= r.bottom + 40; })?.id ?? null;
  // A card let go over the board stays on it: a hard flick stops in the last column instead of flying past.
  const landing = (x: number, y: number, thrown: number) => {
    if (!colAt(x, y)) return null;
    const sides = COLS.flatMap(({ id }) => { const r = cols.current[id]?.getBoundingClientRect(); return r ? [r.left, r.right] : []; });
    return colAt(Math.min(Math.max(x + thrown, Math.min(...sides)), Math.max(...sides)), y);
  };
  const done = cards.filter((c) => c.col === 'done').length;
  return (
    <div className="bd">
      <div className="bd-head">
        <div>
          <h2 className="t2">Move a card and the whole channel sees it</h2>
          <p className="lede">{done === cards.length ? 'All done. Go home on time.' : touch ? 'Tap a card to move it to the next column.' : 'Drag a card to another column, or focus one and use the arrow keys.'}</p>
        </div>
        <div className="bd-score"><FillingMark share={done / cards.length} /><span><b>{done}</b> of {cards.length} done</span></div>
        <VisuallyHidden role="status">{said}</VisuallyHidden>
      </div>
      <LayoutGroup>
        <div className="bd-cols">
          {COLS.map((col) => {
            const list = cards.filter((c) => c.col === col.id);
            return (
              <div key={col.id} ref={(el) => { cols.current[col.id] = el; }} className={`bd-col${over === col.id ? ' is-over' : ''}`}>
                <div className="bd-label"><i className={`is-${col.id}`} />{col.label} <span>{list.length}</span></div>
                <div className="bd-cards">
                  {list.map((card) => (
                    <BoardCard key={card.id} card={card} moved={moved} onOver={(x, y) => setOver(colAt(x, y))}
                      onDrop={(id, x, y, thrown) => { const to = landing(x, y, thrown); setOver(null); if (to) move(id, to, false); }}
                      onStep={(id, dir) => { const to = beside(colOf(id), dir); if (to) move(id, to, true); }}
                      onTap={(id, key) => move(id, after(colOf(id)), key)} />
                  ))}
                  {list.length === 0 && <div className="bd-empty">Drop a card here</div>}
                </div>
              </div>
            );
          })}
        </div>
      </LayoutGroup>
    </div>
  );
}
