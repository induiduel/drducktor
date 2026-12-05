/**
 * Ateş ve Su yan bölüm üreteci: yapboz parça kalıpları (kuyruk B2).
 *
 * Her kalıp tohumlu rastgeleyle (r) elmassız bir aday kurar; elmaslar sonradan çözüm yolunun üstüne konur (atesSuUretec.ts).
 * Kademe 0 (kolay): zikzak basamak + havuzlar (+ kol geçidi).
 * Kademe 1 (orta): nöbet: duvardaki geçidi biri düğmede tutar, öbürü geçip karşı düğmeden onu geçirir; basamaklı teras.
 * Kademe 2 (zor): üç oda: sandığı çukur düğmeye düşürüp ilk geçidi kalıcı tutun; yüksek kolla ikinci geçit.
 * Kademe 3 (çok zor): sandık önce basamak (yüksek kol), sonra ağırlık (çukur düğme): sıra ters olursa bölüm kilitlenir;
 *   ardından ikinci nöbet geçidi (biri düğmede, öbürü kolla kalıcı açar).
 * Doluluk: iç alan 4×3 bloğa bölünür; içinde öge (iç duvar, sıvı, düğme, kol, geçit, sandık, kapı, böcek, elmas) olmayan blok boştur.
 * Boş bloklara tavan, sarkıt ya da çıkıntı eklenir; kabul için doluluk ≥ DOLULUK_ALT.
 */
import type { AtesSuBolum } from './atesSuBolumler';

export const G = 24, Y = 14;
export type Tema = 'orman' | 'kuru' | 'magara';
export type Kademe = 0 | 1 | 2 | 3;
export const KADEME_AD = ['kolay', 'orta', 'zor', 'çok zor'] as const;
export const DOLULUK_ALT = 0.8;

/** mulberry32 */
export function tohumluRastgele(tohum: number): () => number {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ADLAR1 = ['Sisli', 'Gizli', 'Eğri', 'Yankılı', 'Dar', 'Kırık', 'Parlak', 'Uykulu', 'Rüzgârlı', 'Yosunlu', 'Kızıl', 'Mavi', 'Kilitli', 'Düğümlü', 'Sessiz', 'Dolambaçlı'];
const ADLAR2 = ['Geçit', 'Basamaklar', 'Kıyı', 'Yamaç', 'Oyuk', 'Köprü', 'Patika', 'Teras', 'Çukur', 'Avlu', 'Sırt', 'Koy', 'Kilit', 'Bölmeler', 'Odalar', 'Nöbet'];
const IPUCU = [
  ['Basamaklardan kapılara tırmanın; kendi sıvınızdan başkasına basmayın.', 'Kolu itip geçidi açın, sonra basamaklardan kapılara tırmanın.'],
  ['Biriniz düğmede beklerken öbürü geçsin; karşıdaki düğme de geride kalanı geçirir.'],
  ['Düğmede biri kalırsa geride kalır: sandık bu işi daha iyi yapar. Sonra yüksekteki kol.'],
  ['Tek sandık, iki iş: çukura düşen sandık geri çıkmaz. Önce basamak, sonra ağırlık; en sonda biriniz öbürünü bekler.'],
];

type R = () => number;
interface Kur {
  h: string[][]; r: R; tam: (a: number, b: number) => number;
  dugmeler: AtesSuBolum['dugmeler']; kollar: AtesSuBolum['kollar']; gecitler: AtesSuBolum['gecitler'];
  bocekler: NonNullable<AtesSuBolum['bocekler']>;
}

function yeniKur(r: R): Kur {
  const h = Array.from({ length: Y }, (_, y) => Array.from({ length: G }, (_, x) => (y === 0 || y >= Y - 2 || x === 0 || x === G - 1 ? '#' : ' ')));
  return { h, r, tam: (a, b) => a + Math.floor(r() * (b - a + 1)), dugmeler: [], kollar: [], gecitler: [], bocekler: [] };
}
const bosMu = (k: Kur, x: number, y: number) => k.h[y]?.[x] === ' ';
const sivi = (k: Kur) => (k.r() < 0.4 ? 'Z' : k.r() < 0.5 ? 'L' : 'W');
/** x1..x2 arasına (zemin) 2–3 genişlikte havuz; başlangıç ve nesnelere değmez */
function havuz(k: Kur, x1: number, x2: number, c = sivi(k)) {
  const w = k.tam(2, 3);
  if (x2 - x1 + 1 < w + 2) return;
  const x = k.tam(x1 + 1, x2 - w);
  for (let i = 0; i < w; i++) if (k.h[Y - 3][x + i] !== ' ' || k.h[Y - 2][x + i] !== '#') return;
  for (let i = 0; i < w; i++) k.h[Y - 2][x + i] = c;
}
/** dik bölme duvarı: x sütununda 1..gy-1 duvar, gy..11 geçit */
function bolme(k: Kur, x: number, id: string, gy = 8) {
  for (let y = 1; y < gy; y++) k.h[y][x] = '#';
  k.gecitler.push({ id, x, y: gy, w: 1, h: Y - 2 - gy });
}
function teras(k: Kur, x: number, sira: number, w: number) {
  for (let i = 0; i < w; i++) k.h[sira][x + i] = '#';
}
function kapilar(k: Kur, x: number, sira: number) {
  k.h[sira - 1][x] = 'A';
  k.h[sira - 1][x + 2] = 'S';
}
/** düzensiz tavan sarkıtları (x1..x2 arası, en çok derin satır) */
function tavan(k: Kur, x1: number, x2: number, derin: number) {
  let d = k.tam(0, derin);
  for (let x = x1; x <= x2; x++) {
    d = Math.max(0, Math.min(derin, d + (k.r() < 0.35 ? (k.r() < 0.5 ? -1 : 1) : 0)));
    for (let y = 1; y <= d; y++) if (bosMu(k, x, y)) k.h[y][x] = '#';
  }
}

/** kademe 0: zikzak basamak + havuz (+ kol geçidi, + böcek) */
function kolay(k: Kur) {
  const { h, r, tam } = k;
  havuz(k, 4, 11); havuz(k, 13, 21);
  const yanSag = r() < 0.5, ust = 4;
  let x0 = yanSag ? tam(13, 17) : tam(4, 8);
  for (let sira = Y - 4; sira > ust; sira -= 2) {
    const w = tam(2, 3);
    teras(k, x0, sira, w);
    x0 = Math.max(2, Math.min(G - 2 - w, x0 + (r() < 0.5 ? -tam(2, 4) : tam(2, 4))));
  }
  const tx = Math.max(1, Math.min(G - 8, x0 - 2));
  teras(k, tx, ust, 6);
  h[ust - 1][tx + 1] = 'A'; h[ust - 1][tx + 4] = 'S';
  if (r() < 0.6) {
    const kx = yanSag ? tam(4, 7) : tam(16, 20);
    if (bosMu(k, kx, Y - 3) && h[Y - 2][kx] === '#') {
      k.kollar.push({ x: kx, y: Y - 3, hedef: 'g' });
      k.gecitler.push({ id: 'g', x: tx + 2, y: 1, w: 1, h: ust - 1 });
    }
  }
  if (r() < 0.4) { const bx = tam(8, 18); if (h[Y - 2][bx] === '#') k.bocekler.push({ x: bx, y: Y - 3, min: Math.max(4, bx - 3), max: Math.min(G - 2, bx + 3) }); }
  tavan(k, 1, G - 2, 1);
}

/** kademe 1: nöbet geçidi + basamaklı teras */
function orta(k: Kur) {
  const { tam, r } = k;
  const cx = tam(9, 12);
  bolme(k, cx, 'g', 8);
  // düğme geçitten en az 5 kare uzakta: bırakan, geçit kapanmadan yetişemez
  k.dugmeler.push({ x: tam(3, cx - 5), y: Y - 3, hedef: 'g' });
  // karşı taraf: ikinci düğme ya da (iki kare yüksek çıkıntıda) kol
  if (r() < 0.5) k.dugmeler.push({ x: tam(cx + 2, cx + 4), y: Y - 3, hedef: 'g' });
  else { const kx = tam(cx + 3, cx + 4); teras(k, kx - 1, 10, 3); k.kollar.push({ x: kx, y: 9, hedef: 'g' }); }
  // kapı terası sağ duvara yaslı (satır 6), iki basamakla çıkılır
  const tx = G - 1 - 6;
  teras(k, tx, 6, 6); kapilar(k, tx + 2, 6);
  teras(k, tx - 3, 8, 2); teras(k, tx - 6, 10, 2);
  havuz(k, 3, cx - 1);
  // sol odada elmas yolu için iki çıkıntı
  const lx = tam(3, cx - 5); teras(k, lx, 10, 2); teras(k, lx + 2, 8, 2);
  if (r() < 0.4) k.bocekler.push({ x: G - 4, y: Y - 3, min: tx, max: G - 2 });
  tavan(k, 1, cx - 1, 2); tavan(k, cx + 1, tx + 5, 2);
}

/**
 * kademe 2–3: üç oda.
 * Oda 1: sandık ve çukur düğme (g1). Düğmeyi tutan biri geride kalır; sandık çukura düşünce geri çıkmaz ve g1'i kalıcı tutar.
 * Zor: oda 2'de iki kare yüksek çıkıntıdaki kol g2'yi açar.
 * Çok zor: g2'nin kolu oda 1'de üç kare yüksek çıkıntıdadır; oraya ancak sandığa basıp çıkılır. Sandık çukura önce itilirse
 *   kol bir daha alınamaz (geri alınamaz hamle). Oda 2–3 arasında ikinci bir nöbet geçidi (g3) daha vardır: biri oda 2'deki
 *   düğmede beklerken öbürü geçip oda 3'teki kolla geçidi kalıcı açar.
 */
function ucOda(k: Kur, cokZor: boolean) {
  const { tam, r } = k;
  const c1 = cokZor ? 10 : tam(9, 10), c2 = cokZor ? 16 : tam(16, 17);
  bolme(k, c1, 'g1', 8); bolme(k, c2, 'g2', 8);
  // oda 1: çukur düğme başlangıcın yanında (geçitten uzak), sandık ortada
  k.h[Y - 2][3] = ' ';
  k.dugmeler.push({ x: 3, y: Y - 2, hedef: 'g1' });
  k.h[Y - 3][cokZor ? 5 : tam(5, 6)] = 'k';
  if (cokZor) {
    // g2'nin kolu üç kare yüksek çıkıntıda: sandığa basıp çıkılır
    teras(k, 7, 9, 2); k.kollar.push({ x: 7, y: 8, hedef: 'g2' });
    // oda 2: g3'ü tutan nöbet düğmesi (g3'ten uzakta)
    k.dugmeler.push({ x: c1 + 1, y: Y - 3, hedef: 'g3' });
    havuz(k, c1 + 2, c2 - 1);
  } else {
    const kx = tam(c1 + 3, c2 - 3);
    teras(k, kx - 1, 10, 3); k.kollar.push({ x: kx, y: 9, hedef: 'g2' });
    if (kx - 2 > c1 + 3) havuz(k, c1 + 1, kx - 2);
  }
  // oda 3: kapı terası (2 kare yüksek), sağ duvara yaslı
  const tx = G - 1 - 4; teras(k, tx, 10, 4);
  if (cokZor) {
    // terasın önünde g3 (terasla tavan arası); kol oda 3 zemininde g3'ün ötesinde değil, berisinde: önce geçen açar
    k.gecitler.push({ id: 'g3', x: tx - 1, y: 1, w: 1, h: 9 });
    for (let y = 1; y < 10; y++) k.h[y][tx - 1] = ' ';
    k.h[Y - 2][tx - 1] = '#';
    k.kollar.push({ x: tx, y: 9, hedef: 'g3' });
  }
  k.h[9][tx + 1] = 'A'; k.h[9][tx + 3] = 'S';
  tavan(k, 1, c1 - 1, 3); tavan(k, c1 + 1, c2 - 1, 3); tavan(k, c2 + 1, G - 2, 3);
  if (r() < 0.5) teras(k, c2 + 2, 7, 2);
  if (r() < 0.5) k.bocekler.push({ x: c1 + 2, y: Y - 3, min: c1 + 1, max: c2 - 1 });
}

/** boş blok dolgusu: üstte tavan, ortada ve altta çıkıntı */
function doldur(k: Kur, iz: Set<string>) {
  bloklar().forEach((b, i) => {
    if (blokDolu(k, b, iz)) return;
    const sira = Math.floor(i / 4), x = b.x1 + 1 + Math.floor(k.r() * Math.max(1, b.x2 - b.x1 - 2));
    if (sira === 0) tavan(k, b.x1, b.x2, 2);
    else if (sira === 1) { for (const dx of [0, 1]) if (bosMu(k, x + dx, 7) && bosMu(k, x + dx, 6)) k.h[7][x + dx] = '#'; }
    else for (const dx of [0, 1]) if (bosMu(k, x + dx, 10) && bosMu(k, x + dx, 9)) k.h[10][x + dx] = '#';
  });
}

interface Blok { x1: number; x2: number; y1: number; y2: number }
const bloklar = (): Blok[] => {
  const out: Blok[] = [];
  for (let by = 0; by < 3; by++) for (let bx = 0; bx < 4; bx++) {
    const y1 = [1, 5, 9][by], y2 = [4, 8, 11][by];
    const x1 = 1 + Math.floor((bx * 22) / 4), x2 = Math.floor(((bx + 1) * 22) / 4);
    out.push({ x1, x2, y1, y2 });
  }
  return out;
};
/** iz: nesne kapladığı kareler ("x,y") */
function blokDolu(k: { h: string[][] | string[] }, b: Blok, iz: Set<string>) {
  for (let y = b.y1; y <= b.y2; y++) for (let x = b.x1; x <= b.x2; x++) {
    if (k.h[y][x] !== ' ' || iz.has(`${x},${y}`)) return true;
    if (y === Y - 3 && k.h[Y - 2][x] !== '#') return true; // havuz yüzeyi
  }
  return false;
}
function nesneIzi(b: Pick<AtesSuBolum, 'dugmeler' | 'kollar' | 'gecitler' | 'bocekler'>): Set<string> {
  const s = new Set<string>();
  for (const d of [...b.dugmeler, ...b.kollar]) s.add(`${d.x},${d.y}`);
  for (const g of b.gecitler) for (let y = g.y; y < g.y + g.h; y++) for (let x = g.x; x < g.x + g.w; x++) s.add(`${x},${y}`);
  for (const c of b.bocekler || []) for (let x = c.min; x <= c.max; x++) s.add(`${x},${c.y}`);
  return s;
}
/** doluluk: ögesi olan blokların oranı (0–1) */
export function doluluk(b: AtesSuBolum): number {
  const iz = nesneIzi(b);
  const l = bloklar();
  return l.filter((x) => blokDolu({ h: b.harita }, x, iz)).length / l.length;
}

/** yatay ayna (x → G-1-x) */
function ayna(b: AtesSuBolum): AtesSuBolum {
  const m = (x: number, w = 1) => G - x - w;
  return {
    ...b,
    harita: b.harita.map((s) => [...s].reverse().join('')),
    dugmeler: b.dugmeler.map((d) => ({ ...d, x: m(d.x) })),
    kollar: b.kollar.map((d) => ({ ...d, x: m(d.x) })),
    gecitler: b.gecitler.map((g) => ({ ...g, x: m(g.x, g.w) })),
    ...(b.bocekler ? { bocekler: b.bocekler.map((c) => ({ ...c, x: m(c.x), min: m(c.max), max: m(c.min) })) } : {}),
  };
}

/** Elmassız aday (kademe kalıbı + dolgu + ayna); belirlenimci */
export function kalipAday(tohum: number, tema: Tema, kademe: Kademe, id: string): AtesSuBolum {
  const r = tohumluRastgele(tohum);
  const k = yeniKur(r);
  if (kademe === 0) kolay(k); else if (kademe === 1) orta(k); else ucOda(k, kademe === 3);
  k.h[Y - 3][1] = 'a'; k.h[Y - 3][2] = 's';
  if (k.dugmeler.some((d) => d.x <= 2)) k.dugmeler.forEach((d) => { if (d.x <= 2) d.x = 4; });
  doldur(k, nesneIzi(k));
  for (const g of k.gecitler) for (let y = g.y; y < g.y + g.h; y++) for (let x = g.x; x < g.x + g.w; x++) k.h[y][x] = ' ';
  const ad = `${ADLAR1[Math.floor(r() * ADLAR1.length)]} ${ADLAR2[Math.floor(r() * ADLAR2.length)]}`;
  const ip = IPUCU[kademe];
  let b: AtesSuBolum = {
    id, ad,
    ipucu: kademe === 0 ? ip[k.kollar.length ? 1 : 0] : ip[0],
    harita: k.h.map((s) => s.join('')),
    dugmeler: k.dugmeler, kollar: k.kollar, gecitler: k.gecitler, platformlar: [],
    ...(k.bocekler.length ? { bocekler: k.bocekler } : {}),
    tema,
  };
  if (kademe > 0 && r() < 0.5) b = ayna(b);
  return b;
}
