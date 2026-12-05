/**
 * Uçtan uca sınamalar (uctan/): gerçek sunucu (üretim kipi, derlenmiş dist/) + gerçek tarayıcılar.
 * Veritabanı her çalıştırmada geçici bir klasörde sıfırdan kurulur; data/oyun.db'ye dokunulmaz.
 * Çalıştırma: npm run build && npm run uctan
 */
import { defineConfig } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';

const PORT = 5190;
const VERI = path.join(os.tmpdir(), `arzuturk-uctan-${process.pid}`);

export default defineConfig({
  testDir: 'uctan',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${PORT}`, locale: 'tr-TR', trace: 'retain-on-failure', reducedMotion: 'reduce' },
  webServer: {
    command: 'node sunucu-derli/index.mjs', // yayına çıkan derlenmiş sunucu (npm run build üretir)
    env: { PORT: String(PORT), NODE_ENV: 'production', OYUN_VERI: VERI },
    url: `http://localhost:${PORT}/api/saglik`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
