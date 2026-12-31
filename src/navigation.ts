// Moving between pages without a reload. The browser does a lot for free on a real page load: it names the tab,
// starts at the top, puts you back where you were when you press Back, and tells screen readers about the new
// page. The site scrolls inside the frame's main, not the window, so all of that is done here.
import { useEffect, useState } from 'react';
import type { PageMeta } from './meta.ts';
import { pathOf, routeFrom, type Route } from './routes.ts';

// The site's own address, from the build (build/plugin.ts); '' when it is not known.
declare const __SITE_ORIGIN__: string;

export const ANNOUNCER_ID = 'site-announcer';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mainEl = () => document.querySelector('.site-page')?.closest<HTMLElement>('.site-main') ?? null;

// Each history entry keeps its own scroll position, so it survives a reload or a trip to another site.
const savedY = (): number | null => (typeof history.state?.y === 'number' ? history.state.y : null);
const saveY = () => {
  const main = mainEl();
  if (main) history.replaceState({ ...history.state, y: Math.round(main.scrollTop) }, '');
};

// Where this entry was last left, when it was reached with Back, Forward or a reload; null after a link.
let returnTo = savedY();
let hasNavigated = false;
window.addEventListener('popstate', (e) => {
  hasNavigated = true;
  document.documentElement.classList.remove('is-painted');
  // navigate() sends its own popstate, which is not trusted: that is a link, and a link starts at the top.
  returnTo = e.isTrusted ? savedY() : null;
});

// Scrolls to the element a #hash names, once the page that holds it has rendered. Within a page the
// scroll glides; arriving on a new page it jumps, so late layout cannot cut a glide short.
export function scrollToHash(hash = location.hash, glide = false) {
  const id = hash.replace(/^#/, '');
  if (!id || (!glide && returnTo !== null)) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: glide && !reduceMotion() ? 'smooth' : 'auto', block: 'start' });
  }));
}

// Client-side navigation for any internal path. Every listener (useRoute, the help center) follows popstate.
export function navigate(href: string) {
  const url = new URL(href, location.href);
  const to = url.pathname + url.search + url.hash;
  if (url.pathname === location.pathname) {
    window.history.replaceState(window.history.state, '', to);
    if (url.hash) return scrollToHash(url.hash, true);
    mainEl()?.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
  } else {
    saveY();
    // The page that mounts scrolls to the hash itself (scrollToHash in its first effect).
    window.history.pushState(null, '', to);
  }
  window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
}

export function useRoute(): { route: Route; path: string; go: (r: Route) => void } {
  const [path, setPath] = useState(() => location.pathname);
  useEffect(() => {
    const onPop = () => setPath(location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  return { route: routeFrom(path), path, go: (r) => navigate(pathOf(r) + location.search) };
}

// Finds or makes the one tag `selector` names and sets it, or removes it when there is nothing to say.
function setTag(selector: string, make: () => HTMLElement, attr: string, value: string | null) {
  const found = document.head.querySelector(selector);
  if (value === null) return found?.remove();
  const el = found ?? document.head.appendChild(make());
  el.setAttribute(attr, value);
}
const metaTag = (name: string) => () => Object.assign(document.createElement('meta'), { name });

// Names the page in the tab and the head and, after a move within the site, says its name to screen readers.
export function usePageMeta(meta: PageMeta | null) {
  useEffect(() => {
    if (!meta) return;
    document.title = meta.title;
    setTag('meta[name="description"]', metaTag('description'), 'content', meta.description);
    setTag('meta[name="robots"]', metaTag('robots'), 'content', meta.canonical ? null : 'noindex');
    setTag('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', __SITE_ORIGIN__ && meta.canonical ? __SITE_ORIGIN__ + meta.canonical : null);
    // The build describes the page it was written for (build/pages.ts), so that no longer holds after a move.
    if (hasNavigated) document.head.querySelector('script[type="application/ld+json"]')?.remove();
    const announcer = document.getElementById(ANNOUNCER_ID);
    if (hasNavigated && announcer) announcer.textContent = meta.title;
  }, [meta?.title, meta?.canonical]);
}

const GIVE_UP_MS = 3000;

// Runs in every page's frame. Puts the reader where they left off, moves focus to the new page's main so the
// next Tab starts there, and keeps the entry's scroll position up to date.
export function useArrival(busy: boolean) {
  const { path } = useRoute();
  useEffect(() => {
    const main = mainEl();
    const page = main?.querySelector('.site-page');
    if (busy || !main || !page) return;
    if (hasNavigated) main.focus({ preventScroll: true });

    let timer = 0;
    const onScroll = () => { clearTimeout(timer); timer = window.setTimeout(saveY, 150); };
    const remember = () => main.addEventListener('scroll', onScroll, { passive: true });
    const y = returnTo;
    if (!y) {
      remember();
      return () => { clearTimeout(timer); main.removeEventListener('scroll', onScroll); };
    }
    // The page may still be growing (demos, images), so keep trying until it is tall enough, the reader
    // scrolls, or it is clearly not going to be.
    const settle = () => {
      grow.disconnect();
      clearTimeout(giveUp);
      for (const e of ['wheel', 'touchstart', 'keydown'] as const) main.removeEventListener(e, settle);
      remember();
    };
    const grow = new ResizeObserver(() => {
      main.scrollTop = y;
      if (Math.abs(main.scrollTop - y) < 2) settle();
    });
    const giveUp = window.setTimeout(settle, GIVE_UP_MS);
    for (const e of ['wheel', 'touchstart', 'keydown'] as const) main.addEventListener(e, settle, { passive: true });
    grow.observe(page);
    return () => { settle(); clearTimeout(timer); main.removeEventListener('scroll', onScroll); };
  }, [path, busy]);
}
