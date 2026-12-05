/**
 * Dönen salon — Diyar IV (İnci Sarayı): sarayın salonları kendi kendine döner, kapılar sırayla açılıp kapanır (ADR-0001 eklentisi).
 *   - Her salon bir `hedef`i periyodun ilk yarısında etkin yapar (düğme gibi): o hedefe bağlı geçitler açılır, `ters` geçitler kapanır,
 *     platformlar kayar. Böylece iki kapı dönüşümlü açılır; zamanlama bulmacası.
 *   - Yalnız `d.t`'ye bağlı (belirlenimci).
 * Bölümde: `salonlar: [{ hedef, periyot, faz? }]` (periyot sn; faz 0–1).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { ADIM, type Hazir } from '../atesSuFizik';

export const SALON_AD = 'donenSalon';

export interface Salon { hedef: string; periyot: number; faz?: number }
export interface SalonBolum { salonlar?: Salon[] }
/** salon başına şu an etkin mi */
export interface SalonDurum { acik: boolean[] }

export const salonlar = (h: Hazir) => (h.bolum as SalonBolum).salonlar ?? [];
/** t adımında salon etkin mi (periyodun ilk yarısı) */
export const salonAcik = (s: Salon, t: number) => (((t * ADIM) / s.periyot + (s.faz ?? 0)) % 1 + 1) % 1 < 0.5;

eklentiKaydet<SalonDurum>({
  ad: SALON_AD,
  etkin: (h) => salonlar(h).length > 0,
  kur: (h, d) => ({ acik: salonlar(h).map((s) => salonAcik(s, d.t)) }),
  adim: (h, d, _giris, s) => { s.acik = salonlar(h).map((x) => salonAcik(x, d.t + 1)); },
  hedefler: (h, _d, s) => salonlar(h).filter((_, i) => s.acik[i]).map((x) => x.hedef),
});
