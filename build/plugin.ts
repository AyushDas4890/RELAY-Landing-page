// Writes the files in build/pages.ts into the build, and makes `vite preview` answer like Vercel does.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnv, type Plugin } from 'vite';
import { FILES, HEAD_MARK, componentOf, headTags, ownerTags, renderPage, robots, siteOrigin, sitemap } from './pages.ts';

export function sitePages(): Plugin {
  let origin = '', owner = '', appUrl: string | undefined;
  return {
    name: 'relay-site-pages',
    // After Vite's own HTML plugin, which puts the finished index.html (hashed scripts and styles) in the bundle.
    enforce: 'post',
    config(config, { mode }) {
      const env = loadEnv(mode, config.envDir || config.root || process.cwd(), ['SITE_URL', 'VERCEL_PROJECT_PRODUCTION_URL', 'GOOGLE_SITE_VERIFICATION', 'BING_SITE_VERIFICATION', 'VITE_APP_URL']);
      origin = siteOrigin(env);
      owner = ownerTags(env);
      appUrl = env.VITE_APP_URL || undefined;
      return { define: { __SITE_ORIGIN__: JSON.stringify(origin) } };
    },
    // The dev server has only index.html, so there each path gets its tags as it is served.
    transformIndexHtml: (html, ctx) => (ctx.server ? html.replace(HEAD_MARK, () => headTags(new URL(ctx.originalUrl ?? '/', 'http://dev').pathname, origin)) : html),
    generateBundle(_, bundle) {
      const index = bundle['index.html'];
      if (index?.type !== 'asset') this.error('The build has no index.html to make the pages from.');
      const shell = String(index.source);
      // A page's script would otherwise be found only once the site's own script runs: one more trip to the server.
      // Low priority, because the first words need only the HTML, the styles and the fonts.
      const chunks = Object.values(bundle).filter((c) => c.type === 'chunk'), main = chunks.find((c) => c.isEntry);
      const already = new Set([main?.fileName, ...(main?.imports ?? [])]);
      const preload = (path: string) => {
        const name = componentOf(path);
        if (!name) return '';
        const own = chunks.find((c) => c.facadeModuleId?.replaceAll('\\', '/').endsWith(`/src/components/${name}.tsx`));
        if (!own) this.error(`No script for ${path}: is ${name}.tsx still loaded on its own by Landing.tsx?`);
        const styles = [...((own as { viteMetadata?: { importedCss: Set<string> } }).viteMetadata?.importedCss ?? [])];
        return [
          ...[own.fileName, ...own.imports].filter((f) => !already.has(f)).map((f) => `<link rel="modulepreload" fetchpriority="low" crossorigin href="/${f}">`),
          ...styles.map((f) => `<link rel="preload" as="style" fetchpriority="low" crossorigin href="/${f}">`),
        ].join('\n    ');
      };
      for (const { path, file } of FILES) {
        const html = renderPage(shell, path, origin, { owner, appUrl, preload: preload(path) });
        if (file === 'index.html') index.source = html;
        else this.emitFile({ type: 'asset', fileName: file, source: html });
      }
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots(origin) });
      if (origin) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(origin) });
      else this.warn('SITE_URL is not set, so canonical links, og:url, og:image and sitemap.xml are left out. See .env.example.');
    },
    // Vercel's cleanUrls, trailingSlash: false and 404.html (vercel.json); Vite would answer any path with index.html.
    configurePreviewServer(server) {
      const dist = resolve(server.config.root, server.config.build.outDir);
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://preview');
        const clean = url.pathname.replace(/(\/index)?\.html$/, '').replace(/\/+$/, '') || '/';
        if (clean !== url.pathname) return void res.writeHead(308, { Location: clean + url.search }).end();
        if (clean === '/' || existsSync(resolve(dist, `.${clean}.html`)) || /\.[a-z0-9]+$/i.test(clean) && existsSync(resolve(dist, `.${clean}`))) return next();
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(readFileSync(resolve(dist, '404.html')));
      });
    },
  };
}
