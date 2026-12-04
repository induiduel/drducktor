/**
 * Harita Savaşı: Türkiye — 81 il üzerinde bilgiyle toprak kapma ve fetih (2–4 oyuncu, botlarla da). Özgün kurallar:
 *
 *  0) Oyun alanı: 2 komşu bölge (~20 il), 4 bölge (~40 il) ya da bütün Türkiye. Komşuluk gerçek il sınırlarıdır.
 *  1) Başkent: her oyuncu birbirinden en uzak illerden birinde kaleyle başlar (3 can, 1000 puan).
 *  2) Yayılma: herkese aynı SAYISAL soru (eşzamanlı, gizli). En yakın k+1, sonrakiler k, sonuncu (3+ kişide) k−1 il alır;
 *     k boş il sayısıyla büyür (büyük haritada yayılma uzamasın). Seçilen il mümkünse kendi toprağına komşu olmalı.
 *  3) Değer: il 200; nüfusu 1,5 milyonu aşan BÜYÜKŞEHİR 300. Bir coğrafi bölgenin (alandaki) bütün illeri tek elde → +300 bölge bonusu.
 *  4) Savaş: sıradaki oyuncu ya SALDIRIR (komşu düşman ili) ya da TAHKİM eder (kendi sınır iline +100, en çok 500).
 *     Saldırıda saldıran ve savunan aynı ÇOKTAN SEÇMELİ soruyu cevaplar. Yalnız saldıran doğruysa il el değiştirir (+100 değer).
 *     İkisi de doğruysa SAYISAL eşitlik sorusu: yakın olan kazanır; tam eşitlikte KUŞATMA (hedefin komşularından fazlasına sahip olan) kazanır,
 *     o da eşitse savunan. Kaleye kazanılan saldırı 1 can götürür; can bitince sahibi elenir, bütün toprakları saldırana geçer.
 *  5) Joker: herkesin maç boyunca bir "%50" hakkı var (düelloda iki yanlış şık silinir).
 *  6) Savaş turları bitince (ya da tek oyuncu kalınca) toprak değeri + bölge bonusu en yüksek olan kazanır.
 * Sorular: motor/sorular.ts, ortak seçim/bot: motor/soruOrtak.ts. İl verisi: turkiyeIller.json (LISANSLAR.md).
 */
import type { ElSonuc, HaritaGorunum, HaritaHamle, Motor, Olay, Rng } from '../tipler';
import { COKTAN, KATEGORI_AD, SAYISAL } from './sorular';
import { botCoktan, botSayi, kullanimNo, soruSec, yakinlikSirasi, type BotGuc } from './soruOrtak';
import IL_VERI from './turkiyeIller.json';

/* ---------------- il verisi ---------------- */
export type BolgeKod = 'mar' | 'ege' | 'akd' | 'ica' | 'kar' | 'dan' | 'gda';
export interface Il { p: number; ad: string; b: BolgeKod; k: number[]; n: number; x: number; y: number }
export const ILLER = IL_VERI as Il[];
export const IL = (p: number) => ILLER[p - 1];
export const BOLGE_AD: Record<BolgeKod, string> = { mar: 'Marmara', ege: 'Ege', akd: 'Akdeniz', ica: 'İç Anadolu', kar: 'Karadeniz', dan: 'Doğu Anadolu', gda: 'Güneydoğu Anadolu' };
const BOLGELER = Object.keys(BOLGE_AD) as BolgeKod[];
/** Bölge komşuluğu (il sınırlarından türetilir) */
const BOLGE_KOMSU = Object.fromEntries(BOLGELER.map((b) => [b,
  [...new Set(ILLER.filter((i) => i.b === b).flatMap((i) => i.k.map((k) => IL(k).b)).filter((x) => x !== b))]])) as Record<BolgeKod, BolgeKod[]>;

export type HaritaAlan = 'otomatik' | 'bolge2' | 'yarim' | 'tum';
const SURE = { soru: 15_000, sec: 10_000, hedef: 15_000, duello: 15_000, sonuc: 3_500 };
const KALE = 1000, BOLGE = 200, BUYUK = 300, ARTIS = 100, TAVAN = 500, BOLGE_BONUS = 300, BUYUK_NUFUS = 1_500_000;

export interface Hucre { p: number; sahip: string | null; deger: number; kale: boolean }
type Asama = 'yayilma' | 'sec' | 'hedef' | 'duello' | 'esitlik' | 'sonuc' | 'bitti';
export interface HaritaDurum {
  tur: 'harita';
  elNo: number;
  oyuncular: string[];
  botGuc: BotGuc;
  /** Oyun alanındaki iller (plaka); hücre i ↔ alan[i] */
  alan: number[];
  hucreler: Hucre[];
  can: Record<string, number>;
  elenen: string[];
  asama: Asama;
  bitis: number;
  soru: { tip: 'c' | 'n'; i: number; kimler: string[]; bas: number; cevaplar: Record<string, { i?: number; n?: number; z: number }>; joker: Record<string, number[]> } | null;
  kuyruk: string[];
  savasTur: number;
  savasToplam: number;
  saldiranNo: number;
  hedef: { saldiran: string; savunan: string; hucre: number } | null;
  /** %50 jokerini kullananlar */
  jokerKullandi: string[];
  son: { metin: string; kazanan?: string; hucre?: number; dogru?: number | null; cevaplar?: Record<string, { i?: number; n?: number }>; tahkim?: boolean } | null;
  kullanilan: number[];
  sonuc: ElSonuc | null;
}

/* ---------------- oyun alanı ---------------- */
function alanSec(tur: HaritaAlan, n: number, rng: Rng): number[] {
  const t = tur === 'otomatik' ? (n <= 2 ? 'bolge2' : 'yarim') : tur;
  if (t === 'tum') return ILLER.map((i) => i.p);
  const hedef = t === 'bolge2' ? 2 : 4;
  // Rastgele bir bölgeden başlayıp komşu bölgelerle büyüt (bağlı alan)
  for (let deneme = 0; deneme < 20; deneme++) {
    const sec: BolgeKod[] = [BOLGELER[Math.floor(rng() * BOLGELER.length)]];
    while (sec.length < hedef) {
      const aday = [...new Set(sec.flatMap((b) => BOLGE_KOMSU[b]))].filter((b) => !sec.includes(b));
      if (!aday.length) break;
      sec.push(aday[Math.floor(rng() * aday.length)]);
    }
    const iller = ILLER.filter((i) => sec.includes(i.b)).map((i) => i.p);
    if (sec.length === hedef && iller.length >= n * 5) return iller;
  }
  return ILLER.map((i) => i.p);
}

/** Alan içi komşuluk (hücre indeksleri) — alan anahtarıyla önbellek */
const komsuOnbellek = new Map<string, number[][]>();
function komsuTablo(alan: number[]): number[][] {
  const a = alan.join(',');
  let t = komsuOnbellek.get(a);
  if (!t) {
    const yer = new Map(alan.map((p, i) => [p, i]));
    t = alan.map((p) => IL(p).k.map((k) => yer.get(k)).filter((x): x is number => x !== undefined));
    if (komsuOnbellek.size > 50) komsuOnbellek.clear();
    komsuOnbellek.set(a, t);
  }
  return t;
}
export const komsular = (d: { alan: number[] }, i: number) => komsuTablo(d.alan)[i];

/** Alan içi en kısa yol uzaklıkları (BFS) */
function uzakliklar(d: { alan: number[] }, kaynak: number): number[] {
  const u = d.alan.map(() => Infinity); u[kaynak] = 0;
  const q = [kaynak];
  while (q.length) { const x = q.shift()!; for (const k of komsular(d, x)) if (u[k] === Infinity) { u[k] = u[x] + 1; q.push(k); } }
  return u;
}
/** Başkentler: en uzak nokta örneklemesi (ilk başkent rastgele bir uç il) */
export function baskentler(d: { alan: number[] }, n: number, rng: Rng): number[] {
  const tum = d.alan.map((_, i) => i);
  const uc = uzakliklar(d, Math.floor(rng() * tum.length));
  const enUzak = Math.max(...uc.filter(Number.isFinite));
  const adaylar = tum.filter((i) => uc[i] === enUzak);
  const l = [adaylar[Math.floor(rng() * adaylar.length)]];
  const tablo = new Map<number, number[]>([[l[0], uzakliklar(d, l[0])]]);
  while (l.length < n) {
    let en = -1, enP = -1;
    for (const i of tum) {
      if (l.includes(i)) continue;
      const p = Math.min(...l.map((x) => tablo.get(x)![i]));
      if (Number.isFinite(p) && (p > enP || (p === enP && rng() < 0.5))) { en = i; enP = p; }
    }
    if (en < 0) break;
    l.push(en); tablo.set(en, uzakliklar(d, en));
  }
  return l;
}

/* ---------------- yardımcılar ---------------- */
const kopya = (d: HaritaDurum): HaritaDurum => JSON.parse(JSON.stringify(d));
const aktifler = (d: HaritaDurum) => d.oyuncular.filter((o) => !d.elenen.includes(o));
const bos = (d: HaritaDurum) => d.hucreler.map((h, i) => (h.sahip ? -1 : i)).filter((i) => i >= 0);
export const buyuksehir = (p: number) => IL(p).n >= BUYUK_NUFUS;
const tabanDeger = (p: number) => (buyuksehir(p) ? BUYUK : BOLGE);

/** Seçilebilir boş iller: komşu varsa yalnız komşular */
export function secilebilir(d: HaritaDurum, o: string): number[] {
  const b = bos(d);
  const komsu = b.filter((i) => komsular(d, i).some((k) => d.hucreler[k].sahip === o));
  return komsu.length ? komsu : b;
}
/** Saldırılabilir: kendi toprağına komşu düşman illeri */
export function hedefler(d: HaritaDurum, o: string): number[] {
  return d.hucreler.map((h, i) => (h.sahip && h.sahip !== o && komsular(d, i).some((k) => d.hucreler[k].sahip === o) ? i : -1)).filter((i) => i >= 0);
}
/** Tahkim edilebilir: başkasına komşu, değeri tavanın altındaki kendi illerin (kale hariç) */
export function tahkimler(d: HaritaDurum, o: string): number[] {
  return d.hucreler.map((h, i) => (h.sahip === o && !h.kale && h.deger < TAVAN && komsular(d, i).some((k) => d.hucreler[k].sahip !== o) ? i : -1)).filter((i) => i >= 0);
}
/** Alandaki bölgeler ve tam sahibi (bonus) */
export function bolgeDurumu(d: HaritaDurum): { b: BolgeKod; iller: number[]; sahip: string | null }[] {
  const l: { b: BolgeKod; iller: number[]; sahip: string | null }[] = [];
  for (const b of BOLGELER) {
    const iller = d.hucreler.map((h, i) => (IL(h.p).b === b ? i : -1)).filter((i) => i >= 0);
    if (!iller.length) continue;
    const s = d.hucreler[iller[0]].sahip;
    l.push({ b, iller, sahip: s && iller.every((i) => d.hucreler[i].sahip === s) ? s : null });
  }
  return l;
}
export function toprakPuani(d: HaritaDurum, o: string) {
  const t = d.hucreler.reduce((s, h) => s + (h.sahip === o ? h.deger : 0), 0);
  return t + bolgeDurumu(d).filter((x) => x.sahip === o).length * BOLGE_BONUS;
}
const saldiran = (d: HaritaDurum) => { const a = aktifler(d); return a[d.saldiranNo % a.length]; };
export const kusatma = (d: HaritaDurum, o: string, hucre: number) => komsular(d, hucre).filter((k) => d.hucreler[k].sahip === o).length;
const ilAd = (d: HaritaDurum, i: number) => IL(d.hucreler[i].p).ad;

/** Zorluk ilerler: yayılmada kolay–orta, savaşın ilk yarısında orta, son yarısında orta–zor */
function zorluk(d: HaritaDurum): number[] {
  if (d.asama === 'yayilma' || (d.savasTur === 0 && !d.hedef)) return [1, 2];
  return d.savasTur < d.savasToplam / 2 ? [2] : [2, 3];
}
function soruAc(d: HaritaDurum, tip: 'c' | 'n', kimler: string[], simdi: number, rng: Rng) {
  const i = soruSec(tip, rng, d.kullanilan, undefined, zorluk(d));
  d.kullanilan.push(kullanimNo(tip, i));
  d.soru = { tip, i, kimler, bas: simdi, cevaplar: {}, joker: {} };
}

function yayilmaAc(d: HaritaDurum, simdi: number, rng: Rng) {
  d.asama = 'yayilma'; soruAc(d, 'n', aktifler(d), simdi, rng); d.bitis = simdi + SURE.soru;
}

function savasAc(d: HaritaDurum, simdi: number): Olay[] {
  for (let deneme = 0; deneme < d.oyuncular.length + 1; deneme++) {
    if (d.savasTur >= d.savasToplam || aktifler(d).length < 2) return bitir(d);
    const s = saldiran(d);
    if (hedefler(d, s).length || tahkimler(d, s).length) { d.asama = 'hedef'; d.hedef = null; d.soru = null; d.bitis = simdi + SURE.hedef; return [{ t: 'siraSaldiri', o: s }]; }
    d.saldiranNo++; d.savasTur++;
  }
  return bitir(d);
}

function bitir(d: HaritaDurum): Olay[] {
  d.asama = 'bitti'; d.soru = null; d.hedef = null;
  const p = Object.fromEntries(d.oyuncular.map((o) => [o, toprakPuani(d, o)]));
  const enCok = Math.max(...Object.values(p));
  const kazananlar = enCok > 0 ? d.oyuncular.filter((o) => p[o] === enCok) : [];
  const bolgeler = bolgeDurumu(d);
  d.sonuc = {
    neden: kazananlar.length === 1 ? 'bitti' : 'berabere', kazananlar: kazananlar.length === 1 ? kazananlar : [],
    satirlar: d.oyuncular.map((o) => {
      const il = d.hucreler.filter((h) => h.sahip === o).length;
      const bb = bolgeler.filter((x) => x.sahip === o).map((x) => BOLGE_AD[x.b]);
      return { id: o, puan: p[o], kalan: il, kazandi: kazananlar.length === 1 && kazananlar[0] === o, cezalar: [], aciklama: `${il} il${bb.length ? ` · ${bb.join(', ')} bölgesi` : ''} · ${p[o]} puan${d.elenen.includes(o) ? ' · elendi' : ''}` };
    }),
  };
  return [{ t: 'elBitti' }];
}

/** Yayılma sorusu çözümü → seçim kuyruğu (k+1 / k / k−1) */
function yayilmaCoz(d: HaritaDurum, simdi: number, rng: Rng): Olay[] {
  const s = SAYISAL[d.soru!.i];
  const cevaplar = Object.entries(d.soru!.cevaplar).filter(([, c]) => typeof c.n === 'number').map(([o, c]) => ({ o, n: c.n!, z: c.z }));
  const sira = yakinlikSirasi(s.n, cevaplar).map((x) => x.o);
  for (const o of aktifler(d)) if (!sira.includes(o)) sira.push(o); // cevap vermeyen sona
  const n = sira.length;
  const k = Math.max(1, Math.round(bos(d).length / (n * 6)));
  d.kuyruk = sira.flatMap((o, j) => Array<string>(j === 0 ? k + 1 : j === n - 1 && n >= 3 ? k - 1 : k).fill(o));
  d.son = { metin: `Doğru cevap ${s.n.toLocaleString('tr-TR')} ${s.b}`.trim(), kazanan: sira[0], dogru: s.n, cevaplar: Object.fromEntries(Object.entries(d.soru!.cevaplar).map(([o, c]) => [o, { n: c.n }])) };
  d.soru = null;
  return [{ t: 'yayilmaSonuc', o: sira[0] }, ...secSonraki(d, simdi, rng)];
}

function secSonraki(d: HaritaDurum, simdi: number, rng: Rng): Olay[] {
  if (!bos(d).length) { d.kuyruk = []; return savasAc(d, simdi); }
  if (!d.kuyruk.length) { yayilmaAc(d, simdi, rng); return [{ t: 'yeniSoru' }]; }
  d.asama = 'sec'; d.bitis = simdi + SURE.sec;
  return [{ t: 'secSira', o: d.kuyruk[0] }];
}

function ilAl(d: HaritaDurum, o: string, i: number, simdi: number, rng: Rng): Olay[] {
  const onceki = bolgeDurumu(d).filter((x) => x.sahip === o).length;
  d.hucreler[i] = { ...d.hucreler[i], sahip: o, deger: tabanDeger(d.hucreler[i].p), kale: false };
  d.kuyruk.shift();
  const olaylar: Olay[] = [{ t: 'bolgeAldi', o, hucre: i }];
  if (bolgeDurumu(d).filter((x) => x.sahip === o).length > onceki) olaylar.push({ t: 'bolgeBonus', o });
  return [...olaylar, ...secSonraki(d, simdi, rng)];
}

/** Düello sonucu */
function duelloBitir(d: HaritaDurum, saldiranKazandi: boolean, simdi: number, metin: string): Olay[] {
  const { saldiran: s, savunan: v, hucre } = d.hedef!;
  const h = d.hucreler[hucre];
  const olaylar: Olay[] = [];
  const onceki = bolgeDurumu(d).filter((x) => x.sahip === s).length;
  if (saldiranKazandi) {
    if (h.kale) {
      d.can[v] = (d.can[v] || 1) - 1;
      olaylar.push({ t: 'kaleVuruldu', o: s, hedef: v, can: d.can[v] });
      if (d.can[v] <= 0) {
        for (const x of d.hucreler) if (x.sahip === v) { x.sahip = s; if (x.kale) { x.kale = false; x.deger = TAVAN; } }
        d.elenen.push(v);
        olaylar.push({ t: 'elendi', o: v, kim: s });
      }
    } else {
      d.hucreler[hucre] = { ...h, sahip: s, deger: Math.min(TAVAN, h.deger + ARTIS), kale: false };
      olaylar.push({ t: 'fethetti', o: s, hucre });
    }
    if (bolgeDurumu(d).filter((x) => x.sahip === s).length > onceki) olaylar.push({ t: 'bolgeBonus', o: s });
  } else {
    if (!h.kale) h.deger = Math.min(TAVAN, h.deger + ARTIS);
    olaylar.push({ t: 'savundu', o: v, hucre });
  }
  d.son = { ...(d.son || { metin: '' }), metin, kazanan: saldiranKazandi ? s : v, hucre };
  d.asama = 'sonuc'; d.soru = null; d.bitis = simdi + SURE.sonuc;
  d.saldiranNo = aktifler(d).indexOf(s) + 1; d.savasTur++;
  return olaylar;
}

function duelloCoz(d: HaritaDurum, simdi: number, rng: Rng): Olay[] {
  const q = d.soru!;
  const { saldiran: s, savunan: v, hucre } = d.hedef!;
  if (q.tip === 'c') {
    const dogru = COKTAN[q.i].d;
    const sd = q.cevaplar[s]?.i === dogru, vd = q.cevaplar[v]?.i === dogru;
    d.son = { metin: '', dogru, cevaplar: Object.fromEntries(Object.entries(q.cevaplar).map(([o, c]) => [o, { i: c.i }])) };
    if (sd && vd) { d.asama = 'esitlik'; soruAc(d, 'n', [s, v], simdi, rng); d.bitis = simdi + SURE.duello; return [{ t: 'esitlik' }]; }
    return duelloBitir(d, sd && !vd, simdi, sd ? `${ilAd(d, hucre)}: saldıran bildi, savunan bilemedi.` : vd ? `${ilAd(d, hucre)} savunuldu: saldırı püskürtüldü.` : `İkisi de bilemedi: ${ilAd(d, hucre)} yerinde kalır.`);
  }
  const n = SAYISAL[q.i];
  const fs = q.cevaplar[s]?.n, fv = q.cevaplar[v]?.n;
  const ks = kusatma(d, s, hucre), kv = kusatma(d, v, hucre);
  const ds = fs === undefined ? Infinity : Math.abs(fs - n.n), dv = fv === undefined ? Infinity : Math.abs(fv - n.n);
  const esit = ds === dv && ds !== Infinity;
  const saldiranKazandi = ds < dv || (esit && ks > kv);
  d.son = { metin: '', dogru: n.n, cevaplar: Object.fromEntries(Object.entries(q.cevaplar).map(([o, c]) => [o, { n: c.n }])) };
  const not = esit ? (ks > kv ? ' · eşit tahmin: kuşatma saldırana' : ' · eşit tahmin: savunan üstün') : '';
  return duelloBitir(d, saldiranKazandi, simdi, `Eşitlik sorusu: doğru ${n.n.toLocaleString('tr-TR')} ${n.b}`.trim() + not);
}

function saldiriBaslat(d: HaritaDurum, o: string, i: number, simdi: number, rng: Rng): Olay[] {
  d.hedef = { saldiran: o, savunan: d.hucreler[i].sahip!, hucre: i };
  d.asama = 'duello'; soruAc(d, 'c', [o, d.hedef.savunan], simdi, rng); d.bitis = simdi + SURE.duello;
  return [{ t: 'saldiri', o, hucre: i }];
}
function tahkimEt(d: HaritaDurum, o: string, i: number, simdi: number): Olay[] {
  d.hucreler[i].deger = Math.min(TAVAN, d.hucreler[i].deger + ARTIS);
  d.hedef = null;
  d.son = { metin: `${ilAd(d, i)} tahkim edildi (+${ARTIS}).`, kazanan: o, hucre: i, tahkim: true };
  d.asama = 'sonuc'; d.soru = null; d.bitis = simdi + SURE.sonuc;
  d.saldiranNo = aktifler(d).indexOf(o) + 1; d.savasTur++;
  return [{ t: 'tahkim', o, hucre: i }];
}
/** %50: doğru dışındaki üç şıktan ikisi silinir */
function jokerSil(d: HaritaDurum, rng: Rng): number[] {
  const yanlis = [0, 1, 2, 3].filter((i) => i !== COKTAN[d.soru!.i].d);
  const kalan = Math.floor(rng() * 3);
  return yanlis.filter((_, k) => k !== kalan);
}

/* ---------------- bot ---------------- */
function botStrateji(d: HaritaDurum, bot: string, rng: Rng): HaritaHamle {
  const h = hedefler(d, bot);
  const t = tahkimler(d, bot);
  const bolgeler = bolgeDurumu(d);
  // Hedef puanı: değer + bölge tamamlama/bozma + kuşatma; kale yalnız canı azsa öncelikli
  const deger = (i: number) => {
    const x = d.hucreler[i];
    if (x.kale) return (d.can[x.sahip!] <= 1 ? 900 : 120) + kusatma(d, bot, i) * 40;
    const ayni = bolgeler.find((y) => y.b === IL(x.p).b)!;
    const eksik = ayni.iller.filter((j) => d.hucreler[j].sahip !== bot).length;
    return x.deger * 0.7 + (eksik === 1 ? 400 : 0) + (ayni.sahip && ayni.sahip !== bot ? 250 : 0) + kusatma(d, bot, i) * 60;
  };
  const tehdit = (i: number) => komsular(d, i).filter((k) => d.hucreler[k].sahip && d.hucreler[k].sahip !== bot).length;
  const enTehdit = () => t.reduce((a, b) => (tehdit(b) > tehdit(a) ? b : a), t[0]);
  if (h.length) {
    if (t.length && rng() < (d.botGuc === 'kolay' ? 0.35 : 0.15)) return { t: 'tahkim', hucre: enTehdit() };
    return { t: 'saldir', hucre: h.reduce((a, b) => (deger(b) > deger(a) ? b : a), h[0]) };
  }
  return { t: 'tahkim', hucre: enTehdit() };
}

/* ---------------- motor ---------------- */
export const haritaMotor: Motor = {
  tur: 'harita',
  min: 2,
  max: 4,

  elBaslat({ oyuncular, elNo, rng, ayar }) {
    const ids = oyuncular.map((o) => o.id);
    const alanTur = (['bolge2', 'yarim', 'tum'] as const).find((x) => x === ayar?.haritaAlan) || 'otomatik';
    const alan = alanSec(alanTur, ids.length, rng);
    const d: HaritaDurum = {
      tur: 'harita', elNo, oyuncular: ids,
      botGuc: (['kolay', 'orta', 'zor'] as const).find((z) => z === ayar?.botZorluk) || 'orta',
      alan, hucreler: alan.map((p) => ({ p, sahip: null, deger: 0, kale: false })), can: Object.fromEntries(ids.map((o) => [o, 3])), elenen: [], asama: 'yayilma', bitis: 0, soru: null, kuyruk: [],
      savasTur: 0, savasToplam: ids.length * ([2, 3, 4].includes(Number(ayar?.haritaTur)) ? Number(ayar!.haritaTur) : 3), saldiranNo: (elNo - 1) % ids.length,
      hedef: null, jokerKullandi: [], son: null, kullanilan: [], sonuc: null,
    };
    baskentler(d, ids.length, rng).forEach((i, k) => { d.hucreler[i] = { ...d.hucreler[i], sahip: ids[k], deger: KALE, kale: true }; });
    yayilmaAc(d, Date.now(), rng);
    return d;
  },

  uygula(durum, oyuncu, hamle, rng) {
    const d0 = durum as HaritaDurum;
    const h = hamle as HaritaHamle & { z?: number };
    if (!h || typeof h !== 'object') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'El bitti.' };
    const d = kopya(d0);
    const simdi = typeof h.z === 'number' ? h.z : Date.now();

    if (h.t === 'sureBitti') {
      if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
      switch (d.asama) {
        case 'yayilma': return { durum: d, olaylar: yayilmaCoz(d, simdi, rng) };
        case 'sec': {
          // Süre doldu: kendi toprağına en bitişik il (oyuncuya en az zarar)
          const o = d.kuyruk[0], l = secilebilir(d, o);
          const en = l.reduce((a, b) => (kusatma(d, o, b) > kusatma(d, o, a) ? b : a), l[Math.floor(rng() * l.length)]);
          return { durum: d, olaylar: ilAl(d, o, en, simdi, rng) };
        }
        case 'hedef': {
          const s = saldiran(d), l = hedefler(d, s);
          if (l.length) return { durum: d, olaylar: saldiriBaslat(d, s, l[Math.floor(rng() * l.length)], simdi, rng) };
          const t = tahkimler(d, s);
          return { durum: d, olaylar: tahkimEt(d, s, t[Math.floor(rng() * t.length)], simdi) };
        }
        case 'duello': case 'esitlik': return { durum: d, olaylar: duelloCoz(d, simdi, rng) };
        case 'sonuc': return { durum: d, olaylar: savasAc(d, simdi) };
        default: return { hata: 'Süre bitmedi.' };
      }
    }

    switch (h.t) {
      case 'cevap': {
        const q = d.soru;
        if (!q || !['yayilma', 'duello', 'esitlik'].includes(d.asama)) return { hata: 'Şu an soru yok.' };
        if (!q.kimler.includes(oyuncu)) return { hata: 'Bu soruyu sen cevaplamıyorsun.' };
        if (q.cevaplar[oyuncu]) return { hata: 'Cevabını verdin.' };
        if (q.tip === 'c') {
          const i = Number(h.i);
          if (![0, 1, 2, 3].includes(i) || q.joker[oyuncu]?.includes(i)) return { hata: 'Bir şık seç.' };
          q.cevaplar[oyuncu] = { i, z: simdi };
        } else { const n = Number(h.n); if (!Number.isFinite(n) || Math.abs(n) > 1e9) return { hata: 'Bir sayı yaz.' }; q.cevaplar[oyuncu] = { n, z: simdi }; }
        const olaylar: Olay[] = [{ t: 'cevapladi', o: oyuncu }];
        if (q.kimler.every((o) => q.cevaplar[o])) olaylar.push(...(d.asama === 'yayilma' ? yayilmaCoz(d, simdi, rng) : duelloCoz(d, simdi, rng)));
        return { durum: d, olaylar };
      }
      case 'joker': {
        const q = d.soru;
        if (!q || q.tip !== 'c' || d.asama !== 'duello' || !q.kimler.includes(oyuncu)) return { hata: '%50 yalnız düello sorusunda kullanılır.' };
        if (d.jokerKullandi.includes(oyuncu)) return { hata: '%50 hakkını kullandın.' };
        if (q.cevaplar[oyuncu]) return { hata: 'Cevabını verdin.' };
        d.jokerKullandi.push(oyuncu);
        q.joker[oyuncu] = jokerSil(d, rng);
        return { durum: d, olaylar: [{ t: 'joker', o: oyuncu }] };
      }
      case 'sec': {
        if (d.asama !== 'sec' || d.kuyruk[0] !== oyuncu) return { hata: 'Sıra sende değil.' };
        const i = Number(h.hucre);
        if (!secilebilir(d, oyuncu).includes(i)) return { hata: 'Bu ili alamazsın: toprağına komşu boş bir il seç.' };
        return { durum: d, olaylar: ilAl(d, oyuncu, i, simdi, rng) };
      }
      case 'saldir': {
        if (d.asama !== 'hedef' || saldiran(d) !== oyuncu) return { hata: 'Saldırı sırası sende değil.' };
        const i = Number(h.hucre);
        if (!hedefler(d, oyuncu).includes(i)) return { hata: 'Yalnız toprağına komşu düşman iline saldırabilirsin.' };
        return { durum: d, olaylar: saldiriBaslat(d, oyuncu, i, simdi, rng) };
      }
      case 'tahkim': {
        if (d.asama !== 'hedef' || saldiran(d) !== oyuncu) return { hata: 'Sıra sende değil.' };
        const i = Number(h.hucre);
        if (!tahkimler(d, oyuncu).includes(i)) return { hata: 'Yalnız sınırdaki kendi ilini (kale hariç, 500 altı) tahkim edebilirsin.' };
        return { durum: d, olaylar: tahkimEt(d, oyuncu, i, simdi) };
      }
      default:
        return { hata: 'Bilinmeyen hamle.' };
    }
  },

  gorunum(durum, bakan): HaritaGorunum {
    const d = durum as HaritaDurum;
    const q = d.soru;
    const c = q?.tip === 'c' ? COKTAN[q.i] : null;
    const n = q?.tip === 'n' ? SAYISAL[q.i] : null;
    const sira = d.asama === 'sec' ? d.kuyruk[0] : d.asama === 'hedef' ? saldiran(d) : d.asama === 'bitti' ? null : d.oyuncular[0];
    const benSirada = !!bakan && d.asama === 'hedef' && saldiran(d) === bakan;
    return {
      tur: 'harita', asama: d.asama, sira, alan: d.alan,
      hucreler: d.hucreler, can: d.can, elenen: d.elenen, oyuncular: d.oyuncular,
      puan: Object.fromEntries(d.oyuncular.map((o) => [o, toprakPuani(d, o)])),
      bolgeler: bolgeDurumu(d).map((x) => ({ b: x.b, ad: BOLGE_AD[x.b], iller: x.iller, sahip: x.sahip })),
      bitis: d.bitis, sure: d.asama === 'sonuc' ? SURE.sonuc / 1000 : d.asama === 'sec' ? SURE.sec / 1000 : 15,
      soru: q ? {
        tip: q.tip, metin: (c || n)!.s, kategori: KATEGORI_AD[(c || n)!.k], siklar: c ? c.c : null, birim: n ? n.b : null,
        kimler: q.kimler, cevapladi: Object.keys(q.cevaplar),
        benim: bakan && q.cevaplar[bakan] ? { i: q.cevaplar[bakan].i, n: q.cevaplar[bakan].n } : null,
        silinen: bakan ? q.joker[bakan] || [] : [],
      } : null,
      jokerVar: !!bakan && d.oyuncular.includes(bakan) && !d.jokerKullandi.includes(bakan),
      kuyruk: d.kuyruk.slice(0, 8),
      secilebilir: bakan && d.asama === 'sec' && d.kuyruk[0] === bakan ? secilebilir(d, bakan) : [],
      hedefler: benSirada ? hedefler(d, bakan!) : [],
      tahkimler: benSirada ? tahkimler(d, bakan!) : [],
      hedef: d.hedef ? { ...d.hedef, kusatma: [kusatma(d, d.hedef.saldiran, d.hedef.hucre), kusatma(d, d.hedef.savunan, d.hedef.hucre)] } : null,
      son: d.son,
      savasTur: Math.min(d.savasTur + 1, d.savasToplam), savasToplam: d.savasToplam, savasta: ['hedef', 'duello', 'esitlik', 'sonuc'].includes(d.asama) || (d.asama === 'bitti' && d.savasTur > 0),
    };
  },

  botHamle(durum, bot, rng) {
    const d = durum as HaritaDurum;
    if (d.soru && d.soru.kimler.includes(bot) && !d.soru.cevaplar[bot]) {
      const q = d.soru;
      // Kale düellosunda %50'yi kullanır
      if (q.tip === 'c' && d.asama === 'duello' && !d.jokerKullandi.includes(bot) && d.hedef && d.hucreler[d.hedef.hucre].kale && Date.now() > q.bas + 1500) return { t: 'joker' };
      if (Date.now() < q.bas + dusunme(d, bot)) return null;
      if (q.tip === 'c') {
        const s = COKTAN[q.i], sil = q.joker[bot] || [];
        let i = botCoktan(s.d, s.z, d.botGuc, rng);
        if (sil.includes(i)) i = rng() < 0.5 ? s.d : [0, 1, 2, 3].find((x) => x !== s.d && !sil.includes(x))!;
        return { t: 'cevap', i };
      }
      return { t: 'cevap', n: botSayi(SAYISAL[q.i].n, d.botGuc, rng) };
    }
    if (d.asama === 'sec' && d.kuyruk[0] === bot) {
      const l = secilebilir(d, bot);
      const bolgeler = bolgeDurumu(d);
      // Kendi toprağına bitişik, büyükşehir ve bölgesini tamamlayan iller önce
      const puan = (i: number) => {
        const b = bolgeler.find((x) => x.b === IL(d.hucreler[i].p).b)!;
        const eksik = b.iller.filter((j) => d.hucreler[j].sahip !== bot).length;
        return kusatma(d, bot, i) * 3 + komsular(d, i).filter((k) => !d.hucreler[k].sahip).length + (buyuksehir(d.hucreler[i].p) ? 3 : 0) + (eksik === 1 ? 6 : 0) + rng();
      };
      return { t: 'sec', hucre: l.reduce((en, i) => (puan(i) > puan(en) ? i : en), l[0]) };
    }
    if (d.asama === 'hedef' && saldiran(d) === bot) return botStrateji(d, bot, rng);
    return null;
  },
  botZamani(durum) {
    const d = durum as HaritaDurum;
    if (!d.soru) return null;
    const l = d.soru.kimler.filter((o) => !d.soru!.cevaplar[o]).map((o) => d.soru!.bas + dusunme(d, o)).filter((z) => z > Date.now());
    return l.length ? Math.min(...l) : null;
  },
  sonuc(durum) { return (durum as HaritaDurum).sonuc; },
  sureSonu(durum) { const d = durum as HaritaDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as HaritaDurum); d.bitis += ms; if (d.soru) d.soru.bas += ms; return d; },
};

function dusunme(d: HaritaDurum, o: string): number {
  let h = (d.kullanilan.length + 1) * 2654435761;
  for (const ch of o) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return 2500 + ((h >>> 0) % 7000);
}
