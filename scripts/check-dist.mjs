// Checks the built site (dist) the way a visitor or a search engine would meet it, without a browser: every page has one
// heading and the right search tags, every link and anchor goes somewhere, nothing inline that the security policy
// would refuse, and the first script stays small. Run it after a build with SITE_URL set: npm run check does both.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

// Compressed size of the site's own first script. It is what a phone waits for, so growing it should be a decision.
const FIRST_SCRIPT_KB = 48;

const dist = new URL('../dist/', import.meta.url);
const read = (file) => readFileSync(new URL(file, dist), 'utf8');
const pages = readdirSync(dist, { recursive: true, encoding: 'utf8' }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.html'));
const problems = [];
const say = (file, what) => problems.push(`${file}: ${what}`);
const fileOf = (path) => (path === '/' ? 'index.html' : `${path.slice(1).replace(/\/$/, '')}.html`);

const listed = existsSync(new URL('sitemap.xml', dist)) ? [...read('sitemap.xml').matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]) : null;
if (!listed) problems.push('sitemap.xml is missing: build with SITE_URL set (see .env.example)');

for (const file of pages) {
  const html = read(file), hidden = /name="robots" content="noindex"/.test(html);
  if (html.match(/<h1[ >]/g)?.length !== 1) say(file, 'needs exactly one <h1>');
  for (const [name, tag] of [['title', /<title>[^<]{5,}<\/title>/], ['description', /name="description" content="[^"]{15,}"/]]) if (!tag.test(html)) say(file, `has no ${name}`);
  if (listed) {
    const path = file === 'index.html' ? '/' : `/${file.replace(/\.html$/, '')}`;
    if (hidden === listed.includes(path)) say(file, hidden ? 'asks not to be indexed but is in the sitemap' : 'is missing from the sitemap');
    if (!hidden && !html.includes('rel="canonical"')) say(file, 'has no canonical link');
  }
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/type="application\/ld\+json"/.test(attrs)) { try { JSON.parse(body); } catch { say(file, 'has structured data that does not parse'); } }
    else if (body.trim()) say(file, 'has an inline script, which the security policy refuses: put it in public/boot.js');
  }
  for (const [, href] of html.matchAll(/\s(?:href|src)="(\/[^"/][^"]*|\/)"/g)) {
    const path = href.split(/[?#]/)[0];
    if (!existsSync(new URL(`.${path}`, dist)) && !existsSync(new URL(fileOf(path), dist))) say(file, `links to ${href}, which is not in the build`);
  }
}

const first = /<script type="module"[^>]*src="\/(assets\/index-[^"]+)"/.exec(read('index.html'))?.[1];
const kb = first ? gzipSync(readFileSync(new URL(first, dist))).length / 1000 : NaN;
if (!(kb <= FIRST_SCRIPT_KB)) problems.push(`the first script is ${kb.toFixed(1)} kB compressed; the limit is ${FIRST_SCRIPT_KB}. Load what the first screen does not need later (see Landing.tsx)`);

if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`${pages.length} pages are fine. First script: ${kb.toFixed(1)} kB of ${FIRST_SCRIPT_KB}.`);
