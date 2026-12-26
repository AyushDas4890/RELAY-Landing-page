// The page for an address that is not on this site: a note where the page would have been, and the ways back.
// The server answers these with status 404 and the same words (404.html, build/pages.ts).
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Link } from '@astryxdesign/core/Link';
import { StickyNote } from './Notebook.tsx';
import { Mascot } from './SiteShots.tsx';
import { PAGES, SiteFrame, SiteSection } from './Site.tsx';

export function NotFound({ onGetStarted }: { onGetStarted: () => void }) {
  return (
    <SiteFrame route="notfound" onGetStarted={onGetStarted}>
      <SiteSection>
        <HStack gap={10} vAlign="center" justify="between" wrap="wrap" className="site-lost">
          <VStack gap={5} hAlign="start" maxWidth={520}>
            <Heading level={1} type="display-2" weight="semibold">Page not found</Heading>
            <Text type="large" color="secondary">There is no page at this address. The link may be old, or a letter may be missing.</Text>
            <HStack gap={3} wrap="wrap">
              <Button label="Go to the home page" variant="primary" size="lg" href="/" />
              <Button label="Search the help center" variant="secondary" size="lg" href="/help" />
            </HStack>
            <VStack as="nav" aria-label="Features" gap={2} hAlign="start">
              <Text color="secondary">Or open a feature page:</Text>
              <HStack gap={5} wrap="wrap" className="site-lost-links">
                {PAGES.filter((p) => p.route !== 'help').map((p) => <Link key={p.route} href={p.path}>{p.label}</Link>)}
              </HStack>
            </VStack>
          </VStack>
          <HStack gap={6} vAlign="end" className="site-lost-notes">
            <StickyNote tint="yellow" tilt={-4} fixing="tape" lined enter={0.2} className="site-lost-note">
              <span className="nb-meeting-time">404</span>
              <span className="nb-hand-title">This page is not in the notebook</span>
            </StickyNote>
            <Mascot say="I looked twice" />
          </HStack>
        </HStack>
      </SiteSection>
    </SiteFrame>
  );
}
