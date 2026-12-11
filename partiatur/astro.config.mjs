// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://partiatur.com',
  output: 'server',
  adapter: cloudflare({
    imageService: 'compile'
  }),
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      exclude: ['drizzle-orm', 'jose']
    },
    ssr: {
      noExternal: ['lucide-astro'],
      optimizeDeps: {
        include: [
          '@astrojs/cloudflare/entrypoints/server',
          'astro/actions/runtime/entrypoints/server.js'
        ],
        exclude: ['drizzle-orm', 'jose']
      }
    },
    build: {
      minify: false,
      // Jangan inline script/aset kecil: script Astro harus berupa file eksternal
      // agar lolos CSP `script-src 'self'` (lihat src/middleware.ts).
      assetsInlineLimit: 0
    }
  },
  integrations: [sitemap()]
});
