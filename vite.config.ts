import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { headersFile } from './build/cloudflareHeaders.ts';
import { sitePages } from './build/plugin.ts';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// astryx.css carries the styles of every Astryx component, and the site uses about a third of them. Its rules sit
// one to a line, each for one generated class (.x1abcde), and that class name is a literal in the script of the
// component that uses it. So: follow the imports from src into Astryx, collect the class names on the way, and drop
// the lines whose class no reachable file names. Anything that does not look like that (tokens, keyframes,
// @property) stays. It runs on the source file, so the built file's hash follows the result.
function dropUnusedAstryxCss(): Plugin {
  const require = createRequire(import.meta.url);
  const usedClasses = () => {
    const files: string[] = [];
    for (const f of readdirSync(here('./src'), { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f)))
      for (const [, spec] of readFileSync(here(`./src/${f}`), 'utf8').matchAll(/['"](@astryxdesign\/core(?:\/[\w/.-]+)?)['"]/g))
        if (!spec.endsWith('.css')) files.push(require.resolve(spec));
    const seen = new Set(files), used = new Set<string>();
    for (const file of seen) {
      const code = readFileSync(file, 'utf8');
      for (const [name] of code.matchAll(/\bx[0-9a-z]+\b/g)) used.add(name);
      for (const [, path] of code.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+\.js)['"]/g)) seen.add(resolve(dirname(file), path));
    }
    return used;
  };
  return {
    name: 'drop-unused-astryx-css',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (!/@astryxdesign\/core\/dist\/astryx\.css$/.test(id)) return null;
      const used = usedClasses();
      return code.split('\n').filter((line) => {
        const name = /^\s*(?:@[^{]+\{)*\.(x[0-9a-z]+)[^,]*\{/.exec(line)?.[1];
        return !name || used.has(name);
      }).join('\n');
    },
  };
}

// Astryx's <Theme> brings the generator that turns an unbuilt theme into CSS in the browser (20 kB
// gzipped). The neutral theme ships built, so that code never runs. If an unbuilt theme is ever used, this says so.
function dropAstryxThemeGenerator(): Plugin {
  const stub = '\0astryx-theme-generator';
  return {
    name: 'drop-astryx-theme-generator',
    apply: 'build',
    enforce: 'pre',
    resolveId: (source, importer) => (/\/defineTheme\.js$/.test(source) && /@astryxdesign\/core\/dist\/theme\/Theme\.js$/.test(importer ?? '') ? stub : null),
    load: (id) => (id === stub ? `export function generateThemeCSS(theme) {
      throw new Error('Astryx theme "' + theme.name + '" is not built. Use its /built entry, or remove dropAstryxThemeGenerator from vite.config.ts.');
    }` : null),
  };
}

// Vendor code changes less often than the site, so it gets its own long-cached files.
const vendor = (id: string) => {
  if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
  if (/node_modules\/(motion|framer-motion|motion-dom|motion-utils)\//.test(id)) return 'motion';
  // Not GSAP's plugins: only the feature pages use those.
  if (/node_modules\/gsap\/(index|gsap-core|CSSPlugin)\.js/.test(id)) return 'gsap';
};

export default defineConfig({
  plugins: [react(), sitePages(), dropUnusedAstryxCss(), dropAstryxThemeGenerator(), headersFile()],
  // The theme's fonts.css imports Google's stylesheet; src/fonts.css serves the same fonts from this site.
  resolve: { alias: { '@astryxdesign/theme-neutral/fonts.css': here('./src/fonts.css') } },
  server: { port: 5174 },
  build: { rollupOptions: { output: { manualChunks: vendor } } },
});
