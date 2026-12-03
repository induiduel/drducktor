/**
 * Mangala — saf kural motoru (Türk mangalası, 2 oyuncu). Kurallar:
 *   - Her oyuncunun önünde 6 kuyu ve sağında bir hazine vardır; her kuyuda 4 taş (toplam 48).
 *   - Sırası gelen kendi kuyularından birini seçer, taşları alır ve İLK TAŞI ALDIĞI KUYUYA bırakarak saat yönünün tersine
 *     birer birer dağıtır (kendi hazinesine de bırakır, rakibin hazinesini atlar). Kuyuda tek taş varsa o taş yandaki kuyuya geçer.
 *   - Son taş kendi hazinesine düşerse bir kez daha oynar.
 *   - Son taş rakibin bir kuyusuna düşüp oradaki taş sayısını ÇİFT yaparsa o kuyunun bütün taşları hazineye alınır.
 *   - Son taş kendi BOŞ kuyusuna düşerse ve karşısındaki rakip kuyusunda taş varsa, o taş ve karşıdaki taşlar hazineye alınır.
 *   - Bir oyuncunun kuyuları boşalınca oyun biter; kuyularını boşaltan oyuncu rakibinin kuyularındaki bütün taşları da alır.
 *     (Rakibin tarafı yakalamayla boşalırsa her oyuncu kendi kuyularındakini alır.) Hazinesinde çok taş olan kazanır.
 * Bot: alfa-beta minimax, hazine farkı; derinlik kolay 1 (+ rastgele), orta 3, zor 7. Ek hamlede aynı oyuncu sürdürür.
 */
import type { BotZorluk, ElSonuc, MangalaGorunum, Motor, Olay, Rng } from '../tipler';

export interface MangalaDurum {
  tur: 'mangala';
  elNo: number;
  /** [taraf 0 (kuyular 0–5, hazine 6), taraf 1 (kuyular 7–12, hazine 13)] */
  oyuncular: [string, string];
  kuyular: number[];
  sira: 0 | 1;
  son: MangalaGorunum['son'];
  sonuc: ElSonuc | null;
  zorluk: BotZorluk;
}

export const HAZINE = [6, 13] as const;
const kuyuBas = (t: 0 | 1) => (t === 0 ? 0 : 7);
const tarafBos = (k: number[], t: 0 | 1) => { const b = kuyuBas(t); for (let i = b; i < b + 6; i++) if (k[i]) return false; return true; };

export interface Dagitim { kuyular: number[]; bitis: number; olay: 'ekstra' | 'cift' | 'bos' | null; bitti: boolean }

/** Taraf t, kendi kuyu sırası k (0–5) ile oynar. Yasal değilse null. */
export function dagit(kuyular: number[], t: 0 | 1, k: number): Dagitim | null {
  const bas = kuyuBas(t) + k;
  const n = kuyular[bas];
  if (!Number.isInteger(k) || k < 0 || k > 5 || !n) return null;
  const y = kuyular.slice();
  y[bas] = 0;
  const rakipHazine = HAZINE[1 - t];
  let i = bas, kalan = n;
  if (n === 1) { i = (bas + 1) % 14; y[i]++; kalan = 0; } else { y[bas] = 1; kalan = n - 1; }
  while (kalan > 0) { i = (i + 1) % 14; if (i === rakipHazine) continue; y[i]++; kalan--; }
  let olay: Dagitim['olay'] = null;
  const benim = i >= kuyuBas(t) && i < kuyuBas(t) + 6;
  if (i === HAZINE[t]) olay = 'ekstra';
  else if (!benim && i !== HAZINE[1 - t] && y[i] % 2 === 0) { y[HAZINE[t]] += y[i]; y[i] = 0; olay = 'cift'; }
  else if (benim && y[i] === 1 && y[12 - i] > 0) { y[HAZINE[t]] += 1 + y[12 - i]; y[i] = 0; y[12 - i] = 0; olay = 'bos'; }
  // Bitiş: oynayanın tarafı boşaldıysa rakibin kuyuları onun; rakibin tarafı boşaldıysa herkes kendininkini alır
  let bitti = false;
  if (tarafBos(y, t) || tarafBos(y, (1 - t) as 0 | 1)) {
    bitti = true;
    for (const tt of [0, 1] as const) {
      const b = kuyuBas(tt);
      const alan: 0 | 1 = tarafBos(y, t) ? t : tt;
      for (let j = b; j < b + 6; j++) { y[HAZINE[alan]] += y[j]; y[j] = 0; }
    }
  }
  return { kuyular: y, bitis: i, olay, bitti };
}

const ZORLUK: Record<BotZorluk, number> = { kolay: 1, orta: 3, zor: 7 };

function ara(k: number[], sira: 0 | 1, ben: 0 | 1, derinlik: number, alfa: number, beta: number, bitti: boolean): number {
  if (bitti || derinlik === 0) return (k[HAZINE[ben]] - k[HAZINE[1 - ben]]) * 10 + (bitti ? 0 : kalanFark(k, ben));
  const maks = sira === ben;
  let en = maks ? -Infinity : Infinity;
  for (let m = 0; m < 6; m++) {
    const d = dagit(k, sira, m);
    if (!d) continue;
    const sonraki: 0 | 1 = d.olay === 'ekstra' && !d.bitti ? sira : ((1 - sira) as 0 | 1);
    const p = ara(d.kuyular, sonraki, ben, derinlik - 1, alfa, beta, d.bitti);
    if (maks) { if (p > en) en = p; if (en > alfa) alfa = en; } else { if (p < en) en = p; if (en < beta) beta = en; }
    if (alfa >= beta) break;
  }
  return en;
}
/** Kuyularda duran taş farkı (küçük ağırlık): elde taş tutmak seçenek demektir */
function kalanFark(k: number[], ben: 0 | 1) {
  let a = 0, b = 0;
  for (let i = 0; i < 6; i++) { a += k[kuyuBas(ben) + i]; b += k[kuyuBas((1 - ben) as 0 | 1) + i]; }
  return (a - b) * 0.5;
}

/** Botun seçeceği kuyu (0–5) */
export function mangalaBotSec(d: MangalaDurum, rng: Rng = Math.random): number {
  const z = d.zorluk ?? 'orta';
  const yasal = [0, 1, 2, 3, 4, 5].filter((m) => d.kuyular[kuyuBas(d.sira) + m] > 0);
  if (z === 'kolay' && rng() < 0.35) return yasal[Math.floor(rng() * yasal.length)];
  let en = -Infinity, sec = yasal[0];
  for (const m of yasal) {
    const r = dagit(d.kuyular, d.sira, m)!;
    const sonraki: 0 | 1 = r.olay === 'ekstra' && !r.bitti ? d.sira : ((1 - d.sira) as 0 | 1);
    const p = ara(r.kuyular, sonraki, d.sira, ZORLUK[z] - 1, -Infinity, Infinity, r.bitti) + (z === 'zor' ? 0 : rng() * (z === 'kolay' ? 15 : 4));
    if (p > en) { en = p; sec = m; }
  }
  return sec;
}

function sonuclandir(d: MangalaDurum, k: number[], teslim?: 0 | 1): ElSonuc {
  const [a, b] = [k[HAZINE[0]], k[HAZINE[1]]];
  const kazanan: string | null = teslim != null ? d.oyuncular[1 - teslim] : a > b ? d.oyuncular[0] : b > a ? d.oyuncular[1] : null;
  return {
    neden: kazanan ? 'bitti' : 'berabere', kazananlar: kazanan ? [kazanan] : [],
    satirlar: d.oyuncular.map((id, t) => ({
      id, puan: id === kazanan ? 1 : 0, kalan: 0, kazandi: id === kazanan, cezalar: [],
      aciklama: teslim === t ? 'Teslim oldu' : `Hazinede ${k[HAZINE[t]]} taş`,
    })),
  };
}

export const mangalaMotor: Motor = {
  tur: 'mangala', min: 2, max: 2,

  elBaslat({ oyuncular, elNo, baslayan, ayar }) {
    const kuyular = Array(14).fill(4);
    kuyular[6] = 0; kuyular[13] = 0;
    const d: MangalaDurum = {
      tur: 'mangala', elNo, oyuncular: [oyuncular[baslayan % 2].id, oyuncular[(baslayan + 1) % 2].id],
      kuyular, sira: 0, son: null, sonuc: null, zorluk: ayar?.botZorluk ?? 'orta',
    };
    return d;
  },

  uygula(durum, oyuncu, hamle) {
    const d = durum as MangalaDurum, h = hamle as { t?: string; k?: number };
    if (d.sonuc) return { hata: 'El bitti.' };
    const t = d.oyuncular.indexOf(oyuncu);
    if (t < 0) return { hata: 'Bu masada oyuncu değilsin.' };
    if (h?.t === 'teslim') return { durum: { ...d, sonuc: sonuclandir(d, d.kuyular, t as 0 | 1) }, olaylar: [{ t: 'teslim', o: oyuncu }, { t: 'elBitti' }] };
    if (t !== d.sira) return { hata: 'Sıra sende değil.' };
    if (h?.t !== 'oyna') return { hata: 'Geçersiz hamle.' };
    const k = Number(h.k);
    const r = dagit(d.kuyular, d.sira, k);
    if (!r) return { hata: 'Bu kuyu boş.' };
    const sira: 0 | 1 = r.olay === 'ekstra' ? d.sira : ((1 - d.sira) as 0 | 1);
    const y: MangalaDurum = { ...d, kuyular: r.kuyular, sira, son: { bas: kuyuBas(d.sira) + k, bitis: r.bitis, olay: r.olay } };
    const olaylar: Olay[] = [{ t: 'oynadi', o: oyuncu, k, olay: r.olay }];
    if (r.bitti) { y.sonuc = sonuclandir(d, r.kuyular); olaylar.push({ t: 'elBitti' }); }
    else olaylar.push({ t: 'sira', o: d.oyuncular[sira] });
    return { durum: y, olaylar };
  },

  gorunum(durum) {
    const d = durum as MangalaDurum;
    const g: MangalaGorunum = {
      tur: 'mangala', elNo: d.elNo, kuyular: d.kuyular, taraflar: { [d.oyuncular[0]]: 0, [d.oyuncular[1]]: 1 },
      sira: d.oyuncular[d.sira], son: d.son, bitti: !!d.sonuc,
    };
    return g;
  },

  botHamle(durum, bot, rng) {
    const d = durum as MangalaDurum;
    if (d.sonuc || d.oyuncular[d.sira] !== bot) return null;
    return { t: 'oyna', k: mangalaBotSec(d, rng) };
  },

  sonuc(durum) { return (durum as MangalaDurum).sonuc; },
};
