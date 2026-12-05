/**
 * Gölge bulutu — Diyar V (Kor Bahçeleri): Damla'yı saran serin bulut (ADR-0001 eklentisi; hava kabarcığının aynası).
 *   - Damla buluta değince bulut onu sarar: `BULUT_KARE` adım boyunca lav onu buharlaştırmaz.
 *   - Bulut alınınca kaynağında `BULUT_BEKLE` adım sonra yenisi belirir. Kor bulutu dağıtmaz, içinden geçer.
 * Bölümde: `bulutlar: [{ x, y }]` (kare köşesi).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { KAR_G, KAR_Y, type Hazir } from '../atesSuFizik';

export const BULUT_AD = 'golgeBulutu';
export const BULUT_R = 0.42, BULUT_KARE = 150, BULUT_BEKLE = 150;

export interface BulutBolum { bulutlar?: { x: number; y: number }[] }
export interface BulutDurum { bekle: number[]; golge: number }

export const bulutlar = (h: Hazir) => (h.bolum as BulutBolum).bulutlar ?? [];

eklentiKaydet<BulutDurum>({
  ad: BULUT_AD,
  etkin: (h) => bulutlar(h).length > 0,
  kur: (h) => ({ bekle: bulutlar(h).map(() => 0), golge: 0 }),
  adim: (h, d, _giris, s) => {
    s.bekle = s.bekle.map((b) => Math.max(0, b - 1));
    if (s.golge > 0) s.golge--;
    const k = d.su;
    if (k.olu) { s.golge = 0; return; }
    const cx = k.x + KAR_G / 2, cy = k.y + KAR_Y / 2;
    bulutlar(h).forEach((o, i) => {
      if (s.bekle[i] > 0) return;
      const dx = Math.max(0, Math.abs(o.x + 0.5 - cx) - KAR_G / 2), dy = Math.max(0, Math.abs(o.y + 0.5 - cy) - KAR_Y / 2);
      if (dx * dx + dy * dy <= BULUT_R * BULUT_R) { s.bekle[i] = BULUT_BEKLE; s.golge = BULUT_KARE; }
    });
  },
  koru: (_h, _d, kim, neden, s) => kim === 'su' && neden === 'lav' && s.golge > 0,
});
