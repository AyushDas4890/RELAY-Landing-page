<div align="center">

<a href="https://relayhq.pages.dev"><img src="docs/images/banner.webp" alt="Relay: make your way through meetings. Team chat, docs and tasks in one place, with a bot that follows up" width="100%"></a>

**The public site of Relay: home, product pages and help center.**

[Open the site](https://relayhq.pages.dev) · [Open the app](https://relayhq-app.pages.dev) · [The app's code](https://github.com/AyushDas4890/R-E-L-A-Y) · [Contributing](CONTRIBUTING.md)

[![Check](https://github.com/AyushDas4890/RELAY-Landing-page/actions/workflows/check.yml/badge.svg)](https://github.com/AyushDas4890/RELAY-Landing-page/actions/workflows/check.yml)

</div>

## What Relay is

Team chat, docs, tasks and a calendar in one place, with a bot that follows up. It is free, with no seat limits. These are
screens of the real app, with a made-up team:

| Channels, threads and polls | Tasks as a table, board or calendar |
| :---: | :---: |
| ![The launch channel in Relay, with reactions, a thread, a pinned message and a poll](docs/images/app-channel.webp) | ![A project in Relay as a board with Not started, In progress and Done](docs/images/app-board.webp) |
| **Whiteboards** | **Pipelines that hand work between teams** |
| ![A retrospective on a Relay whiteboard, with sticky notes in four sections](docs/images/app-whiteboard.webp) | ![A Relay pipeline from Design to Development to QA, with work to accept or send back](docs/images/app-pipeline-board.webp) |

The [app's README](https://github.com/AyushDas4890/R-E-L-A-Y#readme) shows every feature.

## What is on the site

![The home page: Relay, make your way through meetings](docs/images/site-hero.webp)

Much of the site can be used, not only read. It follows the app's own rules and replies.

| One Monday, told by the scroll | Set up a workspace on the page |
| :---: | :---: |
| ![A clock at 9:30 beside a task board, over a town of soft blocks](docs/images/site-day.webp) | ![A visitor named a workspace, shared the link and said hello in general](docs/images/site-start.webp) |
| **Pick a team, see its channel** | **Fill the six seats of a huddle** |
| ![The Design team's channel with a pipeline under the conversation](docs/images/site-teams.webp) | ![Five of six huddle seats taken, and the notes Relay Bot would post](docs/images/site-huddles.webp) |
| **Set off a workflow** | **Press Ctrl K and ask** |
| ![Typing !incident sev1 and getting Relay Bot's reply](docs/images/site-workflows.webp) | ![Asking when we ship and getting the message that answers it](docs/images/site-search.webp) |

![The site on a phone: home, Relay Bot, huddles and pricing](docs/images/site-phone.webp)

| Pages | Addresses |
|---|---|
| Product | `/overview` `/docs` `/projects` `/huddles` `/workflows` `/search` |
| Around it | `/templates` `/pricing` `/security` `/changelog` |
| Help | `/help` and one page per guide |

## Run it

You need Node 22.18 or newer.

```bash
npm install
npm run dev     # http://localhost:5174
npm run check   # tests, types, build, and a look at every built page
```

New here? [CONTRIBUTING.md](CONTRIBUTING.md) says where things are and which rules keep the site working.

| Setting | What it does |
|---|---|
| `VITE_APP_URL` | Where "Log in" and "Get started" send people |
| `SITE_URL` | The address the site is served from. Canonical links, preview images and `sitemap.xml` need it |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | Codes that prove to search engines who owns the site |

They go in `.env` on your computer (copy `.env.example`) and in the build settings of the host.

## How it works

React and Vite, without a server. The build writes one HTML file per page, so search engines and slow phones get the words
before any script runs.

- **Words** live in `src/home.ts`, `src/features.ts`, `src/workspacePages.ts`, `src/more.ts` and `src/help.ts`. The page
  and its plain HTML version (`build/pages.ts`) both read them. Titles and search descriptions are in `src/meta.ts`, and
  `src/guides.ts` says which help articles go with which page.
- **The first screen** is in each page's HTML, styled to sit where the finished page puts it (`STATIC_STYLE` in
  `build/pages.ts`). The home page's first script holds only that screen; the rest follows as `HomeRest.tsx`, one section
  at a time.
- **The look** comes from the logo. `src/melt` draws its soft pixels live, and `src/three` has the 3D scenes: the town, the
  meeting wall and Relay Bot. They load when they come near the screen. Without a graphics chip, still pictures take their
  place. Colours, type and layout are in `src/site.css`.
- **The parts to try** are in `FirstMinute.tsx`, `Teams.tsx` and `Tryouts.tsx`. Their rules are in `src/tryouts.ts`, and the
  app's own workflow replies in `src/recipes.ts`.
- **Staying smooth:** `src/scroll.ts` is the one reader for anything that follows the scroll. `src/frameBudget.ts` lowers the
  canvases' resolution on a computer that does not keep up.
- **Security:** a strict Content-Security-Policy (`vercel.json`, copied to Cloudflare's `_headers` by the build) refuses
  inline scripts. Google Analytics loads only after a visitor allows it.

To add a page, add it to `PAGES` or `MORE` in `src/routes.ts` and describe it in `src/meta.ts`. `public/video` holds
recordings of the app, and `node scripts/brand-images.mjs` redraws the link preview image and the touch icon.

## Going live

A merge to `main` publishes to [relayhq.pages.dev](https://relayhq.pages.dev) on Cloudflare Pages within about a minute.
Vercel builds a preview of every pull request, and the old Vercel address sends visitors to the new one.

To register the site with Google Search Console or Bing Webmaster Tools, choose "HTML tag" verification, set the code as a
build variable (see the table above), and submit `sitemap.xml` there.
