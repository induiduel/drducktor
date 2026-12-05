/**
 * Ateş ve Su yan bölüm üreteci (kuyruk iş 8).
 *
 * Tohumlu ve belirlenimci: aynı (tohum, tema) her zaman aynı bölümü verir.
 * Parça kütüphanesi: zemin havuzları (lav / su / zehir), basamak çıkıntıları, elmaslar, kol + geçit, böcek.
 * Üretilen her aday arayıcı çözücüden (atesSuCozucu) geçer; çözülemeyen atılır, sıradaki alt tohum denenir.
 * Zorluk puanı: çözümün makro hamle sayısı + parça çeşitliliği (1–10 arası).
 */
import type { AtesSuBolum } from './atesSuBolumler';
import { coz, type CozucuAyar } from './atesSuCozucu';

const G = 24, Y = 14;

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

const ADLAR1 = ['Sisli', 'Gizli', 'Eğri', 'Yankılı', 'Dar', 'Kırık', 'Parlak', 'Uykulu', 'Rüzgârlı', 'Yosunlu', 'Kızıl', 'Mavi'];
const ADLAR2 = ['Geçit', 'Basamaklar', 'Kıyı', 'Yamaç', 'Oyuk', 'Köprü', 'Patika', 'Teras', 'Çukur', 'Avlu', 'Sırt', 'Koy'];

export interface UretilenBolum { bolum: AtesSuBolum; zorluk: number; hamle: number }

/** Çözülebilirliğe bakmadan bir aday üretir */
export function adayUret(tohum: number, tema: 'orman' | 'kuru' | 'magara' = 'orman'): AtesSuBolum {
  const r = tohumluRastgele(tohum);
  const tam = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const h: string[][] = Array.from({ length: Y }, (_, y) => Array.from({ length: G }, (_, x) => (y === 0 || y >= Y - 2 || x === 0 || x === G - 1 ? '#' : ' ')));

  // zemin havuzları (en çok 2; başlangıç köşesine değmez)
  const havuzlar: { x: number; w: number; c: string }[] = [];
  const havuzSay = tam(0, 2);
  for (let i = 0; i < havuzSay; i++) {
    const w = tam(2, 3), x = tam(5 + i * 8, Math.min(G - 2 - w, 10 + i * 8));
    const c = r() < 0.4 ? 'Z' : r() < 0.5 ? 'L' : 'W';
    if (havuzlar.some((p) => x <= p.x + p.w + 1 && p.x <= x + w + 1)) continue;
    havuzlar.push({ x, w, c });
    for (let k = 0; k < w; k++) h[Y - 2][x + k] = c;
  }

  // basamaklar: zeminden yukarı zikzak, iki sıra arayla (zıplama ≈ 2,3 kare)
  const yanSag = r() < 0.5;
  const ustSira = 4;
  let x0 = yanSag ? tam(13, 17) : tam(4, 8);
  for (let sira = Y - 4; sira > ustSira; sira -= 2) {
    const w = tam(2, 3);
    for (let k = 0; k < w; k++) if (x0 + k > 0 && x0 + k < G - 1) h[sira][x0 + k] = '#';
    x0 = Math.max(2, Math.min(G - 2 - w, x0 + (r() < 0.5 ? -tam(2, 4) : tam(2, 4))));
  }
  // kapı terası (üst sıra)
  const tx = Math.max(1, Math.min(G - 8, x0 - 2));
  for (let k = 0; k < 6; k++) h[ustSira][tx + k] = '#';
  h[ustSira - 1][tx + 1] = 'A';
  h[ustSira - 1][tx + 4] = 'S';

  // başlangıçlar
  h[Y - 3][1] = 'a';
  h[Y - 3][2] = 's';

  // elmaslar: basamakların üstünde ve havada
  const bos: [number, number][] = [];
  for (let y = 2; y < Y - 2; y++) for (let x = 1; x < G - 1; x++) if (h[y][x] === ' ' && h[y + 1][x] === '#') bos.push([x, y]);
  for (const c of ['r', 'b', 'r', 'b']) {
    if (!bos.length) break;
    const [x, y] = bos.splice(Math.floor(r() * bos.length), 1)[0];
    h[y][x] = c;
  }

  const kollar: AtesSuBolum['kollar'] = [];
  const gecitler: AtesSuBolum['gecitler'] = [];
  if (r() < 0.6) {
    // kol zeminde, geçit kapı terasının yanında (terasın üstünü tavana kadar kapatır)
    const kx = yanSag ? tam(3, 6) : tam(16, 20);
    if (h[Y - 3][kx] === ' ' && h[Y - 2][kx] === '#') {
      kollar.push({ x: kx, y: Y - 3, hedef: 'g' });
      const gx = tx + 2;
      gecitler.push({ id: 'g', x: gx, y: 1, w: 1, h: ustSira - 1 });
    }
  }

  const bocekler: NonNullable<AtesSuBolum['bocekler']> = [];
  if (r() < 0.3) {
    const bx = tam(8, 18);
    if (h[Y - 2][bx] === '#') bocekler.push({ x: bx, y: Y - 3, min: Math.max(4, bx - 3), max: Math.min(G - 2, bx + 3) });
  }

  const ad = `${ADLAR1[Math.floor(r() * ADLAR1.length)]} ${ADLAR2[Math.floor(r() * ADLAR2.length)]}`;
  return {
    id: `yan-${tema}-${tohum}`,
    ad,
    ipucu: kollar.length ? 'Kolu itip geçidi açın, sonra basamaklardan kapılara tırmanın.' : (h.some((s) => s.some((c) => c === 'L' || c === 'W' || c === 'Z')) ? 'Basamaklardan kapılara tırmanın; kendi sıvınızdan başkasına basmayın.' : 'Basamaklardan kapılara tırmanın.'),
    harita: h.map((s) => s.join('')),
    dugmeler: [],
    kollar,
    gecitler,
    platformlar: [],
    ...(bocekler.length ? { bocekler } : {}),
    tema,
  };
}

/** Çözülebilir bir yan bölüm üretir (alt tohumları dener); bulunamazsa null */
export function yanBolumUret(tohum: number, tema: 'orman' | 'kuru' | 'magara' = 'orman', ayar: CozucuAyar & { deneme?: number } = {}): UretilenBolum | null {
  const deneme = ayar.deneme ?? 12;
  for (let i = 0; i < deneme; i++) {
    const alt = tohum * 101 + i;
    const b = adayUret(alt, tema);
    const s = coz(b, { dugum: ayar.dugum ?? 6000, sureMs: ayar.sureMs ?? 8000, agirlik: ayar.agirlik });
    if (!s) continue;
    const cesit = b.kollar.length + (b.bocekler?.length ? 1 : 0) + new Set(b.harita.join('').replace(/[^LWZ]/g, '')).size;
    const zorluk = Math.max(1, Math.min(10, Math.round(s.hamle / 5 + cesit - 1)));
    return { bolum: { ...b, id: `yan-${tema}-${tohum}`, cozum: s.betik }, zorluk, hamle: s.hamle };
  }
  return null;
}
