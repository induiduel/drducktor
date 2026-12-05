// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
// İstemci: bölge parçası yükleyicileri (her biri ayrı paket parçası)
import type { AtesSuBolum } from '../atesSuBolumler';

export const PARCALAR: Record<string, () => Promise<{ default: AtesSuBolum[] }>> = {
  'akinti': () => import('./p/akinti'),
  'bahce': () => import('./p/bahce'),
  'buzkuyu': () => import('./p/buzkuyu'),
  'derinlik': () => import('./p/derinlik'),
  'gemi': () => import('./p/gemi'),
  'kiyi': () => import('./p/kiyi'),
  'magara': () => import('./p/magara'),
  'mercan': () => import('./p/mercan'),
  'orman': () => import('./p/orman'),
  'saray': () => import('./p/saray'),
  'taht': () => import('./p/taht'),
  'vadi': () => import('./p/vadi'),
  'yan-magara': () => import('./p/yan-magara'),
  'yan-orman': () => import('./p/yan-orman'),
  'yan-vadi': () => import('./p/yan-vadi'),
  'yosun': () => import('./p/yosun'),
};
