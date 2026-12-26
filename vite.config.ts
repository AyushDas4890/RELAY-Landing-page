import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { sitePages } from './build/plugin.ts';

export default defineConfig({
  plugins: [react(), sitePages()],
  server: { port: 5174 },
  build: {
    rollupOptions: {
      // Vendor code changes less often than the site, so it gets its own long-cached files.
      output: { manualChunks: { react: ['react', 'react-dom', 'react-dom/client'], gsap: ['gsap'], motion: ['motion/react'] } },
    },
  },
});
