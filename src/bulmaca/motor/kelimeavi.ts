/** Kelime Avı: temalı harf ızgarasında gizli kelimeleri bul (sürükleyerek düz çizgi seç). */
import { type BulmacaMotor, type Baglam, type Rng, egri, karis, sec, tam } from '../tipler';
import { TEMALAR } from './kelimeler';

export type Nokta = [number, number];
export interface AvKelime { k: string; bas: Nokta; son: Nokta; bulundu: boolean }
export interface KelimeAviD {
  tema: string;
  n: number;
  /** satır satır harfler */
  izgara: string[][];
  kelimeler: AvKelime[];
}
export type KelimeAviH = { t: 'sec'; bas: Nokta; son: Nokta };

const YONLER: Record<string, Nokta[]> = {
  ilkokul: [[0, 1], [1, 0]],
  ortaokul: [[0, 1], [1, 0], [1, 1], [-1, 1]],
  lise: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]],
};
/** Dolgu harfleri (Türkçe sıklığa yakın ağırlıklı) */
const DOLGU = 'AAAAEEEEİİİIIILLLRRRNNNKKKDDMMUUÜYYTTSSOBBŞZGÇHĞVCÖPF';

/** Seçimin düz çizgi (8 yön) hücreleri; değilse null */
export function cizgi(bas: Nokta, son: Nokta): Nokta[] | null {
  const dr = son[0] - bas[0], dc = son[1] - bas[1];
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null;
  const u = Math.max(Math.abs(dr), Math.abs(dc));
  const sr = Math.sign(dr), sc = Math.sign(dc);
  return Array.from({ length: u + 1 }, (_, i) => [bas[0] + sr * i, bas[1] + sc * i] as Nokta);
}

function yerlestir(rng: Rng, n: number, liste: string[], yonler: Nokta[]) {
  const g: string[][] = Array.from({ length: n }, () => Array(n).fill(''));
  const konan: AvKelime[] = [];
  for (const k of liste) {
    const L = k.length;
    const adaylar: [number, number, Nokta][] = [];
    for (const y of yonler) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const r2 = r + y[0] * (L - 1), c2 = c + y[1] * (L - 1);
      if (r2 < 0 || r2 >= n || c2 < 0 || c2 >= n) continue;
      let ok = true;
      for (let i = 0; i < L && ok; i++) { const h = g[r + y[0] * i][c + y[1] * i]; if (h && h !== k[i]) ok = false; }
      if (ok) adaylar.push([r, c, y]);
    }
    if (!adaylar.length) continue;
    const [r, c, y] = sec(rng, adaylar);
    for (let i = 0; i < L; i++) g[r + y[0] * i][c + y[1] * i] = k[i];
    konan.push({ k, bas: [r, c], son: [r + y[0] * (L - 1), c + y[1] * (L - 1)], bulundu: false });
  }
  return { g, konan };
}

/** Kelimenin ızgarada (8 yönde) kaç kez okunabildiği */
function kacKez(g: string[][], k: string): number {
  const n = g.length; let say = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (g[r][c] !== k[0]) continue;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      let i = 1;
      for (; i < k.length; i++) { const rr = r + dr * i, cc = c + dc * i; if (rr < 0 || rr >= n || cc < 0 || cc >= n || g[rr][cc] !== k[i]) break; }
      if (i === k.length) say++;
    }
  }
  return say;
}

function uret(b: Baglam): KelimeAviD {
  const { rng, kademe, oran } = b;
  const n = kademe === 'ilkokul' ? egri(oran, 6, 7) : kademe === 'ortaokul' ? egri(oran, 8, 9) : egri(oran, 10, 12);
  const hedef = kademe === 'ilkokul' ? egri(oran, 4, 6) : kademe === 'ortaokul' ? egri(oran, 6, 8) : egri(oran, 8, 12);
  const temalar = TEMALAR.filter((t) => t.kademe === kademe);
  const yonler = YONLER[kademe];
  for (let deneme = 0; ; deneme++) {
    if (deneme > 500) throw new Error("kelimeavi: üretilemedi");
    const tema = temalar[(b.seviye + deneme) % temalar.length];
    // palindrom ve başka bir kelimenin parçası olan kelimeler karışıklık yaratır: ele
    const uygun = [...new Set(tema.kelimeler)].filter((k) => k.length >= 3 && k.length <= n && k !== [...k].reverse().join(''));
    const secilen = karis(rng, uygun).filter((k, _, l) => !l.some((o) => o !== k && (o.includes(k) || o.includes([...k].reverse().join(''))))).slice(0, hedef)
      .sort((a, c) => c.length - a.length);
    if (secilen.length < Math.min(hedef, 4) && deneme < temalar.length) continue;
    for (let d2 = 0; d2 < 20; d2++) {
      const { g, konan } = yerlestir(rng, n, secilen, yonler);
      if (konan.length < Math.min(secilen.length, hedef) && d2 < 19) continue;
      // boşlukları doldur; kelime ikinci kez oluşursa boş hücreleri yeniden doldur
      const bos: Nokta[] = [];
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!g[r][c]) bos.push([r, c]);
      let tamam = false;
      for (let d3 = 0; d3 < 40 && !tamam; d3++) {
        for (const [r, c] of bos) g[r][c] = DOLGU[tam(rng, DOLGU.length)];
        tamam = konan.every((w) => kacKez(g, w.k) === 1);
      }
      if (!tamam) continue;
      return { tema: tema.ad, n, izgara: g, kelimeler: konan.sort((a, c) => a.k.localeCompare(c.k, 'tr')) };
    }
  }
}

function hamle(d: KelimeAviD, h: KelimeAviH): KelimeAviD | null {
  if (!h || h.t !== 'sec') return null;
  const hucreler = cizgi(h.bas, h.son);
  if (!hucreler || hucreler.length < 2) return null;
  if (hucreler.some(([r, c]) => r < 0 || c < 0 || r >= d.n || c >= d.n)) return null;
  const s = hucreler.map(([r, c]) => d.izgara[r][c]).join('');
  const ters = [...s].reverse().join('');
  const i = d.kelimeler.findIndex((w) => !w.bulundu && (w.k === s || w.k === ters));
  if (i < 0) return null;
  const w = d.kelimeler[i];
  const yeni: AvKelime = { ...w, bulundu: true, bas: w.k === s ? h.bas : h.son, son: w.k === s ? h.son : h.bas };
  return { ...d, kelimeler: d.kelimeler.map((x, j) => (j === i ? yeni : x)) };
}

export const kelimeaviMotor: BulmacaMotor<KelimeAviD, KelimeAviH> = {
  id: 'kelimeavi',
  ad: 'Kelime Avı',
  kisa: 'Harf ızgarasında temadaki kelimeleri bul.',
  beceri: 'Kelime',
  kural: [
    'Listedeki kelimeler ızgarada düz bir çizgi üzerinde gizli.',
    'İlk harften son harfe parmağını sürükle.',
    'Ortaokulda çapraz, lisede ters yönler de var.',
  ],
  uret,
  hamle,
  bitti: (d) => d.kelimeler.every((w) => w.bulundu),
  ipucu: (d) => { const w = d.kelimeler.find((x) => !x.bulundu); return w ? { t: 'sec', bas: w.bas, son: w.son } : null; },
  /** 1. basış ilk harfi, 2. basış son harfi (yönü) de gösterir */
  ipucuDerin: 2,
  ozet: (d) => `${d.tema} · ${d.n}×${d.n} · ${d.kelimeler.length} kelime`,
};
