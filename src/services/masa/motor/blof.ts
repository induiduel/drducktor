/**
 * Blöf — saf kural motoru (2–8 oyuncu, botlarla da). 52'lik deste; 2 kişide herkese 13 kart (kalanı oyun dışı, kimse görmez),
 * 3+ kişide bütün deste dağıtılır.
 *  - Sıra sırayla değer ister: A, 2, 3 … 10, J, Q, K, sonra yine A. Sırası gelen 1–4 kartı KAPALI ortaya koyar ve
 *    "şu kadar <istenen değer>" der. Gerçekten o değerde olmak zorunda değildir: blöf serbesttir.
 *  - Kart konunca öbür oyuncular 6 sn içinde "Yalan!" diyebilir (ya da "Geç"). İlk diyen itiraz eder; konan kartlar açılır:
 *    biri bile söylenen değerde değilse yalan söyleyen, hepsi doğruysa itiraz eden ortadaki BÜTÜN yığını alır.
 *  - Kimse itiraz etmezse yığın büyür, sıra bir sonrakine ve bir sonraki değere geçer.
 *  - Elini ilk bitiren (son kartları itirazsız geçen ya da itirazı boşa çıkaran) kazanır.
 *  Puan: kazanan, öbürlerinin elindeki kart sayısı kadar artı; öbürleri elindeki kart kadar eksi.
 *  Süre: sıra 30 sn (dolarsa ilk kart kendiliğinden konur), itiraz penceresi 6 sn, açılış 3,5 sn.
 * Botlar kart sayar (elindeki aynı değerli kartlar + söylenen > 4 ise kesin yalan) ve olasılıkla blöf yapar/itiraz eder.
 */
import type { ElSonuc, Motor, Olay, Rng } from '../tipler';

export type BlofHamle = { t: 'oyna'; kartlar: number[] } | { t: 'yalan' } | { t: 'gec' } | { t: 'sureBitti' };

/** Kart: 0–51; değer 1 (A) … 13 (K), renk 0 ♠ · 1 ♥ · 2 ♦ · 3 ♣ */
export const kartDeger = (k: number) => (k % 13) + 1;
export const kartRenk = (k: number) => Math.floor(k / 13);
export const DEGER_AD = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export interface BlofAcilis { o: string; itiraz: string; yalan: boolean; kartlar: number[]; deger: number; alan: string; adet: number }
export interface BlofGorunum {
  tur: 'blof';
  asama: 'oyna' | 'itiraz' | 'acik' | 'bitti';
  sira: string | null;
  istenen: number;
  el: number[];
  oyuncular: { id: string; kart: number }[];
  yigin: number;
  beyan: { o: string; adet: number; deger: number } | null;
  bitis: number;
  sure: number;
  itirazHakkim: boolean;
  gecenler: string[];
  acilis: BlofAcilis | null;
  kazanan: string | null;
  /** Son beyanlar (yeniden eskiye değil; eskiden yeniye) */
  gecmis: { o: string; adet: number; deger: number; sonuc?: 'yalan' | 'dogru' }[];
}

export interface BlofDurum {
  tur: 'blof';
  elNo: number;
  oyuncular: string[];
  botlar: string[];
  eller: Record<string, number[]>;
  yigin: number[];
  sira: number;
  istenen: number;
  asama: 'oyna' | 'itiraz' | 'acik' | 'bitti';
  beyan: { o: string; adet: number; deger: number; kartlar: number[] } | null;
  gecenler: string[];
  acilis: BlofAcilis | null;
  basZ: number;
  bitis: number;
  /** Elden bu yana sayaç (bot kararlarının tohumu) */
  adim: number;
  zorluk: 'kolay' | 'orta' | 'zor';
  gecmis: { o: string; adet: number; deger: number; sonuc?: 'yalan' | 'dogru' }[];
  kazanan: string | null;
  sonuc: ElSonuc | null;
}

const SIRA_SURE = 30_000;
const ITIRAZ_SURE = 6_000;
const ACIK_SURE = 3_500;
const kopya = (d: BlofDurum): BlofDurum => JSON.parse(JSON.stringify(d));
const siradaki = (d: BlofDurum) => d.oyuncular[d.sira];
const sonrakiDeger = (v: number) => (v % 13) + 1;
const itirazHakki = (d: BlofDurum, kim: string) => d.asama === 'itiraz' && !!d.beyan && kim !== d.beyan.o && d.oyuncular.includes(kim) && !d.gecenler.includes(kim);
const sirala = (l: number[]) => [...l].sort((a, b) => kartDeger(a) - kartDeger(b) || a - b);

function bitir(d: BlofDurum, kazanan: string, olaylar: Olay[]) {
  d.asama = 'bitti'; d.kazanan = kazanan;
  const toplam = d.oyuncular.reduce((t, o) => t + (o === kazanan ? 0 : d.eller[o].length), 0);
  d.sonuc = {
    neden: 'bitti', kazananlar: [kazanan],
    satirlar: d.oyuncular.map((o) => ({ id: o, puan: o === kazanan ? toplam : -d.eller[o].length, kalan: d.eller[o].length, kazandi: o === kazanan, cezalar: [], aciklama: o === kazanan ? 'elini bitirdi' : `${d.eller[o].length} kart kaldı` })),
  };
  olaylar.push({ t: 'elBitti', o: kazanan });
}

function siraIlerle(d: BlofDurum, simdi: number, olaylar: Olay[]) {
  d.sira = (d.sira + 1) % d.oyuncular.length;
  d.istenen = sonrakiDeger(d.istenen);
  d.asama = 'oyna'; d.beyan = null; d.gecenler = []; d.acilis = null; d.adim++;
  d.basZ = simdi; d.bitis = simdi + SIRA_SURE;
  olaylar.push({ t: 'sira', o: siradaki(d), deger: d.istenen });
}

/** İtiraz penceresi itirazsız kapandı */
function kapat(d: BlofDurum, simdi: number, olaylar: Olay[]) {
  const o = d.beyan!.o;
  olaylar.push({ t: 'gecti', o });
  if (!d.eller[o].length) { bitir(d, o, olaylar); return; }
  siraIlerle(d, simdi, olaylar);
}

function oyna(d: BlofDurum, kim: string, kartlar: number[], simdi: number, olaylar: Olay[]) {
  d.eller[kim] = d.eller[kim].filter((k) => !kartlar.includes(k));
  d.yigin.push(...kartlar);
  d.beyan = { o: kim, adet: kartlar.length, deger: d.istenen, kartlar };
  d.gecmis.push({ o: kim, adet: kartlar.length, deger: d.istenen });
  if (d.gecmis.length > 12) d.gecmis.shift();
  d.asama = 'itiraz'; d.gecenler = []; d.basZ = simdi; d.bitis = simdi + ITIRAZ_SURE; d.adim++;
  olaylar.push({ t: 'oynadi', o: kim, adet: kartlar.length, deger: d.istenen });
}

function sureSonu(d: BlofDurum) { return d.asama === 'bitti' ? null : d.bitis; }

function elBaslat(g: { oyuncular: { id: string; bot?: boolean }[]; elNo: number; baslayan: number; rng: Rng; ayar?: { botZorluk?: string } }): BlofDurum {
  const ids = g.oyuncular.map((o) => o.id);
  if (ids.length < 2) throw new Error('Yalancı en az 2 oyuncuyla oynanır.');
  const deste = Array.from({ length: 52 }, (_, i) => i);
  for (let i = deste.length - 1; i > 0; i--) { const j = Math.floor(g.rng() * (i + 1)); [deste[i], deste[j]] = [deste[j], deste[i]]; }
  const dagit = ids.length === 2 ? 26 : 52;
  const eller: Record<string, number[]> = Object.fromEntries(ids.map((o) => [o, [] as number[]]));
  for (let i = 0; i < dagit; i++) eller[ids[i % ids.length]].push(deste[i]);
  for (const o of ids) eller[o] = sirala(eller[o]);
  const simdi = Date.now();
  const z = g.ayar?.botZorluk;
  return {
    tur: 'blof', elNo: g.elNo, oyuncular: ids, botlar: g.oyuncular.filter((o) => o.bot).map((o) => o.id), eller, yigin: [],
    sira: ((g.baslayan % ids.length) + ids.length) % ids.length, istenen: 1, asama: 'oyna', beyan: null, gecenler: [], acilis: null,
    basZ: simdi, bitis: simdi + SIRA_SURE, adim: 0, zorluk: z === 'kolay' || z === 'zor' ? z : 'orta', gecmis: [], kazanan: null, sonuc: null,
  };
}

function uygula(durum: unknown, oyuncu: string, hamle: unknown): { durum: unknown; olaylar: Olay[] } | { hata: string } {
  const d0 = durum as BlofDurum;
  if (!d0 || d0.tur !== 'blof') return { hata: 'Geçersiz durum.' };
  if (d0.asama === 'bitti') return { hata: 'El bitti.' };
  const h = hamle as Partial<BlofHamle> & { z?: number; kartlar?: unknown };
  if (!h || typeof h.t !== 'string') return { hata: 'Geçersiz hamle.' };
  const simdi = typeof h.z === 'number' ? h.z : Date.now();
  const d = kopya(d0);
  const olaylar: Olay[] = [];

  if (h.t === 'sureBitti') {
    if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
    if (d.asama === 'oyna') { const o = siradaki(d); oyna(d, o, [d.eller[o][0]], simdi, olaylar); olaylar.push({ t: 'sureDoldu', o }); }
    else if (d.asama === 'itiraz') kapat(d, simdi, olaylar);
    else {
      const a = d.acilis!;
      if (!a.yalan && !d.eller[a.o].length) bitir(d, a.o, olaylar);
      else siraIlerle(d, simdi, olaylar);
    }
    return { durum: d, olaylar };
  }
  if (!d.oyuncular.includes(oyuncu)) return { hata: 'İzleyiciler oynayamaz.' };
  if (h.t === 'oyna') {
    if (d.asama !== 'oyna') return { hata: 'Şu an kart konmaz.' };
    if (siradaki(d) !== oyuncu) return { hata: 'Sıra sende değil.' };
    const k = Array.isArray(h.kartlar) ? [...new Set(h.kartlar.map(Number))] : [];
    if (k.length < 1 || k.length > 4) return { hata: '1 ile 4 arası kart seç.' };
    if (!k.every((x) => d.eller[oyuncu].includes(x))) return { hata: 'Bu kartlar elinde yok.' };
    oyna(d, oyuncu, k, simdi, olaylar);
    return { durum: d, olaylar };
  }
  if (h.t === 'gec') {
    if (!itirazHakki(d, oyuncu)) return { hata: 'Şu an geçilecek bir şey yok.' };
    d.gecenler.push(oyuncu);
    olaylar.push({ t: 'gecDedi', o: oyuncu });
    if (d.oyuncular.every((o) => o === d.beyan!.o || d.gecenler.includes(o))) kapat(d, simdi, olaylar);
    return { durum: d, olaylar };
  }
  if (h.t === 'yalan') {
    if (!itirazHakki(d, oyuncu)) return { hata: 'Şu an “Yalan!” denemez.' };
    const b = d.beyan!;
    const yalan = b.kartlar.some((x) => kartDeger(x) !== b.deger);
    const alan = yalan ? b.o : oyuncu;
    d.eller[alan] = sirala([...d.eller[alan], ...d.yigin]);
    const adet = d.yigin.length;
    d.yigin = [];
    d.acilis = { o: b.o, itiraz: oyuncu, yalan, kartlar: b.kartlar, deger: b.deger, alan, adet };
    const son = d.gecmis[d.gecmis.length - 1];
    if (son) son.sonuc = yalan ? 'yalan' : 'dogru';
    d.asama = 'acik'; d.basZ = simdi; d.bitis = simdi + ACIK_SURE; d.adim++;
    olaylar.push({ t: 'yalanDedi', o: oyuncu, hedef: b.o, yalan, alan, adet });
    return { durum: d, olaylar };
  }
  return { hata: 'Bilinmeyen hamle.' };
}

function gorunum(durum: unknown, bakan: string | null): BlofGorunum {
  const d = durum as BlofDurum;
  return {
    tur: 'blof', asama: d.asama, sira: d.asama === 'bitti' ? null : siradaki(d), istenen: d.istenen,
    el: bakan && d.eller[bakan] ? d.eller[bakan] : [],
    oyuncular: d.oyuncular.map((o) => ({ id: o, kart: d.eller[o].length })), yigin: d.yigin.length,
    beyan: d.beyan ? { o: d.beyan.o, adet: d.beyan.adet, deger: d.beyan.deger } : null,
    bitis: d.bitis, sure: (d.asama === 'oyna' ? SIRA_SURE : d.asama === 'itiraz' ? ITIRAZ_SURE : ACIK_SURE) / 1000,
    itirazHakkim: !!bakan && itirazHakki(d, bakan), gecenler: d.gecenler, acilis: d.acilis, kazanan: d.kazanan, gecmis: d.gecmis,
  };
}

/* ---------------------------------------------------------------- bot ---------------------------------------------------------------- */

/** Bot ve adım başına sabit sayı [0,1): aynı karar her soruşta aynı çıksın */
function tohum(d: BlofDurum, bot: string, tuz: number): number {
  let h = (d.adim + 1) * 2654435761 + tuz * 40503 + d.elNo;
  for (const ch of bot) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
  return ((h >>> 0) % 10000) / 10000;
}

/** Bot itiraz edecek mi */
export function botItiraz(d: BlofDurum, bot: string): boolean {
  const b = d.beyan;
  if (!b) return false;
  const bende = d.eller[bot].filter((k) => kartDeger(k) === b.deger).length;
  if (bende + b.adet > 4) return true; // kesin yalan
  if (d.zorluk === 'kolay') return tohum(d, bot, 1) < 0.15;
  const kalan = d.eller[b.o].length;
  let p = [0, 0.12, 0.25, 0.45, 0.7][b.adet] + 0.12 * bende;
  if (kalan === 0) p += 0.45; // son kartlarıyla bitiriyor: yakalamaya değer
  else if (kalan <= 2) p += 0.15;
  p -= Math.min(0.2, d.yigin.length * 0.015); // yığın büyükse yanılmak pahalı
  if (d.zorluk === 'zor') p *= 1.1;
  return tohum(d, bot, 1) < Math.max(0.03, Math.min(0.95, p));
}

/** Bot hangi kartları koyar: elindeki istenen değerlerin hepsi (+ bazen bir blöf), yoksa en geç lazım olacak 1–2 kart */
export function botKartlar(d: BlofDurum, bot: string): number[] {
  const el = d.eller[bot];
  const n = d.oyuncular.length;
  // Bu değer bota kaç tur sonra lazım olacak (büyükse önce elden çıkar)
  const ihtiyac = (v: number) => { for (let k = 1; k <= 13; k++) if (((d.istenen - 1 + k * n) % 13) + 1 === v) return k; return 13; };
  const dogru = el.filter((k) => kartDeger(k) === d.istenen);
  const digerleri = el.filter((k) => kartDeger(k) !== d.istenen).sort((a, b) => ihtiyac(kartDeger(b)) - ihtiyac(kartDeger(a)));
  const blofOran = d.zorluk === 'zor' ? 0.3 : d.zorluk === 'kolay' ? 0.1 : 0.2;
  if (dogru.length) {
    const ekle = dogru.length < 4 && digerleri.length && el.length > dogru.length + 1 && tohum(d, bot, 2) < blofOran;
    return ekle ? [...dogru, digerleri[0]] : dogru;
  }
  const iki = digerleri.length >= 3 && tohum(d, bot, 3) < (d.zorluk === 'kolay' ? 0.1 : 0.3);
  return digerleri.slice(0, iki ? 2 : 1);
}

/** Botun düşünme süresi (ms) */
function dusunme(d: BlofDurum, bot: string): number {
  return d.asama === 'itiraz' ? 900 + tohum(d, bot, 4) * 3200 : 1200 + tohum(d, bot, 5) * 1800;
}

function botHamle(durum: unknown, bot: string): BlofHamle | null {
  const d = durum as BlofDurum;
  if (d.asama === 'oyna' && siradaki(d) === bot) {
    if (Date.now() < d.basZ + dusunme(d, bot)) return null;
    return { t: 'oyna', kartlar: botKartlar(d, bot) };
  }
  if (d.asama === 'itiraz' && itirazHakki(d, bot)) {
    if (Date.now() < d.basZ + dusunme(d, bot)) return null;
    return botItiraz(d, bot) ? { t: 'yalan' } : { t: 'gec' };
  }
  return null;
}

export const blofMotor: Motor = {
  tur: 'blof',
  min: 2,
  max: 8,
  elBaslat,
  uygula,
  gorunum: gorunum as unknown as Motor['gorunum'],
  botHamle,
  botZamani(durum) {
    const d = durum as BlofDurum;
    let l: string[] = [];
    if (d.asama === 'oyna') l = d.botlar.includes(siradaki(d)) ? [siradaki(d)] : [];
    else if (d.asama === 'itiraz') l = d.botlar.filter((b) => itirazHakki(d, b));
    const z = l.map((b) => d.basZ + dusunme(d, b)).filter((x) => x > Date.now());
    return z.length ? Math.min(...z) : null;
  },
  sonuc: (durum) => (durum as BlofDurum).sonuc,
  sureSonu: (durum) => sureSonu(durum as BlofDurum),
  saatKaydir(durum, ms) { const d = kopya(durum as BlofDurum); d.bitis += ms; d.basZ += ms; return d; },
};
