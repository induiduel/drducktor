/**
 * Satranç — saf kural motoru (2 oyuncu, FIDE kuralları; hamle üreteci bu dosyada).
 * Kare dizini i = satır * 8 + sütun; satır 0 = 8. yatay (siyahın arka sırası), sütun 0 = a. Taşlar: beyaz büyük harf
 * (P N B R Q K), siyah küçük harf, '' boş. Başlayan oyuncu beyazdır (her elde değişir).
 * Kurallar: rok (şah ve kale oynamamış, ara kareler boş, şah çekili değil ve geçtiği kare tehdit altında değil),
 *   geçerken alma, terfi (vezir/kale/fil/at seçilir), şah çekilen şahını kurtarmalı; mat → kazanır, pat → berabere.
 *   Berabere: 50 hamle kuralı (100 yarım hamle alma ya da piyon hamlesi yok), üç kez aynı konum, yetersiz taş
 *   (Ş-Ş, Ş+F/A-Ş, aynı renk karelerde fillerle Ş+F-Ş+F). Süreli oyunda süresi biten kaybeder (rakibinin mat edecek
 *   taşı yoksa berabere).
 * Bot: alfa-beta + yalnız almalara bakan sakinleştirme araması; kolay 1, orta 2, zor 3 kat (düğüm bütçeli).
 */
import type { BotZorluk, ElSonuc, Motor, OdaAyar, Olay, Rng, Takim } from '../tipler';

export type SatrancRenk = 'w' | 'b';
export type Terfi = 'Q' | 'R' | 'B' | 'N';
export interface SatrancAdim { k: number; h: number; terfi?: Terfi }
export type SatrancHamle = { t: 'oyna'; k: number; h: number; terfi?: Terfi; z?: number } | { t: 'teslim' } | { t: 'sureBitti'; z?: number }
  | { t: 'beraberlikTeklif' } | { t: 'beraberlikKabul' } | { t: 'beraberlikRed' };

/** Aynı oyuncu yeni beraberlik teklifi için en az bu kadar kendi hamlesini oynamış olmalı (ısrar/spam olmasın) */
export const BERABERLIK_ARALIK = 5;

export interface SatrancGorunum {
  tur: 'satranc';
  elNo: number;
  sira: string;
  tahta: string[];
  renkler: Record<string, SatrancRenk>;
  /** Bakanın sırasıysa yasal hamleler */
  yasal: SatrancAdim[];
  son: SatrancAdim | null;
  /** Şahı çekilen şahın karesi */
  sah: number | null;
  /** Hamle kaydı (Türkçe kısa gösterim: Ş V K F A) */
  kayit: string[];
  /** Alınan taşlar: renge göre (o rengin kaybettikleri) */
  alinan: Record<SatrancRenk, string[]>;
  saat: { kalan: Record<SatrancRenk, number>; gecen: number } | null;
  bitti: boolean;
  aciklama: string | null;
  /** Bekleyen beraberlik teklifi: teklif edenin rengi (yoksa null) */
  teklif: SatrancRenk | null;
  /** Bakan şu an beraberlik teklif edebilir mi */
  teklifEdebilir: boolean;
}

export interface Konum {
  tahta: string[];
  sira: SatrancRenk;
  /** Rok hakları: 'KQkq' alt kümesi */
  rok: string;
  /** Geçerken alma karesi (yoksa −1) */
  ep: number;
}

export interface SatrancDurum extends Konum {
  tur: 'satranc';
  elNo: number;
  /** [beyaz, siyah] */
  oyuncular: [string, string];
  yarim: number;
  /** Konum imzaları (üç kez tekrar için) */
  gecmis: string[];
  kayit: string[];
  son: SatrancAdim | null;
  saat: { kalan: Record<SatrancRenk, number>; sonZ: number } | null;
  zorluk: BotZorluk;
  sonuc: ElSonuc | null;
  /** Bekleyen beraberlik teklifi (teklif edenin rengi); eski kayıtlarda yok */
  teklif?: SatrancRenk | null;
  /** Renge göre son teklifin yapıldığı kayıt uzunluğu (yarım hamle sayısı) */
  sonTeklif?: Partial<Record<SatrancRenk, number>>;
}

const karsi = (r: SatrancRenk): SatrancRenk => (r === 'w' ? 'b' : 'w');
export const renkOf = (p: string): SatrancRenk | null => (!p ? null : p === p.toUpperCase() ? 'w' : 'b');
const tip = (p: string) => p.toUpperCase();
const icinde = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;
const AT: [number, number][] = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const SAH: [number, number][] = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DUZ: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const CAPRAZ: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

export function satrancBaslangic(): Konum {
  const t: string[] = Array(64).fill('');
  const arka = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) { t[c] = arka[c].toLowerCase(); t[8 + c] = 'p'; t[48 + c] = 'P'; t[56 + c] = arka[c]; }
  return { tahta: t, sira: 'w', rok: 'KQkq', ep: -1 };
}

/** FEN'in ilk dört alanından konum (sınama için) */
export function fenden(fen: string): Konum {
  const [yer, sira, rok, ep] = fen.trim().split(/\s+/);
  const t: string[] = [];
  for (const ch of yer.replace(/\//g, '')) { if (/\d/.test(ch)) for (let i = 0; i < Number(ch); i++) t.push(''); else t.push(ch); }
  const epi = !ep || ep === '-' ? -1 : (8 - Number(ep[1])) * 8 + (ep.charCodeAt(0) - 97);
  return { tahta: t, sira: sira === 'b' ? 'b' : 'w', rok: !rok || rok === '-' ? '' : rok, ep: epi };
}

/** sq karesi `renk` tarafından tehdit ediliyor mu */
export function tehditte(t: string[], sq: number, renk: SatrancRenk): boolean {
  const r = Math.floor(sq / 8), c = sq % 8;
  const benim = (p: string, ...tipler: string[]) => !!p && renkOf(p) === renk && tipler.includes(tip(p));
  // piyon: beyaz piyon aşağıdan (satır+1) tehdit eder
  const pr = renk === 'w' ? r + 1 : r - 1;
  for (const dc of [-1, 1]) if (icinde(pr, c + dc) && benim(t[pr * 8 + c + dc], 'P')) return true;
  for (const [dr, dc] of AT) if (icinde(r + dr, c + dc) && benim(t[(r + dr) * 8 + c + dc], 'N')) return true;
  for (const [dr, dc] of SAH) if (icinde(r + dr, c + dc) && benim(t[(r + dr) * 8 + c + dc], 'K')) return true;
  const kay = (yonler: [number, number][], tipler: string[]) => {
    for (const [dr, dc] of yonler) {
      let rr = r + dr, cc = c + dc;
      while (icinde(rr, cc)) {
        const p = t[rr * 8 + cc];
        if (p) { if (benim(p, ...tipler)) return true; break; }
        rr += dr; cc += dc;
      }
    }
    return false;
  };
  return kay(DUZ, ['R', 'Q']) || kay(CAPRAZ, ['B', 'Q']);
}

const sahKaresi = (t: string[], renk: SatrancRenk) => t.indexOf(renk === 'w' ? 'K' : 'k');
export const sahCekili = (k: Konum) => { const s = sahKaresi(k.tahta, k.sira); return s >= 0 && tehditte(k.tahta, s, karsi(k.sira)); };

/** Kurala uygunluk denetlenmemiş hamleler */
function sozdeHamleler(k: Konum): SatrancAdim[] {
  const t = k.tahta, renk = k.sira, r: SatrancAdim[] = [];
  const ekle = (a: number, b: number) => {
    if (tip(t[a]) === 'P' && (b < 8 || b >= 56)) for (const terfi of ['Q', 'R', 'B', 'N'] as Terfi[]) r.push({ k: a, h: b, terfi });
    else r.push({ k: a, h: b });
  };
  for (let i = 0; i < 64; i++) {
    const p = t[i];
    if (!p || renkOf(p) !== renk) continue;
    const sr = Math.floor(i / 8), sc = i % 8, T = tip(p);
    if (T === 'P') {
      const dr = renk === 'w' ? -1 : 1, bas = renk === 'w' ? 6 : 1;
      const bir = (sr + dr) * 8 + sc;
      if (icinde(sr + dr, sc) && !t[bir]) {
        ekle(i, bir);
        const iki = (sr + 2 * dr) * 8 + sc;
        if (sr === bas && !t[iki]) r.push({ k: i, h: iki });
      }
      for (const dc of [-1, 1]) {
        if (!icinde(sr + dr, sc + dc)) continue;
        const h = (sr + dr) * 8 + sc + dc;
        if ((t[h] && renkOf(t[h]) !== renk) || h === k.ep) ekle(i, h);
      }
    } else if (T === 'N' || T === 'K') {
      for (const [dr, dc] of T === 'N' ? AT : SAH) {
        if (!icinde(sr + dr, sc + dc)) continue;
        const h = (sr + dr) * 8 + sc + dc;
        if (!t[h] || renkOf(t[h]) !== renk) r.push({ k: i, h });
      }
      if (T === 'K') {
        const hak = renk === 'w' ? ['K', 'Q'] : ['k', 'q'], ev = renk === 'w' ? 60 : 4, rak = karsi(renk);
        if (i === ev && !tehditte(t, ev, rak)) {
          if (k.rok.includes(hak[0]) && !t[ev + 1] && !t[ev + 2] && t[ev + 3] === (renk === 'w' ? 'R' : 'r') && !tehditte(t, ev + 1, rak)) r.push({ k: i, h: ev + 2 });
          if (k.rok.includes(hak[1]) && !t[ev - 1] && !t[ev - 2] && !t[ev - 3] && t[ev - 4] === (renk === 'w' ? 'R' : 'r') && !tehditte(t, ev - 1, rak)) r.push({ k: i, h: ev - 2 });
        }
      }
    } else {
      const yonler = T === 'R' ? DUZ : T === 'B' ? CAPRAZ : [...DUZ, ...CAPRAZ];
      for (const [dr, dc] of yonler) {
        let rr = sr + dr, cc = sc + dc;
        while (icinde(rr, cc)) {
          const h = rr * 8 + cc;
          if (t[h]) { if (renkOf(t[h]) !== renk) r.push({ k: i, h }); break; }
          r.push({ k: i, h });
          rr += dr; cc += dc;
        }
      }
    }
  }
  return r;
}

/** Hamleyi uygula (yasallık denetlemeden); girdi değişmez */
export function konumUygula(k: Konum, m: SatrancAdim): Konum {
  const t = k.tahta.slice(), p = t[m.k], renk = k.sira, T = tip(p);
  let ep = -1, rok = k.rok;
  if (T === 'P' && m.h === k.ep) t[m.h + (renk === 'w' ? 8 : -8)] = ''; // geçerken alma
  if (T === 'P' && Math.abs(m.h - m.k) === 16) ep = (m.h + m.k) / 2;
  if (T === 'K' && Math.abs(m.h - m.k) === 2) { // rok: kaleyi de taşı
    const kisa = m.h > m.k, kk = kisa ? m.k + 3 : m.k - 4, kh = kisa ? m.k + 1 : m.k - 1;
    t[kh] = t[kk]; t[kk] = '';
  }
  t[m.h] = T === 'P' && (m.h < 8 || m.h >= 56) ? (renk === 'w' ? (m.terfi ?? 'Q') : (m.terfi ?? 'Q').toLowerCase()) : p;
  t[m.k] = '';
  if (rok) {
    if (T === 'K') rok = rok.replace(renk === 'w' ? /[KQ]/g : /[kq]/g, '');
    for (const [sq, h] of [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']] as [number, string][]) if (m.k === sq || m.h === sq) rok = rok.replace(h, '');
  }
  return { tahta: t, sira: karsi(renk), rok, ep };
}

export function yasalHamleler(k: Konum): SatrancAdim[] {
  return sozdeHamleler(k).filter((m) => {
    const y = konumUygula(k, m);
    const s = sahKaresi(y.tahta, k.sira);
    return s >= 0 && !tehditte(y.tahta, s, y.sira);
  });
}

/** Konum imzası: geçerken alma karesi yalnız gerçekten alınabiliyorsa sayılır */
export function imza(k: Konum): string {
  const ep = k.ep >= 0 && yasalHamleler(k).some((m) => m.h === k.ep && tip(k.tahta[m.k]) === 'P') ? k.ep : -1;
  return `${k.tahta.map((p) => p || '.').join('')}|${k.sira}|${k.rok}|${ep}`;
}

/** Mat edecek taş yok mu (iki taraf için) */
export function yetersizTas(t: string[]): boolean {
  const taslar = t.map((p, i) => ({ p, i })).filter((x) => x.p && tip(x.p) !== 'K');
  if (!taslar.length) return true;
  if (taslar.some((x) => ['P', 'R', 'Q'].includes(tip(x.p)))) return false;
  if (taslar.length === 1) return true; // tek fil ya da at
  // Yalnız filler ve hepsi aynı renk karede
  if (taslar.every((x) => tip(x.p) === 'B')) {
    const renk = (i: number) => (Math.floor(i / 8) + (i % 8)) % 2;
    return taslar.every((x) => renk(x.i) === renk(taslar[0].i));
  }
  return false;
}
/** Tek rengin mat edecek taşı var mı (süre bitiminde) */
function matEdebilir(t: string[], renk: SatrancRenk): boolean {
  const benim = t.filter((p) => p && renkOf(p) === renk && tip(p) !== 'K');
  if (benim.some((p) => ['P', 'R', 'Q'].includes(tip(p)))) return true;
  return benim.length >= 2;
}

const HARF: Record<string, string> = { K: 'Ş', Q: 'V', R: 'K', B: 'F', N: 'A', P: '' };
const kareAd = (i: number) => `${String.fromCharCode(97 + (i % 8))}${8 - Math.floor(i / 8)}`;

/** Kısa gösterim (Türkçe harflerle): e4, Axf3, O-O, e8=V+, Vh5# */
export function gosterim(k: Konum, m: SatrancAdim, yasal = yasalHamleler(k)): string {
  const p = k.tahta[m.k], T = tip(p);
  let s: string;
  if (T === 'K' && Math.abs(m.h - m.k) === 2) s = m.h > m.k ? 'O-O' : 'O-O-O';
  else {
    const alma = !!k.tahta[m.h] || (T === 'P' && m.h === k.ep);
    s = HARF[T];
    if (T === 'P') { if (alma) s += kareAd(m.k)[0]; }
    else {
      const diger = yasal.filter((x) => x.h === m.h && x.k !== m.k && k.tahta[x.k] === p);
      if (diger.length) {
        const sutun = diger.every((x) => x.k % 8 !== m.k % 8), satir = diger.every((x) => Math.floor(x.k / 8) !== Math.floor(m.k / 8));
        s += sutun ? kareAd(m.k)[0] : satir ? kareAd(m.k)[1] : kareAd(m.k);
      }
    }
    s += (alma ? 'x' : '') + kareAd(m.h);
    if (m.terfi) s += `=${HARF[m.terfi]}`;
  }
  const y = konumUygula(k, m);
  if (sahCekili(y)) s += yasalHamleler(y).length ? '+' : '#';
  return s;
}

/* ---------------- bot ---------------- */

const DEGER: Record<string, number> = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
// Konum tabloları (beyaz açısından, satır 0 = 8. yatay)
const PST: Record<string, number[]> = {
  P: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  N: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  B: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  R: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  Q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  K: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
};

function degerlendir(t: string[], renk: SatrancRenk): number {
  let p = 0;
  for (let i = 0; i < 64; i++) {
    const x = t[i];
    if (!x) continue;
    const T = tip(x), w = renkOf(x) === 'w';
    const v = DEGER[T] + PST[T][w ? i : (7 - Math.floor(i / 8)) * 8 + (i % 8)];
    p += (w ? 1 : -1) * v;
  }
  return renk === 'w' ? p : -p;
}

const MAT = 100000;
interface Arama { dugum: number; butce: number; asti: boolean }

/** Almalar önce (en değerli kurban / en ucuz saldıran), terfiler önce */
function sirala(k: Konum, l: SatrancAdim[]): SatrancAdim[] {
  const puan = (m: SatrancAdim) => (k.tahta[m.h] ? 10 * DEGER[tip(k.tahta[m.h])] - DEGER[tip(k.tahta[m.k])] + 1000 : 0) + (m.terfi === 'Q' ? 800 : 0);
  return l.map((m) => ({ m, p: puan(m) })).sort((a, b) => b.p - a.p).map((x) => x.m);
}

function sakin(k: Konum, alfa: number, beta: number, a: Arama, kat: number): number {
  if (++a.dugum > a.butce) { a.asti = true; return 0; }
  const duran = degerlendir(k.tahta, k.sira);
  if (duran >= beta || kat <= 0) return duran;
  if (duran > alfa) alfa = duran;
  const almalar = sirala(k, yasalHamleler(k).filter((m) => k.tahta[m.h] || m.terfi === 'Q'));
  for (const m of almalar) {
    const p = -sakin(konumUygula(k, m), -beta, -alfa, a, kat - 1);
    if (a.asti) return 0;
    if (p >= beta) return p;
    if (p > alfa) alfa = p;
  }
  return alfa;
}

function negamax(k: Konum, derinlik: number, alfa: number, beta: number, ply: number, a: Arama, sakinlestir: boolean): number {
  if (++a.dugum > a.butce) { a.asti = true; return 0; }
  const l = yasalHamleler(k);
  if (!l.length) return sahCekili(k) ? -MAT + ply : 0;
  if (derinlik <= 0) return sakinlestir ? sakin(k, alfa, beta, a, 4) : degerlendir(k.tahta, k.sira);
  let en = -Infinity;
  for (const m of sirala(k, l)) {
    const p = -negamax(konumUygula(k, m), derinlik - 1, -beta, -alfa, ply + 1, a, sakinlestir);
    if (a.asti) return 0;
    if (p > en) en = p;
    if (p > alfa) alfa = p;
    if (alfa >= beta) break;
  }
  return en;
}

const DERINLIK: Record<BotZorluk, number> = { kolay: 1, orta: 2, zor: 3 };
const GURULTU: Record<BotZorluk, number> = { kolay: 120, orta: 20, zor: 0 };

export function satrancBotSec(k: Konum, zorluk: BotZorluk, rng: Rng, butce = 150000): SatrancAdim | null {
  const l = yasalHamleler(k);
  if (!l.length) return null;
  if (l.length === 1) return l[0];
  let secim = sirala(k, l)[0];
  for (let d = 1; d <= DERINLIK[zorluk]; d++) {
    const a: Arama = { dugum: 0, butce, asti: false };
    let en = -Infinity, sec = secim;
    for (const m of [secim, ...sirala(k, l).filter((x) => x !== secim)]) {
      const p = -negamax(konumUygula(k, m), d - 1, -Infinity, -en + GURULTU[zorluk], 1, a, zorluk !== 'kolay') + rng() * GURULTU[zorluk];
      if (a.asti) break;
      if (p > en) { en = p; sec = m; }
    }
    if (a.asti) break;
    secim = sec;
  }
  return secim;
}

/* ---------------- motor ---------------- */

const konumOf = (d: SatrancDurum): Konum => ({ tahta: d.tahta, sira: d.sira, rok: d.rok, ep: d.ep });
const idOf = (d: SatrancDurum, r: SatrancRenk) => d.oyuncular[r === 'w' ? 0 : 1];
const RENK_AD: Record<SatrancRenk, string> = { w: 'Beyaz', b: 'Siyah' };
const zOf = (h: { z?: unknown } | null) => (typeof h?.z === 'number' && Number.isFinite(h.z) ? h.z : Date.now());
export const SATRANC_SURELER = [0, 3, 5, 10, 15] as const;

function sonuclandir(d: SatrancDurum, kazanan: string | null, aciklama: string): ElSonuc {
  return {
    neden: kazanan ? 'bitti' : 'berabere', kazananlar: kazanan ? [kazanan] : [],
    satirlar: d.oyuncular.map((id) => ({ id, puan: id === kazanan ? 1 : 0, kalan: 0, kazandi: id === kazanan, cezalar: [], aciklama })),
  };
}

export function satrancSureSonu(d: SatrancDurum): number | null {
  if (!d.saat || d.sonuc) return null;
  return d.saat.sonZ + d.saat.kalan[d.sira];
}

function elBaslat(g: { oyuncular: { id: string; takim?: Takim }[]; elNo: number; baslayan: number; rng: Rng; ayar?: Partial<OdaAyar> }): SatrancDurum {
  if (g.oyuncular.length !== 2) throw new Error('Satranç 2 oyuncuyla oynanır.');
  const b = Number.isInteger(g.baslayan) ? ((g.baslayan % 2) + 2) % 2 : 0;
  const z = g.ayar?.botZorluk;
  const dk = (SATRANC_SURELER as readonly number[]).includes(Number(g.ayar?.satrancSure)) ? Number(g.ayar?.satrancSure) : 0;
  const k = satrancBaslangic();
  return {
    tur: 'satranc', elNo: g.elNo, oyuncular: [g.oyuncular[b].id, g.oyuncular[(b + 1) % 2].id], ...k,
    yarim: 0, gecmis: [imza(k)], kayit: [], son: null,
    saat: dk ? { kalan: { w: dk * 60000, b: dk * 60000 }, sonZ: Date.now() } : null,
    zorluk: z === 'kolay' || z === 'zor' ? z : 'orta', sonuc: null,
  };
}

/** Beraberlik teklif edilebilir mi: kendi sıran, bekleyen teklif yok, son teklifinden beri en az BERABERLIK_ARALIK hamle */
export function teklifEdebilir(d: SatrancDurum, renk: SatrancRenk): boolean {
  if (d.sonuc || d.teklif || d.sira !== renk) return false;
  const son = d.sonTeklif?.[renk];
  return son == null || d.kayit.length - son >= 2 * BERABERLIK_ARALIK;
}

/** Bot teklifi yalnız malzeme eşit ve tahtada az taş kalmışken kabul eder */
export function botBeraberlikKabul(t: string[]): boolean {
  let fark = 0, adet = 0;
  for (const p of t) {
    if (!p || tip(p) === 'K') continue;
    adet++;
    fark += (renkOf(p) === 'w' ? 1 : -1) * DEGER[tip(p)];
  }
  return fark === 0 && adet <= 6;
}

const BASLANGIC_SAYI: Record<string, number> = { P: 8, N: 2, B: 2, R: 2, Q: 1 };

export const satrancMotor: Motor = {
  tur: 'satranc', min: 2, max: 2,
  elBaslat,

  uygula(durum, oyuncu, hamle) {
    const d = durum as SatrancDurum, h = hamle as Partial<{ t: string; k: unknown; h: unknown; terfi: unknown; z: unknown }> | null;
    if (d.sonuc) return { hata: 'Oyun bitti.' };
    const renk: SatrancRenk | null = d.oyuncular[0] === oyuncu ? 'w' : d.oyuncular[1] === oyuncu ? 'b' : null;
    if (!renk) return { hata: 'Bu masada oyuncu değilsin.' };
    if (h?.t === 'teslim') {
      return { durum: { ...d, sonuc: sonuclandir(d, idOf(d, karsi(renk)), `${RENK_AD[renk]} teslim oldu`) }, olaylar: [{ t: 'teslim', o: oyuncu }, { t: 'elBitti' }] };
    }
    if (h?.t === 'beraberlikTeklif') {
      if (!teklifEdebilir(d, renk)) return { hata: d.teklif ? 'Bekleyen bir teklif var.' : d.sira !== renk ? 'Beraberliği yalnız kendi sıranda teklif edebilirsin.' : `Yeni teklif için en az ${BERABERLIK_ARALIK} hamle oynamalısın.` };
      return { durum: { ...d, teklif: renk, sonTeklif: { ...d.sonTeklif, [renk]: d.kayit.length } }, olaylar: [{ t: 'beraberlikTeklif', o: oyuncu }] };
    }
    if (h?.t === 'beraberlikKabul' || h?.t === 'beraberlikRed') {
      if (!d.teklif || d.teklif === renk) return { hata: 'Yanıtlanacak teklif yok.' };
      if (h.t === 'beraberlikRed') return { durum: { ...d, teklif: null }, olaylar: [{ t: 'beraberlikRed', o: oyuncu }] };
      return { durum: { ...d, teklif: null, sonuc: sonuclandir(d, null, 'Beraberlik teklifi kabul edildi: berabere') }, olaylar: [{ t: 'beraberlikKabul', o: oyuncu }, { t: 'elBitti' }] };
    }
    if (h?.t === 'sureBitti') {
      const sonu = satrancSureSonu(d);
      if (sonu == null || zOf(h) < sonu) return { hata: 'Süre henüz bitmedi.' };
      const kaybeden = d.sira, kazanan = karsi(kaybeden);
      const s = matEdebilir(d.tahta, kazanan)
        ? sonuclandir(d, idOf(d, kazanan), `${RENK_AD[kaybeden]} süreyi aştı`)
        : sonuclandir(d, null, `${RENK_AD[kaybeden]} süreyi aştı ama rakibin mat edecek taşı yok: berabere`);
      const saat = d.saat ? { ...d.saat, kalan: { ...d.saat.kalan, [kaybeden]: 0 } } : null;
      return { durum: { ...d, saat, sonuc: s }, olaylar: [{ t: 'sureBitti', o: idOf(d, kaybeden) }, { t: 'elBitti' }] };
    }
    if (renk !== d.sira) return { hata: 'Sıra sende değil.' };
    if (h?.t !== 'oyna') return { hata: 'Geçersiz hamle.' };
    const k = konumOf(d), yasal = yasalHamleler(k);
    const terfi = (['Q', 'R', 'B', 'N'] as const).find((x) => x === h.terfi);
    const m = yasal.find((x) => x.k === Number(h.k) && x.h === Number(h.h) && (!x.terfi || x.terfi === (terfi ?? 'Q')));
    if (!m) return { hata: sahCekili(k) ? 'Şahın tehdit altında; onu kurtarmalısın.' : 'Bu hamle kurala uygun değil.' };
    let saat = d.saat;
    if (saat) {
      const z = zOf(h), gecen = Math.max(0, z - saat.sonZ);
      if (gecen >= saat.kalan[renk]) return { hata: 'Süren bitti.' };
      saat = { kalan: { ...saat.kalan, [renk]: saat.kalan[renk] - gecen }, sonZ: z };
    }
    const not = gosterim(k, m, yasal);
    const alma = !!d.tahta[m.h] || (tip(d.tahta[m.k]) === 'P' && m.h === d.ep);
    const y0 = konumUygula(k, m);
    const yarim = alma || tip(d.tahta[m.k]) === 'P' ? 0 : d.yarim + 1;
    const im = imza(y0);
    const y: SatrancDurum = { ...d, ...y0, yarim, gecmis: [...d.gecmis, im], kayit: [...d.kayit, not], son: m, saat, teklif: d.teklif === renk ? d.teklif : null };
    const olaylar: Olay[] = [{ t: 'oynadi', o: oyuncu, al: alma, not }];
    const rakipYasal = yasalHamleler(y0);
    const sah = sahCekili(y0);
    if (!rakipYasal.length) {
      y.sonuc = sah ? sonuclandir(d, oyuncu, `Mat! ${RENK_AD[renk]} kazandı`) : sonuclandir(d, null, 'Pat: berabere');
      olaylar.push({ t: 'elBitti' });
    } else if (yetersizTas(y0.tahta)) {
      y.sonuc = sonuclandir(d, null, 'Mat edecek taş kalmadı: berabere'); olaylar.push({ t: 'elBitti' });
    } else if (y.gecmis.filter((x) => x === im).length >= 3) {
      y.sonuc = sonuclandir(d, null, 'Aynı konum üç kez tekrarlandı: berabere'); olaylar.push({ t: 'elBitti' });
    } else if (yarim >= 100) {
      y.sonuc = sonuclandir(d, null, '50 hamle kuralı: berabere'); olaylar.push({ t: 'elBitti' });
    } else {
      if (sah) olaylar.push({ t: 'sah', o: idOf(d, y0.sira) });
      olaylar.push({ t: 'sira', o: idOf(d, y0.sira) });
    }
    return { durum: y, olaylar };
  },

  gorunum(durum, bakan) {
    const d = durum as SatrancDurum;
    const sira = idOf(d, d.sira), k = konumOf(d);
    const alinan: Record<SatrancRenk, string[]> = { w: [], b: [] };
    for (const r of ['w', 'b'] as SatrancRenk[]) {
      for (const T of ['Q', 'R', 'B', 'N', 'P']) {
        const kalan = d.tahta.filter((p) => p && renkOf(p) === r && tip(p) === T).length;
        for (let i = kalan; i < BASLANGIC_SAYI[T]; i++) alinan[r].push(r === 'w' ? T : T.toLowerCase());
      }
    }
    const g: SatrancGorunum = {
      tur: 'satranc', elNo: d.elNo, sira, tahta: d.tahta,
      renkler: { [d.oyuncular[0]]: 'w', [d.oyuncular[1]]: 'b' },
      yasal: !d.sonuc && bakan === sira ? yasalHamleler(k) : [],
      son: d.son, sah: sahCekili(k) ? sahKaresi(d.tahta, d.sira) : null,
      kayit: d.kayit, alinan,
      saat: d.saat ? { kalan: d.saat.kalan, gecen: d.sonuc ? 0 : Math.max(0, Date.now() - d.saat.sonZ) } : null,
      bitti: !!d.sonuc, aciklama: d.sonuc?.satirlar[0]?.aciklama ?? null,
      teklif: d.sonuc ? null : d.teklif ?? null,
      teklifEdebilir: bakan === d.oyuncular[0] ? teklifEdebilir(d, 'w') : bakan === d.oyuncular[1] ? teklifEdebilir(d, 'b') : false,
    };
    return g;
  },

  botHamle(durum, bot, rng) {
    const d = durum as SatrancDurum;
    if (d.sonuc) return null;
    // Rakibin teklifi bekliyorsa önce onu yanıtla (sıra botta olmasa da)
    if (d.teklif && idOf(d, karsi(d.teklif)) === bot) return { t: botBeraberlikKabul(d.tahta) ? 'beraberlikKabul' : 'beraberlikRed' };
    if (idOf(d, d.sira) !== bot) return null;
    const m = satrancBotSec(konumOf(d), d.zorluk, rng);
    return m ? { t: 'oyna', k: m.k, h: m.h, ...(m.terfi ? { terfi: m.terfi } : {}) } : null;
  },

  sonuc: (durum) => (durum as SatrancDurum).sonuc,
  sureSonu: (durum) => satrancSureSonu(durum as SatrancDurum),
  saatKaydir(durum, ms) {
    const d = durum as SatrancDurum;
    return d.saat ? { ...d, saat: { ...d.saat, sonZ: d.saat.sonZ + ms } } : d;
  },
};
