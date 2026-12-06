import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  // GitHub Pages alt yolu (ör. /drducktor/); yerelde /
  base: process.env.VITE_BASE || '/',
  plugins: [react(), {
    // Pages SPA: bilinmeyen yollar 404.html'e düşer → aynı uygulama açılsın
    name: 'spa-404', apply: 'build', closeBundle() { try { copyFileSync('dist/index.html', 'dist/404.html'); } catch { /* yok */ } },
  }],
  // Ateş ve Su sayfalı yükleme: istemci paketinde bütün bölüm gövdeleri (atesSuVeri/tum) yerine boş liste;
  // gövdeler bölge başına ayrı parçadan import() ile gelir (motor/atesSuYukle.ts). Sunucu/edge/sınamalar tum.ts'i olduğu gibi kullanır.
  resolve: { alias: [{ find: /^\.\/atesSuVeri\/tum$/, replacement: fileURLToPath(new URL('./src/services/masa/motor/atesSuVeri/bos.ts', import.meta.url)) }] },
  // Ajan çalışma kopyaları (.claude/worktrees) ve veri izlenmez: aksi hâlde sistemin dosya izleyici sınırı dolar
  server: { watch: { ignored: ['**/.claude/**', '**/data/**', '**/dist/**', '**/veri/**', '**/sozluk/**'] } },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    sourcemap: false,
    chunkSizeWarningLimit: 400,
    rollupOptions: {
      // Ateş ve Su 2 kendi sayfasında (/atessu2/): ayrı giriş, ayrı paket (PixiJS ana uygulamaya girmez)
      input: { main: fileURLToPath(new URL('./index.html', import.meta.url)), atessu2: fileURLToPath(new URL('./atessu2/index.html', import.meta.url)) },
      output: {
        chunkFileNames: 'assets/p-[name]-[hash].js',
        manualChunks: (id) => {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react';
          if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) return 'motion';
          if (id.includes('node_modules/lottie-web')) return 'lottie';
          if (id.includes('node_modules/pixi.js') || id.includes('node_modules/@pixi')) return 'pixi';
        },
      },
    },
  },
});
