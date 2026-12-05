/**
 * Ateş ve Su yan bölüm üreteci (kuyruk iş 8, B2'de zorlaştırıldı).
 *
 * Tohumlu ve belirlenimci: aynı (tohum, tema) her zaman aynı bölümü verir (çözücü düğüm sınırıyla çalışır; süre sınırı
 * belirlenimciliği bozmasın diye çok geniştir).
 * Akış: kademe (tohumdan: %30 kolay, %40 orta, %20 zor, %10 çok zor) → kalıp adayı (atesSuUretecKalip.ts) → çözücü →
 *   zorluk kapısı: çözücünün açtığı düğüm kademenin alt eşiğinin altındaysa aday kademeye sayılmaz, sıradaki alt tohum denenir →
 *   elmaslar ve yonca çözüm yolunun üstüne konur (her ödül çözümle alınır, yani erişilebilir) → doluluk ≥ DOLULUK_ALT.
 * Zorluk (1–10): kolay 1–3, orta 4–6, zor 7–8, çok zor 9–10; kademe içinde düğüm sayısıyla artar.
 */
import type { AtesSuBolum } from './atesSuBolumler';
import { coz, type CozucuAyar } from './atesSuCozucu';
import { adim, hazirla, KAR_G, KAR_Y, yeniDunya } from './atesSuFizik';
import { oynat } from './atesSuOyna';
import { doluluk, DOLULUK_ALT, G, kalipAday, Y, type Kademe, type Tema } from './atesSuUretecKalip';

export { tohumluRastgele, doluluk, KADEME_AD, type Kademe } from './atesSuUretecKalip';

export interface UretilenBolum { bolum: AtesSuBolum; zorluk: number; hamle: number; dugum: number; kademe: Kademe }

/** kademe başına çözücü düğüm alt eşiği (bundan az düğümle çözülen aday bu kademeye sayılmaz) ve üst bütçesi */
export const DUGUM_ESIK: readonly number[] = [0, 150, 600, 5000];
export const DUGUM_BUTCE: readonly number[] = [3000, 5000, 8000, 15000];
/** kademe içi zorluk ölçeği: bu düğüm aralığı kademenin zorluk aralığına doğrusal yayılır */
const DUGUM_OLCEK: readonly [number, number][] = [[0, 800], [150, 2000], [600, 5000], [5000, 15000]];
/** kademe içi zorluk aralığı */
const ARALIK: readonly [number, number][] = [[1, 3], [4, 6], [7, 8], [9, 10]];

/** tohumdan kademe: her 10 ardışık tohumda 3 kolay, 4 orta, 2 zor, 1 çok zor */
export function kademeOf(tohum: number): Kademe {
  return ([0, 1, 2, 0, 1, 3, 1, 0, 2, 1] as const)[((tohum % 10) + 10) % 10];
}
export const zorlukKademe = (z: number): Kademe => (z <= 3 ? 0 : z <= 6 ? 1 : z <= 8 ? 2 : 3);

/** Geri uyum: kolay kademede elmassız aday */
export function adayUret(tohum: number, tema: Tema = 'orman'): AtesSuBolum {
  return kalipAday(tohum, tema, 0, `yan-${tema}-${tohum}`);
}

/** çözümü oynatıp her karakterin geçtiği kareleri (sırayla) döndürür */
function yolKareleri(b: AtesSuBolum): { ates: [number, number][]; su: [number, number][] } {
  const kayit: [number, number][] = [];
  oynat(b, b.cozum!, false, kayit);
  const h = hazirla(b), d = yeniDunya(h);
  const yol = { ates: [] as [number, number][], su: [] as [number, number][] };
  const gor = { ates: new Set<string>(), su: new Set<string>() };
  for (const [a, s] of kayit) {
    adim(h, d, { ates: a, su: s });
    for (const kim of ['ates', 'su'] as const) {
      const c = d[kim];
      const x = Math.floor(c.x + KAR_G / 2), y = Math.floor(c.y + KAR_Y / 2);
      const n = `${x},${y}`;
      if (!gor[kim].has(n)) { gor[kim].add(n); yol[kim].push([x, y]); }
    }
  }
  return yol;
}

/** elmasları (her karakter 2–3) ve yoncayı çözüm yolunun üstüne koyar; hepsi çözümle alınmazsa null */
function odulYerlestir(b: AtesSuBolum, r: () => number, yonca: boolean): AtesSuBolum | null {
  const yol = yolKareleri(b);
  const harita = b.harita.map((s) => [...s]);
  const dolu = new Set<string>();
  for (const g of b.gecitler) for (let y = g.y; y < g.y + g.h; y++) for (let x = g.x; x < g.x + g.w; x++) dolu.add(`${x},${y}`);
  for (const d of [...b.dugmeler, ...b.kollar]) dolu.add(`${d.x},${d.y}`);
  const uygun = (x: number, y: number) => x > 0 && x < G - 1 && y > 0 && y < Y - 2 && harita[y][x] === ' ' && !dolu.has(`${x},${y}`) && x > 3;
  let yo: { x: number; y: number } | undefined;
  for (const [kim, c] of [['ates', 'r'], ['su', 'b']] as const) {
    const l = yol[kim].filter(([x, y]) => uygun(x, y));
    const n = Math.min(l.length, 3);
    for (let i = 0; i < n; i++) {
      // yol boyunca yayılmış: i. üçte birlik dilimden rastgele
      const a = Math.floor((i * l.length) / n), z = Math.floor(((i + 1) * l.length) / n);
      const [x, y] = l[a + Math.floor(r() * (z - a))];
      if (harita[y][x] !== ' ') continue;
      harita[y][x] = c; dolu.add(`${x},${y}`);
    }
  }
  if (yonca) {
    const l = yol.ates.filter(([x, y]) => uygun(x, y) && !dolu.has(`${x},${y}`));
    if (l.length) { const [x, y] = l[Math.floor(l.length * (0.6 + 0.3 * r()))]; yo = { x, y }; }
  }
  const yeni: AtesSuBolum = { ...b, harita: harita.map((s) => s.join('')), ...(yo ? { yonca: yo } : {}) };
  return odulHepsiAlinir(yeni) ? yeni : null;
}

/** kayıtlı çözüm bölümü bitiriyor ve bütün elmaslar (ve yonca) alınıyor mu */
export function odulHepsiAlinir(b: AtesSuBolum): boolean {
  const s = oynat(b, b.cozum!);
  return s.bitti && !s.d.olum && s.d.elmas.every(Boolean) && (!b.yonca || s.d.yonca);
}

/** Çözülebilir, kademesine yetecek kadar zor, ödülleri erişilebilir bir yan bölüm üretir (alt tohumları dener); bulunamazsa null */
export function yanBolumUret(tohum: number, tema: Tema = 'orman', ayar: CozucuAyar & { deneme?: number; kademe?: Kademe } = {}): UretilenBolum | null {
  const kademe = ayar.kademe ?? kademeOf(tohum);
  const deneme = ayar.deneme ?? 40;
  const id = `yan-${tema}-${tohum}`;
  for (let i = 0; i < deneme; i++) {
    const alt = tohum * 101 + i;
    const b = kalipAday(alt, tema, kademe, id);
    if (doluluk(b) < DOLULUK_ALT) continue;
    const s = coz(b, { dugum: ayar.dugum ?? DUGUM_BUTCE[kademe], sureMs: ayar.sureMs ?? 600000, agirlik: ayar.agirlik });
    if (!s || s.dugum < DUGUM_ESIK[kademe]) continue;
    const odullu = odulYerlestir({ ...b, cozum: s.betik }, kademeRastgele(alt), kademe >= 2);
    if (!odullu) continue;
    const [lo, hi] = ARALIK[kademe];
    const [d0, d1] = DUGUM_OLCEK[kademe];
    const oran = Math.max(0, Math.min(1, (s.dugum - d0) / (d1 - d0)));
    const zorluk = lo + Math.min(hi - lo, Math.floor(oran * (hi - lo + 1)));
    return { bolum: odullu, zorluk, hamle: s.hamle, dugum: s.dugum, kademe };
  }
  return null;
}

const kademeRastgele = (alt: number) => {
  let a = (alt * 2654435761) >>> 0;
  return () => { a = (Math.imul(a ^ (a >>> 15), 2246822519) + 1) >>> 0; return a / 4294967296; };
};
