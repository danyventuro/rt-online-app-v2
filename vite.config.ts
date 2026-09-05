import path from 'path';
import checker from 'vite-plugin-checker';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

// ----------------------------------------------------------------------

const PORT = 8081;

export default defineConfig({
  // App duduk di rtonline.id/info/* (root dipakai landing page). Ini SATU-SATUNYA
  // tempat prefiksnya ditulis — router basename dan CONFIG.assetsDir menurunkannya
  // dari import.meta.env.BASE_URL, jadi ketiganya tidak bisa saling melenceng.
  base: '/info/',
  plugins: [
    react(),
    checker({
      typescript: true,
      eslint: {
        useFlatConfig: true,
        lintCommand: 'eslint "./src/**/*.{js,jsx,ts,tsx}"',
        dev: { logLevel: ['error'] },
      },
      overlay: {
        position: 'tl',
        initialIsOpen: false,
      },
    }),
  ],
  resolve: {
    alias: [
      {
        find: /^src(.+)/,
        replacement: path.resolve(process.cwd(), 'src/$1'),
      },
    ],
  },
  // Proxy dev-only (tidak ikut ke build). Sebagian endpoint BE belum mengirim
  // header CORS, jadi saat `yarn dev` panggil BE lewat origin dev server ini:
  // set VITE_REPORT_SERVER_URL=http://localhost:8081 di .env.local.
  server: {
    port: PORT,
    host: true,
    proxy: {
      '/api': {
        target: process.env.VITE_DEV_API_TARGET || 'https://rtonline-api-v2.venturo.pro',
        changeOrigin: true,
      },
    },
  },
  preview: { port: PORT, host: true },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      // JANGAN tambahkan manualChunks di sini. Memecah node_modules per-paket
      // (mui / vendor / react-vendor / ...) bikin chunk saling impor melingkar —
      // build production-nya "sukses" tapi runtime-nya mati di baris pertama:
      //   Uncaught ReferenceError: Cannot access 'z' before initialization
      // dan halaman jadi putih total (hanya di build, tidak kelihatan saat dev).
      // Chunking bawaan Vite (per dynamic import) aman dan sudah memecah per route.

      // The locale JSONs are eagerly globbed by the translation-override catalog
      // (needs every key at build time) AND dynamically imported by i18next.
      // Rollup notes the dynamic import won't get its own chunk — harmless for
      // tiny JSON files and intentional, so silence only that specific warning.
      onwarn(warning, warn) {
        const msg = warning.message ?? '';
        if (msg.includes('dynamic import will not move module into another chunk')) {
          return;
        }
        warn(warning);
      },
    },
  },
});
