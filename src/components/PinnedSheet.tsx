// The Monday status meeting, pinned to the page on a sheet of paper. Pull it off its pins and it falls, and what
// replaces it is underneath. The 3D paper comes from ThreeUI (src/threeui) and loads only when this part of the
// page is near. Without WebGL, or with reduced motion, the same sheet is shown flat and the button still works.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { VStack } from '@astryxdesign/core/VStack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { PushPin } from './Notebook.tsx';
import { PIN_X, PIN_Y, SHEET_H, SHEET_W, paintSheet } from '../threeui/sheetArt.ts';
import type { SheetScene } from '../threeui/sheetScene.ts';

const PINS = [-PIN_X, PIN_X];

export function PinnedSheet() {
  const stage = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SheetScene | null>(null);
  const [live, setLive] = useState(false);
  const [held, setHeld] = useState([true, true]);
  const [down, setDown] = useState(false);
  // The same as `held`, for the scene that may arrive after the flat sheet was already taken down.
  const off = useRef(false);
  const touch = useMediaQuery('(pointer: coarse)');
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');

  useEffect(() => {
    const host = stage.current, art = flat.current;
    if (!host || !art) return;
    let gone = false;
    let sizes: ResizeObserver | undefined;
    const flatten = () => { scene.current?.dispose(); scene.current = null; if (!gone) setLive(false); };
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      void (async () => {
        await paintSheet(art);
        if (still || gone) return;
        try {
          const { createSheetScene } = await import('../threeui/sheetScene.ts');
          if (gone) return;
          scene.current = createSheetScene(host, art, {
            measure: () => ({ scale: parseFloat(getComputedStyle(host).getPropertyValue('--ps-unit')), top: parseFloat(getComputedStyle(host).getPropertyValue('--ps-top')) }),
            onPin: (pin, on) => setHeld((h) => h.map((v, i) => (i === pin ? on : v))),
            onDown: () => setDown(true),
            onLost: flatten,
          }, off.current);
          sizes = new ResizeObserver(() => scene.current?.resize());
          sizes.observe(host);
          setLive(true);
        } catch (e) {
          // No WebGL, or the script did not load: the flat sheet stays and its button does the same job.
          console.warn('Pinned sheet stays flat:', e);
          flatten();
        }
      })();
    }, // The page scrolls inside this box, and a margin only counts against the box named here.
    { root: host.closest('.astryx-layout-content'), rootMargin: '600px 0px' });
    near.observe(host);
    return () => { gone = true; near.disconnect(); sizes?.disconnect(); flatten(); };
  }, [still]);

  const falling = !held[0] && !held[1];
  useEffect(() => { off.current = falling; }, [falling]);
  const toggle = () => {
    const up = down || falling;
    setDown(false);
    if (scene.current) { if (up) scene.current.pinUp(); else scene.current.takeDown(); return; }
    setHeld([up, up]);
    setDown(!up);
  };

  return (
    <VStack gap={4} hAlign="center">
      <div ref={stage} className={`ps${live ? ' is-live' : ''}${falling ? ' is-off' : ''}`}
        style={{ '--ps-w': SHEET_W, '--ps-h': SHEET_H } as CSSProperties}>
        {/* Where the sheet hung. Hidden from everyone, screen readers included, while the sheet covers it. */}
        <div className="ps-under" role="status">
          {falling && (
            <>
              <span className="ps-under-title">Meeting cancelled</span>
              <span className="ps-under-text">Everyone posted three lines in #product-team instead.</span>
            </>
          )}
        </div>
        <canvas ref={flat} className="ps-flat" role="img" hidden={falling}
          aria-label="A sheet of paper: every Monday at 10:00, status meeting, everyone, one hour. On the agenda: what did you do, what will you do, and, circled, could this be a message?" />
        <AnimatePresence>
          {PINS.map((x, i) => held[i] && (
            <motion.span key={x} className="ps-pin" aria-hidden
              style={{ left: `calc(50% + ${x} * var(--ps-unit) * 1px)`, top: `calc((var(--ps-top) + ${PIN_Y} * var(--ps-unit)) * 1px)` }}
              initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: [1, 1, 0], y: still ? 0 : [0, -34, 90], x: still ? 0 : x * 26, rotate: still ? 0 : x * 70 }}
              transition={{ duration: still ? 0 : 0.28 }}>
              <PushPin />
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
      <Button label={down || falling ? 'Pin it back up' : 'Take it down'} variant="secondary" size="md" onClick={toggle} />
      {/* Hidden rather than removed while the sheet is down, so the page below does not jump. */}
      {live && <Text type="supporting" justify="center" color="secondary" style={{ visibility: falling ? 'hidden' : 'visible' }}>{touch ? 'Or tap the sheet' : 'Or pull the sheet off its pins'}</Text>}
    </VStack>
  );
}
