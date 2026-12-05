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
  /** Hedef hamle: bulunabildiyse en kısa çözüm, yoksa sezgisel aramanın (ağırlıklı IDA*) ya da karıştırma yolunun kısası */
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

/** Bir satırın (ya da sütunun) doğrusal çatışma cezası: hedefi o çizgide olan taşlardan sırayı bozanlar ×2.
 *  En uzun artan alt dizi dışındaki her taş en az iki fazladan hamle ister (yoldan çekilip geri döner).
 *  Aramanın iç döngüsünde çağrıldığı için ayırma yapmaz (paylaşılan tampon). */
const LIS = new Int32Array(8);
function cizgiCatisma(hedefler: Int32Array, adet: number): number {
  let uz = 0;
  for (let i = 0; i < adet; i++) {
    const h = hedefler[i];
    let lo = 0, hi = uz;
    while (lo < hi) { const m = (lo + hi) >> 1; if (LIS[m] < h) lo = m + 1; else hi = m; }
    LIS[lo] = h;
    if (lo === uz) uz++;
  }
  return 2 * (adet - uz);
}
const CIZGI = new Int32Array(8);

/** Tahtanın Manhattan + doğrusal çatışma değeri (kabul edilebilir alt sınır) */
export function kaydirSezgi(n: number, t: number[]): number {
  let h = 0;
  t.forEach((v, i) => { if (v) { const g = v - 1; h += Math.abs(Math.floor(g / n) - Math.floor(i / n)) + Math.abs((g % n) - (i % n)); } });
  for (let r = 0; r < n; r++) h += satirLC(n, t, r);
  for (let c = 0; c < n; c++) h += sutunLC(n, t, c);
  return h;
}
function satirLC(n: number, t: number[], r: number) {
  let k = 0;
  for (let c = 0; c < n; c++) { const v = t[r * n + c]; if (v && ((v - 1) / n | 0) === r) CIZGI[k++] = (v - 1) % n; }
  return k > 1 ? cizgiCatisma(CIZGI, k) : 0;
}
function sutunLC(n: number, t: number[], c: number) {
  let k = 0;
  for (let r = 0; r < n; r++) { const v = t[r * n + c]; if (v && (v - 1) % n === c) CIZGI[k++] = (v - 1) / n | 0; }
  return k > 1 ? cizgiCatisma(CIZGI, k) : 0;
}

/**
 * IDA* (Manhattan + doğrusal çatışma): boşluğun gideceği hücre dizisi. `agirlik` > 1 hızlı ama en kısa olmayabilen
 * çözüm verir; düğüm bütçesi ya da `sinir` aşılırsa null. Rastgelelik yok: aynı tahtaya hep aynı yanıt.
 */
export function kaydirCoz(n: number, t0: number[], butce = 2_000_000, agirlik = 1, sinir = 400): number[] | null {
  const t = [...t0];
  const N = n * n;
  if (kaydirCozuldu(t)) return [];
  // Çözülebilirlik (karıştırma hep geçerli hamlelerle yapılır, yine de yanlış girdide boşuna aramasın)
  let ters = 0;
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (t[i] && t[j] && t[i] > t[j]) ters++;
  const bosSatirAlttan = n - Math.floor(t.indexOf(0) / n);
  if (n % 2 ? ters % 2 : (ters + bosSatirAlttan) % 2 === 0) return null;
  const md = (v: number, i: number) => { const g = v - 1; return Math.abs(Math.floor(g / n) - Math.floor(i / n)) + Math.abs((g % n) - (i % n)); };
  const satir = Array.from({ length: n }, (_, r) => satirLC(n, t, r));
  const sutun = Array.from({ length: n }, (_, c) => sutunLC(n, t, c));
  let man = 0;
  t.forEach((v, i) => { if (v) man += md(v, i); });
  let lc = satir.reduce((a, b) => a + b, 0) + sutun.reduce((a, b) => a + b, 0);
  const kom = Array.from({ length: N }, (_, i) => komsular(n, i));
  const yol: number[] = [];
  let dugum = 0;
  // Taş k'den e'ye kayar: Manhattan tek taşta değişir, çatışma yalnız etkilenen satır/sütunlarda yeniden sayılır
  const kaydir = (e: number, k: number) => {
    const v = t[k];
    man += md(v, e) - md(v, k);
    t[e] = v; t[k] = 0;
    const re = Math.floor(e / n), rk = Math.floor(k / n), ce = e % n, ck = k % n;
    if (re !== rk) {
      for (let j = 0; j < 2; j++) { const r = j ? rk : re; lc -= satir[r]; satir[r] = satirLC(n, t, r); lc += satir[r]; }
      lc -= sutun[ce]; sutun[ce] = sutunLC(n, t, ce); lc += sutun[ce];
    } else {
      for (let j = 0; j < 2; j++) { const c = j ? ck : ce; lc -= sutun[c]; sutun[c] = sutunLC(n, t, c); lc += sutun[c]; }
      lc -= satir[re]; satir[re] = satirLC(n, t, re); lc += satir[re];
    }
  };
  const ara = (e: number, g: number, esik: number, onceki: number): number => {
    const h = man + lc;
    const f = g + agirlik * h;
    if (f > esik) return f;
    if (h === 0) return -1;
    if (++dugum > butce) return Infinity;
    let min = Infinity;
    for (const k of kom[e]) {
      if (k === onceki) continue;
      kaydir(e, k); yol.push(k);
      const r = ara(k, g + 1, esik, e);
      if (r === -1) return -1;
      yol.pop(); kaydir(k, e);
      if (r === Infinity) return Infinity;
      if (r < min) min = r;
    }
    return min;
  };
  let esik = agirlik * (man + lc);
  const e0 = t.indexOf(0);
  while (esik <= sinir * Math.max(1, agirlik)) {
    const r = ara(e0, 0, esik, -1);
    if (r === -1) return yol;
    if (r === Infinity) return null;
    esik = r;
  }
  return null;
}

/** 3×3 için en kısa çözüm (eski ad; IDA* Manhattan + doğrusal çatışma) */
export const kaydirEnKisa = (n: number, t0: number[], sinir = 40) => kaydirCoz(n, t0, 2_000_000, 1, sinir);

/** İpucu için en kısa yol araması bütçesi (dokunuşta beklenmesin) */
const IPUCU_BUTCE: Record<number, number> = { 3: 2_000_000, 4: 300_000, 5: 150_000 };
/** Üretimde en kısa yol (yıldız hedefi) araması bütçesi */
const URET_BUTCE: Record<number, number> = { 3: 2_000_000, 4: 200_000, 5: 120_000 };

/** Çözüm yolunu `geri` yığını biçimine çevir (son eleman ilk adım) */
const yigin = (yol: number[]) => [...yol].reverse();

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
      // Yıldız hedefi gerçek en kısa çözüm; bütçede bulunamazsa ağırlıklı aramayla bulunan daha kısa yol.
      // Bulunan yol `geri` olur: ipucu onu izlerse hedef sayıda biter.
      let yol = kaydirCoz(n, t, URET_BUTCE[n]);
      if (!yol) {
        for (const w of [1.5, 2, 3]) { const y = kaydirCoz(n, t, URET_BUTCE[n] / 4, w); if (y && (!yol || y.length < yol.length)) yol = y; }
      }
      const g = yol && yol.length < geri.length ? yigin(yol) : geri;
      return { n, t, geri: g, en: g.length };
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
    // 1) Bulunabilirse en kısa çözümün ilk adımı (3×3'te her zaman; büyüklerde düğüm bütçesiyle)
    const y = kaydirCoz(d.n, d.t, IPUCU_BUTCE[d.n] ?? 150_000);
    if (y && y.length && y.length <= d.geri.length) return { t: 'tas', i: y[0] };
    // 2) Kayıtlı çözüm yolu (üretimdeki yol; oyuncunun her sapması yola eklenir, bu yüzden hep bitirir)
    if (d.geri.length) return { t: 'tas', i: d.geri[d.geri.length - 1] };
    // 3) Son çare: sezgiyi en çok düşüren tek hamle
    const e = d.t.indexOf(0);
    let iyi: { i: number; h: number } | null = null;
    for (const k of komsular(d.n, e)) {
      const t = [...d.t]; t[e] = t[k]; t[k] = 0;
      const h = kaydirSezgi(d.n, t);
      if (!iyi || h < iyi.h) iyi = { i: k, h };
    }
    return iyi ? { t: 'tas', i: iyi.i } : null;
  },
  hedefHamle: (d) => d.en,
  ozet: (d) => `${d.n}×${d.n} · ${d.n * d.n - 1} taş`,
};
