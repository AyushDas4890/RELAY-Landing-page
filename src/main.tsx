// Cascade layer order first, before any module (App, AstryxRoot) pulls in Astryx CSS that would declare its own order.
import './layers.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AstryxRoot } from './astryxRoot.tsx';
import { firstScript } from './components/Landing.tsx';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import './styles.css';
import './apple-app.css';
import './site.css';

// The words already on screen came with the HTML (build/pages.ts). They stay until the page that takes their place is
// ready, and that one must not fade in again.
const show = () => {
  if (document.getElementById('static')?.offsetParent) document.documentElement.classList.add('is-painted');
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AstryxRoot>
        <App />
      </AstryxRoot>
    </StrictMode>,
  );
};
// One frame for those words first: on a fast connection the scripts can be here before anything was drawn. A tab in the
// background draws no frames, so it does not wait for one.
const drawn = new Promise<void>((done) => {
  if (document.hidden) return done();
  requestAnimationFrame(() => setTimeout(done));
  setTimeout(done, 200);
});
void Promise.all([drawn, firstScript(location.pathname)]).then(show);
