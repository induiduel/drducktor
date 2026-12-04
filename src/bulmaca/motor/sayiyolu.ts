/** Sayı Yolu (Numbrix): 1'den N'e yatay/dikey komşu hücrelerle giden yol. Verilenlerle çözüm tektir (sınırlı sayaçla doğrulanır). */
import { type BulmacaMotor, type Baglam, tam, karis, egri, type Rng } from '../tipler';

export interface SayiyoluD {
  n: number;
  /** Oyuncunun değerleri (0 = boş); verili hücreler de burada */
  v: number[];
  /** Verili mi (değişmez) */
  verili: boolean[];
  /** Üretilen çözüm */
  cozum: number[];
}
/** v = 0 siler */
export type SayiyoluH = { t: 'yaz'; i: number; v: number };

const komsu = (n: number, i: number) => {
  const r = Math.floor(i / n), c = i % n, s: number[] = [];
  if (r > 0) s.push(i - n);
  if (r < n - 1) s.push(i + n);
  if (c > 0) s.push(i - 1);
  if (c < n - 1) s.push(i + 1);
  return s;
};
const uzak = (n: number, a: number, b: number) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs((a % n) - (b % n));

/** Izgarayı dolaşan rastgele Hamilton yolu (Warnsdorff + sınırlı geri izleme); yol[k] = k+1 sayısının hücresi */
function hamilton(n: number, rng: Rng): number[] {
  const N = n * n;
  for (let deneme = 0; deneme < 200; deneme++) {
    const kul = new Array(N).fill(false);
    const yol = [tam(rng, N)];
    kul[yol[0]] = true;
    let butce = 5000;
    const ilerle = (): boolean => {
      if (yol.length === N) return true;
      if (--butce < 0) return false;
      const e = yol[yol.length - 1];
      const ad = karis(rng, komsu(n, e).filter((k) => !kul[k]))
        .map((k) => ({ k, d: komsu(n, k).filter((x) => !kul[x]).length }))
        .sort((a, b) => a.d - b.d);
      for (const { k } of ad) {
        kul[k] = true; yol.push(k);
        if (ilerle()) return true;
        kul[k] = false; yol.pop();
      }
      return false;
    };
    if (ilerle()) return yol;
  }
  // yedek: yılan
  const yol: number[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) yol.push(r * n + (r % 2 ? n - 1 - c : c));
  return yol;
}

/**
 * Verili değerlerle (hücre → sayı, 0 boş) çözüm sayar (en çok 2). Düğüm sınırı aşılırsa 'sinir'.
 * Bulunan ilk farklı çözüm `farkli` olarak döner.
 */
export function sayiyoluSay(n: number, ver: number[], cozum?: number[], sinir = 40000): { sayi: number; farkli?: number[]; sinir?: boolean } {
  const N = n * n;
  const konum = new Array(N + 2).fill(-1);
  ver.forEach((v, i) => { if (v) konum[v] = i; });
  // sonraki verili sayı
  const sonraki = new Array(N + 2).fill(0);
  for (let v = N; v >= 1; v--) sonraki[v] = konum[v] >= 0 ? v : (sonraki[v + 1] || 0);
  const kul = ver.map((v) => v > 0);
  const deg = new Array(N).fill(0);
  let sayi = 0, dugum = 0, asti = false;
  let farkli: number[] | undefined;
  const uygun = (k: number, p: number) => {
    const g = sonraki[k + 1];
    if (!g) return true;
    const dd = uzak(n, p, konum[g]);
    return dd <= g - k && (g - k - dd) % 2 === 0;
  };
  const yerles = (k: number, p: number) => {
    if (sayi >= 2 || asti) return;
    if (++dugum > sinir) { asti = true; return; }
    deg[p] = k;
    if (k === N) {
      sayi++;
      if (cozum && !farkli && deg.some((x, i) => x !== cozum[i])) farkli = [...deg];
      return;
    }
    const s = k + 1;
    if (konum[s] >= 0) { if (uzak(n, p, konum[s]) === 1) yerles(s, konum[s]); return; }
    for (const q of komsu(n, p)) {
      if (kul[q] || !uygun(s, q)) continue;
      kul[q] = true;
      yerles(s, q);
      kul[q] = false;
      if (sayi >= 2 || asti) return;
    }
  };
  if (konum[1] >= 0) yerles(1, konum[1]);
  else for (let p = 0; p < N && sayi < 2 && !asti; p++) if (!kul[p] && uygun(1, p)) { kul[p] = true; yerles(1, p); kul[p] = false; }
  return { sayi, farkli, sinir: asti };
}

export const sayiyoluBitti = (n: number, v: number[]) => {
  const N = n * n, konum = new Array(N + 1).fill(-1);
  for (let i = 0; i < N; i++) { const x = v[i]; if (x < 1 || x > N || konum[x] >= 0) return false; konum[x] = i; }
  for (let k = 1; k < N; k++) if (uzak(n, konum[k], konum[k + 1]) !== 1) return false;
  return true;
};

export const sayiyoluMotor: BulmacaMotor<SayiyoluD, SayiyoluH> = {
  id: 'sayiyolu',
  ad: 'Sayı Yolu',
  kisa: "1'den başlayıp komşu kareler üzerinden son sayıya giden yolu tamamla.",
  beceri: 'Mantık',
  kural: [
    "Her kareye bir sayı yaz; 1'den en büyük sayıya kadar hepsi bir kez kullanılır.",
    'Ardışık sayılar yan yana ya da üst üste olmalı (çapraz olmaz).',
    'Hazır verilen sayılar değişmez; yolu onlardan tahmin et.',
  ],
  uret(b: Baglam): SayiyoluD {
    const { kademe, oran, rng } = b;
    const n = kademe === 'ilkokul' ? (oran < 0.5 ? 4 : 5) : kademe === 'ortaokul' ? 6 : oran < 0.5 ? 7 : 8;
    const N = n * n;
    const yuzde = kademe === 'ilkokul' ? egri(oran, 50, 32) : kademe === 'ortaokul' ? egri(oran, 36, 24) : egri(oran, 30, 18);
    const yol = hamilton(n, rng);
    const cozum = new Array(N).fill(0);
    yol.forEach((p, k) => { cozum[p] = k + 1; });
    const verili = new Array(N).fill(false);
    verili[yol[0]] = true;
    verili[yol[N - 1]] = true;
    for (const p of karis(rng, yol)) { if (verili.filter(Boolean).length >= Math.round((N * yuzde) / 100)) break; verili[p] = true; }
    const enUzunBoslukOrta = (): boolean => {
      let enA = 0, enB = 0, onceki = 1;
      for (let k = 2; k <= N; k++) if (verili[yol[k - 1]]) { if (k - onceki > enB - enA) { enA = onceki; enB = k; } onceki = k; }
      if (enB - enA < 2) return false;
      verili[yol[Math.floor((enA + enB) / 2) - 1]] = true;
      return true;
    };
    const tekCozum = () => { const s = sayiyoluSay(n, cozum.map((x, i) => (verili[i] ? x : 0)), cozum); return { s, ok: s.sayi === 1 && !s.sinir }; };
    for (let tur = 0; tur < N; tur++) {
      const { s, ok } = tekCozum();
      if (ok) break;
      if (s.farkli) {
        // farklı çözümün ayrıldığı hücreyi verili yap
        const ayr = s.farkli.findIndex((x, i) => x !== cozum[i] && !verili[i]);
        if (ayr >= 0) { verili[ayr] = true; continue; }
      }
      // en uzun boşluğun ortasını ver
      enUzunBoslukOrta();
    }
    // Döngü tek çözümü (ya da düğüm sınırına takılmadan) doğrulayamadan bittiyse: doğrulanana dek ipucu ekle
    while (!tekCozum().ok && enUzunBoslukOrta()) { /* bir ipucu daha eklendi */ }
    return { n, v: cozum.map((x, i) => (verili[i] ? x : 0)), verili, cozum };
  },
  hamle(d, h) {
    if (!h || h.t !== 'yaz') return null;
    const N = d.n * d.n;
    if (!Number.isInteger(h.i) || h.i < 0 || h.i >= N || !Number.isInteger(h.v) || h.v < 0 || h.v > N) return null;
    if (d.verili[h.i] || d.v[h.i] === h.v) return null;
    const v = [...d.v];
    if (h.v) {
      const j = v.indexOf(h.v);
      if (j >= 0) { if (d.verili[j]) return null; v[j] = 0; }
    }
    v[h.i] = h.v;
    return { ...d, v };
  },
  bitti: (d) => sayiyoluBitti(d.n, d.v),
  ipucu(d) {
    if (sayiyoluBitti(d.n, d.v)) return null;
    // önce yanlış yazılmış hücreler, sonra boşlar (küçük sayıdan başlayarak)
    let en = -1;
    for (let i = 0; i < d.v.length; i++) {
      if (d.v[i] === d.cozum[i]) continue;
      if (en < 0 || (d.v[i] !== 0) > (d.v[en] !== 0) || ((d.v[i] !== 0) === (d.v[en] !== 0) && d.cozum[i] < d.cozum[en])) en = i;
    }
    return en < 0 ? null : { t: 'yaz', i: en, v: d.cozum[en] };
  },
  hedefHamle: (d) => d.verili.filter((x) => !x).length,
  ozet: (d) => `${d.n}×${d.n} · 1–${d.n * d.n}`,
};
