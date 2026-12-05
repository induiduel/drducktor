/**
 * Hava kabarcığı — Diyar IV (Mercan Bahçesi): Kor'u saran hava küresi (ADR-0001 eklentisi).
 *   - Kor kabarcığa değince kabarcık onu sarar: `HAVA_KARE` adım boyunca su (havuz ya da gelgit) onu söndürmez.
 *   - Kabarcık alınınca kaynağında `HAVA_BEKLE` adım sonra yenisi belirir. Damla kabarcığı patlatmaz, içinden geçer.
 * Bölümde: `kabarciklar: [{ x, y }]` (kare köşesi; kabarcık karenin ortasında süzülür).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { KAR_G, KAR_Y, type Hazir } from '../atesSuFizik';

export const HAVA_AD = 'havaKabarcigi';
/** kabarcık yarıçapı (kare), koruma süresi ve yeniden belirme (adım) */
export const HAVA_R = 0.38, HAVA_KARE = 300, HAVA_BEKLE = 150;

export interface HavaBolum { kabarciklar?: { x: number; y: number }[] }
export interface HavaDurum {
  /** kaynağın yeniden belirmesine kalan adım (0 = hazır) */
  bekle: number[];
  /** Kor'un kalan hava süresi (adım; 0 = kabarcık yok) */
  hava: number;
}

const kabarciklar = (h: Hazir) => (h.bolum as HavaBolum).kabarciklar ?? [];

eklentiKaydet<HavaDurum>({
  ad: HAVA_AD,
  etkin: (h) => kabarciklar(h).length > 0,
  kur: (h) => ({ bekle: kabarciklar(h).map(() => 0), hava: 0 }),
  adim: (h, d, _giris, s) => {
    s.bekle = s.bekle.map((b) => Math.max(0, b - 1));
    if (s.hava > 0) s.hava--;
    const k = d.ates;
    if (k.olu) { s.hava = 0; return; }
    const cx = k.x + KAR_G / 2, cy = k.y + KAR_Y / 2;
    kabarciklar(h).forEach((o, i) => {
      if (s.bekle[i] > 0) return;
      const dx = Math.max(0, Math.abs(o.x + 0.5 - cx) - KAR_G / 2), dy = Math.max(0, Math.abs(o.y + 0.5 - cy) - KAR_Y / 2);
      if (dx * dx + dy * dy <= HAVA_R * HAVA_R) { s.bekle[i] = HAVA_BEKLE; s.hava = HAVA_KARE; }
    });
  },
  koru: (_h, _d, kim, neden, s) => kim === 'ates' && neden === 'su' && s.hava > 0,
});
