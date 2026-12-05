/**
 * Buhar sütunu — Diyar V (Buhar Vadisi): ateş ile su birlikte buhar olur, buhar göğe çıkar (ADR-0001 eklentisi).
 *   - Kor ateş ağzına (`ates` karesi), Damla su ağzına (`su` karesi) aynı anda basınca sütun `sure` saniye buhar püskürtür.
 *   - Buhar varken sütunun içindeki herkes (ikisi de) yukarı taşınır. Tek başına hiçbiri sütunu çalıştıramaz.
 * Bölümde: `buhar: [{ x, y, w, h, ates: {x,y}, su: {x,y}, sure?, guc? }]` (sure vars. 3 sn; guc vars. 8).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { ADIM, KAR_G, KAR_Y, YERCEKIMI, type Hazir, type Karakter } from '../atesSuFizik';
import { alanda } from './egikGuverte';

export const BUHAR_AD = 'buhar';
export const BUHAR_IVME = 34;

export interface Buhar { x: number; y: number; w: number; h: number; ates: { x: number; y: number }; su: { x: number; y: number }; sure?: number; guc?: number }
export interface BuharBolum { buhar?: Buhar[] }
/** sütun başına kalan buhar (adım) */
export interface BuharDurum { kalan: number[] }

export const buharlar = (h: Hazir) => (h.bolum as BuharBolum).buhar ?? [];
/** karakter ağzın karesinde duruyor mu */
const agizda = (k: Karakter, a: { x: number; y: number }) => {
  const ox = k.x + KAR_G / 2, ay = k.y + KAR_Y;
  return !k.olu && ox >= a.x && ox <= a.x + 1 && ay > a.y + 0.5 && ay <= a.y + 1.05;
};

eklentiKaydet<BuharDurum>({
  ad: BUHAR_AD,
  etkin: (h) => buharlar(h).length > 0,
  kur: (h) => ({ kalan: buharlar(h).map(() => 0) }),
  adim: (h, d, _giris, s) => {
    buharlar(h).forEach((b, i) => {
      if (agizda(d.ates, b.ates) && agizda(d.su, b.su)) s.kalan[i] = Math.round((b.sure ?? 3) * 60);
      else if (s.kalan[i] > 0) s.kalan[i]--;
      if (s.kalan[i] <= 0) return;
      for (const k of [d.ates, d.su]) if (!k.olu && alanda(k, b)) k.vy = Math.max(-(b.guc ?? 8), k.vy - (YERCEKIMI + BUHAR_IVME) * ADIM);
    });
  },
});
