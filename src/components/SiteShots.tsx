// Relay Bot with one line to say. `solid` is the 3D character (three/mascot.ts), for the places where it has room to
// play; otherwise, and until that loads, it is the flat one. Decorative: what it says is never needed to use the page.
import { useEffect, useState } from 'react';
import { SceneCanvas, type Load3D } from '../three/SceneCanvas.tsx';
import type { Act, MascotControl } from '../three/mascot.ts';
import { Robot } from './Robot.tsx';

export function Bot3D({ act, night }: { act?: { is: Act; n: number }; night?: boolean }) {
  const [control] = useState<MascotControl>(() => ({ act() {} }));
  const [load] = useState<Load3D>(() => () => import('../three/mascot.ts').then((m) => (canvas, still) => m.createMascot(canvas, still, control, night)));
  useEffect(() => { if (act && act.n > 0) control.act(act.is); }, [act, control]);
  return <SceneCanvas load={load} className="bot3d" fallback={<Robot mood="happy" />} />;
}

export function Mascot({ say, solid }: { say: string; solid?: boolean }) {
  return (
    <div className={`mascot${solid ? ' is-solid' : ''}`} aria-hidden>
      <span className="mascot-say">{say}</span>
      {solid ? <div className="mascot-stage"><Bot3D night /></div> : <Robot mood="happy" />}
    </div>
  );
}
