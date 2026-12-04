/** Kaydırmalı Sayılar (15 bulmacası). Karıştırma çözülmüş tahtadan geçerli hamlelerle yapılır, bu yüzden her zaman çözülebilir. */
import { type BulmacaMotor, type Baglam, sec, egri } from '../tipler';

export interface KaydirD {
  n: number;
  /** Satır satır taşlar; 0 = boşluk */
  t: number[];
  /**
   * Çözüme giden yol: boşluğun sırayla gideceği hücreler (son eleman ilk adım). Her hamlede güncellenir:
   * boşluk yığının tepesine giderse çıkarılır, başka yere giderse geldiği hücre eklenir.
   */
  geri: number[];
  /** Hedef hamle (3×3'te gerçek en kısa, büyüklerde karıştırma uzunluğu) */
  en: number;
}
export type KaydirH = { t: 'tas'; i: number };

const komsular = (n: number, e: number) => {
  const r = Math.floor(e / n), c = e % n, s: number[] = [];
  if (r > 0) s.push(e - n);
  if (r < n - 1) s.push(e + n);
  if (c > 0) s.push(e - 1);
  if (c < n - 1) s.push(e + 1);
  return s;
};

export const kaydirCozuldu = (t: number[]) => t.every((v, i) => (i === t.length - 1 ? v === 0 : v === i + 1));

/** 3×3 için IDA* (Manhattan): boşluğun gideceği hücre dizisi */
export function kaydirEnKisa(n: number, t0: number[], sinir = 40): number[] | null {
  const t = [...t0];
  const man = () => {
    let h = 0;
    t.forEach((v, i) => { if (v) { const h2 = v - 1; h += Math.abs(Math.floor(h2 / n) - Math.floor(i / n)) + Math.abs((h2 % n) - (i % n)); } });
    return h;
  };
  const yol: number[] = [];
  let dugum = 0;
  const ara = (e: number, g: number, esik: number, onceki: number): number => {
    const h = man();
    const f = g + h;
    if (f > esik) return f;
    if (h === 0) return -1;
    if (++dugum > 2_000_000) return Infinity;
    let min = Infinity;
    for (const k of komsular(n, e)) {
      if (k === onceki) continue;
      t[e] = t[k]; t[k] = 0; yol.push(k);
      const r = ara(k, g + 1, esik, e);
      if (r === -1) return -1;
      yol.pop(); t[k] = t[e]; t[e] = 0;
      if (r < min) min = r;
    }
    return min;
  };
  let esik = man();
  const e0 = t.indexOf(0);
  while (esik <= sinir) {
    const r = ara(e0, 0, esik, -1);
    if (r === -1) return yol;
    if (r === Infinity) return null;
    esik = r;
  }
  return null;
}

/** Boşluğu tek adım k'ye götürür (t ve geri yerinde değişir) */
function adim(t: number[], geri: number[], e: number, k: number) {
  t[e] = t[k]; t[k] = 0;
  if (geri.length && geri[geri.length - 1] === k) geri.pop(); else geri.push(e);
}

export const kaydirMotor: BulmacaMotor<KaydirD, KaydirH> = {
  id: 'kaydir',
  ad: 'Kaydırmalı Sayılar',
  kisa: 'Taşları boşluğa kaydırarak sayıları sıraya diz.',
  beceri: 'Uzamsal',
  kural: [
    'Boşluğun yanındaki taşa dokununca taş boşluğa kayar.',
    'Boşlukla aynı satır ya da sütundaki taşa dokunursan aradaki taşlar birlikte kayar.',
    'Sayıları soldan sağa, yukarıdan aşağı sıraya diz; boşluk en sonda kalsın.',
  ],
  uret(b: Baglam): KaydirD {
    const { kademe, oran, rng } = b;
    const n = kademe === 'ilkokul' ? 3 : kademe === 'ortaokul' ? 4 : 5;
    const m = kademe === 'ilkokul' ? egri(oran, 6, 24) : kademe === 'ortaokul' ? egri(oran, 14, 60) : egri(oran, 24, 110);
    for (let deneme = 0; deneme < 100; deneme++) {
      const t = [...Array(n * n).keys()].map((i) => (i === n * n - 1 ? 0 : i + 1));
      const geri: number[] = [];
      let e = n * n - 1, onceki = -1;
      for (let s = 0; s < m; s++) {
        const k = sec(rng, komsular(n, e).filter((x) => x !== onceki));
        adim(t, geri, e, k);
        onceki = e; e = k;
      }
      if (kaydirCozuldu(t) || geri.length === 0) continue;
      let en = geri.length;
      if (n === 3) { const y = kaydirEnKisa(n, t); if (y) en = y.length; }
      return { n, t, geri, en };
    }
    // Yedek (deneme sınırı aşılırsa): son taşı boşluğa kaydırmış tek hamlelik tahta
    const t = [...Array(n * n).keys()].map((i) => (i === n * n - 1 ? 0 : i + 1));
    t[n * n - 1] = t[n * n - 2]; t[n * n - 2] = 0;
    return { n, t, geri: [n * n - 1], en: 1 };
  },
  hamle(d, h) {
    if (!h || h.t !== 'tas' || !Number.isInteger(h.i) || h.i < 0 || h.i >= d.n * d.n) return null;
    const n = d.n, e0 = d.t.indexOf(0);
    if (h.i === e0) return null;
    const ayniSatir = Math.floor(h.i / n) === Math.floor(e0 / n), ayniSutun = h.i % n === e0 % n;
    if (!ayniSatir && !ayniSutun) return null;
    const ad = ayniSatir ? Math.sign(h.i - e0) : n * Math.sign(h.i - e0);
    const t = [...d.t], geri = [...d.geri];
    for (let e = e0; e !== h.i; e += ad) adim(t, geri, e, e + ad);
    return { ...d, t, geri };
  },
  bitti: (d) => kaydirCozuldu(d.t),
  ipucu(d) {
    if (kaydirCozuldu(d.t)) return null;
    if (d.n === 3) { const y = kaydirEnKisa(3, d.t); if (y && y.length) return { t: 'tas', i: y[0] }; }
    return d.geri.length ? { t: 'tas', i: d.geri[d.geri.length - 1] } : null;
  },
  hedefHamle: (d) => d.en,
  ozet: (d) => `${d.n}×${d.n} · ${d.n * d.n - 1} taş`,
};
