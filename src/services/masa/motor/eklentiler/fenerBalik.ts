/**
 * Fener balığı — Diyar IV (Işıklı Derinlik): karanlık derinlikte yol gösteren balıklar (ADR-0001 eklentisi).
 *   - Balık `min`–`max` sütunları arasında `periyot` saniyede bir gidip gelir; alnındaki fener çevresini aydınlatır (çizim: karanlığa ışık oyar).
 *   - Fosfor: bir karakter balığa değince balık ona `FOSFOR_KARE` adım boyunca ışık bulaştırır (yalnız görünüm; belirlenimci sayaç).
 * Bölümde (tema 'magara' ile karanlık): `fenerBaliklari: [{ x, y, min, max, periyot, faz? }]` (y satırı; x yalnız başlangıç bilgisi).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { ADIM, KAR_G, KAR_Y, type Hazir } from '../atesSuFizik';

export const FENER_AD = 'fenerBalik';
export const FENER_R = 3.2, FOSFOR_KARE = 600;

export interface FenerBalik { x: number; y: number; min: number; max: number; periyot: number; faz?: number }
export interface FenerBolum { fenerBaliklari?: FenerBalik[] }
export interface FenerDurum { x: number[]; /** karakter başına kalan fosfor (adım) */ fosfor: [number, number] }

export const fenerBaliklari = (h: Hazir) => (h.bolum as FenerBolum).fenerBaliklari ?? [];
/** t adımında balığın x'i (kare ortası): kosinüsle min ile max arasında */
export function balikX(b: FenerBalik, t: number): number {
  const a = ((t * ADIM) / b.periyot + (b.faz ?? 0)) * Math.PI * 2;
  return b.min + 0.5 + (b.max - b.min) * (0.5 - 0.5 * Math.cos(a));
}

eklentiKaydet<FenerDurum>({
  ad: FENER_AD,
  etkin: (h) => fenerBaliklari(h).length > 0,
  kur: (h, d) => ({ x: fenerBaliklari(h).map((b) => balikX(b, d.t)), fosfor: [0, 0] }),
  adim: (h, d, _giris, s) => {
    const l = fenerBaliklari(h);
    s.x = l.map((b) => balikX(b, d.t + 1));
    [d.ates, d.su].forEach((k, n) => {
      if (s.fosfor[n] > 0) s.fosfor[n]--;
      if (!k.olu && l.some((b, i) => Math.abs(s.x[i] - (k.x + KAR_G / 2)) < 0.7 && Math.abs(b.y + 0.5 - (k.y + KAR_Y / 2)) < 0.8)) s.fosfor[n] = FOSFOR_KARE;
    });
  },
});
