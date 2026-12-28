# Relay landing page

The public site for Relay: home, the feature pages, and the help center.
Split out of [R-E-L-A-Y](https://github.com/AyushDas4890/R-E-L-A-Y) so it can ship on its own.

```bash
npm install
npm run dev     # http://localhost:5174
npm run build
npm test
```

"Log in" and "Get started" send people to the Relay app. Set `VITE_APP_URL` (see `.env.example`) to change where.

Set `SITE_URL` to the address the site is served from (production is https://relayhq.pages.dev).
On Vercel it can stay unset; see `.env.example`.

## Pages

Deploy as its own Vercel project. The build writes one HTML file per page (`build/pages.ts`), with its own title,
description, link preview tags and a plain-text version for readers without JavaScript, plus `sitemap.xml`,
`robots.txt` and `404.html`. `vercel.json` has no catch-all rewrite: `/overview` is answered by `overview.html`, and
an address with no file gets `404.html` with status 404. `npm run build && npx vite preview` answers the same way.

To add a page, add it to `PAGES` (product) or `MORE` (Templates, Pricing, Security, What's new; their words are in `src/more.ts`) in `src/routes.ts` and describe it in `src/meta.ts`; help articles come from
`src/help.ts`. Titles and descriptions live only in `src/meta.ts`, for both the HTML files and the running app.

`node scripts/brand-images.mjs` redraws the link preview image and the touch icon.

`styles.css` and `apple-app.css` hold the rules the site still shares with the app. The build drops Astryx styles that no
imported component uses (`dropUnusedAstryxCss` in `vite.config.ts`). Fonts are served from `public/fonts`.

## The look

Everything comes from the logo: `src/melt` draws its soft pixels live (`engine.ts`), including the solid mark in the hero, and
holds the picture alphabet (`glyphs.ts`). `src/three` has the 3D scenes: the town, the meeting wall and Relay Bot. They load
only when they come near the screen, and each has a flat stand-in. Colours, type and layout are in `src/site.css`.

`public/video` holds screen recordings of the real app with a sample team, as MP4, WebM and a poster (`Recordings.tsx`).

On Cloudflare Pages, deploy `dist` as it is: `_headers` is made from `vercel.json` at build time, and `404.html` and addresses
without `.html` need no settings. Build with `SITE_URL` and `VITE_APP_URL` set (see `.env.example`).
