/**
 * Eğik güverte — Diyar IV (Batık Gemi): yan yatmış geminin güvertesi (ADR-0001 eklentisi).
 *   - Bölgede yerde duran karakter güvertenin yattığı yöne (`yon`) kayar: durursan sürüklenirsin, karşı yöne yürümek yavaştır.
 *   - Havadayken kaymaz (zıplayarak kaymayı kesmek bir yoldur). Kayma katılara çarpar (karakterKaydir).
 * Bölümde: `guverte: [{ x, y, w, h, yon }]` (kare alanı; yon -1 sola, 1 sağa yatık).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { ADIM, KAR_G, KAR_Y, karakterKaydir, type Hazir, type Karakter } from '../atesSuFizik';

export const GUVERTE_AD = 'egikGuverte';
/** kayma hızı (kare/sn); yürüme hızı 5,5 */
export const GUVERTE_KAYMA = 2.6;

export interface Guverte { x: number; y: number; w: number; h: number; yon: 1 | -1 }
export interface GuverteBolum { guverte?: Guverte[] }
/** karakter başına şu an kaydığı güverte (-1 yok): çizim ve çözücü özeti */
export interface GuverteDurum { kayan: [number, number] }

export const guverteler = (h: Hazir) => (h.bolum as GuverteBolum).guverte ?? [];
/** karakterin orta-alt noktası alanın içinde mi */
export const alanda = (k: Karakter, a: { x: number; y: number; w: number; h: number }) => {
  const ox = k.x + KAR_G / 2, ay = k.y + KAR_Y - 0.05;
  return ox >= a.x && ox <= a.x + a.w && ay >= a.y && ay <= a.y + a.h;
};

eklentiKaydet<GuverteDurum>({
  ad: GUVERTE_AD,
  etkin: (h) => guverteler(h).length > 0,
  kur: () => ({ kayan: [-1, -1] }),
  adim: (h, d, _giris, s) => {
    [d.ates, d.su].forEach((k, n) => {
      const i = k.olu || k.yerde <= 0 || k.tirman ? -1 : guverteler(h).findIndex((g) => alanda(k, g));
      s.kayan[n] = i;
      if (i >= 0) karakterKaydir(h, d, k, guverteler(h)[i].yon * GUVERTE_KAYMA * ADIM);
    });
  },
});
