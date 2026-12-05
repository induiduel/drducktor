/**
 * Soğuyan lav — Diyar V (Obsidyen Ocakları): Damla'nın su topu lavı bir süre obsidyen taşa çevirir (ADR-0001 eklentisi).
 *   - Lav alanının üstünden (birkaç kare yukarıya dek) geçen su topu alanı `sure` saniye soğutur: o sürece `hedef` etkindir.
 *     Bölüm hedefe bağlı `ters` bir geçidi lav satırına koyar: etkinken kapanır, yani üstüne basılan taş olur.
 *   - Süre bitince taş yeniden erir (geçit açılır). Top yoluna devam eder (bir top birkaç alanı soğutabilir).
 * Bölümde: `obsidyen: [{ x, y, w, hedef, sure? }]` (y lav satırı; sure vars. 4 sn).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import type { Hazir } from '../atesSuFizik';

export const OBSIDYEN_AD = 'obsidyen';
/** topun lav satırının kaç kare üstüne dek soğuttuğu */
export const OBSIDYEN_ERIM = 3;

export interface Obsidyen { x: number; y: number; w: number; hedef: string; sure?: number }
export interface ObsidyenBolum { obsidyen?: Obsidyen[] }
/** alan başına kalan taş süresi (adım; 0 = erimiş lav) */
export interface ObsidyenDurum { kalan: number[] }

export const obsidyenler = (h: Hazir) => (h.bolum as ObsidyenBolum).obsidyen ?? [];

eklentiKaydet<ObsidyenDurum>({
  ad: OBSIDYEN_AD,
  etkin: (h) => obsidyenler(h).length > 0,
  kur: (h) => ({ kalan: obsidyenler(h).map(() => 0) }),
  adim: (h, d, _giris, s) => {
    obsidyenler(h).forEach((o, i) => {
      if (s.kalan[i] > 0) s.kalan[i]--;
      if (d.toplar.some((t) => t.kim === 'su' && t.x >= o.x && t.x <= o.x + o.w && t.y >= o.y - OBSIDYEN_ERIM && t.y <= o.y + 1)) s.kalan[i] = Math.round((o.sure ?? 4) * 60);
    });
  },
  hedefler: (h, _d, s) => obsidyenler(h).filter((_, i) => s.kalan[i] > 0).map((o) => o.hedef),
});
