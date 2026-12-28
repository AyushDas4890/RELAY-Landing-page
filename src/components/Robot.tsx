import '../robot.css';
// Relay Bot: the logo, awake. Its counter holds one eye, its legs walk and its loose pixel is a hand held up. Sized by
// --u on any ancestor (80 by 73 units). The layers are split so the walk (.site-bot, GSAP), the lean (.nx-bot-head)
// and the glance (.nx-face) never fight over one transform.
import { useId } from 'react';
import { DAY } from '../melt/engine.ts';
import { BOT, LOGO_SIZE } from '../melt/glyphs.ts';

export function Robot({ mood = 'happy' }: { mood?: 'happy' | 'focus' }) {
  const id = useId(), box = `0 0 ${LOGO_SIZE.w} ${LOGO_SIZE.h}`, { eye, hand } = BOT;
  return (
    <div className={`nx-bot mood-${mood}`} aria-hidden>
      <div className="nx-bot-inner">
        <svg className="nx-legs" viewBox={box}>
          <defs>
            <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={LOGO_SIZE.h}>{DAY.map((s) => <stop key={s.at} offset={s.at} stopColor={s.color} />)}</linearGradient>
            <clipPath id={`${id}e`}><path d={BOT.counter} /></clipPath>
          </defs>
          {BOT.legs.map((d, k) => <path key={d} className={`nx-leg ${k ? 'r' : 'l'}`} d={d} fill={`url(#${id})`} />)}
        </svg>
        <div className="nx-bot-head">
          <svg viewBox={box}>
            <path d={BOT.body} fill={`url(#${id})`} />
            <g clipPath={`url(#${id}e)`}>
              <rect {...{ x: eye.x, y: eye.y, width: eye.w, height: eye.h }} fill="#fffaf3" />
              <g className="nx-face"><rect x="129" y="96" width="41" height="46" rx="14" fill="#1d1210" /><rect x="136" y="102" width="13" height="14" rx="4.5" fill="#fff" /></g>
              <rect className="nx-lid" x={eye.x} y={eye.y} width={eye.w} height={eye.h} fill="#f9632f" />
            </g>
          </svg>
        </div>
        <svg className="nx-arm" viewBox={box}><rect x={hand.x} y={hand.y} width={hand.w} height={hand.h} rx="17" fill={`url(#${id})`} /></svg>
      </div>
    </div>
  );
}

/** Its face alone, still, at avatar size. */
export const BotFace = ({ size }: { size: number }) => <span className="nx-avatar" style={{ '--u': `${size / 80}px` } as React.CSSProperties}><Robot mood="happy" /></span>;
