import { useEffect, type MouseEvent, type ReactNode } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { AppShell } from '@astryxdesign/core/AppShell';
import { TopNav, TopNavHeading, TopNavItem, TopNavMenu } from '@astryxdesign/core/TopNav';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Text } from '@astryxdesign/core/Text';
import { Link } from '@astryxdesign/core/Link';
import { Button } from '@astryxdesign/core/Button';
import { Divider } from '@astryxdesign/core/Divider';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { themes, defaultThemeSlug } from '../astryx-themes.ts';
import { LogoMark } from './LogoIntro.tsx';
import { Icon } from './Icon.tsx';
import { CookieBar } from './CookieBar.tsx';
import { COOKIES_ASK } from '../cookies.ts';
import { APP_URL } from '../appUrl.ts';
import { navigate, useArrival } from '../navigation.ts';
import { FOOTER, PAGES, pathOf, type Route } from '../routes.ts';

export { PAGES, pathOf, type FeatureRoute, type Route, type WorkspaceRoute } from '../routes.ts';
export { scrollToHash } from '../navigation.ts';

// Plain clicks on internal links route without a reload; modifier clicks still open new tabs.
// Catching them on the frame covers Astryx links, nav items and the mobile drawer alike.
function interceptLinks(e: MouseEvent<HTMLElement>) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return;
  e.preventDefault();
  // The skip link (AppShell's) moves focus itself; there is no address to go to.
  if (a.dataset.testid === 'skip-to-content') return;
  navigate(url.pathname + url.search + url.hash);
}

// A plain link that changes route without reloading, so modifier-clicks still open new tabs.
export function RouteLink({ to, go, className, children }: { to: Route; go: (r: Route) => void; className?: string; children: ReactNode }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    go(to);
  };
  return <a href={pathOf(to)} className={className} onClick={onClick}>{children}</a>;
}

const FEATURES = PAGES.filter((p) => p.route !== 'help');

// The public nav: brand left, product links centred, Log in and Open Relay right. Below the md
// breakpoint AppShell folds the centre links into its menu drawer.
export function SiteNav({ route, onGetStarted, signedIn }: { route: Route; onGetStarted?: () => void; signedIn?: boolean }) {
  const narrow = useMediaQuery('(max-width: 767px)');
  return (
    <TopNav
      label="Relay"
      heading={<TopNavHeading logo={<LogoMark size={22} />} heading="Relay" headingHref="/" />}
      centerContent={
        <>
          <TopNavMenu label="Product" className={FEATURES.some((p) => p.route === route) ? 'site-nav-here' : undefined}
            items={FEATURES.map((p) => ({ title: p.label, description: p.route === route ? `You are here. ${p.blurb}` : p.blurb, href: p.path, icon: <span className={p.route === route ? 'site-nav-icon is-here' : 'site-nav-icon'}><Icon n={p.icon} size={18} /></span> }))} />
          <TopNavItem label="For teams" href="/#teams" />
          <TopNavItem label="Help" href="/help" isSelected={route === 'help'} />
          {/* On a phone the bar has room for one button, so Log in moves into the drawer. */}
          {narrow && !signedIn && <TopNavItem label="Log in" href={APP_URL} />}
        </>
      }
      endContent={onGetStarted && (
        <HStack gap={2} vAlign="center">
          {!signedIn && !narrow && <Button label="Log in" variant="ghost" size="sm" onClick={onGetStarted} />}
          <Button label={signedIn ? 'Open Relay' : 'Get started'} variant="primary" size="sm" onClick={onGetStarted} />
        </HStack>
      )}
    />
  );
}

export function SiteFooter() {
  return (
    <VStack as="footer" role="contentinfo" hAlign="center" paddingBlock={10} paddingInline={4} style={{ background: 'var(--color-background-muted)' }}>
      <VStack gap={6} width="100%" maxWidth={1080}>
        <Grid columns={{ minWidth: 150, repeat: 'fit' }} gap={6} role="navigation" aria-label="Footer" className="site-footer-links">
          {FOOTER.map((col) => (
            <VStack key={col.title} gap={2} hAlign="start">
              <Text type="label" weight="semibold">{col.title}</Text>
              {col.links.map(([label, href]) => <Link key={label} href={href} color="secondary" type="supporting">{label}</Link>)}
            </VStack>
          ))}
        </Grid>
        <Divider />
        <HStack gap={4} wrap="wrap" vAlign="center" justify="between">
          <VStack gap={1}>
            <HStack gap={2} vAlign="center"><LogoMark size={22} /><Text weight="semibold">Relay</Text></HStack>
            <Text type="supporting">Chat, docs and tasks for your team. Powered by Flo Studios.</Text>
          </VStack>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Button label="Cookie settings" variant="ghost" size="lg" onClick={() => window.dispatchEvent(new Event(COOKIES_ASK))} />
            <Button label="Log in" variant="ghost" size="lg" href={APP_URL} />
            <Button label="Get started" variant="secondary" size="lg" href={APP_URL} />
          </HStack>
        </HStack>
      </VStack>
    </VStack>
  );
}

type Step = 0 | 0.5 | 1 | 1.5 | 2 | 3 | 4 | 5 | 6 | 8 | 10;

// One band of a public page: full width, content centred in a 1080px column.
export function SiteSection({ id, gap = 6, paddingBlockStart = 10, paddingBlockEnd = 10, children }: { id?: string; gap?: Step; paddingBlockStart?: Step; paddingBlockEnd?: Step; children: ReactNode }) {
  return (
    <VStack as="section" id={id} hAlign="center" paddingInline={4} paddingBlockStart={paddingBlockStart} paddingBlockEnd={paddingBlockEnd} className="site-section">
      <VStack gap={gap} width="100%" maxWidth={1080}>{children}</VStack>
    </VStack>
  );
}

// The frame every public page shares: always light (whatever the app theme is), the nav on top,
// the page in AppShell's scrolling main, and the footer under it. `busy` marks a frame that only holds the
// place while the page's script loads.
export function SiteFrame({ route, onGetStarted, signedIn, footer = true, busy = false, children }: { route: Route; onGetStarted?: () => void; signedIn?: boolean; footer?: boolean; busy?: boolean; children: ReactNode }) {
  useArrival(busy);
  // The nav gains a hairline and a soft shadow once the page scrolls under it (class on .site).
  useEffect(() => {
    const page = document.querySelector<HTMLElement>('.site-page');
    let el: HTMLElement | null = page;
    while (el && !/(auto|scroll)/.test(getComputedStyle(el).overflowY)) el = el.parentElement;
    const host = document.querySelector<HTMLElement>('.site');
    if (!el || !host) return;
    const scroller = el;
    const on = () => host.classList.toggle('is-scrolled', scroller.scrollTop > 8);
    on();
    scroller.addEventListener('scroll', on, { passive: true });
    return () => scroller.removeEventListener('scroll', on);
  }, []);
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <AppShell
        className="site"
        height="fill"
        variant="surface"
        topNav={<SiteNav route={route} onGetStarted={onGetStarted} signedIn={signedIn} />}
        onClickCapture={interceptLinks}
      >
        <VStack className="site-page">
          <div className="site-aurora" aria-hidden><i /><i /><i /></div>
          {children}
          {footer && <SiteFooter />}
        </VStack>
        <CookieBar />
      </AppShell>
    </Theme>
  );
}
