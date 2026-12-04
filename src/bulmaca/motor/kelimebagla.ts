/** Kelime Bağla: çarktaki harfleri birleştirerek küçük çapraz bulmacadaki kelimeleri yaz. */
import { type BulmacaMotor, type Baglam, type Rng, egri, karis, sec } from '../tipler';
import { genelKelimeler } from './kelimeler';

export interface BagKelime { k: string; r: number; c: number; /** y: yatay, d: dikey */ yon: 'y' | 'd'; acik: boolean }
export interface KelimeBaglaD {
  /** çarktaki harfler (sırası karıştırılabilir) */
  harfler: string[];
  en: number;
  boy: number;
  kelimeler: BagKelime[];
  /** ızgaraya girmeyen geçerli kelimeler */
  bonus: string[];
  bulunanBonus: string[];
  /** karıştırma sayacı (sıra için tohum) */
  kar: number;
}
export type KelimeBaglaH = { t: 'yaz'; kelime: string } | { t: 'karistir' };

const sayim = (k: string) => { const m = new Map<string, number>(); for (const h of k) m.set(h, (m.get(h) ?? 0) + 1); return m; };
const icinde = (k: string, m: Map<string, number>) => { const s = sayim(k); for (const [h, n] of s) if ((m.get(h) ?? 0) < n) return false; return true; };

/** Ana kelime → yazılabilen kelimeler (önbellek; sözlük sabit olduğu için saf) */
const altOnbellek = new Map<string, string[]>();
function altKelimeler(ana: string): string[] {
  let r = altOnbellek.get(ana);
  if (!r) { const m = sayim(ana); r = genelKelimeler().filter((k) => k.length <= ana.length && icinde(k, m)); altOnbellek.set(ana, r); }
  return r;
}

type Hucre = { h: string; y: boolean; d: boolean };
const anahtar = (r: number, c: number) => `${r},${c}`;

/** Açgözlü çapraz yerleştirme; kesişimde harf eşleşir, paralel bitişik kelime yok */
function kur(rng: Rng, kelimeler: string[], hedef: number, sinir: number): BagKelime[] {
  const g = new Map<string, Hucre>();
  const konan: BagKelime[] = [];
  const koy = (k: string, r: number, c: number, yon: 'y' | 'd') => {
    for (let i = 0; i < k.length; i++) {
      const rr = yon === 'd' ? r + i : r, cc = yon === 'y' ? c + i : c;
      const h = g.get(anahtar(rr, cc)) ?? { h: k[i], y: false, d: false };
      h[yon] = true; g.set(anahtar(rr, cc), h);
    }
    konan.push({ k, r, c, yon, acik: false });
  };
  const sinirlar = () => {
    let r0 = Infinity, r1 = -Infinity, c0 = Infinity, c1 = -Infinity;
    for (const s of g.keys()) { const [r, c] = s.split(',').map(Number); r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
    return { r0, r1, c0, c1 };
  };
  const uygun = (k: string, r: number, c: number, yon: 'y' | 'd'): number => {
    const dr = yon === 'd' ? 1 : 0, dc = yon === 'y' ? 1 : 0;
    if (g.has(anahtar(r - dr, c - dc)) || g.has(anahtar(r + dr * k.length, c + dc * k.length))) return -1;
    let kesisim = 0;
    for (let i = 0; i < k.length; i++) {
      const rr = r + dr * i, cc = c + dc * i;
      const h = g.get(anahtar(rr, cc));
      if (h) { if (h.h !== k[i] || h[yon]) return -1; kesisim++; continue; }
      // dik komşular boş olmalı
      if (g.has(anahtar(rr + dc, cc + dr)) || g.has(anahtar(rr - dc, cc - dr))) return -1;
    }
    if (!kesisim || kesisim === k.length) return -1;
    const s = sinirlar();
    const r1 = r + dr * (k.length - 1), c1 = c + dc * (k.length - 1);
    if (Math.max(s.r1, r1) - Math.min(s.r0, r) + 1 > sinir || Math.max(s.c1, c1) - Math.min(s.c0, c) + 1 > sinir) return -1;
    return kesisim;
  };
  const [ilk, ...kalan] = kelimeler;
  koy(ilk, 0, 0, rng() < 0.5 ? 'y' : 'd');
  for (const k of kalan) {
    if (konan.length >= hedef) break;
    const adaylar: [number, number, 'y' | 'd', number][] = [];
    for (const w of konan) for (let i = 0; i < w.k.length; i++) for (let j = 0; j < k.length; j++) {
      if (w.k[i] !== k[j]) continue;
      const yon = w.yon === 'y' ? 'd' : 'y';
      const r = w.yon === 'y' ? w.r - j : w.r + i, c = w.yon === 'y' ? w.c + i : w.c - j;
      const p = uygun(k, r, c, yon);
      if (p > 0) adaylar.push([r, c, yon, p]);
    }
    if (!adaylar.length) continue;
    const enIyi = Math.max(...adaylar.map((a) => a[3]));
    const [r, c, yon] = sec(rng, adaylar.filter((a) => a[3] === enIyi));
    koy(k, r, c, yon);
  }
  return konan;
}

function uret(b: Baglam): KelimeBaglaD {
  const { rng, kademe, oran } = b;
  const [l0, l1] = kademe === 'ilkokul' ? [4, 5] : kademe === 'ortaokul' ? [5, 6] : [6, 7];
  const L = egri(oran, l0, l1);
  const hedef = kademe === 'ilkokul' ? egri(oran, 3, 4) : kademe === 'ortaokul' ? egri(oran, 4, 6) : egri(oran, 6, 8);
  const sinir = kademe === 'ilkokul' ? 7 : kademe === 'ortaokul' ? 8 : 10;
  const enAz = Math.min(hedef, 3);
  const adaylar = karis(rng, genelKelimeler().filter((k) => k.length === L));
  let enIyi: { ana: string; konan: BagKelime[]; tum: string[] } | null = null;
  for (const ana of adaylar) {
    const tum = altKelimeler(ana);
    if (tum.length < enAz) continue;
    // ana kelime her zaman bulmacada; geri kalanlar uzundan kısaya, karışık
    const sirali = [ana, ...karis(rng, tum.filter((k) => k !== ana)).sort((a, c) => c.length - a.length)];
    for (let d = 0; d < 6; d++) {
      const konan = kur(rng, d ? [ana, ...karis(rng, sirali.slice(1))] : sirali, hedef, sinir);
      if (!enIyi || konan.length > enIyi.konan.length) enIyi = { ana, konan, tum };
      if (konan.length >= hedef) break;
    }
    if (enIyi && enIyi.konan.length >= hedef) break;
  }
  if (!enIyi) throw new Error('kelimebagla: üretilemedi');
  const { ana, konan, tum } = enIyi;
  const r0 = Math.min(...konan.map((w) => w.r)), c0 = Math.min(...konan.map((w) => w.c));
  const kelimeler = konan.map((w) => ({ ...w, r: w.r - r0, c: w.c - c0 }));
  const boy = Math.max(...kelimeler.map((w) => w.r + (w.yon === 'd' ? w.k.length : 1)));
  const en = Math.max(...kelimeler.map((w) => w.c + (w.yon === 'y' ? w.k.length : 1)));
  const izg = new Set(kelimeler.map((w) => w.k));
  let harfler = karis(rng, [...ana]);
  if (harfler.join('') === ana) harfler = [...harfler.slice(1), harfler[0]];
  return { harfler, en, boy, kelimeler, bonus: tum.filter((k) => !izg.has(k)), bulunanBonus: [], kar: 0 };
}

/** Karıştırma için durumdan türeyen basit, saf rng */
const durumRng = (d: KelimeBaglaD): Rng => { let a = (d.kar + 1) * 2654435761 + d.harfler.join('').length * 97; return () => { a = (Math.imul(a ^ (a >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; return a / 4294967296; }; };

function hamle(d: KelimeBaglaD, h: KelimeBaglaH): KelimeBaglaD | null {
  if (!h) return null;
  if (h.t === 'karistir') {
    const rng = durumRng(d);
    let harfler = karis(rng, d.harfler);
    if (harfler.join('') === d.harfler.join('')) harfler = [...harfler.slice(1), harfler[0]];
    return { ...d, harfler, kar: d.kar + 1 };
  }
  if (h.t !== 'yaz' || typeof h.kelime !== 'string') return null;
  const k = h.kelime.toLocaleUpperCase('tr-TR');
  const i = d.kelimeler.findIndex((w) => w.k === k && !w.acik);
  if (i >= 0) return { ...d, kelimeler: d.kelimeler.map((w, j) => (j === i ? { ...w, acik: true } : w)) };
  if (d.bonus.includes(k) && !d.bulunanBonus.includes(k)) return { ...d, bulunanBonus: [...d.bulunanBonus, k] };
  return null;
}

export const kelimebaglaMotor: BulmacaMotor<KelimeBaglaD, KelimeBaglaH> = {
  id: 'kelimebagla',
  ad: 'Kelime Bağla',
  kisa: 'Çarktaki harfleri birleştir, çapraz bulmacayı doldur.',
  beceri: 'Kelime',
  kural: [
    'Çarktaki harfleri parmağını kaldırmadan sırayla birleştir.',
    'Yazdığın kelime bulmacada varsa kutulara yerleşir.',
    'Bulmacada olmayan gerçek kelimeler bonus sayılır.',
  ],
  uret,
  hamle,
  bitti: (d) => d.kelimeler.every((w) => w.acik),
  ipucu: (d) => { const w = d.kelimeler.find((x) => !x.acik); return w ? { t: 'yaz', kelime: w.k } : null; },
  /** Aynı ipucuna her basış bir harf daha açar */
  ipucuDerin: 6,
  ozet: (d) => `${d.harfler.length} harf · ${d.kelimeler.length} kelime`,
};
