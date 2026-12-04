/**
 * Hediye Avı — saf kural motoru (2–4 oyuncu, Yılbaşı ve Noel). Fındık ile Leblebi karlı bahçede hediye toplar.
 *   - 7×7 bahçe; kar yığınları geçilmez. Oyuncular köşelerden başlar, sırayla en çok 2 kare (yatay/dikey) yürür ya da yerinde kalır.
 *   - Başka oyuncunun üstünden ya da durduğu kareden geçilmez. Durduğun karedeki hediye senin (değeri 1–3 puan).
 *   - Bütün hediyeler toplanınca ya da herkes 20 tur oynayınca biter; en çok puanı olan kazanır.
 * Bot: en yakın değerli hediyeye en kısa yoldan gider (kolay sık rastgele yürür).
 */
import { HEDIYE_ADIM as ADIM, HEDIYE_BOYUT as N, type BotZorluk, type ElSonuc, type HediyeGorunum, type Motor, type Olay, type Rng } from '../tipler';

export interface HediyeDurum {
  tur: 'hediye';
  elNo: number;
  oyuncular: string[];
  engel: boolean[];
  hediyeler: Record<number, number>;
  konum: Record<string, number>;
  siraNo: number;
  puan: Record<string, number>;
  turSinir: number;
  son: { o: string; yol: number[]; aldi: number } | null;
  sonuc: ElSonuc | null;
  zorluk: BotZorluk;
}

export const HEDIYE_SAYI = 9;
export const TUR_SINIR = 20;
const KOSELER = [0, N * N - 1, N - 1, N * (N - 1)];
const komsu = (i: number) => {
  const x = i % N, y = Math.floor(i / N), l: number[] = [];
  if (x > 0) l.push(i - 1); if (x < N - 1) l.push(i + 1); if (y > 0) l.push(i - N); if (y < N - 1) l.push(i + N);
  return l;
};

/** BFS mesafeleri (engel ve dolu kareler hariç); başlangıç dahil */
export function mesafeler(engel: boolean[], dolu: Set<number>, bas: number): Map<number, { m: number; once: number }> {
  const r = new Map<number, { m: number; once: number }>([[bas, { m: 0, once: -1 }]]);
  const k = [bas];
  while (k.length) {
    const i = k.shift()!;
    for (const j of komsu(i)) if (!engel[j] && !dolu.has(j) && !r.has(j)) { r.set(j, { m: r.get(i)!.m + 1, once: i }); k.push(j); }
  }
  return r;
}
const yolKur = (m: Map<number, { m: number; once: number }>, hedef: number) => { const y: number[] = []; for (let i = hedef; i >= 0; i = m.get(i)!.once) y.unshift(i); return y; };

/** Engeller: bağlantılı kalacak şekilde rastgele 8 kar yığını (köşeler ve yanları boş) */
function bahceKur(rng: Rng): boolean[] {
  for (let deneme = 0; deneme < 200; deneme++) {
    const e = Array<boolean>(N * N).fill(false);
    const yasak = new Set(KOSELER.flatMap((k) => [k, ...komsu(k)]));
    let n = 0;
    while (n < 8) { const i = Math.floor(rng() * N * N); if (!e[i] && !yasak.has(i)) { e[i] = true; n++; } }
    if (mesafeler(e, new Set(), 0).size === N * N - 8) return e;
  }
  return Array<boolean>(N * N).fill(false);
}

function hediyeKur(engel: boolean[], rng: Rng): Record<number, number> {
  const bos = engel.map((x, i) => (x || KOSELER.includes(i) ? -1 : i)).filter((i) => i >= 0);
  const h: Record<number, number> = {};
  for (let n = 0; n < HEDIYE_SAYI && bos.length; n++) {
    const i = bos.splice(Math.floor(rng() * bos.length), 1)[0];
    h[i] = n < 2 ? 3 : n < 5 ? 2 : 1;
  }
  return h;
}

const sira = (d: HediyeDurum) => d.oyuncular[d.siraNo % d.oyuncular.length];
const turNo = (d: HediyeDurum) => Math.floor(d.siraNo / d.oyuncular.length) + 1;
const dolular = (d: HediyeDurum, haric: string) => new Set(d.oyuncular.filter((o) => o !== haric).map((o) => d.konum[o]));

/** Oyuncunun bu tur gidebileceği kareler (kendisi dahil) */
export function gidilebilir(d: HediyeDurum, o: string): number[] {
  const m = mesafeler(d.engel, dolular(d, o), d.konum[o]);
  return [...m].filter(([, v]) => v.m <= ADIM).map(([i]) => i);
}

function sonuclandir(d: HediyeDurum): ElSonuc {
  const en = Math.max(...d.oyuncular.map((o) => d.puan[o] || 0));
  const kazananlar = d.oyuncular.filter((o) => (d.puan[o] || 0) === en);
  return {
    neden: kazananlar.length === d.oyuncular.length ? 'berabere' : 'bitti', kazananlar,
    satirlar: d.oyuncular.map((id) => ({ id, puan: d.puan[id] || 0, kalan: 0, kazandi: kazananlar.includes(id), cezalar: [], aciklama: '' })),
  };
}

export function hediyeBotSec(d: HediyeDurum, bot: string, rng: Rng = Math.random): number {
  const z = d.zorluk ?? 'orta';
  const yakin = gidilebilir(d, bot);
  if (z === 'kolay' && rng() < 0.45) return yakin[Math.floor(rng() * yakin.length)];
  const m = mesafeler(d.engel, dolular(d, bot), d.konum[bot]);
  let en = -Infinity, hedef = d.konum[bot];
  for (const [i, v] of Object.entries(d.hediyeler)) {
    const x = m.get(Number(i)); if (!x) continue;
    // değer / tur sayısı; zor bot rakibin daha yakın olduğu hediyeyi bırakır
    let p = v / Math.max(1, Math.ceil(x.m / ADIM));
    if (z === 'zor') for (const o of d.oyuncular) if (o !== bot) { const r = mesafeler(d.engel, dolular(d, o), d.konum[o]).get(Number(i)); if (r && r.m < x.m) p *= 0.5; }
    p += rng() * 0.05;
    if (p > en) { en = p; hedef = Number(i); }
  }
  if (hedef === d.konum[bot]) return yakin[Math.floor(rng() * yakin.length)];
  const yol = yolKur(m, hedef);
  return yol[Math.min(ADIM, yol.length - 1)];
}

export const hediyeMotor: Motor = {
  tur: 'hediye', min: 2, max: 4,

  elBaslat({ oyuncular, elNo, baslayan, rng, ayar }) {
    const ids = oyuncular.map((o) => o.id);
    const sirali = [...ids.slice(baslayan % ids.length), ...ids.slice(0, baslayan % ids.length)];
    const engel = bahceKur(rng);
    const d: HediyeDurum = {
      tur: 'hediye', elNo, oyuncular: sirali, engel, hediyeler: hediyeKur(engel, rng),
      konum: Object.fromEntries(sirali.map((o, i) => [o, KOSELER[i]])), siraNo: 0,
      puan: Object.fromEntries(sirali.map((o) => [o, 0])), turSinir: TUR_SINIR, son: null, sonuc: null, zorluk: ayar?.botZorluk ?? 'orta',
    };
    return d;
  },

  uygula(durum, oyuncu, hamle) {
    const d = durum as HediyeDurum, h = hamle as { t?: string; hedef?: number };
    if (d.sonuc) return { hata: 'El bitti.' };
    if (!d.oyuncular.includes(oyuncu)) return { hata: 'Bu masada oyuncu değilsin.' };
    if (sira(d) !== oyuncu) return { hata: 'Sıra sende değil.' };
    let hedef = d.konum[oyuncu];
    if (h?.t === 'yuru') hedef = Number(h.hedef);
    else if (h?.t !== 'kal') return { hata: 'Geçersiz hamle.' };
    const m = mesafeler(d.engel, dolular(d, oyuncu), d.konum[oyuncu]);
    const v = m.get(hedef);
    if (!Number.isInteger(hedef) || !v || v.m > ADIM) return { hata: 'Oraya bu tur ulaşamazsın.' };
    const aldi = d.hediyeler[hedef] || 0;
    const hediyeler = { ...d.hediyeler }; delete hediyeler[hedef];
    const y: HediyeDurum = {
      ...d, hediyeler, konum: { ...d.konum, [oyuncu]: hedef }, siraNo: d.siraNo + 1,
      puan: { ...d.puan, [oyuncu]: (d.puan[oyuncu] || 0) + aldi }, son: { o: oyuncu, yol: yolKur(m, hedef), aldi },
    };
    const olaylar: Olay[] = [{ t: 'yurudu', o: oyuncu, hedef, aldi } as Olay];
    if (!Object.keys(hediyeler).length || turNo(y) > y.turSinir) { y.sonuc = sonuclandir(y); olaylar.push({ t: 'elBitti' }); }
    else olaylar.push({ t: 'sira', o: sira(y) });
    return { durum: y, olaylar };
  },

  gorunum(durum) {
    const d = durum as HediyeDurum;
    const g: HediyeGorunum = {
      tur: 'hediye', elNo: d.elNo, engel: d.engel, hediyeler: d.hediyeler, oyuncular: d.oyuncular, konum: d.konum, sira: sira(d),
      puan: d.puan, tur_no: Math.min(turNo(d), d.turSinir), tur_sinir: d.turSinir, son: d.son, bitti: !!d.sonuc,
    };
    return g;
  },

  botHamle(durum, bot, rng) {
    const d = durum as HediyeDurum;
    if (d.sonuc || sira(d) !== bot) return null;
    const h = hediyeBotSec(d, bot, rng);
    return h === d.konum[bot] ? { t: 'kal' } : { t: 'yuru', hedef: h };
  },

  sonuc(durum) { return (durum as HediyeDurum).sonuc; },
};
