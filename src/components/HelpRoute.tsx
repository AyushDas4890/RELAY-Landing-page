// The help center's entry: names the page after its article. An address with no article is named "not found" and
// kept out of search engines; HelpPage then offers search and the closest guides.
// Loaded with the articles (help.ts), so the other pages do not carry them.
import { articleBySlug } from '../help.ts';
import { pageMeta } from '../meta.ts';
import { usePageMeta } from '../navigation.ts';
import { HelpPage } from './Help.tsx';
import type { Route } from './Site.tsx';

export function HelpRoute({ path, go, onGetStarted }: { path: string; go: (r: Route) => void; onGetStarted: () => void }) {
  const slug = path.replace(/^\/help\/?/, '').replace(/\/+$/, '');
  usePageMeta(pageMeta(path, articleBySlug(slug)));
  return <HelpPage go={go} onGetStarted={onGetStarted} signedIn={false} />;
}
