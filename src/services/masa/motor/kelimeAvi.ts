/**
 * Kelime Bulmaca — saf kural motoru (2–6 oyuncu, botlarla da).
 *  - 4×4 (ya da 5×5) harf ızgarası; harfler Türkçedeki sıklıklarına göre ağırlıklı seçilir.
 *  - Herkes aynı anda, süre bitene dek kelime bulur: komşu kareler (çapraz dahil) art arda, bir kare bir kelimede bir kez,
 *    en az 3 harf. Kelime sözlükte olmalı (sozluktedir). Bulduğun kelimeleri yalnız sen görürsün; ötekiler sayısını görür.
 *  - Tur sonunda kelimeler açılır. Puan uzunluğa göre: 3–4 harf 1 · 5 harf 2 · 6 harf 3 · 7 harf 5 · 8+ harf 11.
 *    Klasik kural (`avTekil`, varsayılan açık): birden çok oyuncunun bulduğu kelime kimseye puan getirmez.
 *  - `avTur` tur oynanır (her tur yeni ızgara); toplamda en çok puan kazanır.
 * Botlar ızgarada sözlüğe karşı derinlemesine arama yapar (önek budamalı; kelimeSozluk.onekVar) ve yalnız yalın (çekimsiz)
 * kelimeleri söyler; zorluk bulacakları kelime sayısını ve hızlarını belirler. Durum düz JSON; `uygula` girdiyi değiştirmez.
 */
import type { ElSonuc, Motor, Olay, Rng } from '../tipler';
import { kokSozlukte, onekVar, sozluktedir } from './kelimeSozluk';

export type AvHamle = { t: 'kelime'; kelime: string } | { t: 'sureBitti' };

export interface AvKelime { w: string; puan: number; ortak: boolean }
export interface AvGorunum {
  tur: 'kelimeavi';
  asama: 'oyun' | 'acik' | 'bitti';
  sira: string | null;
  boyut: number;
  izgara: string[];
  tur_: number;
  turSayisi: number;
  bitis: number;
  sure: number;
  tekil: boolean;
  /** Benim bulduklarım (açılışta puanlarıyla) */
  benim: AvKelime[];
  /** Herkesin bu turda bulduğu kelime sayısı */
  sayi: Record<string, number>;
  /** Açılışta herkesin kelimeleri ve tur kazancı */
  acilis: Record<string, AvKelime[]> | null;
  turKazanc: Record<string, number> | null;
  /** Açılışta kimsenin bulamadığı en uzun kelimeler */
  kacan: string[] | null;
  puan: Record<string, number>;
  oyuncular: string[];
}

export interface AvDurum {
  tur: 'kelimeavi';
  elNo: number;
  oyuncular: string[];
  botlar: string[];
  boyut: number;
  sure: number;
  turSayisi: number;
  tekil: boolean;
  botGuc: 'kolay' | 'orta' | 'zor';
  no: number;
  asama: 'oyun' | 'acik' | 'bitti';
  izgara: string[];
  /** Izgaradaki yalın sözlük kelimeleri (bot kaynağı, açılışta "kaçanlar") */
  kokler: string[];
  basZ: number;
  bitis: number;
  bulunan: Record<string, string[]>;
  botPlan: Record<string, { w: string; z: number }[]>;
  turKazanc: Record<string, number>;
  puan: Record<string, number>;
  sonuc: ElSonuc | null;
}

const ACIK_SURE = 12_000;
const kopya = (d: AvDurum): AvDurum => JSON.parse(JSON.stringify(d));
export const avNormal = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/\s+/g, '').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');
export const avPuan = (w: string) => { const n = [...w].length; return n <= 4 ? 1 : n === 5 ? 2 : n === 6 ? 3 : n === 7 ? 5 : 11; };

/** Türkçe harf sıklıkları (yüzde, yaklaşık) */
const SIKLIK: [string, number][] = [
  ['a', 11.9], ['e', 8.9], ['i', 8.6], ['n', 7.5], ['r', 6.7], ['l', 5.9], ['ı', 5.1], ['k', 4.7], ['d', 4.6], ['m', 3.8],
  ['y', 3.3], ['u', 3.2], ['t', 3.0], ['s', 3.0], ['b', 2.8], ['o', 2.5], ['ü', 1.9], ['ş', 1.8], ['z', 1.5], ['g', 1.3],
  ['ç', 1.2], ['h', 1.2], ['ğ', 0.9], ['v', 1.0], ['c', 1.0], ['ö', 0.8], ['p', 0.8], ['f', 0.5],
];
const SESLI = new Set([...'aeıioöuü']);
const TOPLAM = SIKLIK.reduce((t, [, w]) => t + w, 0);

function harfSec(rng: Rng): string {
  let r = rng() * TOPLAM;
  for (const [h, w] of SIKLIK) { r -= w; if (r <= 0) return h; }
  return 'a';
}

/** Ağırlıklı rastgele ızgara: sesli oranı %30–%50, ğ en çok bir, aynı harf en çok üç */
export function izgaraUret(boyut: number, rng: Rng): string[] {
  const n = boyut * boyut;
  for (let deneme = 0; deneme < 200; deneme++) {
    const g = Array.from({ length: n }, () => harfSec(rng));
    const sesli = g.filter((h) => SESLI.has(h)).length;
    if (sesli < Math.ceil(n * 0.3) || sesli > Math.floor(n * 0.5)) continue;
    const say: Record<string, number> = {};
    for (const h of g) say[h] = (say[h] || 0) + 1;
    if ((say['ğ'] || 0) > 1 || Object.values(say).some((c) => c > 3)) continue;
    return g;
  }
  return Array.from({ length: n }, (_, i) => 'arkelimesnito'[i % 13]);
}

const komsular = (boyut: number, i: number): number[] => {
  const r = Math.floor(i / boyut), c = i % boyut, l: number[] = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const y = r + dr, x = c + dc;
    if (y >= 0 && y < boyut && x >= 0 && x < boyut) l.push(y * boyut + x);
  }
  return l;
};

/** Kelime ızgarada komşu karelerle, kare tekrarlamadan çizilebiliyor mu; çizilebiliyorsa kare yolu */
export function izBul(izgara: string[], boyut: number, kelime: string): number[] | null {
  const w = [...kelime];
  const yol: number[] = [];
  const kullan = new Set<number>();
  const ara = (i: number, k: number): boolean => {
    if (izgara[i] !== w[k] || kullan.has(i)) return false;
    kullan.add(i); yol.push(i);
    if (k === w.length - 1) return true;
    for (const j of komsular(boyut, i)) if (ara(j, k + 1)) return true;
    kullan.delete(i); yol.pop();
    return false;
  };
  for (let i = 0; i < izgara.length; i++) if (ara(i, 0)) return yol;
  return null;
}

/** Kısaltma gibi duran sözlük girdilerini (rna, nnb, ıyy) eler: sesli harf olmalı, iki ünsüzle başlamamalı, aynı harf art arda üç kez olmamalı */
const dogalMi = (w: string) => /[aeıioöuü]/.test(w) && (SESLI.has(w[0]) || SESLI.has(w[1])) && !/(.)\1\1/.test(w) && !/(.)\1$/.test(w);

/** Izgaradaki yalın sözlük kelimeleri (uzundan kısaya); önek budamalı derinlemesine arama */
export function izgaraCoz(izgara: string[], boyut: number, enUzun = boyut === 4 ? 9 : 10): string[] {
  const bulunan = new Set<string>();
  const onek = new Map<string, boolean>();
  const onekMi = (p: string) => { let v = onek.get(p); if (v === undefined) { v = onekVar(p); onek.set(p, v); } return v; };
  const kullan = new Array(izgara.length).fill(false);
  const ara = (i: number, p: string) => {
    const w = p + izgara[i];
    if (!onekMi(w)) return;
    if (w.length >= 3 && !bulunan.has(w) && dogalMi(w) && kokSozlukte(w)) bulunan.add(w);
    if (w.length >= enUzun) return;
    kullan[i] = true;
    for (const j of komsular(boyut, i)) if (!kullan[j]) ara(j, w);
    kullan[i] = false;
  };
  for (let i = 0; i < izgara.length; i++) ara(i, '');
  return [...bulunan].sort((a, b) => b.length - a.length || a.localeCompare(b, 'tr'));
}

function botPlanla(d: AvDurum, rng: Rng) {
  d.botPlan = {};
  const oran = d.botGuc === 'zor' ? 0.4 : d.botGuc === 'kolay' ? 0.12 : 0.25;
  const tavan = d.botGuc === 'zor' ? 30 : d.botGuc === 'kolay' ? 8 : 16;
  for (const b of d.botlar) {
    // Kolay bot kısa kelimeleri, zor bot uzunları daha çok bulur
    const havuz = d.kokler.map((w) => ({ w, r: rng() + (d.botGuc === 'kolay' ? w.length * 0.08 : d.botGuc === 'zor' ? -w.length * 0.05 : 0) }))
      .sort((a, b2) => a.r - b2.r).map((x) => x.w);
    const adet = Math.min(tavan, Math.max(d.kokler.length ? 2 : 0, Math.round(d.kokler.length * oran)), havuz.length);
    d.botPlan[b] = havuz.slice(0, adet).map((w) => ({ w, z: d.basZ + Math.round(d.sure * (0.08 + rng() * 0.87)) })).sort((a, b2) => a.z - b2.z);
  }
}

function turAc(d: AvDurum, simdi: number, rng: Rng) {
  // Birkaç ızgara dene, en çok kelimelisini al (sözlük yüklüyse)
  let en: { g: string[]; k: string[] } | null = null;
  for (let i = 0; i < 4; i++) {
    const g = izgaraUret(d.boyut, rng);
    const k = izgaraCoz(g, d.boyut);
    if (!en || k.length > en.k.length) en = { g, k };
    if (k.length >= (d.boyut === 4 ? 40 : 80)) break;
  }
  d.izgara = en!.g; d.kokler = en!.k.slice(0, 400);
  d.asama = 'oyun'; d.basZ = simdi; d.bitis = simdi + d.sure;
  d.bulunan = Object.fromEntries(d.oyuncular.map((o) => [o, [] as string[]]));
  d.turKazanc = {};
  botPlanla(d, rng);
}

/** Tur puanları: kelime → kaç kişi buldu; tekil kuralında ortak kelime 0 */
export function turPuanla(bulunan: Record<string, string[]>, tekil: boolean): { kazanc: Record<string, number>; liste: Record<string, AvKelime[]> } {
  const kac: Record<string, number> = {};
  for (const l of Object.values(bulunan)) for (const w of l) kac[w] = (kac[w] || 0) + 1;
  const kazanc: Record<string, number> = {}, liste: Record<string, AvKelime[]> = {};
  for (const [o, l] of Object.entries(bulunan)) {
    liste[o] = l.map((w) => { const ortak = kac[w] > 1; return { w, ortak, puan: tekil && ortak ? 0 : avPuan(w) }; });
    kazanc[o] = liste[o].reduce((t, k) => t + k.puan, 0);
  }
  return { kazanc, liste };
}

function ac(d: AvDurum, simdi: number): Olay[] {
  const { kazanc } = turPuanla(d.bulunan, d.tekil);
  d.turKazanc = kazanc;
  for (const [o, k] of Object.entries(kazanc)) d.puan[o] = (d.puan[o] || 0) + k;
  d.asama = 'acik'; d.bitis = simdi + ACIK_SURE;
  return [{ t: 'acildi' }];
}

function ilerle(d: AvDurum, simdi: number, rng: Rng): Olay[] {
  d.no++;
  if (d.no >= d.turSayisi) {
    d.asama = 'bitti';
    const enCok = Math.max(...d.oyuncular.map((o) => d.puan[o] || 0));
    const kazananlar = enCok > 0 ? d.oyuncular.filter((o) => (d.puan[o] || 0) === enCok) : [];
    d.sonuc = {
      neden: kazananlar.length ? 'bitti' : 'berabere', kazananlar,
      satirlar: d.oyuncular.map((o) => ({ id: o, puan: d.puan[o] || 0, kalan: 0, kazandi: kazananlar.includes(o), cezalar: [], aciklama: `${d.puan[o] || 0} puan` })),
    };
    return [{ t: 'elBitti' }];
  }
  turAc(d, simdi, rng);
  return [{ t: 'yeniTur', no: d.no + 1 }];
}

export const kelimeAviMotor: Motor = {
  tur: 'kelimeavi',
  min: 2,
  max: 6,

  elBaslat({ oyuncular, elNo, rng, ayar }) {
    const ids = oyuncular.map((o) => o.id);
    if (ids.length < 2) throw new Error('Kelime Bulmaca en az 2 oyuncuyla oynanır.');
    const d: AvDurum = {
      tur: 'kelimeavi', elNo, oyuncular: ids, botlar: oyuncular.filter((o) => o.bot).map((o) => o.id),
      boyut: Number(ayar?.avBoyut) === 5 ? 5 : 4,
      sure: ([60, 90, 120].includes(Number(ayar?.avSure)) ? Number(ayar!.avSure) : 90) * 1000,
      turSayisi: [1, 2, 3].includes(Number(ayar?.avTur)) ? Number(ayar!.avTur) : 2,
      tekil: ayar?.avTekil !== false,
      botGuc: (['kolay', 'orta', 'zor'] as const).find((z) => z === ayar?.botZorluk) || 'orta',
      no: 0, asama: 'oyun', izgara: [], kokler: [], basZ: 0, bitis: 0, bulunan: {}, botPlan: {}, turKazanc: {},
      puan: Object.fromEntries(ids.map((o) => [o, 0])), sonuc: null,
    };
    turAc(d, Date.now(), rng);
    return d;
  },

  uygula(durum, oyuncu, hamle, rng) {
    const d0 = durum as AvDurum;
    const h = hamle as Partial<AvHamle> & { z?: number; kelime?: unknown };
    if (!h || typeof h !== 'object' || typeof h.t !== 'string') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'Oyun bitti.' };
    const simdi = typeof h.z === 'number' ? h.z : Date.now();
    if (h.t === 'sureBitti') {
      if (simdi < d0.bitis - 250) return { hata: 'Süre bitmedi.' };
      const d = kopya(d0);
      return { durum: d, olaylar: d.asama === 'oyun' ? ac(d, simdi) : ilerle(d, simdi, rng) };
    }
    if (h.t !== 'kelime') return { hata: 'Bilinmeyen hamle.' };
    if (d0.asama !== 'oyun') return { hata: 'Tur bitti; sonrakini bekle.' };
    if (!d0.oyuncular.includes(oyuncu)) return { hata: 'İzleyiciler kelime yazamaz.' };
    if (simdi > d0.bitis + 500) return { hata: 'Süre doldu.' };
    const w0 = avNormal(String(h.kelime ?? '')).slice(0, 25);
    // Izgarada ı yoksa yazılan ı, i sayılır (klavyede I → ı dönüşümü)
    const w = d0.izgara.includes('ı') ? w0 : w0.replace(/ı/g, 'i');
    if (!/^[a-zçğıöşü]+$/.test(w)) return { hata: 'Yalnız harflerden oluşan bir kelime yaz.' };
    if ([...w].length < 3) return { hata: 'Kelime en az 3 harf olmalı.' };
    if (d0.bulunan[oyuncu]?.includes(w)) return { hata: `“${w}” zaten listende.` };
    if (!izBul(d0.izgara, d0.boyut, w)) return { hata: `“${w}” ızgarada komşu karelerle yazılamıyor.` };
    if (!sozluktedir(w)) return { hata: `“${w}” sözlükte yok.` };
    const d = kopya(d0);
    (d.bulunan[oyuncu] ||= []).push(w);
    return { durum: d, olaylar: [{ t: 'buldu', o: oyuncu }, { t: 'kelimem', kime: oyuncu, kelime: w, puan: avPuan(w) }] };
  },

  gorunum(durum, bakan): AvGorunum {
    const d = durum as AvDurum;
    const acik = d.asama !== 'oyun';
    const { kazanc, liste } = turPuanla(d.bulunan, d.tekil);
    const herkes = new Set(Object.values(d.bulunan).flat());
    return {
      tur: 'kelimeavi', asama: d.asama, sira: null, boyut: d.boyut, izgara: d.izgara,
      tur_: Math.min(d.no + 1, d.turSayisi), turSayisi: d.turSayisi, bitis: d.bitis, sure: (d.asama === 'oyun' ? d.sure : ACIK_SURE) / 1000, tekil: d.tekil,
      benim: bakan && d.bulunan[bakan] ? (acik ? liste[bakan] : d.bulunan[bakan].map((w) => ({ w, puan: avPuan(w), ortak: false }))) : [],
      sayi: Object.fromEntries(d.oyuncular.map((o) => [o, d.bulunan[o]?.length || 0])),
      acilis: acik ? liste : null, turKazanc: acik ? kazanc : null,
      kacan: acik ? d.kokler.filter((w) => !herkes.has(w)).slice(0, 12) : null,
      puan: d.puan, oyuncular: d.oyuncular,
    };
  },

  botHamle(durum, bot) {
    const d = durum as AvDurum;
    if (d.asama !== 'oyun' || !d.oyuncular.includes(bot)) return null;
    const simdi = Date.now();
    const sonraki = (d.botPlan[bot] || []).find((p) => !d.bulunan[bot]?.includes(p.w));
    if (!sonraki || sonraki.z > simdi) return null;
    return { t: 'kelime', kelime: sonraki.w };
  },
  botZamani(durum) {
    const d = durum as AvDurum;
    if (d.asama !== 'oyun') return null;
    const l = d.botlar.map((b) => (d.botPlan[b] || []).find((p) => !d.bulunan[b]?.includes(p.w))?.z).filter((z): z is number => typeof z === 'number' && z > Date.now());
    return l.length ? Math.min(...l) : null;
  },
  sonuc(durum) { return (durum as AvDurum).sonuc; },
  sureSonu(durum) { const d = durum as AvDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) {
    const d = kopya(durum as AvDurum);
    d.bitis += ms; d.basZ += ms;
    for (const l of Object.values(d.botPlan)) for (const p of l) p.z += ms;
    return d;
  },
};
