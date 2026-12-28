// The page for an address that is not on this site: the number in loose pixels, and the ways back.
// The server answers these with status 404 and the same words (404.html, build/pages.ts).
import { useState } from 'react';
import { MeltCanvas } from '../melt/MeltCanvas.tsx';
import { wordScene } from '../melt/scenes.ts';
import { Cta } from './Cta.tsx';
import { PAGES, SiteFrame } from './Site.tsx';

export function NotFound({ onGetStarted }: { onGetStarted: () => void }) {
  const [make] = useState(() => wordScene('404'));
  return (
    <SiteFrame route="notfound" onGetStarted={onGetStarted}>
      <section className="band lost">
        <div className="col">
          <div className="lost-word"><MeltCanvas make={make} soft={6} /></div>
          <div className="page-copy">
            <h1 className="t2">Page not found</h1>
            <p className="lede">There is no page at this address. The link may be old, or a letter may be missing.</p>
            <div className="actions">
              <Cta href="/">Go to the home page</Cta>
              <Cta kind="quiet" href="/help">Search the help center</Cta>
            </div>
            <nav className="lost-links" aria-label="Features"><span>Or open a feature page</span>{PAGES.filter((p) => p.route !== 'help').map((p) => <a key={p.route} href={p.path}>{p.label}</a>)}</nav>
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}
