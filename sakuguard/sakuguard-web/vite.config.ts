import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { TanStackRouterVite } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// CDN base URL for static assets (replace with real CDN endpoint)
const cdnBase = 'https://cdn.example.com/sakuguard/';

const supabaseProxy = {
  '/supabase-api': {
    target: 'http://127.0.0.1:54321',
    changeOrigin: true,
    rewrite: (reqPath: string) => reqPath.replace(/^\/supabase-api/, ''),
  },
};

export default defineConfig({
  base: cdnBase, // enable CDN caching of vendor chunks & assets
  plugins: [
    TanStackRouterVite({ target: 'react', autoCodeSplitting: true }),
    tailwindcss(),
    react(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: supabaseProxy,
  },
  preview: {
    proxy: supabaseProxy,
  },
  // ---- Bundle optimization ----
  build: {
    // Increase warning limit to see large chunks without failing
    chunkSizeWarningLimit: 1000, // KB (default 500KB)
    rollupOptions: {
      output: {
        // Manual chunking for vendors and route code‑splitting
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react')) return 'vendor-react';
            if (id.includes('lucide-react')) return 'vendor-lucide';
            if (id.includes('zod')) return 'vendor-zod';
            if (id.includes('@supabase')) return 'vendor-supabase';
            return 'vendor';
          }
          // Split each top‑level authenticated route into its own chunk
          if (id.includes('src/routes/_authenticated')) {
            const parts = id.split('/');
            const routeName = parts[parts.length - 2]; // e.g., "dashboard", "wallets"
            return `route-${routeName}`;
          }
        },
      },
    },
  },
});
