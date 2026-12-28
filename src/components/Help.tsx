import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { ARTICLES, CATEGORIES, articleBySlug, closestArticles, findArticles, headingId, headingsOf, markWords, neighbours, queryWords, type Block, type SearchHit } from '../help.ts';
import { productPageOf } from '../guides.ts';
import { Icon } from './Icon.tsx';
import { navigate, scrollToHash } from '../navigation.ts';
import { PageHero } from './PageParts.tsx';
import { Band, SiteFrame, type Route } from './Site.tsx';
import { Mascot } from './SiteShots.tsx';
import '../help.css';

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
        : 'note' in b ? <p key={i} className="help-note">{inline(b.note)}</p>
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
        <input ref={input} type="text" enterKeyHint="search" autoComplete="off" spellCheck={false} aria-label="Search the help center" aria-describedby="help-keys" placeholder="Search the guides" value={query} onChange={(e) => onQuery(e.target.value)} />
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
  const product = article && productPageOf(article.slug);
  const around = article ? neighbours(article) : {};
  const guesses = useMemo(() => (missing ? closestArticles(slug.replace(/[^a-z0-9]+/gi, ' ')) : []), [missing, slug]);

  return (
    <SiteFrame route="help" onGetStarted={onGetStarted} signedIn={signedIn}>
      {article ? (
        <Band className="help-article">
          <nav className="help-crumbs" aria-label="Breadcrumb"><a href="/help">Help center</a><span aria-hidden>/</span><span>{category?.label}</span></nav>
          <div className="help-cols">
            {!narrow && (
              <nav className="help-side" aria-label={category?.label}>
                <b>{category?.label}</b>
                {siblings.map((a) => <a key={a.slug} href={hrefOf(a.slug)} aria-current={a.slug === article.slug ? 'page' : undefined}>{a.title}</a>)}
              </nav>
            )}
            <article className="site-prose">
              <h1 className="t2">{article.title}</h1>
              <p className="lede">{article.summary}</p>
              {headings.length > 1 && (
                <nav className="help-toc" aria-label="On this page"><span>On this page</span>{headings.map((h) => <a key={h.id} href={`#${h.id}`}>{h.text}</a>)}</nav>
              )}
              <Blocks blocks={article.body} />
              {product && <Text as="p" display="block">See it in use on the <a href={product.path}>{product.label} page</a>.</Text>}
              {(around.prev || around.next) && (
                <nav className="help-around" aria-label={`More in ${category?.label}`}>
                  {around.prev && <a href={hrefOf(around.prev.slug)}><small><Icon n="back" size={14} /> Previous</small>{around.prev.title}</a>}
                  {around.next && <a href={hrefOf(around.next.slug)} className="is-next"><small>Next <Icon n="chevron" size={14} /></small>{around.next.title}</a>}
                </nav>
              )}
              <div className="help-stuck">
                <div><b>Still stuck</b><p>Ask your workspace admin, or search the help center with different words.</p><a href="/help">Back to the help center</a></div>
                <Mascot say="Try asking me in Relay" />
              </div>
            </article>
          </div>
        </Band>
      ) : missing ? (
        <>
          <PageHero kicker="Help center" title="That guide is not here" lede="The link may be old, or the address has a typo. Search for it instead, or go back to every guide." glyph="help" />
          <Band>
            <div className="help-body"><HelpSearch query={query} onQuery={search}>
              {guesses.length > 0 && <div className="help-guess"><b>Did you mean one of these?</b><Hits hits={guesses} /></div>}
            </HelpSearch></div>
          </Band>
        </>
      ) : (
        <>
          <PageHero kicker="Help center" title="What are you stuck on?" lede={`${ARTICLES.length} short guides, from signing in to deleting your account`} glyph="help" />
          <Band>
            <div className="help-body"><HelpSearch query={query} onQuery={search}>
              <div className="help-index">
                {CATEGORIES.map((c) => (
                  <section key={c.id}>
                    <div><h2 className="t3">{c.label}</h2><p>{c.blurb}</p></div>
                    <ul>{ARTICLES.filter((a) => a.category === c.id).map((a) => <li key={a.slug}><a href={hrefOf(a.slug)}>{a.title}</a></li>)}</ul>
                  </section>
                ))}
              </div>
            </HelpSearch></div>
          </Band>
        </>
      )}
    </SiteFrame>
  );
}
