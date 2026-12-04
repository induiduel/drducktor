/**
 * Buz Kaydırma: itilen blok duvara/engele/başka bloğa çarpana dek kayar. Her blok kendi rengindeki hedefe oturunca çözülür.
 * Ortaokul: kilitli hücre (aynı renk blok hedefine oturunca kalıcı açılır). Lise: boya hücresi ve yön okları.
 * Üretim rastgele kurulur, en kısa çözüm BFS ile bulunur (durum sınırlı).
 */
import { type BulmacaMotor, type Baglam, type Rng, tam, karis, egri } from '../tipler';

export type Yon = 'y' | 'a' | 's' | 'g';
export const YONLER: Yon[] = ['y', 'a', 's', 'g'];
export interface BuzBlok { /** renk */ r: number; /** hücre */ i: number }
export interface BuzD {
  n: number;
  duvar: boolean[];
  /** Hedef rengi, yoksa -1 */
  hedef: number[];
  /** Kilit rengi, yoksa -1 */
  kilit: number[];
  /** Boya rengi, yoksa -1 */
  boya: number[];
  /** Yön oku, yoksa '' */
  ok: (Yon | '')[];
  bloklar: BuzBlok[];
  /** Renge göre açılmış kilitler */
  acik: boolean[];
  /** En kısa çözüm uzunluğu */
  en: number;
}
export type BuzH = { t: 'it'; blok: number; yon: Yon };

/** Renk sayısı (kabuk/tahta paleti bu sırayla) */
export const BUZ_RENK = 5;
const DY: Record<Yon, [number, number]> = { y: [-1, 0], a: [1, 0], s: [0, -1], g: [0, 1] };

type Durum = { b: BuzBlok[]; a: boolean[] };

function kaydir(d: BuzD, s: Durum, k: number, yon: Yon): BuzBlok | null {
  const n = d.n;
  let { i, r } = s.b[k];
  let y = yon;
  for (let adim = 0; adim < n * n * 4; adim++) {
    const [dr, dc] = DY[y];
    const rr = Math.floor(i / n) + dr, cc = (i % n) + dc;
    if (rr < 0 || rr >= n || cc < 0 || cc >= n) break;
    const j = rr * n + cc;
    if (d.duvar[j] || (d.kilit[j] >= 0 && !s.a[d.kilit[j]]) || s.b.some((b, m) => m !== k && b.i === j)) break;
    i = j;
    if (d.boya[j] >= 0) r = d.boya[j];
    if (d.ok[j]) y = d.ok[j] as Yon;
  }
  const o = s.b[k];
  return i === o.i && r === o.r ? null : { i, r };
}

function uygula(d: BuzD, s: Durum, k: number, yon: Yon): Durum | null {
  const yeni = kaydir(d, s, k, yon);
  if (!yeni) return null;
  const b = s.b.map((x, m) => (m === k ? yeni : x));
  const a = [...s.a];
  for (const x of b) if (d.hedef[x.i] === x.r) a[x.r] = true;
  return { b, a };
}

const cozulduMu = (d: BuzD, b: BuzBlok[]) => d.hedef.every((h, j) => h < 0 || b.some((x) => x.i === j && x.r === h));
/** Sayısal durum anahtarı: blok başına 9 bit (hücre < 64, renk < 8) + kilit bitleri (en çok 4 blok → 41 bit) */
const anahtar = (s: Durum) => {
  let k = 0;
  for (const x of s.b) k = k * 512 + x.i * 8 + x.r;
  for (const x of s.a) k = k * 2 + (x ? 1 : 0);
  return k;
};

/** En kısa çözüm (hamle listesi); yoksa ya da sınır aşılırsa null */
export function buzCoz(d: BuzD, sinir = 60000, sayac?: { n: number }): BuzH[] | null {
  const bas: Durum = { b: d.bloklar, a: d.acik };
  if (cozulduMu(d, bas.b)) return [];
  const onceki = new Map<number, [number, BuzH] | null>();
  const k0 = anahtar(bas);
  onceki.set(k0, null);
  let kuyruk: [Durum, number][] = [[bas, k0]];
  while (kuyruk.length) {
    const sonraki: [Durum, number][] = [];
    for (const [s, ks] of kuyruk) {
      for (let k = 0; k < s.b.length; k++) for (const yon of YONLER) {
        const y = uygula(d, s, k, yon);
        if (!y) continue;
        const ky = anahtar(y);
        if (onceki.has(ky)) continue;
        const h: BuzH = { t: 'it', blok: k, yon };
        onceki.set(ky, [ks, h]);
        if (cozulduMu(d, y.b)) {
          const yol: BuzH[] = [];
          for (let c: number = ky; ;) { const p = onceki.get(c); if (!p) break; yol.unshift(p[1]); c = p[0]; }
          return yol;
        }
        if (sayac) sayac.n++;
        if (onceki.size > sinir) return null;
        sonraki.push([y, ky]);
      }
    }
    kuyruk = sonraki;
  }
  return null;
}

/** Ön eleme: her hedef rengine, öbür bloklar yokken ve kilitler açıkken, bir blok o renkle ulaşabiliyor mu */
function tekTekUlasir(d: BuzD): boolean {
  const acik = new Array(BUZ_RENK).fill(true);
  const ulasir = new Set<number>();
  d.bloklar.forEach((b0) => {
    const gor = new Set<number>([b0.i * 8 + b0.r]);
    const kuyruk = [b0];
    while (kuyruk.length) {
      const b = kuyruk.pop()!;
      if (d.hedef[b.i] === b.r) ulasir.add(b.r);
      for (const y of YONLER) {
        const s = kaydir(d, { b: [b], a: acik }, 0, y);
        if (s && !gor.has(s.i * 8 + s.r)) { gor.add(s.i * 8 + s.r); kuyruk.push(s); }
      }
    }
  });
  return d.hedef.every((h) => h < 0 || ulasir.has(h));
}

function kur(b: Baglam, rng: Rng): BuzD {
  const { kademe, oran } = b;
  const n = kademe === 'ilkokul' ? 5 : kademe === 'ortaokul' ? 6 : 7;
  const N = n * n;
  const blokSay = kademe === 'ilkokul' ? (oran < 0.4 ? 1 : 2) : kademe === 'ortaokul' ? (oran < 0.4 ? 2 : 3) : 3; // 4 blokta 7×7 durum uzayı BFS sınırını aşıyor
  const d: BuzD = {
    n, duvar: new Array(N).fill(false), hedef: new Array(N).fill(-1), kilit: new Array(N).fill(-1), boya: new Array(N).fill(-1),
    ok: new Array(N).fill(''), bloklar: [], acik: new Array(BUZ_RENK).fill(false), en: 0,
  };
  const bos = karis(rng, [...Array(N).keys()]);
  const al = () => bos.pop()!;
  const duvarSay = Math.round(N * (0.1 + 0.06 * tam(rng, 2)));
  for (let k = 0; k < duvarSay; k++) d.duvar[al()] = true;
  const renkler = karis(rng, [...Array(BUZ_RENK).keys()]).slice(0, blokSay);
  // hedefler çoğunlukla bir duvarın ya da kenarın dibinde: blok orada durabilsin
  const dipte = (i: number) => YONLER.some((y) => {
    const rr = Math.floor(i / n) + DY[y][0], cc = (i % n) + DY[y][1];
    return rr < 0 || rr >= n || cc < 0 || cc >= n || d.duvar[rr * n + cc];
  });
  for (const r of renkler) {
    const k = bos.findIndex(dipte);
    d.hedef[k >= 0 && rng() < 0.85 ? bos.splice(k, 1)[0] : al()] = r;
  }
  // lise: bir blok "yanlış" renkte başlar, onu doğru renge boyayan hücre vardır
  const boyaVar = kademe === 'lise';
  const yanlisRenk = boyaVar ? [...Array(BUZ_RENK).keys()].find((x) => !renkler.includes(x))! : -1;
  renkler.forEach((r, k) => d.bloklar.push({ r: boyaVar && k === 0 ? yanlisRenk : r, i: al() }));
  if (boyaVar) {
    d.boya[al()] = renkler[0];
    if (oran >= 0.5) d.boya[al()] = renkler[1 + tam(rng, renkler.length - 1)];
  }
  if (kademe !== 'ilkokul') {
    const kilitSay = kademe === 'ortaokul' ? (oran < 0.5 ? 1 : 2) : 1;
    for (let k = 0; k < kilitSay; k++) d.kilit[al()] = renkler[tam(rng, renkler.length)];
  }
  if (kademe === 'lise') {
    const okSay = egri(oran, 1, 3);
    for (let k = 0; k < okSay; k++) d.ok[al()] = YONLER[tam(rng, 4)];
  }
  return d;
}

export const buzMotor: BulmacaMotor<BuzD, BuzH> = {
  id: 'buz',
  ad: 'Buz Kaydırma',
  kisa: 'Blokları buzda kaydır, her birini kendi rengindeki hedefe oturt.',
  simge: '🧊',
  renk: '#0ea5e9',
  beceri: 'Uzamsal',
  kural: [
    'Bir bloğa dokunup kaydır ya da ok düğmelerine bas.',
    'Blok duvara, kilide ya da başka bloğa çarpana dek kayar.',
    'Her blok kendi rengindeki hedef karesinde durunca bulmaca çözülür.',
    'Kilit aynı renkli blok hedefe oturunca açılır; boya bloğun rengini, ok yönünü değiştirir.',
  ],
  uret(b: Baglam): BuzD {
    const { kademe, oran, rng } = b;
    const [alt, ust] = kademe === 'ilkokul' ? [egri(oran, 2, 4), egri(oran, 3, 7)] : kademe === 'ortaokul' ? [egri(oran, 4, 6), egri(oran, 6, 10)] : [egri(oran, 5, 8), egri(oran, 8, 13)];
    let en: BuzD | null = null, enFark = Infinity;
    // Durum bütçesi (zamana değil sayıya bağlı: aynı tohum her yerde aynı bulmacayı verir)
    const sayac = { n: 0 };
    for (let deneme = 0; deneme < 400 && sayac.n < 450000; deneme++) {
      const d = kur(b, rng);
      if (!tekTekUlasir(d)) continue;
      const yol = buzCoz(d, 30000, sayac);
      if (!yol || yol.length === 0) continue;
      const L = yol.length;
      const fark = L < alt ? (alt - L) * 2 : L > ust ? L - ust : 0;
      if (fark < enFark) { en = { ...d, en: L }; enFark = fark; }
      if (fark === 0 || (deneme >= 25 && en)) break;
    }
    if (en) return en;
    // olağan dışı: tek blok, engelsiz, hedef aynı satırın ucunda
    const n = kademe === 'ilkokul' ? 5 : kademe === 'ortaokul' ? 6 : 7, N = n * n;
    return {
      n, duvar: new Array(N).fill(false), hedef: new Array(N).fill(-1).map((_, i) => (i === n - 1 ? 0 : -1)), kilit: new Array(N).fill(-1),
      boya: new Array(N).fill(-1), ok: new Array(N).fill(''), bloklar: [{ r: 0, i: 0 }], acik: new Array(BUZ_RENK).fill(false), en: 1,
    };
  },
  hamle(d, h) {
    if (!h || h.t !== 'it' || !Number.isInteger(h.blok) || h.blok < 0 || h.blok >= d.bloklar.length || !YONLER.includes(h.yon)) return null;
    const y = uygula(d, { b: d.bloklar, a: d.acik }, h.blok, h.yon);
    return y ? { ...d, bloklar: y.b, acik: y.a } : null;
  },
  bitti: (d) => cozulduMu(d, d.bloklar),
  ipucu(d) {
    const y = buzCoz(d, 60000);
    return y && y.length ? y[0] : null;
  },
  hedefHamle: (d) => d.en,
  ozet: (d) => `${d.n}×${d.n} · ${d.bloklar.length} blok`,
};
