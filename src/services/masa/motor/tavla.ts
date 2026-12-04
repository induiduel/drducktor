/**
 * Tavla — saf kural motoru (2 oyuncu, 15'er pul, Türk usulü: katlama küpü yok, mars 2 puan).
 * Tahta 24 hane (dizin 0–23). Beyaz (A) 23 → 0 yönünde oynar, evi 0–5; siyah (B) 0 → 23 yönünde, evi 18–23.
 * `n[i]` > 0: o hanede A pulu sayısı, < 0: B pulu sayısı. Kırılan pul `bar`a gider, girmeden başka pul oynanamaz.
 * Kurallar: zar iki kez atılır sayılır (çiftte 4 hamle); oynanabildiği kadar zar oynamak zorunludur; yalnız biri oynanabiliyorsa
 *   büyüğü oynanır. Bütün pullar evdeyken toplanır (tam zarla; büyük zarla yalnız daha geride pul yoksa).
 * Puan: bitiren 1, rakip hiç pul toplamadıysa mars 2. Teslim olan kaybeder (hiç pul toplamadıysa mars). Maç hedefi (`tavlaHedef` 3/5/7) oda çekirdeğinde.
 * Durum düz JSON; `uygula` girdiyi değiştirmez. Zar sunucunun rng'siyle atılır.
 */
import type { ElSonuc, Motor, OdaAyar, Olay, Rng, Takim } from '../tipler';

export type TavlaRenk = 'A' | 'B';
/** k: kaynak hane (−1 = bar), z: kullanılan zar */
export type TavlaHamle = { t: 'zar' } | { t: 'oyna'; k: number; z: number } | { t: 'teslim' };
/** Yasal adım: h = hedef hane (−2 = topla) */
export interface TavlaAdim { k: number; z: number; h: number; kir?: boolean }

export interface TavlaOyuncuGorunum { id: string; renk: TavlaRenk; bar: number; cik: number; pip: number }
export interface TavlaGorunum {
  tur: 'tavla';
  elNo: number;
  sira: string;
  oyuncular: TavlaOyuncuGorunum[];
  n: number[];
  /** Kalan zarlar (null: henüz atılmadı) */
  zar: number[] | null;
  /** Bu tur atılan zar çifti (gösterim) */
  atilan: [number, number] | null;
  /** Bakanın sırasıysa yasal adımlar */
  yasal: TavlaAdim[];
  /** Son hamlenin izi: [kaynak, hedef] çiftleri (bu turda ya da rakibin son turunda) */
  iz: [number, number][];
  bitti: boolean;
}

export interface TavlaDurum {
  tur: 'tavla';
  elNo: number;
  oyuncular: string[];
  renk: Record<string, TavlaRenk>;
  kim: number;
  n: number[];
  bar: Record<TavlaRenk, number>;
  cik: Record<TavlaRenk, number>;
  zar: number[] | null;
  atilan: [number, number] | null;
  iz: [number, number][];
  zorluk?: 'kolay' | 'orta' | 'zor';
  sonuc: ElSonuc | null;
}

/** Sıradaki oyunun özü (hamle üretimi için hafif kopya) */
interface Konum { n: number[]; bar: Record<TavlaRenk, number>; cik: Record<TavlaRenk, number> }

const isaret = (r: TavlaRenk) => (r === 'A' ? 1 : -1);
const karsi = (r: TavlaRenk): TavlaRenk => (r === 'A' ? 'B' : 'A');
const benim = (v: number, r: TavlaRenk) => v * isaret(r) > 0;
const adet = (v: number) => Math.abs(v);

export function baslangic(): number[] {
  const n = new Array(24).fill(0);
  n[23] = 2; n[12] = 5; n[7] = 3; n[5] = 5;
  n[0] = -2; n[11] = -5; n[16] = -3; n[18] = -5;
  return n;
}

/** Oyuncunun kendi yönünde hane numarası (1–24; toplama yönü 1'e doğru) */
export const haneNo = (i: number, r: TavlaRenk) => (r === 'A' ? i + 1 : 24 - i);

export function pip(k: Konum, r: TavlaRenk): number {
  let p = k.bar[r] * 25;
  for (let i = 0; i < 24; i++) if (benim(k.n[i], r)) p += adet(k.n[i]) * haneNo(i, r);
  return p;
}

const evde = (k: Konum, r: TavlaRenk) => k.bar[r] === 0 && k.n.every((v, i) => !benim(v, r) || haneNo(i, r) <= 6);

/** Tek adım: yasalsa hedef hane, değilse null */
function adimHedef(k: Konum, r: TavlaRenk, kaynak: number, z: number): number | null {
  if (kaynak === -1) {
    if (!k.bar[r]) return null;
    const h = r === 'A' ? 24 - z : z - 1;
    return adet(k.n[h]) >= 2 && !benim(k.n[h], r) ? null : h;
  }
  if (k.bar[r] || kaynak < 0 || kaynak > 23 || !benim(k.n[kaynak], r)) return null;
  const h = r === 'A' ? kaynak - z : kaynak + z;
  if (h >= 0 && h <= 23) return adet(k.n[h]) >= 2 && !benim(k.n[h], r) ? null : h;
  // Toplama
  if (!evde(k, r)) return null;
  const no = haneNo(kaynak, r);
  if (no === z) return -2;
  // Büyük zarla: daha geride (numarası büyük) pul yoksa
  for (let i = 0; i < 24; i++) if (benim(k.n[i], r) && haneNo(i, r) > no) return null;
  return -2;
}

function adimUygula(k: Konum, r: TavlaRenk, kaynak: number, h: number): boolean {
  const s = isaret(r);
  if (kaynak === -1) k.bar[r]--; else k.n[kaynak] -= s;
  if (h === -2) { k.cik[r]++; return false; }
  let kir = false;
  if (adet(k.n[h]) === 1 && !benim(k.n[h], r)) { k.n[h] = 0; k.bar[karsi(r)]++; kir = true; }
  k.n[h] += s;
  return kir;
}

const kopyaK = (k: Konum): Konum => ({ n: k.n.slice(), bar: { ...k.bar }, cik: { ...k.cik } });
const anahtar = (k: Konum) => `${k.n.join(',')}|${k.bar.A},${k.bar.B}|${k.cik.A},${k.cik.B}`;

interface Dizi { adimlar: { k: number; z: number; h: number }[]; son: Konum }

/** Bütün tam diziler (aynı son konuma varanlar tekilleşir) */
function diziler(k0: Konum, r: TavlaRenk, zarlar: number[]): Dizi[] {
  const out: Dizi[] = [];
  const gor = new Set<string>();
  const ugrandi = new Set<string>();
  const gez = (k: Konum, kalan: number[], yol: Dizi['adimlar']) => {
    const dugum = `${anahtar(k)}#${[...kalan].sort().join('')}#${yol[0] ? `${yol[0].k}:${yol[0].z}` : ''}`;
    if (ugrandi.has(dugum)) return;
    ugrandi.add(dugum);
    let ilerledi = false;
    const denendi = new Set<number>();
    for (let zi = 0; zi < kalan.length; zi++) {
      const z = kalan[zi];
      if (denendi.has(z)) continue;
      denendi.add(z);
      const kaynaklar = k.bar[r] ? [-1] : k.n.map((v, i) => (benim(v, r) ? i : -9)).filter((i) => i >= 0);
      for (const kaynak of kaynaklar) {
        const h = adimHedef(k, r, kaynak, z);
        if (h === null) continue;
        ilerledi = true;
        const k2 = kopyaK(k);
        adimUygula(k2, r, kaynak, h);
        gez(k2, kalan.filter((_, j) => j !== zi), [...yol, { k: kaynak, z, h }]);
      }
    }
    if (!ilerledi) {
      const a = `${anahtar(k)}#${yol.length}#${yol[0] ? `${yol[0].k}:${yol[0].z}` : ''}`;
      if (!gor.has(a)) { gor.add(a); out.push({ adimlar: yol, son: k }); }
    }
  };
  gez(k0, zarlar, []);
  const enUzun = Math.max(0, ...out.map((d) => d.adimlar.length));
  let iyi = out.filter((d) => d.adimlar.length === enUzun);
  // Yalnız bir zar oynanabiliyorsa (ve zarlar farklıysa) büyüğü oynanır
  if (enUzun === 1 && zarlar.length === 2 && zarlar[0] !== zarlar[1]) {
    const buyuk = Math.max(...zarlar);
    if (iyi.some((d) => d.adimlar[0].z === buyuk)) iyi = iyi.filter((d) => d.adimlar[0].z === buyuk);
  }
  return iyi;
}

/** Şu an yapılabilecek tek adımlar (bir tam dizinin ilk adımı olanlar) */
export function yasalAdimlar(k: Konum, r: TavlaRenk, zarlar: number[]): TavlaAdim[] {
  const dz = diziler(k, r, zarlar);
  const m = new Map<string, TavlaAdim>();
  for (const d of dz) {
    const a = d.adimlar[0];
    if (!a) continue;
    const kir = a.h >= 0 && adet(k.n[a.h]) === 1 && !benim(k.n[a.h], r);
    m.set(`${a.k}:${a.z}`, { k: a.k, z: a.z, h: a.h, ...(kir ? { kir: true } : {}) });
  }
  return [...m.values()];
}

/* ------------------------------------------------------------------ değerlendirme (bot + ipucu) ------------------------------------------------------------------ */

/** 36 zar atışından kaçı verilen mesafelerden birini tutturur (taşların araya takılması yok sayılır) */
const ZARLAR: number[][] = [];
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) ZARLAR.push(a === b ? [a, 2 * a, 3 * a, 4 * a] : [a, b, a + b]);
function vurmaOlasiligi(mesafeler: Set<number>): number {
  if (!mesafeler.size) return 0;
  let n = 0;
  for (const z of ZARLAR) if (z.some((x) => mesafeler.has(x))) n++;
  return n / 36;
}

/** Konumun r için değeri (yüksek iyi) */
function deger(k: Konum, r: TavlaRenk, zor: boolean): number {
  const o = karsi(r);
  const evKapi = (kim: TavlaRenk) => { let c = 0; for (let no = 1; no <= 6; no++) { const i = kim === 'A' ? no - 1 : 24 - no; if (benim(k.n[i], kim) && adet(k.n[i]) >= 2) c++; } return c; };
  let v = pip(k, o) - pip(k, r) + k.cik[r] * 1.5;
  // Kırık rakip pulu: evimdeki kapılar arttıkça girişi zorlaşır
  v += k.bar[o] * (4 + evKapi(r) * 2.5) - k.bar[r] * (4 + evKapi(o) * 2.5);
  let enGeriBen = 0, enGeriO = 0;
  for (let i = 0; i < 24; i++) { if (benim(k.n[i], r)) enGeriBen = Math.max(enGeriBen, haneNo(i, r)); if (benim(k.n[i], o)) enGeriO = Math.max(enGeriO, haneNo(i, o)); }
  if (k.bar.A === 0 && k.bar.B === 0 && enGeriBen + enGeriO < 25) return v - (zor ? 0.4 : 0) * k.n.reduce((t, x, i) => t + (benim(x, r) && haneNo(i, r) > 6 ? 1 : 0), 0);
  for (let i = 0; i < 24; i++) {
    const x = k.n[i];
    if (!benim(x, r)) continue;
    const no = haneNo(i, r);
    if (adet(x) >= 2) { v += no <= 6 ? 3 : no <= 11 ? 2 : 0.5; continue; }
    // Açık pul: rakip pullarının ona uzaklıkları (rakip benim tersime gider; bardaki rakip 25'ten girer)
    const mes = new Set<number>();
    for (let j = 0; j < 24; j++) if (benim(k.n[j], o)) { const m = r === 'A' ? i - j : j - i; if (m > 0) mes.add(m); }
    if (k.bar[o]) mes.add(25 - (25 - no)); // bardaki rakip pul benim no'lu haneme 25-no... rakibin girişi: benim hanem no ↔ rakip mesafesi = 25 - (25 - no)
    const p = vurmaOlasiligi(mes);
    v -= p * ((25 - no) + (zor ? 6 + evKapi(o) * 1.5 : 4));
  }
  // Ardışık kapılar (köprü): rakibin arkadaki pullarının önünde çok değerli
  let seri = 0, enSeri = 0;
  for (let no = 1; no <= 12; no++) {
    const i = r === 'A' ? no - 1 : 24 - no;
    if (benim(k.n[i], r) && adet(k.n[i]) >= 2) { seri++; enSeri = Math.max(enSeri, seri); } else seri = 0;
  }
  v += enSeri >= 2 ? enSeri * enSeri * (zor ? 0.9 : 0.6) : 0;
  return v;
}

export interface TavlaOneri { adimlar: { k: number; z: number; h: number }[]; neden: string }

export function tavlaOneri(k: Konum, r: TavlaRenk, zarlar: number[], zorluk: 'kolay' | 'orta' | 'zor' = 'orta'): TavlaOneri | null {
  const dz = diziler(k, r, zarlar).filter((d) => d.adimlar.length);
  if (!dz.length) return null;
  // Kolay: yarış + kapı sevgisi, açık pul korkusu yok
  const kolay = (k2: Konum) => -pip(k2, r) + k2.bar[karsi(r)] * 4 + k2.cik[r] * 2 + k2.n.reduce((t, v, i) => t + (benim(v, r) && adet(v) >= 2 ? (haneNo(i, r) <= 6 ? 4 : 2) : 0), 0);
  const puan = (d: Dizi) => (zorluk === 'kolay' ? kolay(d.son) : deger(d.son, r, zorluk === 'zor'));
  let en = dz[0], enP = -Infinity;
  for (const d of dz) { const p = puan(d); if (p > enP + 1e-9) { en = d; enP = p; } }
  if (zorluk === 'kolay' && dz.length > 2) {
    // Kolay bot: zarların yarısında (konuma bağlı, belirlenimci) en iyi yarıdan rastgele bir oyun seçer
    let hs = 7;
    for (const x of anahtar(k) + zarlar.join('')) hs = (hs * 31 + x.charCodeAt(0)) | 0;
    if ((hs >>> 3) % 2 === 0) { const sirali = [...dz].sort((x, y) => puan(y) - puan(x)); en = sirali[1 + ((hs >>> 5) % Math.max(1, Math.floor(sirali.length / 2)))] ?? en; }
  }
  const kirdi = en.son.bar[karsi(r)] > k.bar[karsi(r)];
  const topladi = en.son.cik[r] > k.cik[r];
  const neden = kirdi ? 'Rakibin açık pulunu kırar.' : topladi ? 'Pul toplar.' : en.adimlar.length > 1 && new Set(en.adimlar.map((a) => a.h)).size < en.adimlar.length ? 'Kapı yapar (iki pul aynı hanede, kırılamaz).' : 'Açık pul bırakmamaya ve kapı kurmaya çalışır.';
  return { adimlar: en.adimlar, neden };
}

/* ------------------------------------------------------------------ motor ------------------------------------------------------------------ */

const rs = (rng: Rng, n: number): number => { const x = Math.floor(rng() * n); return x >= 0 && x < n ? x : 0; };
const kopya = (d: TavlaDurum): TavlaDurum => JSON.parse(JSON.stringify(d));
const konum = (d: TavlaDurum): Konum => ({ n: d.n, bar: d.bar, cik: d.cik });

function elBaslat(g: { oyuncular: { id: string; takim?: Takim }[]; elNo: number; baslayan: number; rng: Rng; ayar?: Partial<OdaAyar> }): TavlaDurum {
  const oyuncular = g.oyuncular.map((o) => o.id);
  if (oyuncular.length !== 2 || oyuncular[0] === oyuncular[1]) throw new Error('Tavla 2 oyuncuyla oynanır.');
  const z = (g.ayar as { botZorluk?: string } | undefined)?.botZorluk;
  return {
    tur: 'tavla', elNo: g.elNo, oyuncular, renk: { [oyuncular[0]]: 'A', [oyuncular[1]]: 'B' },
    kim: Number.isInteger(g.baslayan) ? ((g.baslayan % 2) + 2) % 2 : 0,
    n: baslangic(), bar: { A: 0, B: 0 }, cik: { A: 0, B: 0 }, zar: null, atilan: null, iz: [],
    zorluk: z === 'kolay' || z === 'zor' ? z : 'orta', sonuc: null,
  };
}

function siraGec(d: TavlaDurum, olaylar: Olay[]): void {
  d.kim = 1 - d.kim; d.zar = null;
  olaylar.push({ t: 'sira', o: d.oyuncular[d.kim] });
}

function uygula(durum: unknown, oyuncu: string, hamle: unknown, rng: Rng): { durum: unknown; olaylar: Olay[] } | { hata: string } {
  const d0 = durum as TavlaDurum;
  if (!d0 || d0.tur !== 'tavla' || !Array.isArray(d0.n)) return { hata: 'Geçersiz durum.' };
  if (d0.sonuc) return { hata: 'Oyun bitti.' };
  if (!d0.oyuncular.includes(oyuncu)) return { hata: 'Bu masada oyuncu değilsin.' };
  const h = hamle as Partial<TavlaHamle> | null;
  // Teslim: sıra beklemeden; teslim olan hiç pul toplamadıysa mars (2 puan)
  if (h?.t === 'teslim') {
    const d = kopya(d0), rr = d.renk[oyuncu], kazanan = d.oyuncular.find((x) => x !== oyuncu)!, mars = d.cik[rr] === 0;
    d.zar = null;
    d.sonuc = {
      neden: 'bitti', kazananlar: [kazanan],
      satirlar: [
        { id: kazanan, puan: mars ? 2 : 1, kalan: 0, kazandi: true, cezalar: [], aciklama: mars ? 'Rakip teslim oldu, mars (2 puan)' : 'Rakip teslim oldu (1 puan)' },
        { id: oyuncu, puan: 0, kalan: 15 - d.cik[rr], kazandi: false, cezalar: [], aciklama: mars ? 'Teslim oldu, hiç pul toplamamıştı: mars' : 'Teslim oldu' },
      ],
    };
    const olaylar: Olay[] = [{ t: 'teslim', o: oyuncu }];
    if (mars) olaylar.push({ t: 'mars', o: kazanan });
    olaylar.push({ t: 'elBitti' });
    return { durum: d, olaylar };
  }
  if (d0.oyuncular[d0.kim] !== oyuncu) return { hata: 'Sıra sende değil.' };
  const r = d0.renk[oyuncu];
  const d = kopya(d0);
  const olaylar: Olay[] = [];
  if (h?.t === 'zar') {
    if (d.zar) return { hata: 'Zar zaten atıldı; pullarını oyna.' };
    const a = rs(rng, 6) + 1, b = rs(rng, 6) + 1;
    d.atilan = [a, b];
    d.zar = a === b ? [a, a, a, a] : [a, b];
    d.iz = [];
    olaylar.push({ t: 'zar', o: oyuncu, zar: [a, b] });
    if (!yasalAdimlar(konum(d), r, d.zar).length) { olaylar.push({ t: 'oynayamadi', o: oyuncu }); siraGec(d, olaylar); }
    return { durum: d, olaylar };
  }
  if (h?.t !== 'oyna' || typeof h.k !== 'number' || typeof h.z !== 'number') return { hata: 'Geçersiz hamle.' };
  if (!d.zar) return { hata: 'Önce zar at.' };
  const adim = yasalAdimlar(konum(d), r, d.zar).find((a) => a.k === h.k && a.z === h.z);
  if (!adim) return { hata: d.bar[r] && h.k !== -1 ? 'Önce kırık pulunu oyuna sokmalısın.' : 'Bu hamle yapılamaz (kapalı hane ya da zarları en çok kullanan oyun bu değil).' };
  const kir = adimUygula(d, r, adim.k, adim.h);
  d.zar.splice(d.zar.indexOf(adim.z), 1);
  d.iz.push([adim.k, adim.h]);
  olaylar.push({ t: 'oynadi', o: oyuncu, k: adim.k, h: adim.h, z: adim.z, ...(kir ? { kirdi: true } : {}) });
  if (kir) olaylar.push({ t: 'kirdi', o: oyuncu });
  if (d.cik[r] === 15) {
    const mars = d.cik[karsi(r)] === 0;
    const kaybeden = d.oyuncular.find((x) => x !== oyuncu)!;
    d.sonuc = {
      neden: 'bitti', kazananlar: [oyuncu],
      satirlar: [
        { id: oyuncu, puan: mars ? 2 : 1, kalan: 0, kazandi: true, cezalar: [], aciklama: mars ? 'Mars! (2 puan)' : 'Bütün pulları topladı (1 puan)' },
        { id: kaybeden, puan: 0, kalan: 15 - d.cik[karsi(r)], kazandi: false, cezalar: [], aciklama: mars ? 'Hiç pul toplayamadı: mars oldu' : `${d.cik[karsi(r)]} pul topladı` },
      ],
    };
    if (mars) olaylar.push({ t: 'mars', o: oyuncu });
    olaylar.push({ t: 'elBitti' });
    return { durum: d, olaylar };
  }
  if (!d.zar.length || !yasalAdimlar(konum(d), r, d.zar).length) siraGec(d, olaylar);
  return { durum: d, olaylar };
}

function gorunum(durum: unknown, bakan: string | null): TavlaGorunum {
  const d = durum as TavlaDurum;
  const sira = d.oyuncular[d.kim];
  return {
    tur: 'tavla', elNo: d.elNo, sira,
    oyuncular: d.oyuncular.map((id) => { const r = d.renk[id]; return { id, renk: r, bar: d.bar[r], cik: d.cik[r], pip: pip(konum(d), r) }; }),
    n: d.n.slice(), zar: d.zar ? d.zar.slice() : null, atilan: d.atilan,
    yasal: !d.sonuc && bakan === sira && d.zar ? yasalAdimlar(konum(d), d.renk[sira], d.zar) : [],
    iz: d.iz.map((x) => [x[0], x[1]] as [number, number]),
    bitti: !!d.sonuc,
  };
}

function botHamle(durum: unknown, bot: string, _rng: Rng): TavlaHamle | null {
  const d = durum as TavlaDurum;
  if (d.sonuc || d.oyuncular[d.kim] !== bot) return null;
  if (!d.zar) return { t: 'zar' };
  const o = tavlaOneri(konum(d), d.renk[bot], d.zar, d.zorluk);
  return o ? { t: 'oyna', k: o.adimlar[0].k, z: o.adimlar[0].z } : null;
}

export const tavlaMotor: Motor = {
  tur: 'tavla',
  min: 2,
  max: 2,
  elBaslat,
  uygula,
  gorunum: gorunum as unknown as Motor['gorunum'],
  botHamle,
  sonuc: (durum) => (durum as TavlaDurum).sonuc,
};
