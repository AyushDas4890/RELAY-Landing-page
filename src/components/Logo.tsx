// The Relay mark and the pictures drawn in the same soft pixels (melt/glyphs.ts), as still SVG.
import { useId } from 'react';
import { DAY, NIGHT, type Palette } from '../melt/engine.ts';
import { LOGO_PATH, LOGO_SIZE, bitmapOf, sizeOf, softPath, type GlyphName } from '../melt/glyphs.ts';

const Gradient = ({ id, palette }: { id: string; palette: Palette }) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">{palette.map((s) => <stop key={s.at} offset={s.at} stopColor={s.color} />)}</linearGradient>
);

export function LogoMark({ size = 28, night }: { size?: number; night?: boolean }) {
  const id = useId();
  return (
    <svg className="rl-mark" width={size} height={(size * LOGO_SIZE.h) / LOGO_SIZE.w} viewBox={`0 0 ${LOGO_SIZE.w} ${LOGO_SIZE.h}`} aria-hidden>
      <defs><Gradient id={id} palette={night ? NIGHT : DAY} /></defs>
      <path d={LOGO_PATH} fill={`url(#${id})`} />
    </svg>
  );
}

const paths = new Map<GlyphName, string>();
const pathOf = (n: GlyphName) => paths.get(n) ?? paths.set(n, softPath(bitmapOf(n))).get(n)!;

// `size` is the height and width of the box; the picture is centred in it. `flat` takes the text colour instead of the gradient.
export function Glyph({ n, size = 48, flat, className }: { n: GlyphName; size?: number; flat?: boolean; className?: string }) {
  const id = useId();
  const { w, h } = sizeOf(bitmapOf(n)), side = Math.max(w, h);
  return (
    <svg className={`glyph${className ? ` ${className}` : ''}`} width={size} height={size} viewBox={`${(w - side) / 2} ${(h - side) / 2} ${side} ${side}`} aria-hidden>
      {!flat && <defs><Gradient id={id} palette={DAY} /></defs>}
      <path d={pathOf(n)} fill={flat ? 'currentColor' : `url(#${id})`} />
    </svg>
  );
}
