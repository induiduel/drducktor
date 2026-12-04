import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync } from 'node:fs';

export default defineConfig({
  // GitHub Pages alt yolu (ör. /drducktor/); yerelde /
  base: process.env.VITE_BASE || '/',
  plugins: [react(), {
    // Pages SPA: bilinmeyen yollar 404.html'e düşer → aynı uygulama açılsın
    name: 'spa-404', apply: 'build', closeBundle() { try { copyFileSync('dist/index.html', 'dist/404.html'); } catch { /* yok */ } },
  }],
  // Ajan çalışma kopyaları (.claude/worktrees) ve veri izlenmez: aksi hâlde sistemin dosya izleyici sınırı dolar
  server: { watch: { ignored: ['**/.claude/**', '**/data/**', '**/dist/**', '**/veri/**', '**/sozluk/**'] } },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    sourcemap: false,
    chunkSizeWarningLimit: 400,
    rollupOptions: {
      output: {
        chunkFileNames: 'assets/p-[name]-[hash].js',
        manualChunks: (id) => {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react';
          if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) return 'motion';
          if (id.includes('node_modules/lottie-web')) return 'lottie';
        },
      },
    },
  },
});
