// The home board's rules (components/Board.tsx), kept free of React so node:test can check them (board.test.ts).
export type Col = 'todo' | 'doing' | 'done';
export const COLS: { id: Col; label: string }[] = [
  { id: 'todo', label: 'To do' },
  { id: 'doing', label: 'In progress' },
  { id: 'done', label: 'Done' },
];
export const labelOf = (col: Col) => COLS.find((c) => c.id === col)!.label;

// One column left or right, or null at the edge of the board.
export const beside = (col: Col, dir: -1 | 1): Col | null => COLS[COLS.findIndex((c) => c.id === col) + dir]?.id ?? null;
// A tap moves a card one column along; a done card goes back to To do.
export const after = (col: Col): Col => beside(col, 1) ?? COLS[0].id;

// Moves a card to the end of its new column. Dropping it where it already is changes nothing.
export function moveCard<T extends { id: string; col: Col }>(cards: T[], id: string, col: Col, change?: Partial<T>): T[] {
  const card = cards.find((c) => c.id === id);
  if (!card || card.col === col) return cards;
  return [...cards.filter((c) => c.id !== id), { ...card, ...change, col }];
}
