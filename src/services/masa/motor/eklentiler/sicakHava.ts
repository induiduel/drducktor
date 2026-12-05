/**
 * Sıcak hava akımı — Diyar V (Duman Patikası): yerden yükselen sıcak hava sütunu (ADR-0001 eklentisi).
 *   - Sütunun içindeki Kor (ateş hafiftir) yukarı taşınır: yerçekimini yener, hızı `guc` kare/sn'ye dek çıkar.
 *   - Damla'yı taşımaz (su ağırdır); sütunun içinden olduğu gibi geçer. Belirlenimci: yalnız konuma bağlı.
 * Bölümde: `sicakHava: [{ x, y, w, h, guc? }]` (kare alanı; guc vars. 7).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { ADIM, YERCEKIMI, type Hazir } from '../atesSuFizik';
import { alanda } from './egikGuverte';

export const SICAK_AD = 'sicakHava';
/** sütunda yerçekiminin üstüne eklenen yukarı ivme (kare/sn²) */
export const SICAK_IVME = 34;

export interface SicakHava { x: number; y: number; w: number; h: number; guc?: number }
export interface SicakBolum { sicakHava?: SicakHava[] }
/** Kor'un içinde bulunduğu sütun (-1 yok) */
export interface SicakDurum { icinde: number }

export const sicakSutunlar = (h: Hazir) => (h.bolum as SicakBolum).sicakHava ?? [];

eklentiKaydet<SicakDurum>({
  ad: SICAK_AD,
  etkin: (h) => sicakSutunlar(h).length > 0,
  kur: () => ({ icinde: -1 }),
  adim: (h, d, _giris, s) => {
    const k = d.ates;
    s.icinde = k.olu ? -1 : sicakSutunlar(h).findIndex((a) => alanda(k, a));
    if (s.icinde < 0) return;
    const guc = sicakSutunlar(h)[s.icinde].guc ?? 7;
    k.vy = Math.max(-guc, k.vy - (YERCEKIMI + SICAK_IVME) * ADIM);
  },
});
