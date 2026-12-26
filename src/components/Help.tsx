import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Link } from '@astryxdesign/core/Link';
import { Button } from '@astryxdesign/core/Button';
import { StackItem } from '@astryxdesign/core/Layout';
import { Divider } from '@astryxdesign/core/Divider';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { ARTICLES, CATEGORIES, articleBySlug, closestArticles, findArticles, headingId, headingsOf, markWords, neighbours, queryWords, type Block, type SearchHit } from '../help.ts';
import { Icon } from './Icon.tsx';
import { navigate, scrollToHash } from '../navigation.ts';
import { SiteFrame, SiteSection, type Route } from './Site.tsx';
import { Mascot } from './SiteShots.tsx';
import { MarginNotes } from './Notebook.tsx';

const slugFromPath = (path: string): string => path.replace(/^\/help\/?/, '').replace(/\/+$/, '');
const hrefOf = (slug: string) => (slug ? `/help/${slug}` : '/help');

// Backticks mark code; everything else is plain text, so articles can't inject markup.
function inline(text: string): ReactNode {
  return text.split('`').map((part, i) => (i % 2 === 1 ? (part ? <code key={i}>{part}</code> : null) : <Fragment key={i}>{part}</Fragment>));
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) =>
        'p' in b ? <Text key={i} as="p" display="block">{inline(b.p)}</Text>
        : 'h' in b ? <Heading key={i} level={2} id={headingId(b.h)}><a href={`#${headingId(b.h)}`} className="help-anchor">{b.h}<Icon n="link" size={18} /></a></Heading>
        : 'note' in b ? <Card key={i} variant="purple" padding={4} className="nb-paper nb-yellow"><Text color="secondary">{inline(b.note)}</Text></Card>
        : 'ul' in b ? <ul key={i}>{b.ul.map((t, j) => <li key={j}><Text>{inline(t)}</Text></li>)}</ul>
        : <ol key={i}>{b.ol.map((t, j) => <li key={j}><Text>{inline(t)}</Text></li>)}</ol>,
      )}
    </>
  );
}

const Marked = ({ text, words }: { text: string; words: string[] }) => <>{markWords(text, words).map((p, i) => (p.hit ? <mark key={i}>{p.text}</mark> : <Fragment key={i}>{p.text}</Fragment>))}</>;

function Hits({ hits, enter }: { hits: SearchHit[]; enter?: boolean }) {
  return (
    <ul className="help-hits">
      {hits.map(({ article: a, excerpt, words }, i) => (
        <li key={a.slug}>
          <a href={hrefOf(a.slug)}>
            <span className="help-hit-title"><Marked text={a.title} words={words} /></span>
            <span className="help-hit-text"><Marked text={excerpt} words={words} /></span>
            <span className="help-hit-in">{CATEGORIES.find((c) => c.id === a.category)?.label}{enter && i === 0 && <kbd>Enter</kbd>}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

const TRY = ['invite people', 'mute a channel', 'reset password'];

// The search field and, once something is typed, its results. Until then the children show in their place.
// Results are plain links and the arrow keys move real focus through them, so they open, copy and open in a new tab
// like any link.
function HelpSearch({ query, onQuery, children }: { query: string; onQuery: (q: string) => void; children?: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const searching = queryWords(query).length > 0;
  const hits = useMemo(() => findArticles(query), [query]);
  const near = useMemo(() => (searching && !hits.length ? closestArticles(query) : []), [searching, hits, query]);

  // "/" jumps to the search from anywhere on the page, unless you are typing in a field.
  useEffect(() => {
    const onSlash = (e: globalThis.KeyboardEvent) => {
      if (e.key !== '/' || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as Element | null)?.closest?.('input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      input.current?.focus();
      input.current?.select();
    };
    document.addEventListener('keydown', onSlash);
    return () => document.removeEventListener('keydown', onSlash);
  }, []);

  const pick = (q: string) => { onQuery(q); input.current?.focus(); };
  const onKey = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    const links = [...(root.current?.querySelectorAll<HTMLElement>('.help-hits a') ?? [])];
    const at = links.indexOf(document.activeElement as HTMLElement);
    const inField = document.activeElement === input.current;
    if (e.key === 'Escape' && (inField || at >= 0) && query) { e.preventDefault(); pick(''); }
    if (inField && e.key === 'Enter' && hits[0]) { e.preventDefault(); navigate(hrefOf(hits[0].article.slug)); }
    if (!inField && at < 0) return;
    if (e.key === 'ArrowDown' && links[at + 1]) { e.preventDefault(); links[at + 1].focus(); }
    if (e.key === 'ArrowUp' && at >= 0) { e.preventDefault(); (links[at - 1] ?? input.current)?.focus(); }
  };

  return (
    <div className="help-search" ref={root} role="search" onKeyDown={onKey}>
      <div className="help-field">
        <Icon n="search" size={22} />
        <input ref={input} type="text" enterKeyHint="search" autoComplete="off" spellCheck={false} aria-label="Search the help center" aria-describedby="help-keys" placeholder="What do you need help with?" value={query} onChange={(e) => onQuery(e.target.value)} />
        {query ? <button type="button" onClick={() => pick('')} aria-label="Clear search"><Icon n="x" size={18} /></button> : <kbd aria-hidden>/</kbd>}
      </div>
      <span id="help-keys" hidden>Press Enter to open the first result, or the arrow keys to move through the results.</span>
      <div className="help-try">
        <span role="status">{!searching ? '' : hits.length ? `${hits.length} guide${hits.length === 1 ? '' : 's'}` : near.length ? 'No guide has all of those words. These come closest.' : `No guides match “${query.trim()}”`}</span>
        {!searching && <><span>Try</span>{TRY.map((q) => <button key={q} type="button" onClick={() => pick(q)}>{q}</button>)}</>}
      </div>
      {!searching ? children : hits.length || near.length ? <Hits hits={hits.length ? hits : near} enter={hits.length > 0} /> : (
        <div className="help-none">
          <Text>Check the spelling, or use one plain word for the thing you need, such as “invite” or “password”.</Text>
          <Button label="Clear and see every guide" variant="secondary" onClick={() => pick('')} />
        </div>
      )}
    </div>
  );
}

const queryFromUrl = () => new URLSearchParams(location.search).get('q') ?? '';

// The help center: a search and the article categories, or one article with its siblings beside it.
// Article links are plain hrefs; the site frame routes them, and popstate brings the slug here.
export function HelpPage({ onGetStarted, signedIn }: { go: (r: Route) => void; onGetStarted: () => void; signedIn: boolean }) {
  const [slug, setSlug] = useState(() => slugFromPath(location.pathname));
  const [query, setQuery] = useState(queryFromUrl);
  const narrow = useMediaQuery('(max-width: 860px)');
  const article = articleBySlug(slug);
  const missing = slug !== '' && !article;

  useEffect(() => {
    const onPop = () => { setSlug(slugFromPath(location.pathname)); setQuery(queryFromUrl()); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // The search is kept in the address, so Back from an article returns to the same results.
  const search = (q: string) => {
    setQuery(q);
    window.history.replaceState(window.history.state, '', location.pathname + (q.trim() ? `?q=${encodeURIComponent(q)}` : ''));
  };

  // A new article starts at the top, or at the heading a link names. HelpRoute.tsx names the tab.
  useEffect(() => {
    document.querySelector('.site-page')?.scrollIntoView({ block: 'start' });
    scrollToHash();
  }, [slug]);

  const category = article && CATEGORIES.find((c) => c.id === article.category);
  const siblings = article ? ARTICLES.filter((a) => a.category === article.category) : [];
  const headings = article ? headingsOf(article) : [];
  const around = article ? neighbours(article) : {};
  const guesses = useMemo(() => (missing ? closestArticles(slug.replace(/[^a-z0-9]+/gi, ' ')) : []), [missing, slug]);

  return (
    <SiteFrame route="help" onGetStarted={onGetStarted} signedIn={signedIn}>
      {article ? (
        <SiteSection gap={6}>
          <HStack as="nav" aria-label="Breadcrumb" gap={2} vAlign="center">
            <Link href="/help" type="supporting">Help center</Link>
            <Text type="supporting" aria-hidden>/</Text>
            <Text type="supporting">{category?.label}</Text>
          </HStack>
          <HStack gap={10} vAlign="start">
            {!narrow && (
              <VStack as="nav" aria-label={category?.label} gap={2} width={220} hAlign="start">
                <Text type="label" weight="semibold" color="secondary">{category?.label}</Text>
                {siblings.map((a) => (
                  <Link key={a.slug} href={hrefOf(a.slug)} aria-current={a.slug === article.slug ? 'page' : undefined} color={a.slug === article.slug ? 'primary' : 'secondary'} weight={a.slug === article.slug ? 'semibold' : 'normal'}>{a.title}</Link>
                ))}
              </VStack>
            )}
            <StackItem size="fill">
              <VStack as="article" gap={4} maxWidth={720} className="site-prose">
                <Heading level={1} type="display-3" weight="semibold">{article.title}</Heading>
                <Text type="large" color="secondary">{article.summary}</Text>
                {headings.length > 1 && (
                  <nav className="help-toc" aria-label="On this page"><span>On this page</span>{headings.map((h) => <a key={h.id} href={`#${h.id}`}>{h.text}</a>)}</nav>
                )}
                <Blocks blocks={article.body} />
                {(around.prev || around.next) && (
                  <nav className="help-around" aria-label={`More in ${category?.label}`}>
                    {around.prev && <a href={hrefOf(around.prev.slug)}><small><Icon n="back" size={14} /> Previous</small>{around.prev.title}</a>}
                    {around.next && <a href={hrefOf(around.next.slug)} className="is-next"><small>Next <Icon n="chevron" size={14} /></small>{around.next.title}</a>}
                  </nav>
                )}
                <Card variant="purple" padding={5} className="nb-paper nb-green">
                  <HStack gap={6} vAlign="center" justify="between" wrap="wrap">
                    <VStack gap={2} hAlign="start" maxWidth={420}>
                      <Text weight="semibold">Still stuck</Text>
                      <Text color="secondary">Ask your workspace admin, or search the help center with different words.</Text>
                      <Link href="/help">Back to the help center</Link>
                    </VStack>
                    <Mascot say="Try asking me in Relay" />
                  </HStack>
                </Card>
              </VStack>
            </StackItem>
          </HStack>
        </SiteSection>
      ) : missing ? (
        <SiteSection paddingBlockStart={10} gap={5}>
          <VStack gap={4} hAlign="start">
            <Link href="/help" type="supporting">Help center</Link>
            <Heading level={1} type="display-3" weight="semibold">That guide is not here</Heading>
            <Text type="large" color="secondary">The link may be old, or the address has a typo. Search for it instead, or go back to every guide.</Text>
          </VStack>
          <HelpSearch query={query} onQuery={search}>
            {guesses.length > 0 && <VStack gap={3}><Text weight="medium">Did you mean one of these?</Text><Hits hits={guesses} /></VStack>}
          </HelpSearch>
        </SiteSection>
      ) : (
        <>
          <MarginNotes split
            left={{ tint: 'yellow', tilt: -2, fixing: 'tape', kicker: 'Stuck on something', title: 'Ask Relay Bot', lines: ['It answers from your own messages'] }}
            right={{ tint: 'green', tilt: 3, fixing: 'pin', lined: true, kicker: 'Start here', title: 'Sign in and join a workspace' }} />
          <SiteSection paddingBlockStart={10} gap={6}>
            <VStack gap={4} hAlign="start" className="site-rise">
              <Text color="secondary" weight="medium">Help center</Text>
              <Heading level={1} type="display-2" weight="semibold">How can we help?</Heading>
              <Text type="large" color="secondary">{ARTICLES.length} short guides, from signing in to deleting your account</Text>
            </VStack>
            <HelpSearch query={query} onQuery={search}>
              <div className="help-index">
                {CATEGORIES.map((c) => (
                  <VStack key={c.id} gap={0}>
                    <Divider />
                    <Grid columns={narrow ? 1 : 3} gap={narrow ? 3 : 8} className="site-runsheet">
                      <VStack gap={1}>
                        <Heading level={2}>{c.label}</Heading>
                        <Text color="secondary">{c.blurb}</Text>
                      </VStack>
                      <Grid columns={narrow ? 1 : 2} gap={2} className="site-span-2">
                        {ARTICLES.filter((a) => a.category === c.id).map((a) => <Link key={a.slug} href={hrefOf(a.slug)}>{a.title}</Link>)}
                      </Grid>
                    </Grid>
                  </VStack>
                ))}
              </div>
            </HelpSearch>
          </SiteSection>
        </>
      )}
    </SiteFrame>
  );
}
