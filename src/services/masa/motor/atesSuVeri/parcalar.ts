// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
// İstemci: bölge parçası yükleyicileri (her biri ayrı paket parçası)
import type { AtesSuBolum } from '../atesSuBolumler';

export const PARCALAR: Record<string, () => Promise<{ default: AtesSuBolum[] }>> = {
  'akinti': () => import('./p/akinti'),
  'bahce': () => import('./p/bahce'),
  'buhar': () => import('./p/buhar'),
  'buzkuyu': () => import('./p/buzkuyu'),
  'demirci': () => import('./p/demirci'),
  'derinlik': () => import('./p/derinlik'),
  'duman': () => import('./p/duman'),
  'gemi': () => import('./p/gemi'),
  'kanyon': () => import('./p/kanyon'),
  'kiyi': () => import('./p/kiyi'),
  'korbahce': () => import('./p/korbahce'),
  'kozbaba': () => import('./p/kozbaba'),
  'kukurt': () => import('./p/kukurt'),
  'lavakinti': () => import('./p/lavakinti'),
  'magara': () => import('./p/magara'),
  'mercan': () => import('./p/mercan'),
  'mezarlik': () => import('./p/mezarlik'),
  'obsidyen': () => import('./p/obsidyen'),
  'orman': () => import('./p/orman'),
  'saray': () => import('./p/saray'),
  'taht': () => import('./p/taht'),
  'vadi': () => import('./p/vadi'),
  'yan-magara': () => import('./p/yan-magara'),
  'yan-orman': () => import('./p/yan-orman'),
  'yan-vadi': () => import('./p/yan-vadi'),
  'yosun': () => import('./p/yosun'),
};
