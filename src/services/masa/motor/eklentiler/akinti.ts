/**
 * Akıntı okları — Diyar IV (Akıntı Labirenti): suyun içinden geçen akıntı şeritleri (ADR-0001 eklentisi).
 *   - Şeridin içindeki karakter (yerde ya da havada) `dx` kare/sn hızla sürüklenir; akıntıya karşı yürümek yavaştır, havada taşınmak uzağa atlatır.
 *   - Kutular da sürüklenmez (yalnız karakterler). Kayma katılara çarpar.
 * Bölümde: `akintilar: [{ x, y, w, h, dx }]` (kare alanı; dx + sağa, − sola).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { ADIM, karakterKaydir, type Hazir } from '../atesSuFizik';
import { alanda } from './egikGuverte';

export const AKINTI_AD = 'akinti';

export interface Akinti { x: number; y: number; w: number; h: number; dx: number }
export interface AkintiBolum { akintilar?: Akinti[] }
/** karakter başına içinde bulunduğu şerit (-1 yok) */
export interface AkintiDurum { icinde: [number, number] }

export const akintilar = (h: Hazir) => (h.bolum as AkintiBolum).akintilar ?? [];

eklentiKaydet<AkintiDurum>({
  ad: AKINTI_AD,
  etkin: (h) => akintilar(h).length > 0,
  kur: () => ({ icinde: [-1, -1] }),
  adim: (h, d, _giris, s) => {
    [d.ates, d.su].forEach((k, n) => {
      const i = k.olu ? -1 : akintilar(h).findIndex((a) => alanda(k, a));
      s.icinde[n] = i;
      if (i >= 0) karakterKaydir(h, d, k, akintilar(h)[i].dx * ADIM);
    });
  },
});
