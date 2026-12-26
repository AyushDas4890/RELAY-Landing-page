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

Set `SITE_URL` to the address the site is served from (production is https://relay-landing-page-five.vercel.app).
On Vercel it can stay unset; see `.env.example`.

## Pages

Deploy as its own Vercel project. The build writes one HTML file per page (`build/pages.ts`), with its own title,
description, link preview tags and a plain-text version for readers without JavaScript, plus `sitemap.xml`,
`robots.txt` and `404.html`. `vercel.json` has no catch-all rewrite: `/overview` is answered by `overview.html`, and
an address with no file gets `404.html` with status 404. `npm run build && npx vite preview` answers the same way.

To add a page, add it to `PAGES` in `src/routes.ts` and describe it in `src/meta.ts`; help articles come from
`src/help.ts`. Titles and descriptions live only in `src/meta.ts`, for both the HTML files and the running app.

`node scripts/brand-images.mjs` redraws the link preview image and the touch icon.

`styles.css` and `apple-app.css` hold the rules the site still shares with the app. The build drops Astryx styles that no
imported component uses (`dropUnusedAstryxCss` in `vite.config.ts`). Fonts are served from `public/fonts`.

On Cloudflare Pages, deploy `dist` as it is: `_headers` is made from `vercel.json` at build time, and `404.html` and addresses
without `.html` need no settings. Build with `SITE_URL` and `VITE_APP_URL` set (see `.env.example`).
