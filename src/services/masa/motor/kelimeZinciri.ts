/**
 * Kelime Zinciri — saf kural motoru (2–10 oyuncu, botlarla da).
 *  - Sırası gelen, önceki kelimenin SON harfiyle başlayan bir kelime yazar (son harf ğ ise ondan önceki harf).
 *    Kelime en az 3 harf, yalnız harflerden oluşur ve bu oyunda daha önce söylenmemiş olmalıdır.
 *  - Süre her tur kısalır: başlangıç süresinden (`kelimeSure` 20/15/10 sn) tam tur başına 1 sn düşer, en az 6 sn.
 *  - Sözlükteki kelime hemen kabul edilir (temel liste + sunucunun yüklediği büyük sözlük + oyuncuların onayladıkları).
 *    Sözlükte yoksa öbür (yaşayan, insan) oyuncular 8 sn içinde oylar: "red" çoğunluktaysa kelime sayılmaz ve yazan
 *    bir can kaybeder; oy yoksa kabul. Oylayacak insan yoksa (yalnız botlar) sözlükte olmayan kelime reddedilir.
 *  - Konu modu (`kelimeKonu`): kelime o konudan olmalı (sözlükteki konu listesi; listede yoksa insanlar "konuya uyuyor mu?"
 *    diye oylar, oylayan yoksa reddedilir). O harfle başlayan konu kelimesi azaldıysa harf serbest kalır (her harf olur).
 *  - Süresi dolan ya da kelimesi reddedilen bir can kaybeder, sıra aynı harfle bir sonrakine geçer. Canı biten elenir.
 *  - Son kalan kazanır. 120 kelimede oyun durur; en çok canı (eşitlikte en çok kelimesi) olan kazanır.
 *  Puan: kabul edilen her kelime 1, 7+ harfli kelime +1, kazanana +5.
 * Durum düz JSON; `uygula` girdiyi değiştirmez. Zaman: hamlelerdeki `z` (sunucu saati).
 */
import type { ElSonuc, Motor, Olay, OdaAyar, Rng, Takim } from '../tipler';
import { harfleBaslayan, konuda, konuHarfleBaslayan, sozluktedir } from './kelimeSozluk';

export type KelimeHamle = { t: 'kelime'; kelime: string } | { t: 'oy'; kabul: boolean } | { t: 'sureBitti' };

export interface KelimeKayit { o: string; kelime: string; sozlukte: boolean; ret?: boolean }
export interface KelimeOyuncuGorunum { id: string; can: number; kelime: number; elendi: boolean }
export interface KelimeGorunum {
  tur: 'kelimezinciri';
  sira: string | null;
  asama: 'yaz' | 'oy' | 'bitti';
  harf: string | null;
  oyuncular: KelimeOyuncuGorunum[];
  zincir: KelimeKayit[];
  bitis: number;
  sure: number;
  /** Oylamadaki kelime ve oylar */
  oylama: { o: string; kelime: string; oyVerenler: string[]; benimOyum: boolean | null; oyHakkim: boolean } | null;
  maxCan: number;
  kazanan: string | null;
  /** Konu modu (yoksa serbest) */
  konu: string | null;
}

export interface KelimeDurum {
  tur: 'kelimezinciri';
  elNo: number;
  oyuncular: string[];
  botlar: string[];
  can: Record<string, number>;
  sayi: Record<string, number>;
  puan: Record<string, number>;
  maxCan: number;
  temel: number;
  sira: number;
  /** Tamamlanan hamle sayısı (süre hesabı) */
  adim: number;
  harf: string | null;
  zincir: KelimeKayit[];
  kullanilan: string[];
  asama: 'yaz' | 'oy' | 'bitti';
  basZ: number;
  bitis: number;
  oylama: { o: string; kelime: string; oylar: Record<string, boolean> } | null;
  zorluk: 'kolay' | 'orta' | 'zor';
  kazanan: string | null;
  sonuc: ElSonuc | null;
  /** Konu modu: kelime bu konudan olmalı (yoksa serbest) */
  konu?: string | null;
}

/** Baştaki ı/i harfi aynı sayılır (klavyede İ/I karışıklığı) */
export const ilkKatla = (h: string) => (h === 'ı' ? 'i' : h);

/** Konu modunda bu harfle başlayan, kullanılmamış konu kelimesi bundan azsa harf serbest bırakılır (zincir tıkanmasın) */
const KONU_HARF_ESIK = 3;
function harfAyarla(d: KelimeDurum, harf: string) {
  d.harf = harf;
  if (!d.konu) return;
  const kullanilan = new Set(d.kullanilan);
  const kalan = konuHarfleBaslayan(d.konu, harf).filter((w) => !kullanilan.has(w)).length;
  if (kalan < KONU_HARF_ESIK) d.harf = null;
}

const OY_SURE = 8_000;
const MAKS_KELIME = 120;
const kopya = (d: KelimeDurum): KelimeDurum => JSON.parse(JSON.stringify(d));
export const kelimeNormal = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/\s+/g, '').trim();
/** Sonraki kelimenin başlaması gereken harf */
export function sonHarf(w: string): string {
  const k = kelimeNormal(w);
  const s = k[k.length - 1];
  return s === 'ğ' && k.length > 1 ? k[k.length - 2] : s;
}
const yasayan = (d: KelimeDurum) => d.oyuncular.filter((o) => d.can[o] > 0);
const siradaki = (d: KelimeDurum) => d.oyuncular[d.sira];
const turSuresi = (d: KelimeDurum) => Math.max(6, d.temel - Math.floor(d.adim / Math.max(1, yasayan(d).length))) * 1000;
/** Oy verebilenler: yaşayan, insan, kelimeyi yazmayan */
const oyHakki = (d: KelimeDurum, kim: string) => !!d.oylama && kim !== d.oylama.o && d.can[kim] > 0 && !d.botlar.includes(kim);

function siraIlerle(d: KelimeDurum, simdi: number, olaylar: Olay[]): void {
  d.adim++;
  const n = d.oyuncular.length;
  for (let a = 1; a <= n; a++) { const i = (d.sira + a) % n; if (d.can[d.oyuncular[i]] > 0) { d.sira = i; break; } }
  d.asama = 'yaz'; d.basZ = simdi; d.bitis = simdi + turSuresi(d); d.oylama = null;
  olaylar.push({ t: 'sira', o: siradaki(d) });
}

function bitir(d: KelimeDurum, olaylar: Olay[]): void {
  const y = yasayan(d);
  const kazanan = y.length === 1 ? y[0] : [...y].sort((a, b) => d.can[b] - d.can[a] || d.sayi[b] - d.sayi[a])[0] ?? null;
  d.asama = 'bitti'; d.kazanan = kazanan;
  if (kazanan) d.puan[kazanan] += 5;
  d.sonuc = {
    neden: 'bitti', kazananlar: kazanan ? [kazanan] : [],
    satirlar: d.oyuncular.map((o) => ({ id: o, puan: d.puan[o], kalan: 0, kazandi: o === kazanan, cezalar: [], aciklama: `${d.sayi[o]} kelime${d.can[o] > 0 ? ` · ${d.can[o]} can kaldı` : ' · elendi'}${o === kazanan ? ' · son kalan +5' : ''}` })),
  };
  olaylar.push({ t: 'elBitti', o: kazanan ?? undefined });
}

/** Can kaybı; oyun bittiyse true */
function canKaybet(d: KelimeDurum, kim: string, neden: string, simdi: number, olaylar: Olay[]): void {
  d.can[kim] = Math.max(0, d.can[kim] - 1);
  olaylar.push({ t: 'canKaybetti', o: kim, neden, kalan: d.can[kim] });
  if (d.can[kim] === 0) olaylar.push({ t: 'elendi', o: kim });
  if (yasayan(d).length <= 1) { bitir(d, olaylar); return; }
  siraIlerle(d, simdi, olaylar);
}

function kabulEt(d: KelimeDurum, kim: string, kelime: string, sozlukte: boolean, simdi: number, olaylar: Olay[]): void {
  d.zincir.push({ o: kim, kelime, sozlukte });
  d.kullanilan.push(kelime);
  d.sayi[kim]++;
  d.puan[kim] += 1 + (kelime.length >= 7 ? 1 : 0);
  harfAyarla(d, sonHarf(kelime));
  olaylar.push({ t: 'kelime', o: kim, kelime, uzun: kelime.length >= 7 });
  if (d.zincir.length >= MAKS_KELIME) { bitir(d, olaylar); return; }
  siraIlerle(d, simdi, olaylar);
}

/** Sözlükte olmayan kelime, oylayacak insan yokken: sayılmaz, yazan bir can kaybeder */
function reddet(d: KelimeDurum, kim: string, kelime: string, simdi: number, olaylar: Olay[]): void {
  d.zincir.push({ o: kim, kelime, sozlukte: false, ret: true });
  olaylar.push({ t: 'sozlukteYok', o: kim, kelime });
  canKaybet(d, kim, 'ret', simdi, olaylar);
}

function oylamaBitir(d: KelimeDurum, simdi: number, olaylar: Olay[]): void {
  const o = d.oylama!;
  const oylar = Object.values(o.oylar);
  const red = oylar.filter((x) => !x).length, kabul = oylar.length - red;
  olaylar.push({ t: 'oylamaBitti', o: o.o, kelime: o.kelime, kabul: red <= kabul, oylar: { ...o.oylar }, ...(d.konu ? { konu: d.konu } : {}) });
  if (red > kabul) {
    d.zincir.push({ o: o.o, kelime: o.kelime, sozlukte: false, ret: true });
    d.oylama = null;
    canKaybet(d, o.o, 'ret', simdi, olaylar);
  } else kabulEt(d, o.o, o.kelime, false, simdi, olaylar);
}

function elBaslat(g: { oyuncular: { id: string; takim?: Takim; bot?: boolean }[]; elNo: number; baslayan: number; rng: Rng; ayar?: Partial<OdaAyar> }): KelimeDurum {
  const ids = g.oyuncular.map((o) => o.id);
  if (ids.length < 2) throw new Error('Kelime Zinciri en az 2 oyuncuyla oynanır.');
  const a = (g.ayar || {}) as { kelimeCan?: number; kelimeSure?: number; botZorluk?: string; kelimeKonu?: string };
  const maxCan = [1, 2, 3].includes(Number(a.kelimeCan)) ? Number(a.kelimeCan) : 2;
  const temel = [10, 15, 20].includes(Number(a.kelimeSure)) ? Number(a.kelimeSure) : 15;
  const simdi = Date.now();
  // İlk harf: sık kullanılan harflerden
  const ilk = 'abdefgkmnprsty'[Math.floor((g.rng() || 0) * 14) % 14];
  const d: KelimeDurum = {
    tur: 'kelimezinciri', elNo: g.elNo, oyuncular: ids, botlar: g.oyuncular.filter((o) => o.bot).map((o) => o.id),
    can: Object.fromEntries(ids.map((o) => [o, maxCan])), sayi: Object.fromEntries(ids.map((o) => [o, 0])), puan: Object.fromEntries(ids.map((o) => [o, 0])),
    maxCan, temel, sira: ((g.baslayan % ids.length) + ids.length) % ids.length, adim: 0, harf: ilk, zincir: [], kullanilan: [],
    asama: 'yaz', basZ: simdi, bitis: 0, oylama: null,
    zorluk: a.botZorluk === 'kolay' || a.botZorluk === 'zor' ? a.botZorluk : 'orta', kazanan: null, sonuc: null,
    konu: a.kelimeKonu || null,
  };
  // Konu modunda ilk harf, o konuda bol kelimesi olan bir harf olsun
  if (d.konu) {
    const adaylar = [...'abcçdefghıijklmnoöprsştuüvyz'].filter((h) => konuHarfleBaslayan(d.konu!, h).length >= 15);
    if (adaylar.length) d.harf = adaylar[Math.floor((g.rng() || 0) * adaylar.length) % adaylar.length];
  }
  d.bitis = simdi + turSuresi(d);
  return d;
}

function uygula(durum: unknown, oyuncu: string, hamle: unknown): { durum: unknown; olaylar: Olay[] } | { hata: string } {
  const d0 = durum as KelimeDurum;
  if (!d0 || d0.tur !== 'kelimezinciri') return { hata: 'Geçersiz durum.' };
  if (d0.asama === 'bitti') return { hata: 'Oyun bitti.' };
  const h = hamle as Partial<KelimeHamle> & { z?: number; kelime?: unknown; kabul?: unknown };
  if (!h || typeof h.t !== 'string') return { hata: 'Geçersiz hamle.' };
  const simdi = typeof h.z === 'number' ? h.z : Date.now();
  const d = kopya(d0);
  const olaylar: Olay[] = [];

  if (h.t === 'sureBitti') {
    if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
    if (d.asama === 'oy') oylamaBitir(d, simdi, olaylar);
    else canKaybet(d, siradaki(d), 'sure', simdi, olaylar);
    return { durum: d, olaylar };
  }
  if (h.t === 'oy') {
    if (d.asama !== 'oy' || !d.oylama) return { hata: 'Oylama yok.' };
    if (!oyHakki(d, oyuncu)) return { hata: 'Bu oylamada oy hakkın yok.' };
    d.oylama.oylar[oyuncu] = h.kabul === true;
    olaylar.push({ t: 'oyVerdi', o: oyuncu });
    if (d.oyuncular.filter((o) => oyHakki(d, o)).every((o) => o in d.oylama!.oylar)) oylamaBitir(d, simdi, olaylar);
    return { durum: d, olaylar };
  }
  if (h.t !== 'kelime') return { hata: 'Bilinmeyen hamle.' };
  if (d.asama !== 'yaz') return { hata: 'Oylama sürüyor.' };
  if (siradaki(d) !== oyuncu) return { hata: 'Sıra sende değil.' };
  if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
  const kelime = kelimeNormal(String(h.kelime ?? '')).slice(0, 30);
  if (!/^[a-zçğıöşüâîû]+$/.test(kelime)) return { hata: 'Yalnız harflerden oluşan tek bir kelime yaz.' };
  if (kelime.length < 3) return { hata: 'Kelime en az 3 harf olmalı.' };
  if (d.harf && ilkKatla(kelime[0]) !== ilkKatla(d.harf)) return { hata: `Kelime “${d.harf.toLocaleUpperCase('tr-TR')}” ile başlamalı.` };
  if (d.kullanilan.includes(kelime)) return { hata: `“${kelime}” bu oyunda söylendi; başka kelime bul.` };
  // Konu modunda kelime konu listesinde olmalı (yoksa oylanır: "bu kelime konuya uyuyor mu?")
  if (d.konu ? konuda(d.konu, kelime) : sozluktedir(kelime)) { kabulEt(d, oyuncu, kelime, true, simdi, olaylar); return { durum: d, olaylar }; }
  // Sözlükte yok: oy verebilecek insan yoksa (yalnız botlar) kelime reddedilir, varsa insanlar oylar
  if (!d.oyuncular.some((o) => o !== oyuncu && d.can[o] > 0 && !d.botlar.includes(o))) {
    reddet(d, oyuncu, kelime, simdi, olaylar);
    return { durum: d, olaylar };
  }
  d.oylama = { o: oyuncu, kelime, oylar: {} };
  d.asama = 'oy'; d.bitis = simdi + OY_SURE;
  olaylar.push({ t: 'oylama', o: oyuncu, kelime });
  return { durum: d, olaylar };
}

function gorunum(durum: unknown, bakan: string | null): KelimeGorunum {
  const d = durum as KelimeDurum;
  return {
    tur: 'kelimezinciri', sira: d.asama === 'bitti' ? null : siradaki(d), asama: d.asama, harf: d.harf,
    oyuncular: d.oyuncular.map((o) => ({ id: o, can: d.can[o], kelime: d.sayi[o], elendi: d.can[o] === 0 })),
    zincir: d.zincir.slice(-40), bitis: d.bitis, sure: (d.asama === 'oy' ? OY_SURE : turSuresi(d)) / 1000,
    oylama: d.oylama ? { o: d.oylama.o, kelime: d.oylama.kelime, oyVerenler: Object.keys(d.oylama.oylar), benimOyum: bakan && bakan in d.oylama.oylar ? d.oylama.oylar[bakan] : null, oyHakkim: !!bakan && oyHakki(d, bakan) } : null,
    maxCan: d.maxCan, kazanan: d.kazanan, konu: d.konu ?? null,
  };
}

/** Bot düşünme süresi (ms): turun süresine göre; kolay bot bazen yetiştiremez */
function dusunme(d: KelimeDurum, bot: string): number {
  const sure = d.bitis - d.basZ;
  let hs = 0; for (const c of `${bot}|${d.adim}`) hs = (hs * 31 + c.charCodeAt(0)) | 0;
  const r = ((hs >>> 0) % 1000) / 1000;
  const oran = d.zorluk === 'zor' ? 0.15 + r * 0.25 : d.zorluk === 'kolay' ? 0.35 + r * 0.75 : 0.25 + r * 0.45;
  return Math.max(1200, sure * oran);
}

function botHamle(durum: unknown, bot: string, rng: Rng): KelimeHamle | null {
  const d = durum as KelimeDurum;
  if (d.asama !== 'yaz' || siradaki(d) !== bot) return null;
  if (Date.now() < d.basZ + dusunme(d, bot)) return null;
  const kullanilan = new Set(d.kullanilan);
  const kaynak = d.konu ? konuHarfleBaslayan(d.konu, d.harf) : harfleBaslayan(d.harf ?? 'a');
  const adaylar = kaynak.filter((w) => w.length >= 3 && !kullanilan.has(w));
  if (!adaylar.length) return null; // bulamadı: süre dolar
  // Zor bot rakibi zor harfe sürükler (az kelimeyle başlayan harfle biten kelimeyi seçer)
  if (d.zorluk === 'zor') {
    const zorluk = (w: string) => (d.konu ? konuHarfleBaslayan(d.konu, sonHarf(w)) : harfleBaslayan(sonHarf(w))).length;
    adaylar.sort((a, b) => zorluk(a) - zorluk(b));
    return { t: 'kelime', kelime: adaylar[Math.floor(rng() * Math.min(4, adaylar.length))] };
  }
  return { t: 'kelime', kelime: adaylar[Math.floor(rng() * adaylar.length)] };
}

export const kelimeMotor: Motor = {
  tur: 'kelimezinciri',
  min: 2,
  max: 10,
  elBaslat,
  uygula,
  gorunum: gorunum as unknown as Motor['gorunum'],
  botHamle,
  botZamani(durum) {
    const d = durum as KelimeDurum;
    if (d.asama !== 'yaz') return null;
    const b = siradaki(d);
    if (!d.botlar.includes(b)) return null;
    const z = d.basZ + dusunme(d, b);
    return z > Date.now() ? z : null;
  },
  sonuc: (durum) => (durum as KelimeDurum).sonuc,
  sureSonu(durum) { const d = durum as KelimeDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as KelimeDurum); d.bitis += ms; d.basZ += ms; return d; },
};
