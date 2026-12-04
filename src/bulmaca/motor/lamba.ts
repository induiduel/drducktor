/** Lambalar (Lights Out): basılan lamba ve komşuları yanar/söner; hepsini söndür. En az basış GF(2) Gauss elemesiyle bulunur. */
import { type BulmacaMotor, type Baglam, tam, egri } from '../tipler';

export interface LambaD {
  n: number;
  /** Çapraz komşular da değişir mi */
  capraz: boolean;
  /** 1 = yanık */
  l: number[];
  /** Üretimde hesaplanan en az basış */
  en: number;
}
export type LambaH = { t: 'bas'; i: number };

/** i'ye basınca değişen hücreler */
export function etki(n: number, capraz: boolean, i: number): number[] {
  const r = Math.floor(i / n), c = i % n, s: number[] = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (dr !== 0 && dc !== 0 && !capraz) continue;
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < n && cc >= 0 && cc < n) s.push(rr * n + cc);
  }
  return s;
}

/** En az basışlı çözüm (basılacak hücreler); çözüm yoksa null */
export function lambaCoz(n: number, capraz: boolean, l: number[]): number[] | null {
  const N = n * n;
  // Satır j: A[j][i] = i'ye basış j'yi değiştirir mi; son sütun l[j]
  const A: number[][] = [];
  for (let j = 0; j < N; j++) { A.push(new Array(N + 1).fill(0)); A[j][N] = l[j]; }
  for (let i = 0; i < N; i++) for (const j of etki(n, capraz, i)) A[j][i] = 1;
  const pivotSutun: number[] = [];
  let satir = 0;
  for (let s = 0; s < N && satir < N; s++) {
    let p = -1;
    for (let j = satir; j < N; j++) if (A[j][s]) { p = j; break; }
    if (p < 0) continue;
    [A[p], A[satir]] = [A[satir], A[p]];
    for (let j = 0; j < N; j++) if (j !== satir && A[j][s]) for (let k = s; k <= N; k++) A[j][k] ^= A[satir][k];
    pivotSutun.push(s); satir++;
  }
  for (let j = satir; j < N; j++) if (A[j][N]) return null;
  const pivotMu = new Set(pivotSutun);
  const serbest = [...Array(N).keys()].filter((s) => !pivotMu.has(s));
  const sinir = Math.min(serbest.length, 14);
  let en: number[] | null = null;
  for (let m = 0; m < 1 << sinir; m++) {
    const x = new Array(N).fill(0);
    serbest.forEach((s, k) => { if (k < sinir) x[s] = (m >> k) & 1; });
    pivotSutun.forEach((s, j) => {
      let v = A[j][N];
      for (const f of serbest) if (A[j][f] && x[f]) v ^= 1;
      x[s] = v;
    });
    const basis = x.flatMap((v, i) => (v ? [i] : []));
    if (!en || basis.length < en.length) en = basis;
  }
  return en;
}

function bas(d: LambaD, i: number): number[] {
  const l = [...d.l];
  for (const j of etki(d.n, d.capraz, i)) l[j] ^= 1;
  return l;
}

export const lambaMotor: BulmacaMotor<LambaD, LambaH> = {
  id: 'lamba',
  ad: 'Lambalar',
  kisa: 'Bir lambaya bas: kendisi ve komşuları değişir. Hepsini söndür!',
  beceri: 'Mantık',
  kural: [
    'Bir lambaya basınca o lamba ve komşuları yanar ya da söner.',
    'Bütün lambaları söndürünce bulmaca çözülür.',
    'Aynı lambaya iki kez basmak hiçbir şey değiştirmez.',
    'Çapraz kipte köşegen komşular da değişir.',
  ],
  uret(b: Baglam): LambaD {
    const { kademe, oran, rng } = b;
    const n = kademe === 'ilkokul' ? (oran < 0.5 ? 3 : 4) : kademe === 'ortaokul' ? 5 : oran < 0.34 ? 5 : 6;
    const capraz = kademe === 'lise' && oran >= 0.5;
    const k = kademe === 'ilkokul' ? egri(oran, 2, 5) : kademe === 'ortaokul' ? egri(oran, 4, 9) : egri(oran, 6, 13);
    // Deneme sınırı: çok nadir de olsa sonsuz döngüye girmesin
    for (let deneme = 0; deneme < 200; deneme++) {
      const sec = new Set<number>();
      while (sec.size < Math.min(k, n * n - 1)) sec.add(tam(rng, n * n));
      let d: LambaD = { n, capraz, l: new Array(n * n).fill(0), en: 0 };
      for (const i of sec) d = { ...d, l: bas(d, i) };
      if (d.l.every((v) => !v)) continue;
      const c = lambaCoz(n, capraz, d.l);
      if (!c) continue;
      return { ...d, en: c.length };
    }
    // Yedek: ortadaki tek basış her zaman çözülebilir bir tahta verir
    const d: LambaD = { n, capraz, l: new Array(n * n).fill(0), en: 1 };
    const l = bas(d, Math.floor((n * n) / 2));
    return { ...d, l, en: lambaCoz(n, capraz, l)?.length || 1 };
  },
  hamle(d, h) {
    if (!h || h.t !== 'bas' || !Number.isInteger(h.i) || h.i < 0 || h.i >= d.n * d.n) return null;
    return { ...d, l: bas(d, h.i) };
  },
  bitti: (d) => d.l.every((v) => !v),
  ipucu(d) {
    const c = lambaCoz(d.n, d.capraz, d.l);
    return c && c.length ? { t: 'bas', i: c[0] } : null;
  },
  hedefHamle: (d) => d.en,
  ozet: (d) => `${d.n}×${d.n}${d.capraz ? ' · çapraz' : ''}`,
};
