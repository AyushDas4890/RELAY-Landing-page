# Working on the Relay site

You need Node 22.18 or newer.

```bash
git clone https://github.com/AyushDas4890/RELAY-Landing-page.git
cd RELAY-Landing-page
npm install
cp .env.example .env    # in PowerShell: Copy-Item .env.example .env
npm run dev             # http://localhost:5174
```

## Make a change

1. Start a branch from the latest `main`.
2. Make the change, and look at it on a wide screen, at phone width, and with reduced motion turned on.
3. Run `npm run check`. It runs the tests, checks the types, builds the site and looks at every built page. The same
   check runs on your pull request.
4. Open a pull request. Say what changed for visitors, and what you did not test.

**A merge to `main` goes live** at https://relayhq.pages.dev within about a minute, so only merge what is ready.

## Where things are

| To change | Go to |
|---|---|
| Words on a page | `src/home.ts`, `src/features.ts`, `src/workspacePages.ts`, `src/more.ts` |
| A help article | `src/help.ts`; which page links to it is in `src/guides.ts` |
| Page titles and search descriptions | `src/meta.ts` |
| Navigation, footer, a new page | `src/routes.ts`, then `src/meta.ts` |
| Colours, type and layout | `src/site.css` |
| The parts visitors can try | `src/components/FirstMinute.tsx`, `Teams.tsx`, `Tryouts.tsx`; their rules are in `src/tryouts.ts` |
| Pixel pictures and 3D scenes | `src/melt`, `src/three` |
| What crawlers and slow phones see first | `build/pages.ts` |

The README explains how these fit together.

## Rules that keep the site working

- **Only claim what the app does today.** Check it in the [app's code](https://github.com/AyushDas4890/R-E-L-A-Y) on `main`.
- **No inline scripts.** The Content-Security-Policy refuses them. Put early code in `public/boot.js`.
- **The app's address comes from `VITE_APP_URL`.** Do not write it into a link.
- **Keep the first script small.** `npm run check:dist` fails above its limit. Whatever the first screen does not need is
  loaded later, as `HomeRest.tsx` is.
- **Nothing the whole page inherits may change while scrolling.** Use `onScroll` in `src/scroll.ts`.
- **The first words are in the HTML.** If you move or restyle a page's headline, change `STATIC_STYLE` in `build/pages.ts`
  as well, or the page jumps when it loads.
- **Do not add `@designcodeio/threeui`.**

Found a security problem? Please do not describe it in a public issue. Contact the repository's owner first.
