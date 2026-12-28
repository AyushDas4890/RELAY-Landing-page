// Redraws public/og.png from scripts/og.html and public/apple-touch-icon.png from public/favicon.svg.
// Needs Playwright, which the site itself does not use: npm i -g playwright, then
// NODE_PATH=$(npm root -g) node scripts/brand-images.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const at = (path) => new URL(path, import.meta.url);
const browser = await chromium.launch();

const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await og.goto(at('./og.html').href, { waitUntil: 'networkidle' });
const fonts = await og.evaluate(async () => { await document.fonts.ready; return ['Familjen Grotesk', 'Figtree'].filter((f) => !document.fonts.check(`20px "${f}"`) || ![...document.fonts].some((x) => x.family.replace(/"/g, '') === f && x.status === 'loaded')); });
if (fonts.length) throw new Error(`These fonts did not load: ${fonts.join(', ')}`);
await og.screenshot({ path: fileURLToPath(at('../public/og.png')) });

// iOS rounds the corners itself and turns transparency black, so the icon is a full square.
const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
await icon.setContent(`<style>body{margin:0;background:#fffbf6;display:grid;place-items:center;height:180px}svg{display:block;width:132px;height:132px}</style>${readFileSync(at('../public/favicon.svg'), 'utf8')}`);
await icon.screenshot({ path: fileURLToPath(at('../public/apple-touch-icon.png')) });
await browser.close();
