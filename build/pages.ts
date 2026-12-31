// The HTML files the site ships: one per page, each with its own title, description, link preview tags and a
// plain-text version of the page for readers and crawlers without JavaScript. Pure functions, so node:test can
// check them (src/pages.test.ts); build/plugin.ts writes the files.
import { ARTICLES, CATEGORIES, articleBySlug, type Block } from '../src/help.ts';
import { pageMeta, type PageMeta } from '../src/meta.ts';
import { DEFAULT_APP_URL, MORE, PAGES, routeFrom, type FeatureRoute, type WorkspaceRoute } from '../src/routes.ts';
import { CHANGES, OPENINGS, PRICING, SECURITY, TEMPLATES, type Row, type Template } from '../src/more.ts';
import { FACTS_TITLE, FEATURE_PAGES, STEPS_TITLE } from '../src/features.ts';
import { GUIDES, GUIDES_TITLE, productPageOf } from '../src/guides.ts';
import * as HOME from '../src/home.ts';
import { RECIPES } from '../src/recipes.ts';
import { WORKSPACE_PAGES } from '../src/workspacePages.ts';

export const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const slugOf = (path: string): string => /^\/help\/([^/]+)\/*$/.exec(path)?.[1] ?? '';
export const metaAt = (path: string): PageMeta => pageMeta(path, articleBySlug(slugOf(path)));

// Every page search engines should know about, in sitemap order.
export const INDEXED: string[] = ['/', ...PAGES.map((p) => p.path), ...MORE.map((p) => p.path), ...ARTICLES.map((a) => `/help/${a.slug}`)];

// Path -> file. vercel.json turns on cleanUrls, so /overview is answered by overview.html.
export const FILES: { path: string; file: string }[] = [
  ...INDEXED.map((path) => ({ path, file: path === '/' ? 'index.html' : `${path.slice(1)}.html` })),
  { path: '/reset', file: 'reset.html' },
  { path: '/404', file: '404.html' },
];

// Canonical links and link previews need absolute addresses. SITE_URL names the site; on Vercel the project's
// production domain stands in for it. '' means neither is known, and the tags that need one are left out.
export function siteOrigin(env: Record<string, string | undefined>): string {
  const from = env.SITE_URL?.trim() ? 'SITE_URL' : 'VERCEL_PROJECT_PRODUCTION_URL';
  const raw = env[from]?.trim();
  if (!raw) return '';
  const full = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const url = URL.canParse(full) ? new URL(full) : null;
  if (!url || url.pathname !== '/' || url.search || url.hash || url.username) {
    throw new Error(`${from} must be a site address such as https://example.com, with no path. Got "${raw}".`);
  }
  return url.origin;
}

// Search Console and Bing prove who owns a site with a tag on its home page. The other ways do not work here: pages.dev
// has no DNS to edit, a verification file is redirected to its address without .html, and the Google tag waits for consent.
export function ownerTags(env: Record<string, string | undefined>): string {
  return ([['google-site-verification', env.GOOGLE_SITE_VERIFICATION], ['msvalidate.01', env.BING_SITE_VERIFICATION]] as const)
    .flatMap(([name, token]) => (token?.trim() ? [`<meta name="${name}" content="${escapeHtml(token.trim())}" />`] : [])).join('\n    ');
}

// What the page is, for search engines (schema.org). Only facts the pages state: no ratings, no invented dates.
export function structuredData(path: string, origin: string): object | null {
  const { canonical, description } = metaAt(path);
  if (!origin || !canonical) return null;
  const home = `${origin}/`, org = { '@id': `${home}#organization` };
  const app = {
    '@type': 'WebApplication', '@id': `${home}#app`, name: 'Relay', url: home, description: metaAt('/').description,
    applicationCategory: 'BusinessApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript',
    featureList: PAGES.filter((p) => p.route !== 'help').map((p) => `${p.label}: ${p.blurb}`),
    image: `${origin}/og.png`, screenshot: `${origin}/video/chat.webp`,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: org,
  };
  if (path === '/') return { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', ...org, name: 'Relay', url: home, logo: `${origin}/apple-touch-icon.png` },
    { '@type': 'WebSite', '@id': `${home}#website`, name: 'Relay', url: home, description, inLanguage: 'en', publisher: org },
    app,
  ] };
  const article = articleBySlug(slugOf(path));
  const trail: [string, string][] = [['Relay', '/']];
  if (article) trail.push(['Help center', '/help'], [article.title, canonical]);
  else trail.push([[...PAGES, ...MORE].find((p) => p.path === canonical)!.label, canonical]);
  const crumbs = { '@type': 'BreadcrumbList', itemListElement: trail.map(([name, to], k) => ({ '@type': 'ListItem', position: k + 1, name, item: origin + to })) };
  return { '@context': 'https://schema.org', '@graph': path === '/pricing' ? [crumbs, app] : [crumbs] };
}

export function headTags(path: string, origin: string): string {
  const m = metaAt(path);
  const meta = (attr: 'name' | 'property', key: string, content: string) => `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`;
  const tags = [`<title>${escapeHtml(m.title)}</title>`, meta('name', 'description', m.description)];
  if (!m.canonical) tags.push(meta('name', 'robots', 'noindex'));
  tags.push(
    meta('property', 'og:site_name', 'Relay'),
    meta('property', 'og:type', path.startsWith('/help/') ? 'article' : 'website'),
    meta('property', 'og:title', m.title),
    meta('property', 'og:description', m.description),
  );
  if (origin && m.canonical) tags.push(`<link rel="canonical" href="${escapeHtml(origin + m.canonical)}" />`, meta('property', 'og:url', origin + m.canonical));
  if (origin) tags.push(
    meta('property', 'og:image', `${origin}/og.png`),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', 'Relay: team chat, docs and tasks in one place, with the Relay mark in soft orange blocks'),
  );
  // Title, description and image fall back to the og: tags above.
  tags.push(meta('name', 'twitter:card', origin ? 'summary_large_image' : 'summary'));
  // Data, not a script: browsers never run it, so the Content-Security-Policy has nothing to refuse. "<" is written as an
  // escape so that no text can close the tag.
  const data = structuredData(path, origin);
  if (data) tags.push(`<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`);
  return tags.join('\n    ');
}

// Backticks mark code, as in Help.tsx.
const inline = (text: string) => text.split('`').map((part, i) => (i % 2 && part ? `<code>${escapeHtml(part)}</code>` : escapeHtml(part))).join('');
const list = (tag: 'ul' | 'ol', items: string[]) => `<${tag}>${items.map((t) => `<li>${t}</li>`).join('')}</${tag}>`;
const link = (href: string, label: string) => `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
const block = (b: Block): string =>
  'p' in b ? `<p>${inline(b.p)}</p>`
  : 'h' in b ? `<h2>${escapeHtml(b.h)}</h2>`
  : 'note' in b ? `<p class="note">${inline(b.note)}</p>`
  : 'ul' in b ? list('ul', b.ul.map(inline))
  : list('ol', b.ol.map(inline));

const h2 = (text: string) => `<h2>${escapeHtml(text)}</h2>`;
const h3 = (text: string) => `<h3>${escapeHtml(text)}</h3>`;
const p = (text: string) => (text ? `<p>${escapeHtml(text)}</p>` : '');
const rows = (items: Row[]) => list('ul', items.map((r) => `${escapeHtml(r.title)}: ${escapeHtml(r.text)}`));

const guides = (path: string) => `${h2(GUIDES_TITLE)}${list('ul', GUIDES[path].map(([slug, title]) => link(`/help/${slug}`, title)))}`;

function template(t: Template): string {
  const inside = t.kind === 'page' ? t.lines.map(([, text]) => text)
    : t.kind === 'table' ? t.columns
    : t.kind === 'pipeline' ? t.stages.map((s) => `${s.name}: ${s.checks.join(', ')}`)
    : [`${t.when}: ${t.reply}`, ...(t.also ? [t.also.join(': ')] : [])];
  return `${h3(t.name)}${p(t.text)}${list('ul', inside.map(escapeHtml))}`;
}

function featurePage(route: FeatureRoute): string {
  const def = FEATURE_PAGES[route], [title, text] = FACTS_TITLE[route];
  return `${h2(STEPS_TITLE[route])}${def.details.map((d) => h3(d.title) + p(d.text)).join('')}${h2(title)}${p(text)}${def.facts ? rows(def.facts) : route === 'workflows' ? rows(RECIPES.map((r) => ({ title: r.name, text: `${r.when}. ${r.reply}` }))) : ''}`;
}

function workspacePage(route: WorkspaceRoute): string {
  const def = WORKSPACE_PAGES[route], isLead = (f: Row) => def.lead.includes(f.title);
  return `${p(def.start.map((s) => (typeof s === 'string' ? s : 'key' in s ? s.key : '')).join('').replace(/ {2,}/g, ' '))}${h2(def.leadTitle)}${rows(def.facts.filter(isLead))}${h2(def.restTitle)}${rows(def.facts.filter((f) => !isLead(f)))}`;
}

const homePage = () => [
  h2('What is in Relay'), list('ul', PAGES.map((x) => `${link(x.path, x.label)}: ${escapeHtml(x.blurb)}`)),
  h2(HOME.DAY_TITLE), ...HOME.HOURS.map((h) => h3(h.title) + p(h.text)),
  h2(HOME.TEAMS_TITLE), ...HOME.TEAMS.map((t) => h3(t.team) + rows(t.rows.map((r) => ({ title: r.label, text: r.text })))),
  h2(HOME.STEPS_TITLE), p(HOME.STEPS_TEXT), list('ol', Object.values(HOME.STEPS).map((x) => `${escapeHtml(x.title)}: ${escapeHtml(x.text)}`)),
].join('');

function content(path: string): string {
  const article = articleBySlug(slugOf(path));
  if (article) {
    const product = productPageOf(article.slug);
    return article.body.map(block).join('') + (product ? `<p>See it in use on the ${link(product.path, `${product.label} page`)}.</p>` : '');
  }
  const route = routeFrom(path);
  switch (route) {
    case 'home': return homePage();
    case 'overview': case 'huddles': case 'workflows': case 'search': return featurePage(route) + guides(path);
    case 'docs': case 'projects': return workspacePage(route) + guides(path);
    case 'help': return CATEGORIES.map((c) => `${h2(c.label)}${p(c.blurb)}${list('ul', ARTICLES.filter((a) => a.category === c.id).map((a) => link(`/help/${a.slug}`, a.title)))}`).join('');
    case 'templates': return TEMPLATES.map((g) => `${h2(g.group)}${p(g.note)}${g.items.map(template).join('')}`).join('');
    case 'pricing': return `${rows(PRICING.included)}${h2('Before you ask')}${rows(PRICING.questions)}`;
    case 'security': return SECURITY.map((x) => `${h2(x.title)}${p(x.text)}${rows(x.rows)}`).join('') + guides(path);
    case 'changelog': return CHANGES.map((m) => `${h2(m.month)}${rows(m.items)}`).join('');
    case 'reset': return '<p>Turn on JavaScript, then open the link from your email again.</p>';
    case 'notfound': return `<p>The link may be old, or a letter may be missing. ${link('/', 'Go to the home page')} or ${link('/help', 'search the help center')}.</p>`;
  }
}

// The words a page opens with: the same ones its component shows.
function opening(path: string): { kicker?: string; title: string | string[]; lede: string } {
  const article = articleBySlug(slugOf(path));
  if (article) return { title: article.title, lede: article.summary };
  const route = routeFrom(path);
  switch (route) {
    case 'home': return HOME.HERO;
    case 'overview': case 'huddles': case 'workflows': case 'search': return { ...FEATURE_PAGES[route], kicker: FEATURE_PAGES[route].eyebrow };
    case 'docs': case 'projects': return { ...WORKSPACE_PAGES[route], kicker: WORKSPACE_PAGES[route].eyebrow };
    case 'templates': case 'pricing': case 'security': case 'changelog': return OPENINGS[route];
    case 'help': return { kicker: 'Help center', title: 'What are you stuck on?', lede: `${ARTICLES.length} short guides, from signing in to deleting your account` };
    case 'reset': return { title: 'Reset your password', lede: metaAt(path).description };
    case 'notfound': return { title: 'Page not found', lede: metaAt(path).description };
  }
}

// This version is what everyone sees first. Without JavaScript it is the page: plain text on paper. With it (boot.js
// marks <html> with data-theme before the first paint) only the bar and the opening words show, laid out where the real
// page puts them (site.css, help.css, more.css), so the headline does not wait for the scripts. React then takes over.
const STATIC_STYLE = `<style>
      #static { box-sizing: border-box; min-height: 100%; padding: 32px 20px 64px; font: 17px/1.6 Figtree, 'Figtree Fallback', system-ui, sans-serif; color: #1d1210; background: #fffbf6; }
      #static > * { max-width: 680px; margin-inline: auto; }
      #static :is(h1, h2, h3) { font-family: 'Familjen Grotesk', 'Familjen Fallback', system-ui, sans-serif; font-weight: 500; line-height: 1.05; letter-spacing: -.03em; }
      #static h1 { font-size: 48px; margin: 40px 0 16px; } #static h2 { font-size: 28px; margin: 32px 0 8px; } #static h3 { font-size: 21px; margin: 24px 0 4px; }
      #static nav { display: flex; flex-wrap: wrap; gap: 4px 20px; padding-bottom: 12px; border-bottom: 1px solid #eadfd3; } #static nav a { padding-block: 8px; }
      #static a { color: inherit; } #static li { margin-block: 4px; } #static p { margin-block: 16px; }
      #static :is(ul, ol) { padding-inline-start: 24px; } #static ul { list-style: disc; } #static ol { list-style: decimal; }
      #static .note { padding: 16px 20px; border-radius: 16px; background: #ffeadb; }
      #static .go a { display: inline-flex; align-items: center; height: 54px; padding: 0 26px; border-radius: 16px; background: #1d1210; color: #fffbf6; font: 500 17px/1 Figtree, 'Figtree Fallback', system-ui, sans-serif; text-decoration: none; }
      html[data-intro] #static { display: none; }
      html[data-theme] #static { --g: clamp(16px, 3vw, 40px); --p: clamp(20px, 3vw, 44px); min-height: 100vh; padding: 0; overflow: hidden; line-height: 1.5; }
      html[data-theme] #static > nav { display: block; max-width: none; height: 56px; padding: 0; }
      html[data-theme] #static > nav a { display: none; }
      html[data-theme] #static > nav a:first-child { display: inline-flex; align-items: center; gap: 10px; height: 56px; padding: 0 20px 0 calc(var(--g) * .5 + 4px); font: 600 23px/1 'Familjen Grotesk', 'Familjen Fallback', system-ui, sans-serif; letter-spacing: -.03em; text-decoration: none; }
      html[data-theme] #static > nav a:first-child::before { content: ''; width: 26px; height: 24px; background: url(/mark.svg) center / contain no-repeat; }
      html[data-theme] #static > main { box-sizing: border-box; width: calc(100% - 2 * var(--g)); max-width: 1360px; min-height: 100vh; border-inline: 1px solid #eadfd3; }
      html[data-theme] #static:not(.is-article) > main > :not(header) { display: none; }
      html[data-theme] #static header { box-sizing: border-box; display: grid; align-content: center; justify-items: start; gap: 22px; padding: clamp(48px, 6vw, 88px) var(--p); }
      html[data-theme] #static header > * { margin: 0; }
      html[data-theme] #static .kicker { font-size: 17px; font-weight: 500; line-height: 1.5; color: #6a574e; }
      html[data-theme] #static .lede { max-width: 34em; font-size: clamp(17px, 1.35vw, 20px); line-height: 1.45; color: #6a574e; text-wrap: pretty; }
      html[data-theme] #static .go { padding-top: 12px; line-height: 0; }
      html[data-theme] #static h1 { line-height: .92; letter-spacing: -.05em; }
      html[data-theme] #static.is-home header { width: 56.9%; min-height: clamp(400px, calc(100svh - 300px), 680px); gap: clamp(20px, 2.4vw, 32px); padding: clamp(40px, 5vw, 72px) var(--p); }
      html[data-theme] #static.is-home h1 { font-size: clamp(46px, 7.05vw, 112px); }
      html[data-theme] #static.is-page header { width: 58.33%; min-height: min(620px, calc(100svh - 200px)); }
      html[data-theme] #static.is-page h1 { font-size: clamp(44px, 6vw, 94px); }
      html[data-theme] #static.is-page .go { margin-top: 6px; }
      html[data-theme] #static.is-price header { padding: calc(clamp(24px, 4vw, 56px) + clamp(170px, 30vw, 430px) + clamp(24px, 3vw, 40px)) var(--p) 0; }
      html[data-theme] #static.is-price h1, html[data-theme] #static.is-article h1 { font-size: clamp(38px, 4.9vw, 74px); line-height: .96; letter-spacing: -.042em; text-wrap: balance; }
      html[data-theme] #static.is-article > main { padding: calc(52px + clamp(32px, 5vw, 64px)) var(--p) 64px calc(var(--p) + 240px + clamp(32px, 6vw, 96px)); }
      html[data-theme] #static.is-article > main > * { max-width: 760px; }
      html[data-theme] #static.is-article header { gap: 18px; padding: 0 0 18px; } html[data-theme] #static.is-article h1 { font-size: clamp(38px, 4.4vw, 62px); }
      @media (max-width: 960px) {
        html[data-theme] #static:is(.is-home, .is-page) header { width: 100%; min-height: 0; }
        html[data-theme] #static.is-home header { padding-block: 44px 32px; } html[data-theme] #static.is-page header { padding-block: 48px 36px; }
      }
      @media (max-width: 860px) { html[data-theme] #static.is-article > main { padding-left: var(--p); } }
      @media (max-width: 720px) { html[data-theme] #static { --g: 10px; --p: 18px; } html[data-theme] #static:is(.is-home, .is-page) h1 { letter-spacing: -.03em; } }
    </style>`;

/** The component file that draws a page (src/components/Landing.tsx loads it); null for the home page's first screen. */
export function componentOf(path: string): string | null {
  const route = routeFrom(path);
  switch (route) {
    case 'home': case 'reset': return null;
    case 'help': return 'HelpRoute';
    case 'notfound': return 'NotFound';
    case 'docs': case 'projects': return 'Workspace';
    case 'templates': case 'pricing': case 'security': case 'changelog': return 'More';
    default: return 'Features';
  }
}

const layoutOf = (path: string) => (path === '/' ? 'is-home' : path === '/pricing' ? 'is-price' : articleBySlug(slugOf(path)) ? 'is-article' : 'is-page');

export const staticBody = (path: string, appUrl = DEFAULT_APP_URL): string => {
  const o = opening(path), layout = layoutOf(path);
  // The same button the page opens with; the pages that have none there go without.
  const go = ['home', 'overview', 'docs', 'projects', 'huddles', 'workflows', 'search', 'pricing'].includes(routeFrom(path)) ? `<p class="go">${link(appUrl, 'Get started')}</p>` : '';
  return `<div id="static" class="${layout}"><nav aria-label="Relay">${[link('/', 'Relay'), ...[...PAGES, ...MORE].map((x) => link(x.path, x.label))].join('')}</nav><main><header>${
    o.kicker ? `<p class="kicker">${escapeHtml(o.kicker)}</p>` : ''}<h1>${[o.title].flat().map(escapeHtml).join(' <br>')}</h1><p class="lede">${escapeHtml(o.lede)}</p>${go}</header>${content(path)}</main></div>`;
};

// `shell` is the built index.html. Its marker and empty root are where a page's own parts go.
export const HEAD_MARK = '<!--page-head-->';
const ROOT = '<div id="root"></div>';
export function renderPage(shell: string, path: string, origin: string, { owner = '', appUrl = DEFAULT_APP_URL, preload = '' }: { owner?: string; appUrl?: string; preload?: string } = {}): string {
  if (shell.split(HEAD_MARK).length !== 2 || shell.split(ROOT).length !== 2) throw new Error(`index.html must contain ${HEAD_MARK} and ${ROOT} once each`);
  // Replacement functions, because "$&" in the text would mean something in a replacement string.
  return shell
    .replace(HEAD_MARK, () => [headTags(path, origin), path === '/' ? owner : '', preload, STATIC_STYLE].filter(Boolean).join('\n    '))
    .replace(ROOT, () => `<div id="root">${staticBody(path, appUrl)}</div>`);
}

export const sitemap = (origin: string): string =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
    INDEXED.map((p) => `  <url><loc>${escapeHtml(origin + p)}</loc></url>`).join('\n')}\n</urlset>\n`;

export const robots = (origin: string): string => `User-agent: *\nAllow: /\n${origin ? `\nSitemap: ${origin}/sitemap.xml\n` : ''}`;
