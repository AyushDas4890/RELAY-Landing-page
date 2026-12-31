# Relay landing page

The public site for Relay: home, the feature pages, and the help center.
Split out of [R-E-L-A-Y](https://github.com/AyushDas4890/R-E-L-A-Y) so it can ship on its own.

```bash
npm install
npm run dev     # http://localhost:5174
npm run build
npm run check   # tests, types, build, and a look at every built page
```

New here? Start with [CONTRIBUTING.md](CONTRIBUTING.md).

"Log in" and "Get started" send people to the Relay app. Set `VITE_APP_URL` (see `.env.example`) to change where.

Set `SITE_URL` to the address the site is served from (production is https://relayhq.pages.dev).
On Vercel it can stay unset; see `.env.example`.

## Pages

Deploy as its own Vercel project. The build writes one HTML file per page (`build/pages.ts`), with its own title,
description, link preview tags, structured data and a plain-text version for readers and crawlers without JavaScript, plus `sitemap.xml`,
`robots.txt` and `404.html`. `vercel.json` has no catch-all rewrite: `/overview` is answered by `overview.html`, and
an address with no file gets `404.html` with status 404. `npm run build && npx vite preview` answers the same way.

To add a page, add it to `PAGES` (product) or `MORE` (Templates, Pricing, Security, What's new; their words are in `src/more.ts`) in `src/routes.ts` and describe it in `src/meta.ts`; help articles come from
`src/help.ts`. Titles and descriptions live only in `src/meta.ts`, for both the HTML files and the running app.
The words of each page live in `src/home.ts`, `src/features.ts`, `src/workspacePages.ts` and `src/more.ts`; the page and its
plain-text version both read them, so change them there. The parts visitors can use (the first minute, the team channels, six
seats, set one off, Ctrl K) are in `Room.tsx`, `FirstMinute.tsx`, `Teams.tsx` and `Tryouts.tsx`; their rules are in
`src/tryouts.ts` and the app's own workflow replies in `src/recipes.ts`. `src/guides.ts` says which help articles go with which page.

To register the site with Google Search Console or Bing Webmaster Tools, choose "HTML tag" verification, build with the
code in `GOOGLE_SITE_VERIFICATION` or `BING_SITE_VERIFICATION` (see `.env.example`), then submit `sitemap.xml` there.

`node scripts/brand-images.mjs` redraws the link preview image and the touch icon.

`styles.css` and `apple-app.css` hold the rules the site still shares with the app. The build drops Astryx styles that no
imported component uses (`dropUnusedAstryxCss` in `vite.config.ts`). Fonts are served from `public/fonts`.

## The look

Everything comes from the logo: `src/melt` draws its soft pixels live (`engine.ts`), including the solid mark in the hero, and
holds the picture alphabet (`glyphs.ts`). `src/three` has the 3D scenes: the town, the meeting wall and Relay Bot. They load
only when they come near the screen, and each has a flat stand-in. Colours, type and layout are in `src/site.css`.

Loading fast: the bar and the headline are in each page's HTML, styled to sit where the finished page puts them
(`STATIC_STYLE` in `build/pages.ts`), so they show before any script runs. The home page's first script holds only its first
screen; the rest follows as `HomeRest.tsx`, one section at a time. Without a graphics chip the pictures are still ones.

Staying smooth: `src/scroll.ts` is the one reader for anything that follows the scroll, so nothing writes a style that the
whole page inherits. `src/frameBudget.ts` lowers the canvases' resolution on a computer that does not keep up.

`public/video` holds screen recordings of the real app with a sample team, as MP4, WebM and a poster (`Recordings.tsx`).

On Cloudflare Pages, deploy `dist` as it is: `_headers` is made from `vercel.json` at build time, and `404.html` and addresses
without `.html` need no settings. Build with `SITE_URL` and `VITE_APP_URL` set (see `.env.example`).
