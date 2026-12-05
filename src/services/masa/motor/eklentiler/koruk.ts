/**
 * Körük — Diyar V (Demirci Köyü): demircinin körüğü aralıklı rüzgâr üfler (ADR-0001 eklentisi).
 *   - Periyodun ilk yarısında alandaki karakterler (yerde ya da havada) `dx` kare/sn ile itilir; ikinci yarıda körük dolar, rüzgâr durur.
 *   - Rüzgâra karşı yürümek güçtür; zamanlamayla geçilir ya da rüzgâr geniş bir atlayışı uzatır. Kayma katılara çarpar.
 * Bölümde: `koruk: [{ x, y, w, h, dx, periyot, faz? }]`.
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { ADIM, karakterKaydir, type Hazir } from '../atesSuFizik';
import { alanda } from './egikGuverte';

export const KORUK_AD = 'koruk';

export interface Koruk { x: number; y: number; w: number; h: number; dx: number; periyot: number; faz?: number }
export interface KorukBolum { koruk?: Koruk[] }
/** körük başına şu an üflüyor mu */
export interface KorukDurum { ufluyor: boolean[] }

export const koruklar = (h: Hazir) => (h.bolum as KorukBolum).koruk ?? [];
export const korukUfler = (k: Koruk, t: number) => ((((t * ADIM) / k.periyot + (k.faz ?? 0)) % 1) + 1) % 1 < 0.5;

eklentiKaydet<KorukDurum>({
  ad: KORUK_AD,
  etkin: (h) => koruklar(h).length > 0,
  kur: (h, d) => ({ ufluyor: koruklar(h).map((k) => korukUfler(k, d.t)) }),
  adim: (h, d, _giris, s) => {
    s.ufluyor = koruklar(h).map((k) => korukUfler(k, d.t));
    koruklar(h).forEach((o, i) => {
      if (!s.ufluyor[i]) return;
      for (const k of [d.ates, d.su]) if (!k.olu && alanda(k, o)) karakterKaydir(h, d, k, o.dx * ADIM);
    });
  },
});
