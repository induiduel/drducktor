/**
 * Lav sörfü — Diyar V (Lav Akıntıları): akan lavın üstünde obsidyen tahtaya binmek (ADR-0001 eklentisi).
 *   - Şeridin içindeki karakterler `dx` kare/sn ile sürüklenir (akıntı gibi). Şeritteyken Damla lavda buharlaşmaz: tahtanın üstündedir.
 *   - Şeritten çıkan (zıplayan değil, kenara sürüklenen) Damla lava düşerse buharlaşır. Kor lavdan zaten korkmaz.
 * Bölümde: `sorf: [{ x, y, w, h, dx }]` (kare alanı; genelde lav satırı ve üstündeki satır).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { ADIM, karakterKaydir, type Hazir } from '../atesSuFizik';
import { alanda } from './egikGuverte';

export const SORF_AD = 'lavSorfu';

export interface Sorf { x: number; y: number; w: number; h: number; dx: number }
export interface SorfBolum { sorf?: Sorf[] }
/** karakter başına bulunduğu şerit (-1 yok) */
export interface SorfDurum { icinde: [number, number] }

export const sorflar = (h: Hazir) => (h.bolum as SorfBolum).sorf ?? [];

eklentiKaydet<SorfDurum>({
  ad: SORF_AD,
  etkin: (h) => sorflar(h).length > 0,
  kur: () => ({ icinde: [-1, -1] }),
  adim: (h, d, _giris, s) => {
    [d.ates, d.su].forEach((k, n) => {
      const i = k.olu ? -1 : sorflar(h).findIndex((a) => alanda(k, a));
      s.icinde[n] = i;
      if (i >= 0) karakterKaydir(h, d, k, sorflar(h)[i].dx * ADIM);
    });
  },
  koru: (h, d, kim, neden) => kim === 'su' && neden === 'lav' && sorflar(h).some((a) => alanda(d.su, a)),
});
