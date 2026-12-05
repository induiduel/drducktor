/**
 * Soğutma bulmacası — Diyar V (Közbaba'nın Yuvası): Lav Ejderi'nin sönmekte olan kalbini Damla'nın suyuyla soğutmak (ADR-0001 eklentisi).
 *   - Kalbe değen her su topu bir "serinlik" ekler (top orada biter); Kor'un ateş topu kalbi yeniden kızdırır (bir serinlik götürür).
 *   - Serinlik `gerek`e varınca kalp kurtulur: `hedef` kalıcı etkin olur (kapı/geçit açılır). Ateş ile su birlikte iyileştirir:
 *     bölüm, Kor'un kolu ya da düğmeyle Damla'ya atış yolu açtığı biçimde kurulur.
 * Bölümde: `kalpler: [{ x, y, gerek, hedef }]` (x,y kalbin karesi; gerek vars. 3).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import type { Hazir } from '../atesSuFizik';

export const KALP_AD = 'sogutma';

export interface Kalp { x: number; y: number; gerek?: number; hedef: string }
export interface KalpBolum { kalpler?: Kalp[] }
/** kalp başına serinlik ve kurtuldu mu */
export interface KalpDurum { serin: number[]; kurtuldu: boolean[] }

export const kalpler = (h: Hazir) => (h.bolum as KalpBolum).kalpler ?? [];

eklentiKaydet<KalpDurum>({
  ad: KALP_AD,
  etkin: (h) => kalpler(h).length > 0,
  kur: (h) => ({ serin: kalpler(h).map(() => 0), kurtuldu: kalpler(h).map(() => false) }),
  adim: (h, d, _giris, s) => {
    kalpler(h).forEach((o, i) => {
      d.toplar = d.toplar.filter((t) => {
        if (t.x < o.x || t.x > o.x + 1 || t.y < o.y || t.y > o.y + 1) return true;
        if (!s.kurtuldu[i]) s.serin[i] = Math.max(0, s.serin[i] + (t.kim === 'su' ? 1 : -1));
        if (s.serin[i] >= (o.gerek ?? 3)) s.kurtuldu[i] = true;
        return false;
      });
    });
  },
  hedefler: (h, _d, s) => kalpler(h).filter((_, i) => s.kurtuldu[i]).map((o) => o.hedef),
});
