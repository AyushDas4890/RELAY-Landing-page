import { useCallback, useEffect, useState } from 'react';
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden';
import { Landing } from './components/Landing.tsx';
import { PageIntro } from './components/PageIntro.tsx';
import { openApp } from './appUrl.ts';
import { ANNOUNCER_ID } from './navigation.ts';
import { introWanted } from './routes.ts';

const INTRO_KEY = 'relay.introSeen';

// The notebook opening is a welcome, not a gate (rule in routes.ts).
function introSeen(): boolean {
  try { return !!sessionStorage.getItem(INTRO_KEY); } catch { return false; }
}

export default function App() {
  // While the opening plays, the page mounts only once the opening starts to uncover it, so the hero's
  // own entrance (headline, sticky notes, pen marks) plays in view instead of behind the opening.
  const [showIntro, setShowIntro] = useState(() => introWanted(location.pathname, introSeen()));
  const [revealed, setRevealed] = useState(!showIntro);
  const onReveal = useCallback(() => setRevealed(true), []);
  const onDone = useCallback(() => { setRevealed(true); setShowIntro(false); }, []);
  useEffect(() => {
    if (!showIntro) return;
    try { sessionStorage.setItem(INTRO_KEY, '1'); } catch { /* storage blocked: it plays again next load */ }
  }, [showIntro]);
  return (
    <>
      {showIntro && <PageIntro onReveal={onReveal} onDone={onDone} />}
      {revealed && <Landing onGetStarted={openApp} />}
      <VisuallyHidden as="div" role="status" id={ANNOUNCER_ID}>{null}</VisuallyHidden>
    </>
  );
}
