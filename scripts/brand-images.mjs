// Redraws public/og.png from scripts/og.html, and public/apple-touch-icon.png and public/favicon.ico from public/favicon.svg.
// Needs Playwright, which the site itself does not use: npm i -g playwright, then
// NODE_PATH=$(npm root -g) node scripts/brand-images.mjs
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const at = (path) => new URL(path, import.meta.url);
const svg = readFileSync(at('../public/favicon.svg'), 'utf8');
const browser = await chromium.launch();

const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await og.goto(at('./og.html').href, { waitUntil: 'networkidle' });
const fonts = await og.evaluate(async () => { await document.fonts.ready; return ['Familjen Grotesk', 'Figtree'].filter((f) => !document.fonts.check(`20px "${f}"`) || ![...document.fonts].some((x) => x.family.replace(/"/g, '') === f && x.status === 'loaded')); });
if (fonts.length) throw new Error(`These fonts did not load: ${fonts.join(', ')}`);
await og.screenshot({ path: fileURLToPath(at('../public/og.png')) });

// iOS rounds the corners itself and turns transparency black, so the icon is a full square.
const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
await icon.setContent(`<style>body{margin:0;background:#fffbf6}svg{display:block;width:180px}</style>${svg}`);
await icon.screenshot({ path: fileURLToPath(at('../public/apple-touch-icon.png')) });
// An .ico is a small header in front of an ordinary PNG. It serves browsers and tools that ask for /favicon.ico.
const small = await browser.newPage({ viewport: { width: 48, height: 48 } });
await small.setContent(`<style>body{margin:0}svg{display:block;width:48px}</style>${svg}`);
const png = await small.screenshot({ omitBackground: true });
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); head[6] = 48; head[7] = 48; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
writeFileSync(at('../public/favicon.ico'), Buffer.concat([head, png]));
await browser.close();
