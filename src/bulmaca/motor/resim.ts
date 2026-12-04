/** Resimli Bulmaca (Nonogram): satır/sütun ipuçlarından gizli resmi boya. Yalnız satır-sütun mantığıyla çözülebilen, tek çözümlü bulmacalar üretilir. */
import { type BulmacaMotor, type Baglam, arasi } from '../tipler';

/** tablo değerleri: 0 boş, 1 dolu, 2 çarpı */
export interface ResimD {
  w: number;
  h: number;
  satir: number[][];
  sutun: number[][];
  cozum: number[];
  tablo: number[];
}
export type ResimKip = 'dolu' | 'carpi' | 'bos';
export type ResimH = { t: 'boya'; i: number; k: ResimKip };
const KOD: Record<ResimKip, number> = { bos: 0, dolu: 1, carpi: 2 };

export const ipucuCikar = (l: number[]): number[] => {
  const r: number[] = []; let k = 0;
  for (const v of l) { if (v === 1) k++; else if (k) { r.push(k); k = 0; } }
  if (k) r.push(k);
  return r;
};

/**
 * Tek satır çözücü. hucre: -1 bilinmiyor, 0 boş, 1 dolu. Bütün uygun yerleşimlerin kesişimini döndürür (çelişkide null).
 * DP: ok[i][j] = i. hücreden itibaren j. ipucundan sonrakiler yerleşebilir mi.
 */
export function satirCoz(hucre: number[], ip: number[]): number[] | null {
  const L = hucre.length, K = ip.length;
  const bosOlur = (a: number, b: number) => { for (let x = a; x < b; x++) if (hucre[x] === 1) return false; return true; };
  const doluOlur = (a: number, b: number) => { for (let x = a; x < b; x++) if (hucre[x] === 0) return false; return true; };
  // ok[i*(K+1)+j]
  const ok = new Uint8Array((L + 2) * (K + 1));
  const O = (i: number, j: number) => ok[i * (K + 1) + j];
  for (let i = L + 1; i >= 0; i--) {
    for (let j = K; j >= 0; j--) {
      let v = 0;
      if (j === K) v = i >= L || bosOlur(i, L) ? 1 : 0;
      else if (i < L) {
        // i boş bırak
        if (hucre[i] !== 1 && O(i + 1, j)) v = 1;
        // ipucu j'yi i'de başlat
        const e = i + ip[j];
        if (!v && e <= L && doluOlur(i, e) && (e === L || hucre[e] !== 1) && O(Math.min(L + 1, e + 1), j + 1)) v = 1;
        if (!v && e === L && j + 1 === K && doluOlur(i, e)) v = 1;
      }
      ok[i * (K + 1) + j] = v;
    }
  }
  if (!O(0, 0)) return null;
  const dolu = new Uint8Array(L), bos = new Uint8Array(L);
  // ileri ulaşılabilirlik
  const ul = new Uint8Array((L + 2) * (K + 1));
  ul[0] = 1;
  for (let i = 0; i <= L; i++) {
    for (let j = 0; j <= K; j++) {
      if (!ul[i * (K + 1) + j] || !O(i, j)) continue;
      if (i >= L) continue;
      if (hucre[i] !== 1 && O(i + 1, j)) { ul[(i + 1) * (K + 1) + j] = 1; bos[i] = 1; }
      if (j < K) {
        const e = i + ip[j];
        if (e <= L && doluOlur(i, e) && (e === L || hucre[e] !== 1)) {
          const s = Math.min(L + 1, e + 1);
          if (O(s, j + 1) || (e === L && j + 1 === K)) {
            for (let x = i; x < e; x++) dolu[x] = 1;
            if (e < L) bos[e] = 1;
            ul[s * (K + 1) + j + 1] = 1;
          }
        }
      }
    }
  }
  return hucre.map((_, x) => (dolu[x] && !bos[x] ? 1 : bos[x] && !dolu[x] ? 0 : -1));
}

/** Satır-sütun mantığıyla çözer; tam çözülürse çözümü, yoksa null döndürür */
export function mantikCoz(w: number, h: number, satir: number[][], sutun: number[][]): number[] | null {
  const t = new Array(w * h).fill(-1);
  let degisti = true;
  while (degisti) {
    degisti = false;
    for (let r = 0; r < h; r++) {
      const l = t.slice(r * w, r * w + w);
      const s = satirCoz(l, satir[r]); if (!s) return null;
      for (let c = 0; c < w; c++) if (s[c] !== l[c]) { t[r * w + c] = s[c]; degisti = true; }
    }
    for (let c = 0; c < w; c++) {
      const l = Array.from({ length: h }, (_, r) => t[r * w + c]);
      const s = satirCoz(l, sutun[c]); if (!s) return null;
      for (let r = 0; r < h; r++) if (s[r] !== l[r]) { t[r * w + c] = s[r]; degisti = true; }
    }
  }
  return t.includes(-1) ? null : t;
}

const ipuclari = (w: number, h: number, g: number[]) => ({
  satir: Array.from({ length: h }, (_, r) => ipucuCikar(g.slice(r * w, r * w + w))),
  sutun: Array.from({ length: w }, (_, c) => ipucuCikar(Array.from({ length: h }, (_, r) => g[r * w + c]))),
});

function boyut(b: Baglam): [number, number] {
  if (b.kademe === 'ilkokul') return [5, 5];
  if (b.kademe === 'ortaokul') { const n = b.oran < 0.34 ? 8 : b.oran < 0.67 ? arasi(b.rng, 8, 9) : arasi(b.rng, 9, 10); return [n, n]; }
  const n = b.oran < 0.25 ? 12 : b.oran < 0.5 ? arasi(b.rng, 12, 13) : b.oran < 0.75 ? arasi(b.rng, 13, 14) : arasi(b.rng, 14, 15);
  return [n, n];
}

export const DENEME_SINIRI = 400;

export const resimMotor: BulmacaMotor<ResimD, ResimH> = {
  id: 'resim',
  ad: 'Resimli Bulmaca',
  kisa: 'Sayılara bakarak gizli resmi boya.',
  simge: '🖼️',
  renk: '#e0567a',
  beceri: 'Mantık',
  kural: [
    'Satır ve sütun başındaki sayılar, art arda boyanacak kare gruplarıdır.',
    'Gruplar arasında en az bir boş kare olur.',
    'Boş olduğundan emin olduğun kareye çarpı koy.',
    'Parmağını sürükleyerek birden çok kare boyayabilirsin.',
  ],
  uret(b) {
    const [w, h] = boyut(b);
    let g: number[] = [];
    for (let d = 0; d < DENEME_SINIRI; d++) {
      // denemeler ilerledikçe doluluk hafifçe artar: çözülebilirlik kolaylaşır
      const yogun = 0.55 + Math.min(0.2, d * 0.002);
      g = Array.from({ length: w * h }, () => (b.rng() < yogun ? 1 : 0));
      const ip = ipuclari(w, h, g);
      if (ip.satir.some((s) => !s.length) || ip.sutun.some((s) => !s.length)) continue;
      if (mantikCoz(w, h, ip.satir, ip.sutun)) return { w, h, ...ip, cozum: g, tablo: new Array(w * h).fill(0) };
    }
    // son çare (pratikte erişilmez): tam dolu tablo hep tek çözümlüdür
    g = new Array(w * h).fill(1);
    return { w, h, ...ipuclari(w, h, g), cozum: g, tablo: new Array(w * h).fill(0) };
  },
  hamle(d, h) {
    if (!h || h.t !== 'boya' || !Number.isInteger(h.i) || h.i < 0 || h.i >= d.tablo.length || !(h.k in KOD)) return null;
    const v = KOD[h.k];
    if (d.tablo[h.i] === v) return null;
    const tablo = [...d.tablo]; tablo[h.i] = v;
    return { ...d, tablo };
  },
  bitti: (d) => d.cozum.every((v, i) => (v === 1) === (d.tablo[i] === 1)),
  ipucu(d) {
    // önce yanlış boyanmış kareyi temizle, sonra eksik bir kareyi boya
    const yanlis = d.tablo.findIndex((v, i) => v === 1 && d.cozum[i] !== 1);
    if (yanlis >= 0) return { t: 'boya', i: yanlis, k: 'bos' };
    const eksik = d.cozum.findIndex((v, i) => v === 1 && d.tablo[i] !== 1);
    return eksik < 0 ? null : { t: 'boya', i: eksik, k: 'dolu' };
  },
  ozet: (d) => `${d.w}×${d.h} · ${d.cozum.filter((v) => v === 1).length} kare`,
};
