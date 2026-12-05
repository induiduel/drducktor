// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
// İstemci: bölge parçası yükleyicileri (her biri ayrı paket parçası)
import type { AtesSuBolum } from '../atesSuBolumler';

export const PARCALAR: Record<string, () => Promise<{ default: AtesSuBolum[] }>> = {
  'kiyi': () => import('./p/kiyi'),
  'magara': () => import('./p/magara'),
  'mercan': () => import('./p/mercan'),
  'orman': () => import('./p/orman'),
  'vadi': () => import('./p/vadi'),
  'yan-magara': () => import('./p/yan-magara'),
  'yan-orman': () => import('./p/yan-orman'),
  'yan-vadi': () => import('./p/yan-vadi'),
};
