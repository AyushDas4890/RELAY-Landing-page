import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { themes, defaultThemeSlug } from '../astryx-themes.ts';
import { Glyph, LogoMark } from './Logo.tsx';
import { CookieBar } from './CookieBar.tsx';
import { Cta } from './Cta.tsx';
import { Mascot } from './SiteShots.tsx';
import { wipeTo } from './PageWipe.tsx';
import { COOKIES_ASK } from '../cookies.ts';
import { APP_URL } from '../appUrl.ts';
import { MeltCanvas } from '../melt/MeltCanvas.tsx';
import { wordScene } from '../melt/scenes.ts';
import type { GlyphName } from '../melt/glyphs.ts';
import { navigate, useArrival } from '../navigation.ts';
import { onScroll, scrollerOf } from '../scroll.ts';
import { FOOTER, PAGES, pathOf, type Route } from '../routes.ts';

export { PAGES, pathOf, type FeatureRoute, type Route, type WorkspaceRoute } from '../routes.ts';
export { scrollToHash } from '../navigation.ts';

const MAIN_ID = 'main';

// Plain clicks on internal links route without a reload; modifier clicks still open new tabs.
// Catching them on the frame covers every link on the page alike.
function interceptLinks(e: MouseEvent<HTMLElement>) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return;
  e.preventDefault();
  // The skip link only moves the focus; there is no address to go to.
  if (a.classList.contains('skip')) { document.getElementById(MAIN_ID)?.focus(); return; }
  const go = () => navigate(url.pathname + url.search + url.hash);
  // Moving between help articles is reading, not travelling: no curtain.
  const reading = url.pathname.startsWith('/help/') && location.pathname.startsWith('/help');
  if (url.pathname === location.pathname || reading) return go();
  const r = a.getBoundingClientRect();
  // A key press has no pointer position, so the change starts from the link itself.
  wipeTo(e.detail > 0 ? { x: e.clientX, y: e.clientY } : { x: r.left + r.width / 2, y: r.top + r.height / 2 }, go);
}

const FEATURES = PAGES.filter((p) => p.route !== 'help');
export const PAGE_GLYPHS: Record<(typeof PAGES)[number]['route'], GlyphName> = {
  overview: 'chat', docs: 'docs', projects: 'tasks', huddles: 'huddle', workflows: 'bolt', search: 'search', help: 'help',
};

// How far down the page you are: a line along the nav's rule, and the pixel that draws it.
function Reading() {
  const line = useRef<HTMLSpanElement>(null), dot = useRef<HTMLElement>(null);
  useEffect(() => {
    const page = document.querySelector('.site-page'), main = page && scrollerOf(page);
    if (!main) return;
    return onScroll(main, (v) => (v.room > 0 ? v.y / v.room : 0), (read) => {
      line.current!.style.transform = `scaleX(${read})`;
      dot.current!.style.transform = `translateX(calc(${read} * (100% - 9px)))`;
    });
  }, []);
  return <div className="nav-read" aria-hidden><span ref={line} /><i ref={dot} /></div>;
}

// The bar is ruled into cells like the page below it. "Product" opens a sheet of the feature pages; on a phone one
// menu button holds everything.
function SiteNav({ route, onGetStarted, signedIn }: { route: Route; onGetStarted?: () => void; signedIn?: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const closing = useRef(0);
  const mouse = (e: { pointerType: string }) => e.pointerType === 'mouse';
  const stay = () => window.clearTimeout(closing.current);
  const leave = () => { stay(); closing.current = window.setTimeout(() => setOpen(false), 160); };
  useEffect(() => stay, []);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !open) return;
    setOpen(false);
    (trigger.current?.offsetParent ? trigger : burger).current?.focus();
  };
  const here = (r: Route) => (route === r ? ('page' as const) : undefined);
  return (
    <nav className={`nav${open ? ' is-open' : ''}`} ref={root} aria-label="Relay" onKeyDown={onKey}
      onBlur={(e) => { if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onClick={(e) => { if ((e.target as Element).closest('a')) setOpen(false); }}>
      <div className="nav-bar">
        <a className="nav-cell nav-brand" href="/"><LogoMark size={26} /><span>Relay</span></a>
        <button type="button" ref={trigger} className={`nav-cell nav-wide${FEATURES.some((p) => p.route === route) ? ' is-here' : ''}`} aria-expanded={open} aria-controls="nav-sheet"
          onClick={() => { stay(); setOpen(!open); }}
          onPointerEnter={(e) => { if (mouse(e)) { stay(); closing.current = window.setTimeout(() => setOpen(true), 90); } }}
          onPointerLeave={(e) => { if (mouse(e)) leave(); }}>
          Product <span className="nav-chevron"><Glyph n="arrow" size={10} flat /></span>
        </button>
        <a className={`nav-cell nav-wide${route === 'templates' ? ' is-here' : ''}`} href="/templates" aria-current={here('templates')}>Templates</a>
        <a className={`nav-cell nav-wide${route === 'pricing' ? ' is-here' : ''}`} href="/pricing" aria-current={here('pricing')}>Pricing</a>
        <a className={`nav-cell nav-wide${route === 'help' ? ' is-here' : ''}`} href="/help" aria-current={here('help')}>Help</a>
        <span className="nav-gap" />
        {!signedIn && <a className="nav-cell nav-wide is-end" href={APP_URL}>Log in</a>}
        <button type="button" className="nav-cell nav-start" onClick={onGetStarted}><span>{signedIn ? 'Open Relay' : 'Get started'}</span></button>
        <button type="button" ref={burger} className="nav-cell nav-burger" aria-expanded={open} aria-controls="nav-sheet" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}><i /><i /></button>
      </div>
      <Reading />
      <div className="nav-sheet" id="nav-sheet" inert={!open} onPointerEnter={(e) => { if (mouse(e)) stay(); }} onPointerLeave={(e) => { if (mouse(e)) leave(); }}>
        <div className="nav-sheet-in">
          {FEATURES.map((p, i) => (
            <a key={p.route} href={p.path} className="nav-item" aria-current={here(p.route)} style={{ transitionDelay: open ? `${i * 28}ms` : '0ms' }}>
              <Glyph n={PAGE_GLYPHS[p.route]} size={34} />
              <span><b>{p.label}</b><small>{p.blurb}</small></span>
            </a>
          ))}
          <div className="nav-more"><a href="/templates">Templates</a><a href="/pricing">Pricing</a><a href="/help">Help</a>{!signedIn && <a href={APP_URL}>Log in</a>}</div>
        </div>
      </div>
    </nav>
  );
}

// The night at the end of every page: the links, and the name in pixels you can run the pointer through.
function SiteFooter() {
  const [make] = useState(() => wordScene('relay', { night: true, pad: 0 }));
  return (
    <footer className="foot">
      <div className="col">
        <nav className="foot-links" aria-label="Footer">
          {FOOTER.map((c) => (
            <div key={c.title}><h2>{c.title}</h2><ul>{c.links.map(([label, href]) => <li key={label}><a href={href}>{label}</a></li>)}</ul></div>
          ))}
        </nav>
        <div className="foot-row">
          <p>Chat, docs and tasks for your team. Powered by Flo Studios.</p>
          <span>
            <button type="button" onClick={() => window.dispatchEvent(new Event(COOKIES_ASK))}>Cookie settings</button>
            <a href={APP_URL}>Log in</a>
          </span>
        </div>
        <div className="foot-word"><MeltCanvas make={make} soft={4} /></div>
      </div>
    </footer>
  );
}

// One ruled band of a page. The hairline on top runs the full width; soft pixels sit where it meets the column's sides.
export function Band({ id, className, children, bare, as: As = 'section' }: { id?: string; className?: string; children: ReactNode; bare?: boolean; as?: 'section' | 'div' }) {
  return <As id={id} className={`band${className ? ` ${className}` : ''}`}>{bare ? children : <div className="col">{children}</div>}</As>;
}

// The last word before the footer: one heading, one button, and the bot.
export function Closing({ title, text, say, next, onGetStarted }: { title: string; text: string; say: string; next?: { to: Route; label: string }; onGetStarted: () => void }) {
  return (
    <section className="closing">
      <div className="col">
        <div className="closing-copy">
          <h2 className="t2">{title}</h2>
          <p className="lede">{text}</p>
          <div className="actions">
            <Cta onClick={onGetStarted}>Get started</Cta>
            {next && <Cta kind="quiet" href={pathOf(next.to)}>Next: {next.label}</Cta>}
          </div>
        </div>
        <Mascot say={say} solid />
      </div>
    </section>
  );
}

// The frame every public page shares: always light (whatever the app theme is), the nav on top, the page in
// a scrolling main, and the footer under it. `busy` marks a frame that only holds the place while the page's
// script loads.
export function SiteFrame({ route, onGetStarted, signedIn, footer = true, busy = false, children }: { route: Route; onGetStarted?: () => void; signedIn?: boolean; footer?: boolean; busy?: boolean; children: ReactNode }) {
  useArrival(busy);
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <div className="site" onClickCapture={interceptLinks}>
        <a className="skip" href={`#${MAIN_ID}`}>Skip to content</a>
        <header className="site-top"><SiteNav route={route} onGetStarted={onGetStarted} signedIn={signedIn} /></header>
        {/* The page scrolls in here, not in the window. It takes focus so that the arrow keys scroll it. */}
        <main className="site-main" id={MAIN_ID} tabIndex={0}>
          <div className="site-page">
            {children}
            {footer && <SiteFooter />}
          </div>
          <CookieBar />
        </main>
      </div>
    </Theme>
  );
}
