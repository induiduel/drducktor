/** Sudoku: ilkokul 4×4, ortaokul 6×6, lise 9×9; tek çözümlü (çözüm sayacıyla doğrulanır). */
import { type BulmacaMotor, type Baglam, type Rng, egri, karis } from '../tipler';

export interface SudokuD {
  n: number;
  /** kutu satır / sütun boyu */
  kr: number;
  kc: number;
  verili: number[];
  tablo: number[];
  cozum: number[];
}
export type SudokuH = { t: 'yaz'; i: number; v: number };

const kutu = (n: number, kr: number, kc: number, i: number) => {
  const r = Math.floor(i / n), c = i % n;
  return Math.floor(r / kr) * (n / kc) + Math.floor(c / kc);
};
const bitSay = (m: number) => { let k = 0; while (m) { m &= m - 1; k++; } return k; };

/**
 * Aday bitmask + en az adaylı hücre ile geri izleme. `sinir` kadar çözüm bulunca durur.
 * rng verilirse adaylar karışık sırayla denenir ve ilk çözüm `t` içine yazılır (tam tablo üretimi).
 */
export function cozumSay(t0: number[], n: number, kr: number, kc: number, sinir = 2, rng?: Rng): { sayi: number; ilk: number[] | null } {
  const t = [...t0];
  const sat = new Array(n).fill(0), sut = new Array(n).fill(0), kut = new Array(n).fill(0);
  const kb = t.map((_, i) => kutu(n, kr, kc, i));
  for (let i = 0; i < t.length; i++) {
    const v = t[i]; if (!v) continue;
    const b = 1 << v, r = Math.floor(i / n), c = i % n;
    if ((sat[r] | sut[c] | kut[kb[i]]) & b) return { sayi: 0, ilk: null };
    sat[r] |= b; sut[c] |= b; kut[kb[i]] |= b;
  }
  const tum = (1 << (n + 1)) - 2;
  let sayi = 0, ilk: number[] | null = null;
  const git = (): boolean => {
    let en = -1, enM = 0, enK = 99;
    for (let i = 0; i < t.length; i++) {
      if (t[i]) continue;
      const m = tum & ~(sat[Math.floor(i / n)] | sut[i % n] | kut[kb[i]]);
      const k = bitSay(m);
      if (k < enK) { en = i; enM = m; enK = k; if (k <= 1) break; }
    }
    if (en < 0) { sayi++; if (!ilk) ilk = [...t]; return sayi >= sinir; }
    if (!enK) return false;
    const r = Math.floor(en / n), c = en % n, bx = kb[en];
    let vs: number[] = [];
    for (let v = 1; v <= n; v++) if (enM & (1 << v)) vs.push(v);
    if (rng) vs = karis(rng, vs);
    for (const v of vs) {
      const b = 1 << v;
      t[en] = v; sat[r] |= b; sut[c] |= b; kut[bx] |= b;
      const dur = git();
      t[en] = 0; sat[r] &= ~b; sut[c] &= ~b; kut[bx] &= ~b;
      if (dur) return true;
    }
    return false;
  };
  git();
  return { sayi, ilk };
}

function boyut(b: Baglam): { n: number; kr: number; kc: number; hedef: number } {
  if (b.kademe === 'ilkokul') return { n: 4, kr: 2, kc: 2, hedef: egri(b.oran, 9, 5) };
  if (b.kademe === 'ortaokul') return { n: 6, kr: 2, kc: 3, hedef: egri(b.oran, 20, 12) };
  return { n: 9, kr: 3, kc: 3, hedef: egri(b.oran, 36, 24) };
}

export const sudokuMotor: BulmacaMotor<SudokuD, SudokuH> = {
  id: 'sudoku',
  ad: 'Sudoku',
  kisa: 'Her satır, sütun ve kutuda her rakam bir kez.',
  simge: '🔢',
  renk: '#4f7cff',
  beceri: 'Mantık',
  kural: [
    'Boş bir kareye dokun.',
    'Alttaki tuşlardan bir rakam seç.',
    'Her satır, sütun ve kalın kutuda her rakam yalnız bir kez olur.',
    'Kırmızı rakamlar çakışıyor demektir.',
  ],
  uret(b) {
    const { n, kr, kc, hedef } = boyut(b);
    const cozum = cozumSay(new Array(n * n).fill(0), n, kr, kc, 1, b.rng).ilk!;
    const t = [...cozum];
    let dolu = t.length;
    for (const i of karis(b.rng, t.map((_, i) => i))) {
      if (dolu <= hedef) break;
      const v = t[i]; t[i] = 0;
      if (cozumSay(t, n, kr, kc, 2).sayi === 1) dolu--; else t[i] = v;
    }
    return { n, kr, kc, verili: t, tablo: [...t], cozum };
  },
  hamle(d, h) {
    if (!h || h.t !== 'yaz' || !Number.isInteger(h.i) || !Number.isInteger(h.v)) return null;
    if (h.i < 0 || h.i >= d.tablo.length || h.v < 0 || h.v > d.n) return null;
    if (d.verili[h.i] || d.tablo[h.i] === h.v) return null;
    const tablo = [...d.tablo]; tablo[h.i] = h.v;
    return { ...d, tablo };
  },
  bitti: (d) => d.tablo.every((v, i) => v === d.cozum[i]),
  ipucu(d) {
    // önce yanlış dolu hücre, sonra boş hücre
    let i = d.tablo.findIndex((v, k) => v && v !== d.cozum[k]);
    if (i < 0) i = d.tablo.findIndex((v) => !v);
    return i < 0 ? null : { t: 'yaz', i, v: d.cozum[i] };
  },
  ozet: (d) => `${d.n}×${d.n} · ${d.verili.filter(Boolean).length} verili`,
};

/** Tahtanın kullandığı yardımcı: çakışan hücreler */
export function cakismalar(d: SudokuD): Set<number> {
  const s = new Set<number>(), { n, kr, kc, tablo } = d;
  for (let i = 0; i < tablo.length; i++) {
    if (!tablo[i]) continue;
    for (let j = i + 1; j < tablo.length; j++) {
      if (tablo[j] !== tablo[i]) continue;
      if (Math.floor(i / n) === Math.floor(j / n) || i % n === j % n || kutu(n, kr, kc, i) === kutu(n, kr, kc, j)) { s.add(i); s.add(j); }
    }
  }
  return s;
}
export const kutuNo = kutu;
