import { useCallback, useEffect, useState } from 'react';
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden';
import { Landing } from './components/Landing.tsx';
import { Intro } from './components/Intro.tsx';
import { PageWipe } from './components/PageWipe.tsx';
import { openApp } from './appUrl.ts';
import { ANNOUNCER_ID } from './navigation.ts';
import { introWanted } from './routes.ts';

const INTRO_KEY = 'relay.introSeen';

// The opening is a welcome, not a gate (rule in routes.ts).
function introSeen(): boolean {
  try { return !!sessionStorage.getItem(INTRO_KEY); } catch { return false; }
}

export default function App() {
  // The page mounts only once the opening has covered the window, so the hero's own entrance plays in view.
  const [showIntro, setShowIntro] = useState(() => introWanted(location.pathname, introSeen(), innerWidth));
  const onDone = useCallback(() => setShowIntro(false), []);
  useEffect(() => {
    if (!showIntro) return;
    try { sessionStorage.setItem(INTRO_KEY, '1'); } catch { /* storage blocked: it plays again next load */ }
  }, [showIntro]);
  return (
    <>
      {showIntro ? <Intro onDone={onDone} /> : <Landing onGetStarted={openApp} />}
      <PageWipe />
      <VisuallyHidden as="div" role="status" id={ANNOUNCER_ID}>{null}</VisuallyHidden>
    </>
  );
}
