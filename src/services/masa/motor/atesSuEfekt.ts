/**
 * Ateş ve Su — efekt parçacık fiziği (saf; rastgelelik yalnız verilen `r`, girdi değiştirilmez).
 *
 * Her parçacığın türü kendi fiziğini taşır (EFEKT_FIZIK):
 *   yercekimi (+ aşağı, − yukarı = kaldırma kuvveti), hava sürtünmesi, rüzgâr salınımı (dal),
 *   zemin sekmesi (sek: çarpma katsayısı) ve ömür boyunca büyüme/solma.
 * Hazır yayıcılar: kıvılcım, buhar (ateş + su buluşması), duman, damlacık, sıçrama, patlama, iksir köpüğü,
 *   büyü halkası (arınma), yaprak, kar, yıldız (ödül), mürekkep, şimşek kıvılcımı.
 * Birim: kare (1 = bir hücre), y aşağı. Çizim istemcide (atesSuEfektCiz.ts).
 */

export type EfektTur = 'kivilcim' | 'buhar' | 'duman' | 'damlacik' | 'toz' | 'kopuk' | 'halka' | 'yaprak' | 'kar' | 'yildiz' | 'murekkep' | 'simsek' | 'kul';

export interface EfektFizik {
  /** kare/sn² (negatif: yükselir) */
  yercekimi: number;
  /** hız sönümü (1/sn) */
  surtunme: number;
  /** yatay salınım genliği (kare/sn) — yaprak, kar, buhar */
  dal: number;
  /** zemine çarpınca sekme katsayısı (0: yapışır/söner, undefined: zemini yok sayar) */
  sek?: number;
  /** ömür boyunca boyut çarpanı (başta 1 → sonda `buyu`) */
  buyu: number;
}

export const EFEKT_FIZIK: Record<EfektTur, EfektFizik> = {
  kivilcim: { yercekimi: -1.5, surtunme: 1.2, dal: 0.6, buyu: 0.2 },
  buhar: { yercekimi: -2.6, surtunme: 1.6, dal: 0.9, buyu: 2.6 },
  duman: { yercekimi: -1.2, surtunme: 1.0, dal: 0.5, buyu: 3.2 },
  damlacik: { yercekimi: 22, surtunme: 0.2, dal: 0, sek: 0.25, buyu: 0.6 },
  toz: { yercekimi: 4, surtunme: 3, dal: 0.2, sek: 0, buyu: 1.8 },
  kopuk: { yercekimi: -1.8, surtunme: 2.2, dal: 0.7, buyu: 1.4 },
  halka: { yercekimi: 0, surtunme: 0, dal: 0, buyu: 6 },
  yaprak: { yercekimi: 1.6, surtunme: 1.4, dal: 1.8, sek: 0, buyu: 1 },
  kar: { yercekimi: 1.2, surtunme: 1.6, dal: 1.0, sek: 0, buyu: 1 },
  yildiz: { yercekimi: 6, surtunme: 0.8, dal: 0, sek: 0.55, buyu: 0.3 },
  murekkep: { yercekimi: 14, surtunme: 0.6, dal: 0, sek: 0, buyu: 1.6 },
  simsek: { yercekimi: 0, surtunme: 6, dal: 0, buyu: 0.4 },
  kul: { yercekimi: 0.9, surtunme: 1.8, dal: 1.2, buyu: 0.8 },
};

export interface Efekt {
  tur: EfektTur;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** kalan ömür / toplam ömür (sn) */
  om: number;
  omMax: number;
  /** başlangıç yarıçapı (kare) */
  r: number;
  /** dönüş açısı ve hızı (yaprak, yıldız) */
  aci: number;
  donus: number;
  /** salınım evresi */
  faz: number;
  /** renk anahtarı (çizici çözer: '--a-kor' gibi jeton ya da #rrggbb) */
  renk: string;
}

export const EFEKT_SINIR = 400;

/** Zemin sorgusu: (x, y) katı mı. Verilmezse zemin yok. */
export type ZeminSor = (x: number, y: number) => boolean;

/** Bir adım: yeni dizi döner, ömrü bitenler düşer; en yeni EFEKT_SINIR kadarı tutulur. */
export function efektAdim(liste: readonly Efekt[], dt: number, zemin?: ZeminSor, ruzgar = 0): Efekt[] {
  const y = liste.map((e) => ({ ...e }));
  return efektAdimYerinde(y, dt, zemin, ruzgar);
}

/** efektAdim'in yerinde (ayırmasız) sürümü: diziyi ve nesneleri değiştirir, ölenleri sıkıştırarak atar. Kare döngüsü için. */
export function efektAdimYerinde(y: Efekt[], dt: number, zemin?: ZeminSor, ruzgar = 0): Efekt[] {
  let w = 0;
  for (let i = 0; i < y.length; i++) {
    const e = y[i];
    const om = e.om - dt;
    if (om <= 0) continue;
    const f = EFEKT_FIZIK[e.tur];
    e.om = om;
    const son = Math.exp(-f.surtunme * dt);
    e.vx = e.vx * son + ruzgar * dt;
    e.vy = e.vy * son + f.yercekimi * dt;
    e.faz += dt;
    const salin = f.dal ? Math.sin(e.faz * 4 + e.r * 50) * f.dal : 0;
    const nx = e.x + (e.vx + salin) * dt, ny = e.y + e.vy * dt;
    if (f.sek !== undefined && zemin && e.vy > 0 && zemin(nx, ny)) {
      if (f.sek === 0) { e.vx = 0; e.vy = 0; e.x = nx; e.om = Math.min(e.om, 0.35); } // yere konar, kısa sürede söner
      else { e.vy = -e.vy * f.sek; e.vx *= 0.7; e.x = nx; if (Math.abs(e.vy) < 0.6) e.vy = 0; }
    } else { e.x = nx; e.y = ny; }
    e.aci += e.donus * dt;
    y[w++] = e;
  }
  y.length = w;
  if (w > EFEKT_SINIR) y.splice(0, w - EFEKT_SINIR);
  return y;
}

/** Ömür ilerlemesi 0 (yeni) … 1 (bitiyor) */
export const ilerleme = (e: Efekt) => 1 - e.om / e.omMax;
/** Anlık yarıçap */
export const efektR = (e: Efekt) => e.r * (1 + (EFEKT_FIZIK[e.tur].buyu - 1) * ilerleme(e));
/** Anlık saydamlık: başta hızlı belirir, sonda solar */
export const efektSaydam = (e: Efekt) => { const p = ilerleme(e); return Math.min(1, p * 8) * (1 - p) ** (e.tur === 'halka' ? 1 : 0.7); };

/* ------------------------------------------------------------ yayıcılar ------------------------------------------------------------ */

interface YayAyar { adet: number; hiz: number; aci?: number; yayilim?: number; om: [number, number]; r: [number, number]; renkler: string[]; donus?: number }
const ara = (r: () => number, [a, b]: [number, number]) => a + r() * (b - a);

function yay(tur: EfektTur, x: number, y: number, a: YayAyar, r: () => number): Efekt[] {
  const out: Efekt[] = [];
  const merkez = a.aci ?? -Math.PI / 2, yayilim = a.yayilim ?? Math.PI * 2;
  for (let i = 0; i < a.adet; i++) {
    const aci = merkez + (r() - 0.5) * yayilim, hiz = a.hiz * (0.4 + r() * 0.8), om = ara(r, a.om);
    out.push({ tur, x: x + (r() - 0.5) * 0.15, y: y + (r() - 0.5) * 0.15, vx: Math.cos(aci) * hiz, vy: Math.sin(aci) * hiz, om, omMax: om, r: ara(r, a.r), aci: r() * Math.PI * 2, donus: ((r() - 0.5) * (a.donus ?? 0)), faz: r() * 6, renk: a.renkler[Math.floor(r() * a.renkler.length)] });
  }
  return out;
}

export const YAYICI = {
  kivilcim: (x: number, y: number, r: () => number, adet = 6) => yay('kivilcim', x, y, { adet, hiz: 2, yayilim: 1.6, om: [0.4, 0.9], r: [0.03, 0.07], renkler: ['--a-isik', '--a-lav', '--a-kor'] }, r),
  /** Ateş ile su buluşunca: beyaz buhar bulutu + birkaç damlacık */
  buhar: (x: number, y: number, r: () => number, adet = 14) => [
    ...yay('buhar', x, y, { adet, hiz: 1.6, yayilim: 2, om: [0.8, 1.6], r: [0.08, 0.16], renkler: ['--a-kar', '--a-metal'] }, r),
    ...yay('damlacik', x, y, { adet: Math.ceil(adet / 4), hiz: 3.5, yayilim: 2.4, om: [0.4, 0.7], r: [0.03, 0.05], renkler: ['--a-su'] }, r),
  ],
  duman: (x: number, y: number, r: () => number, adet = 5, renk = '--a-metal-2') => yay('duman', x, y, { adet, hiz: 0.8, yayilim: 1, om: [1.2, 2.2], r: [0.1, 0.18], renkler: [renk] }, r),
  sicrama: (x: number, y: number, r: () => number, renk = '--a-su', adet = 14) => yay('damlacik', x, y, { adet, hiz: 4.5, yayilim: 1.8, om: [0.5, 0.9], r: [0.035, 0.06], renkler: [renk] }, r),
  toz: (x: number, y: number, r: () => number, adet = 8) => yay('toz', x, y, { adet, hiz: 1.6, aci: -Math.PI / 2, yayilim: 2.8, om: [0.35, 0.6], r: [0.05, 0.09], renkler: ['--a-kaya-2', '--a-kaya'] }, r),
  /** Canavar yenilince ya da sandık patlayınca */
  patlama: (x: number, y: number, r: () => number, renkler = ['--a-isik', '--a-lav', '--a-kar']) => [
    ...yay('halka', x, y, { adet: 1, hiz: 0, om: [0.45, 0.45], r: [0.15, 0.15], renkler: [renkler[0]] }, r),
    ...yay('yildiz', x, y, { adet: 10, hiz: 6, om: [0.6, 1], r: [0.05, 0.09], renkler, donus: 10 }, r),
    ...yay('duman', x, y, { adet: 6, hiz: 1.4, om: [0.6, 1.1], r: [0.12, 0.2], renkler: ['--a-metal'] }, r),
  ],
  /** Kazanın / iksir şişesinin ağzından fokurdayan kabarcıklar */
  kopuk: (x: number, y: number, r: () => number, renk = '--a-zehir', adet = 3) => yay('kopuk', x, y, { adet, hiz: 0.9, yayilim: 1.2, om: [0.7, 1.4], r: [0.04, 0.09], renkler: [renk] }, r),
  /** Arınma İksiri: genişleyen halka + yükselen ışıltılar */
  arinma: (x: number, y: number, r: () => number) => [
    ...yay('halka', x, y, { adet: 2, hiz: 0, om: [0.7, 1], r: [0.2, 0.3], renkler: ['--a-yaprak'] }, r),
    ...yay('kopuk', x, y, { adet: 16, hiz: 2.2, om: [0.8, 1.4], r: [0.04, 0.07], renkler: ['--a-kar', '--a-yaprak', '--a-isik'] }, r),
  ],
  yaprak: (x: number, y: number, r: () => number, adet = 3) => yay('yaprak', x, y, { adet, hiz: 1, om: [2.5, 4], r: [0.08, 0.12], renkler: ['--a-yaprak', '--a-yaprak-2', '--a-cicek'], donus: 4 }, r),
  kar: (x: number, y: number, r: () => number, adet = 3) => yay('kar', x, y, { adet, hiz: 0.4, aci: Math.PI / 2, yayilim: 1, om: [3, 5], r: [0.03, 0.06], renkler: ['--a-kar'] }, r),
  yildiz: (x: number, y: number, r: () => number, adet = 8) => yay('yildiz', x, y, { adet, hiz: 5, yayilim: 2.2, om: [0.8, 1.3], r: [0.05, 0.09], renkler: ['--a-isik', '--a-kar'], donus: 8 }, r),
  murekkep: (x: number, y: number, r: () => number, adet = 10) => yay('murekkep', x, y, { adet, hiz: 4, yayilim: 2.4, om: [0.6, 1], r: [0.05, 0.1], renkler: ['--a-magara'] }, r),
  simsek: (x: number, y: number, r: () => number, adet = 4) => yay('simsek', x, y, { adet, hiz: 6, om: [0.12, 0.25], r: [0.2, 0.4], renkler: ['--a-isik'] }, r),
  kul: (x: number, y: number, r: () => number, adet = 3) => yay('kul', x, y, { adet, hiz: 0.6, om: [1.5, 3], r: [0.025, 0.05], renkler: ['--a-metal-2', '--a-lav'] }, r),
};
