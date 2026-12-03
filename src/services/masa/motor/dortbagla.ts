/**
 * Dört Bağla — saf kural motoru (2 oyuncu, 7 sütun × 6 satır).
 *   - Kırmızı (K) başlar; her elde başlayan değişir. Sırayla bir sütuna pul bırakılır, pul o sütunun en alt boş yerine düşer.
 *   - Yatay, dikey ya da çapraz dört pul yan yana gelen kazanır; tahta dolarsa berabere.
 * Bot: alfa-beta minimax (pencere puanlaması). Derinlik zorluğa göre: kolay 2 (+ sık rastgele hamle), orta 4 (+ ara sıra hata), zor 7.
 */
import { DORT_SATIR as SATIR, DORT_SUTUN as SUTUN, type BotZorluk, type DortGorunum, type ElSonuc, type Motor, type Olay, type Rng } from '../tipler';

type Pul = 'K' | 'S';
type Tahta = ('' | Pul)[];
export interface DortDurum {
  tur: 'dortbagla';
  elNo: number;
  /** [K, S] */
  oyuncular: [string, string];
  tahta: Tahta;
  sira: Pul;
  son: number | null;
  cizgi: number[] | null;
  sonuc: ElSonuc | null;
  zorluk: BotZorluk;
}

/** Tüm dörtlü pencereler (69 adet) */
export const PENCERELER: number[][] = (() => {
  const r: number[][] = [];
  for (let y = 0; y < SATIR; y++) for (let x = 0; x < SUTUN; x++) {
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const ex = x + dx * 3, ey = y + dy * 3;
      if (ex < 0 || ex >= SUTUN || ey < 0 || ey >= SATIR) continue;
      r.push([0, 1, 2, 3].map((k) => (y + dy * k) * SUTUN + x + dx * k));
    }
  }
  return r;
})();

/** Sütuna bırakılan pulun düşeceği dizin; sütun doluysa -1 */
export function dusus(t: Tahta, s: number): number {
  for (let y = SATIR - 1; y >= 0; y--) if (!t[y * SUTUN + s]) return y * SUTUN + s;
  return -1;
}

/** Kazanan dizi: son konan pulun geçtiği en uzun doğru (≥ 4) */
export function kazananDizi(t: Tahta, i: number): number[] | null {
  const p = t[i];
  if (!p) return null;
  const x0 = i % SUTUN, y0 = Math.floor(i / SUTUN);
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const dizi = [i];
    for (const yon of [1, -1]) {
      let x = x0 + dx * yon, y = y0 + dy * yon;
      while (x >= 0 && x < SUTUN && y >= 0 && y < SATIR && t[y * SUTUN + x] === p) { dizi.push(y * SUTUN + x); x += dx * yon; y += dy * yon; }
    }
    if (dizi.length >= 4) return dizi.sort((a, b) => (a % SUTUN) - (b % SUTUN) || a - b);
  }
  return null;
}

const ters = (p: Pul): Pul => (p === 'K' ? 'S' : 'K');
const SIRA = [3, 2, 4, 1, 5, 0, 6];

/** Durağan değerlendirme: ben açısından */
function degerle(t: Tahta, ben: Pul): number {
  const o = ters(ben);
  let p = 0;
  for (let y = 0; y < SATIR; y++) { const v = t[y * SUTUN + 3]; if (v === ben) p += 3; else if (v === o) p -= 3; }
  for (const w of PENCERELER) {
    let b = 0, k = 0;
    for (const i of w) { if (t[i] === ben) b++; else if (t[i] === o) k++; }
    if (b && k) continue;
    if (b === 3) p += 5; else if (b === 2) p += 2;
    if (k === 3) p -= 4; else if (k === 2) p -= 2;
  }
  return p;
}

function ara(t: Tahta, sira: Pul, ben: Pul, derinlik: number, alfa: number, beta: number, bos: number): number {
  if (bos === 0 || derinlik === 0) return degerle(t, ben);
  const maks = sira === ben;
  let en = maks ? -Infinity : Infinity;
  for (const s of SIRA) {
    const i = dusus(t, s);
    if (i < 0) continue;
    t[i] = sira;
    const p = kazananDizi(t, i) ? (maks ? 1000 + derinlik : -1000 - derinlik) : ara(t, ters(sira), ben, derinlik - 1, alfa, beta, bos - 1);
    t[i] = '';
    if (maks) { if (p > en) en = p; if (en > alfa) alfa = en; } else { if (p < en) en = p; if (en < beta) beta = en; }
    if (alfa >= beta) break;
  }
  return en;
}

const DERINLIK: Record<BotZorluk, number> = { kolay: 2, orta: 4, zor: 7 };
const RASTGELE: Record<BotZorluk, number> = { kolay: 0.3, orta: 0.08, zor: 0 };

/** Botun bırakacağı sütun */
export function dortBotSec(d: DortDurum, rng: Rng = Math.random): number {
  const z = d.zorluk ?? 'orta';
  const yasal = SIRA.filter((s) => dusus(d.tahta, s) >= 0);
  const ben = d.sira, o = ters(ben);
  const t = d.tahta.slice();
  // Kazanç hep görülür (kolayda bile); engeli kolay sık kaçırır
  const tek = (p: Pul) => yasal.find((s) => { const i = dusus(t, s); t[i] = p; const k = !!kazananDizi(t, i); t[i] = ''; return k; });
  const kazan = tek(ben); if (kazan != null) return kazan;
  const engel = tek(o); if (engel != null && (z !== 'kolay' || rng() > 0.4)) return engel;
  if (rng() < RASTGELE[z]) return yasal[Math.floor(rng() * yasal.length)];
  const bos = t.filter((v) => !v).length;
  let en = -Infinity, sec = yasal[0];
  for (const s of yasal) {
    const i = dusus(t, s);
    t[i] = ben;
    const p = ara(t, o, ben, DERINLIK[z] - 1, -Infinity, Infinity, bos - 1) + (z === 'zor' ? 0 : rng() * 3);
    t[i] = '';
    if (p > en) { en = p; sec = s; }
  }
  return sec;
}

function sonuclandir(d: DortDurum, kazanan: string | null, aciklama: string): ElSonuc {
  return {
    neden: kazanan ? 'bitti' : 'berabere', kazananlar: kazanan ? [kazanan] : [],
    satirlar: d.oyuncular.map((id) => ({ id, puan: id === kazanan ? 1 : 0, kalan: 0, kazandi: id === kazanan, cezalar: [], aciklama })),
  };
}
const ad = (d: DortDurum, p: Pul) => d.oyuncular[p === 'K' ? 0 : 1];

export const dortMotor: Motor = {
  tur: 'dortbagla', min: 2, max: 2,

  elBaslat({ oyuncular, elNo, baslayan, ayar }) {
    const d: DortDurum = {
      tur: 'dortbagla', elNo, oyuncular: [oyuncular[baslayan % 2].id, oyuncular[(baslayan + 1) % 2].id],
      tahta: Array(SUTUN * SATIR).fill(''), sira: 'K', son: null, cizgi: null, sonuc: null, zorluk: ayar?.botZorluk ?? 'orta',
    };
    return d;
  },

  uygula(durum, oyuncu, hamle) {
    const d = durum as DortDurum, h = hamle as { t?: string; s?: number };
    if (d.sonuc) return { hata: 'El bitti.' };
    const pul: Pul | null = d.oyuncular[0] === oyuncu ? 'K' : d.oyuncular[1] === oyuncu ? 'S' : null;
    if (!pul) return { hata: 'Bu masada oyuncu değilsin.' };
    if (h?.t === 'teslim') {
      return { durum: { ...d, sonuc: sonuclandir(d, ad(d, ters(pul)), 'Teslim oldu') }, olaylar: [{ t: 'teslim', o: oyuncu }, { t: 'elBitti' }] };
    }
    if (pul !== d.sira) return { hata: 'Sıra sende değil.' };
    if (h?.t !== 'birak') return { hata: 'Geçersiz hamle.' };
    const s = Number(h.s);
    if (!Number.isInteger(s) || s < 0 || s >= SUTUN) return { hata: 'Tahta dışı.' };
    const i = dusus(d.tahta, s);
    if (i < 0) return { hata: 'Bu sütun dolu.' };
    const tahta = d.tahta.slice();
    tahta[i] = pul;
    const y: DortDurum = { ...d, tahta, son: i, sira: ters(pul) };
    const olaylar: Olay[] = [{ t: 'birakti', o: oyuncu, i, s }];
    const dizi = kazananDizi(tahta, i);
    if (dizi) { y.cizgi = dizi; y.sonuc = sonuclandir(d, oyuncu, 'Dört pul yan yana'); olaylar.push({ t: 'elBitti' }); }
    else if (tahta.every((v) => v)) { y.sonuc = sonuclandir(d, null, 'Tahta doldu, berabere'); olaylar.push({ t: 'elBitti' }); }
    else olaylar.push({ t: 'sira', o: ad(d, y.sira) });
    return { durum: y, olaylar };
  },

  gorunum(durum) {
    const d = durum as DortDurum;
    const g: DortGorunum = {
      tur: 'dortbagla', elNo: d.elNo, tahta: d.tahta, sira: ad(d, d.sira),
      renkler: { [d.oyuncular[0]]: 'K', [d.oyuncular[1]]: 'S' }, son: d.son, cizgi: d.cizgi, bitti: !!d.sonuc,
    };
    return g;
  },

  botHamle(durum, bot, rng) {
    const d = durum as DortDurum;
    if (d.sonuc || ad(d, d.sira) !== bot) return null;
    return { t: 'birak', s: dortBotSec(d, rng) };
  },

  sonuc(durum) { return (durum as DortDurum).sonuc; },
};
