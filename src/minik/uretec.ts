/**
 * Minik Dâhiler soru üreteçleri: her tür için (rng, zorluk) → soru. Saf: rastgelelik yalnız verilen rng'den.
 * Sorular özgündür (gerçek sınav sorusu kopyalanmaz); kurallar BİLSEM tarzı genel yetenek alanlarını örnekler.
 * Üreteç tutarlı soru kuramazsa `Yeniden` atar; katalog bir sonraki tohumu dener.
 */
import { FOTO, FOTOLU, ILISKI, EMOJI_OBEK, fotoKat, type FotoKat } from './veri';
import { RENK_AD, type G, type MinikTur, type Renk, type Sekil, type SoruCekirdek, type Zorluk } from './tipler';

export type Rng = () => number;
export class Yeniden extends Error {}

/* ------------------------------------------------------------------ yardımcılar ------------------------------------------------------------------ */
const tam = (rng: Rng, n: number) => Math.floor(rng() * n);
const sec = <T>(rng: Rng, l: readonly T[]): T => l[tam(rng, l.length)];
export function karis<T>(rng: Rng, l: readonly T[]): T[] {
  const a = [...l];
  for (let i = a.length - 1; i > 0; i--) { const j = tam(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const arasi = (rng: Rng, a: number, b: number) => a + tam(rng, b - a + 1);
export const anahtar = (g: G) => JSON.stringify(g);

/** Doğru + yanlışlardan (tekrarsız, doğruya eşit olmayan) n şık; yetmezse Yeniden */
function sik(rng: Rng, dogru: G, yanlis: G[], n = 4): { secenek: G[]; d: number } {
  const goru = new Set([anahtar(dogru)]);
  const l: G[] = [];
  for (const y of yanlis) { const a = anahtar(y); if (goru.has(a)) continue; goru.add(a); l.push(y); if (l.length === n - 1) break; }
  if (l.length < n - 1) throw new Yeniden('şık yetmedi');
  const secenek = karis(rng, [dogru, ...l]);
  return { secenek, d: secenek.findIndex((g) => anahtar(g) === anahtar(dogru)) };
}
const sayiSik = (rng: Rng, n: number, yakın: number[], en = 0) => sik(rng, { k: 'sayi', n }, karis(rng, yakın).filter((x) => x > en && x !== n).map((x) => ({ k: 'sayi', n: x }) as G));

const SEKILLER: Sekil[] = ['daire', 'kare', 'ucgen', 'yildiz', 'kalp', 'altigen', 'arti'];
const RENKLER: Renk[] = ['k', 'm', 's', 'y', 't', 'p', 'e'];

/* piksel desenleri: n sütun × m satır, h[r*n+c] = renk kodu ya da '' */
type Desen = { n: number; m: number; h: string[] };
type Piksel = Extract<G, { k: 'piksel' }>;
const pk = (d: Desen): Piksel => (d.m === d.n ? { k: 'piksel', n: d.n, h: d.h } : { k: 'piksel', n: d.n, m: d.m, h: d.h });
const aynaY = (d: Desen): Desen => ({ ...d, h: d.h.map((_, i) => d.h[Math.floor(i / d.n) * d.n + (d.n - 1 - (i % d.n))]) });
const aynaD = (d: Desen): Desen => ({ ...d, h: d.h.map((_, i) => d.h[(d.m - 1 - Math.floor(i / d.n)) * d.n + (i % d.n)]) });
/** Saat yönünde 90° (kare desen) */
const dondur90 = (d: Desen): Desen => ({ ...d, h: d.h.map((_, i) => { const r = Math.floor(i / d.n), c = i % d.n; return d.h[(d.n - 1 - c) * d.n + r]; }) });
const dondurK = (d: Desen, k: number) => { let x = d; for (let i = 0; i < ((k % 4) + 4) % 4; i++) x = dondur90(x); return x; };
const dAnahtar = (d: Desen) => d.h.join(',');

/** Bağlı rastgele desen (k hücre), kenarlara yayılmış */
function desenUret(rng: Rng, n: number, k: number, renkler: string[]): Desen {
  const h = new Array(n * n).fill('');
  const dolu: number[] = [tam(rng, n * n)];
  h[dolu[0]] = sec(rng, renkler);
  let deneme = 0;
  while (dolu.length < k && deneme++ < 500) {
    const b = sec(rng, dolu);
    const r = Math.floor(b / n), c = b % n;
    const [dr, dc] = sec(rng, [[0, 1], [0, -1], [1, 0], [-1, 0]] as const);
    const y = r + dr, x = c + dc;
    if (y < 0 || x < 0 || y >= n || x >= n || h[y * n + x]) continue;
    h[y * n + x] = sec(rng, renkler); dolu.push(y * n + x);
  }
  if (dolu.length < k) throw new Yeniden('desen');
  return { n, m: n, h };
}

/* ------------------------------------------------------------------ 1. Örüntü ------------------------------------------------------------------ */
function oruntu(rng: Rng, z: Zorluk): SoruCekirdek {
  const s3 = karis(rng, SEKILLER).slice(0, 3), r3 = karis(rng, RENKLER).slice(0, 3);
  const tip = z === 1 ? sec(rng, ['renk', 'sekil'] as const) : z === 2 ? sec(rng, ['renk3', 'sekil3', 'boyut', 'donme', 'aab'] as const) : z === 3 ? sec(rng, ['ikili', 'sayi', 'donmeRenk', 'boyutSekil'] as const) : sec(rng, ['ucKural', 'donmeRenk3', 'sayiGeri'] as const);
  const sabitS = s3[0], sabitR = r3[0];
  let goster = 5;
  let oge: (i: number) => G;
  switch (tip) {
    case 'renk': oge = (i) => ({ k: 'sekil', s: sabitS, r: r3[i % 2] }); break;
    case 'sekil': oge = (i) => ({ k: 'sekil', s: s3[i % 2], r: sabitR }); break;
    case 'renk3': oge = (i) => ({ k: 'sekil', s: sabitS, r: r3[i % 3] }); goster = 6; break;
    case 'sekil3': oge = (i) => ({ k: 'sekil', s: s3[i % 3], r: sabitR }); goster = 6; break;
    case 'aab': { const p = sec(rng, [[0, 0, 1], [0, 1, 1]]); oge = (i) => ({ k: 'sekil', s: s3[p[i % 3]], r: r3[p[i % 3]] }); goster = 6; break; }
    case 'boyut': { const p = sec(rng, [[1, 2, 3], [3, 2, 1], [1, 3, 1, 3].slice(0, 2)]); oge = (i) => ({ k: 'sekil', s: sabitS, r: sabitR, b: p[i % p.length] as 1 | 2 | 3 }); goster = p.length === 2 ? 5 : 6; break; }
    case 'donme': { const adim = sec(rng, [90, -90]); oge = (i) => ({ k: 'sekil', s: 'ok', r: sabitR, a: (((i * adim) % 360) + 360) % 360 }); goster = 5; break; }
    case 'ikili': oge = (i) => ({ k: 'sekil', s: s3[i % 2], r: r3[i % 3] }); goster = 6; break;
    case 'sayi': { const bas = arasi(rng, 1, 2); oge = (i) => ({ k: 'sekil', s: sabitS, r: sabitR, n: bas + i }); goster = 4; break; }
    case 'donmeRenk': { const adim = sec(rng, [45, 90, -45]); oge = (i) => ({ k: 'sekil', s: 'ok', r: r3[i % 2], a: (((i * adim) % 360) + 360) % 360 }); goster = 6; break; }
    case 'ucKural': oge = (i) => ({ k: 'sekil', s: s3[i % 2], r: r3[i % 3], n: 1 + (i % 4 < 2 ? i % 4 : 3 - (i % 4)) }); goster = 6; break;
    case 'donmeRenk3': { const adim = sec(rng, [45, -45, 135]); oge = (i) => ({ k: 'sekil', s: 'ok', r: r3[i % 3], a: (((i * adim) % 360) + 360) % 360 }); goster = 6; break; }
    case 'sayiGeri': { const bas = arasi(rng, 5, 6); oge = (i) => ({ k: 'sekil', s: s3[i % 3], r: sabitR, n: bas - i }); goster = 4; break; }
    default: oge = (i) => ({ k: 'sekil', s: s3[i % 3], r: sabitR, b: ([1, 2] as const)[i % 2] }); goster = 6;
  }
  const dizi = Array.from({ length: goster }, (_, i) => oge(i));
  const dogru = oge(goster) as Extract<G, { k: 'sekil' }>;
  const yanlis: G[] = [];
  for (let i = 0; i < goster; i++) yanlis.push(oge(i)); // dizideki başka vagonlar (tuzak)
  for (const s of SEKILLER) yanlis.push({ ...dogru, s });
  for (const r of RENKLER) yanlis.push({ ...dogru, r });
  if (dogru.a !== undefined) for (const a of [0, 45, 90, 135, 180, 225, 270, 315]) yanlis.push({ ...dogru, a });
  if (dogru.n !== undefined) for (const n of [dogru.n - 1, dogru.n + 1, dogru.n + 2]) if (n > 0) yanlis.push({ ...dogru, n });
  if (dogru.b !== undefined) for (const b of [1, 2, 3] as const) yanlis.push({ ...dogru, b });
  // tuzaklar önce, kalanı karışık
  const tuzak = karis(rng, yanlis.slice(0, goster)), diger = karis(rng, yanlis.slice(goster));
  return { istem: 'Sıradaki vagona hangisi gelmeli?', sahne: [{ k: 'grup', l: [...dizi, { k: 'soru' }], ayrac: 'tren' }], ...sik(rng, dogru, [...tuzak.slice(0, z === 1 ? 1 : 2), ...diger]), alt: tip };
}

/* ------------------------------------------------------------------ 2. Matris (matris) ------------------------------------------------------------------ */
const KURAL: [number, number][] = [[1, 0], [0, 1], [1, 1], [1, 2]];
function matris(rng: Rng, z: Zorluk): SoruCekirdek {
  const S = karis(rng, SEKILLER).slice(0, 3), C = karis(rng, RENKLER).slice(0, 3);
  let ks: [number, number], kc: [number, number], kn: [number, number] | null = null;
  if (z === 1) { [ks, kc] = karis(rng, [[1, 0], [0, 1]] as [number, number][]); }
  else { const l = karis(rng, KURAL); ks = l[0]; kc = l[1]; if (z === 2 && !(ks[0] && ks[1]) && !(kc[0] && kc[1])) kc = [1, 1]; if (z >= 3) kn = l[2]; }
  const xor = z >= 3 && rng() < (z === 4 ? 0.5 : 0.3); // üçüncü sütun = ilk ikisinin birleşimi (sayı toplamı)
  const hucre = (i: number, j: number): G => {
    const g: Extract<G, { k: 'sekil' }> = { k: 'sekil', s: S[(ks[0] * i + ks[1] * j) % 3], r: C[(kc[0] * i + kc[1] * j) % 3] };
    if (xor) { const a = 1 + ((i + 1) % 2), b = 1 + (i % 3 === 2 ? 1 : 0); g.s = S[i]; g.r = C[0]; g.n = j === 0 ? a : j === 1 ? b : a + b; }
    else if (kn) g.n = 1 + ((kn[0] * i + kn[1] * j) % 3);
    return g;
  };
  const eksik = z === 1 ? 8 : xor ? 3 * tam(rng, 3) + 2 : tam(rng, 9);
  const h = Array.from({ length: 9 }, (_, k) => (k === eksik ? null : hucre(Math.floor(k / 3), k % 3)));
  const dogru = hucre(Math.floor(eksik / 3), eksik % 3) as Extract<G, { k: 'sekil' }>;
  const yanlis: G[] = [];
  for (const s of S) yanlis.push({ ...dogru, s });
  for (const r of C) yanlis.push({ ...dogru, r });
  if (dogru.n) for (const n of [dogru.n - 1, dogru.n + 1]) if (n > 0) yanlis.push({ ...dogru, n });
  for (const s of S) for (const r of C) yanlis.push({ ...dogru, s, r });
  return { istem: 'Boş kareye hangisi gelmeli?', sahne: [{ k: 'izgara', n: 3, h }], ...sik(rng, dogru, [...karis(rng, yanlis.slice(0, 6)), ...karis(rng, yanlis.slice(6))]), alt: xor ? 'toplam' : 'latin' };
}

/* ------------------------------------------------------------------ 3. Gölge Eşleme ------------------------------------------------------------------ */
function golge(rng: Rng, z: Zorluk): SoruCekirdek {
  const obek = sec(rng, EMOJI_OBEK);
  const e = sec(rng, obek);
  const yanlisE = z === 1 ? karis(rng, EMOJI_OBEK.filter((o) => o !== obek).flat()) : karis(rng, obek.filter((x) => x !== e));
  if (z === 4) {
    // Aynalanmış gölge: önce çevir, sonra sahibini bul
    return { istem: 'Bu gölge, resim aynada çevrilince oluştu. Hangi resmin gölgesi?', sahne: [{ k: 'emoji', e, golge: true, ayna: true }], ...sik(rng, { k: 'emoji', e }, yanlisE.map((x) => ({ k: 'emoji', e: x }))), alt: 'aynaGolge' };
  }
  if (z === 3) {
    // Tersine: gölge verilir, sahibi seçilir
    return { istem: 'Bu gölge hangi resmin?', sahne: [{ k: 'emoji', e, golge: true }], ...sik(rng, { k: 'emoji', e }, yanlisE.map((x) => ({ k: 'emoji', e: x }))), alt: 'ters' };
  }
  return { istem: 'Bu resmin gölgesi hangisi?', sahne: [{ k: 'emoji', e }], ...sik(rng, { k: 'emoji', e, golge: true }, yanlisE.map((x) => ({ k: 'emoji', e: x, golge: true }))), alt: z === 1 ? 'kolay' : 'benzer' };
}

/* ------------------------------------------------------------------ 4. Ayna Görüntüsü ------------------------------------------------------------------ */
function ayna(rng: Rng, z: Zorluk): SoruCekirdek {
  const n = z === 1 ? 4 : z === 2 ? 5 : 6;
  const renk = z === 1 ? ['m'] : z === 2 ? karis(rng, ['k', 'm', 's', 'y']).slice(0, 2) : karis(rng, ['k', 'm', 's', 'y', 'p']).slice(0, z === 4 ? 4 : 3);
  const k = z === 1 ? arasi(rng, 4, 6) : z === 2 ? arasi(rng, 6, 9) : z === 3 ? arasi(rng, 8, 12) : arasi(rng, 13, 17);
  if (z > 1 && rng() < 0.5) {
    // Simetri tamamlama: sol yarı verilir, sağ yarı seçilir
    const m = n % 2 ? n - 1 : n; const yar = m / 2;
    const tam_ = desenUret(rng, m, Math.min(k, m * yar), renk);
    const sol: Desen = { n: yar, m, h: tam_.h.filter((_, i) => i % m < yar) };
    if (sol.h.filter(Boolean).length < 3) throw new Yeniden('az');
    const dogru = aynaY(sol);
    const tek = { ...dogru, h: [...dogru.h] }; const i = tam(rng, tek.h.length); tek.h[i] = tek.h[i] ? '' : renk[0];
    return {
      istem: 'Resmin öbür yarısı hangisi? Çizginin iki yanı aynı olmalı.', sahne: [{ k: 'grup', l: [{ ...pk(sol), cizgi: 'dikey' }, { k: 'soru' }], ayrac: 'ayna' }],
      ...sik(rng, pk(dogru), [pk(sol), pk(aynaD(dogru)), pk(tek), pk(aynaD(sol))]), alt: 'tamamla',
    };
  }
  const d = desenUret(rng, n, k, renk);
  const dogru = aynaY(d);
  const l = [d, aynaD(d), dondurK(d, 2)];
  if (new Set([dogru, ...l].map(dAnahtar)).size < 4) throw new Yeniden('simetrik');
  return { istem: 'Bu resim aynada nasıl görünür?', sahne: [{ ...pk(d), cizgi: 'dikey' }], ...sik(rng, pk(dogru), l.map(pk)), alt: 'ayna' };
}

/* ------------------------------------------------------------------ 5. Küp Sayma ------------------------------------------------------------------ */
function kup(rng: Rng, z: Zorluk): SoruCekirdek {
  const [R, C, H] = z === 1 ? [2, 2, 2] : z === 2 ? [2, 3, 3] : z === 3 ? [3, 3, 3] : [3, 4, 4];
  // Arkadan öne ve soldan sağa yükseklik azalmaz → her sütunun tepesi görünür; alttaki destek küpleri gizlidir
  const h: number[][] = [];
  for (let r = 0; r < R; r++) {
    h.push([]);
    for (let c = 0; c < C; c++) {
      const ust = Math.min(r ? h[r - 1][c] : H, c ? h[r][c - 1] : H);
      h[r].push(r === 0 && c === 0 ? arasi(rng, Math.max(1, H - 1), H) : arasi(rng, 0, ust));
    }
  }
  const top = h.flat().reduce((a, b) => a + b, 0);
  const [enAz, enCok] = z === 1 ? [2, 6] : z === 2 ? [4, 11] : z === 3 ? [7, 20] : [14, 32];
  if (top < enAz || top > enCok) throw new Yeniden('küp');
  if (z >= 3 && !h.flat().some((x) => x >= 3)) throw new Yeniden('gizli yok');
  return { istem: 'Kaç küp var? Arkada ve altta kalanları da say.', sahne: [{ k: 'kup', h }], ...sayiSik(rng, top, [top - 1, top + 1, top - 2, top + 2, top + 3]), alt: `${R}x${C}` };
}

/* ------------------------------------------------------------------ 6. Farklı Olanı Bul ------------------------------------------------------------------ */
const UZAK: [FotoKat, FotoKat][] = [['hayvan', 'tasit'], ['meyve', 'esya'], ['tasit', 'hayvan'], ['esya', 'meyve'], ['hayvan', 'meyve'], ['giysi', 'hayvan']];
const YAKIN: [FotoKat, FotoKat][] = [['meyve', 'sebze'], ['sebze', 'meyve'], ['esya', 'giysi'], ['giysi', 'esya'], ['hayvan', 'yuva'], ['tasit', 'esya'], ['yiyecek', 'esya']];
function farkli(rng: Rng, z: Zorluk): SoruCekirdek {
  if (z < 3) {
    const [a, b] = sec(rng, z === 1 ? UZAK : YAKIN);
    const ucu = karis(rng, fotoKat(a)).slice(0, 3), tek = sec(rng, fotoKat(b));
    const secenek = karis(rng, [...ucu, tek]).map((ad) => ({ k: 'foto', ad }) as G);
    return { istem: 'Hangisi ötekilerden farklı?', sahne: [], secenek, d: secenek.findIndex((g) => g.k === 'foto' && g.ad === tek), alt: `${a}-${b}` };
  }
  // Şekil kuralı: değişen özellik dördünde de farklı, sabit özellikte biri ayrı
  const kural = sec(rng, ['sekil', 'renk', 'sayi'] as const);
  const S = karis(rng, SEKILLER), C = karis(rng, RENKLER);
  const n = arasi(rng, 1, 3);
  const u = z === 4; // uzman: kurala girmeyen özellikler de değişir (dikkat dağıtır)
  const l: Extract<G, { k: 'sekil' }>[] = kural === 'sekil' ? [0, 1, 2, 3].map((i) => ({ k: 'sekil', s: i === 3 ? S[1] : S[0], r: C[i], ...(u ? { n: 1 + (i % 3) } : {}) }))
    : kural === 'renk' ? [0, 1, 2, 3].map((i) => ({ k: 'sekil', s: S[i], r: i === 3 ? C[1] : C[0], ...(u ? { n: 1 + ((i + 1) % 3) } : {}) }))
    : [0, 1, 2, 3].map((i) => ({ k: 'sekil', s: u ? S[i] : S[0], r: C[i], n: i === 3 ? n + 1 : n }));
  const secenek = karis(rng, l as G[]);
  return { istem: 'Hangisi ötekilerden farklı?', sahne: [], secenek, d: secenek.indexOf(l[3]), alt: kural };
}

/* ------------------------------------------------------------------ 7. Görsel Hafıza ------------------------------------------------------------------ */
function hafiza(rng: Rng, z: Zorluk): SoruCekirdek {
  const adet = z === 1 ? 3 : z === 2 ? arasi(rng, 4, 5) : z === 3 ? 6 : 8;
  const kat = sec(rng, ['hayvan', 'meyve', 'tasit', 'esya'] as FotoKat[]);
  const havuz = karis(rng, z === 1 ? FOTOLU.filter((a) => !['yuva', 'yiyecek'].includes(FOTO[a].kat)) : fotoKat(kat));
  const gorulen = havuz.slice(0, adet), gorulmeyen = havuz.slice(adet);
  const ezber = gorulen.map((ad) => ({ k: 'foto', ad }) as G);
  if (z >= 3 && rng() < (z === 4 ? 0.7 : 0.5)) {
    const yok = gorulmeyen[0];
    return { istem: 'Hangisi resimlerde yoktu?', sahne: [], ezber, ...sik(rng, { k: 'foto', ad: yok }, gorulen.map((ad) => ({ k: 'foto', ad }) as G)), alt: 'yoktu' };
  }
  const var_ = sec(rng, gorulen);
  return { istem: 'Hangisini gördün?', sahne: [], ezber, ...sik(rng, { k: 'foto', ad: var_ }, gorulmeyen.map((ad) => ({ k: 'foto', ad }) as G)), alt: 'gordun' };
}

/* ------------------------------------------------------------------ 8. Renk–Kelime ------------------------------------------------------------------ */
function renk(rng: Rng, z: Zorluk): SoruCekirdek {
  const l = karis(rng, ['k', 'm', 's', 'y', 't', 'p', 'e'] as Renk[]);
  const [kelime, boya, zemin] = l;
  if (z === 4) {
    const zeminSor = rng() < 0.5;
    const yazi4: G = { k: 'yazi', m: RENK_AD[kelime].toLocaleUpperCase('tr-TR'), r: boya, z: zemin };
    const hedef = zeminSor ? zemin : boya;
    return { istem: zeminSor ? 'Yazıyı okuma. Arkadaki zeminin rengi ne?' : 'Yazıyı okuma. Harflerin rengi ne?', sahne: [yazi4], ...sik(rng, { k: 'renk', r: hedef }, [kelime, zeminSor ? boya : zemin, ...l.slice(3)].map((r) => ({ k: 'renk', r }) as G)), alt: zeminSor ? 'zemin' : 'harf' };
  }
  const yazi: G = z === 3 ? { k: 'yazi', m: RENK_AD[kelime].toLocaleUpperCase('tr-TR'), r: boya, z: zemin } : { k: 'yazi', m: RENK_AD[kelime].toLocaleUpperCase('tr-TR'), r: boya };
  const yanlis: Renk[] = z === 1 ? l.slice(3) : z === 2 ? [kelime, ...l.slice(3)] : [kelime, zemin, ...l.slice(3)];
  return { istem: 'Yazıyı okuma. Yazının rengi ne?', sahne: [yazi], ...sik(rng, { k: 'renk', r: boya }, yanlis.map((r) => ({ k: 'renk', r }) as G)), alt: `z${z}` };
}

/* ------------------------------------------------------------------ 9. Terazi ------------------------------------------------------------------ */
function terazi(rng: Rng, z: Zorluk): SoruCekirdek {
  const meyve = karis(rng, fotoKat('meyve'));
  const kefe = (agir: string, hafif: string): G => (rng() < 0.5 ? { k: 'terazi', sol: [[agir, 1]], sag: [[hafif, 1]], egim: -1 } : { k: 'terazi', sol: [[hafif, 1]], sag: [[agir, 1]], egim: 1 });
  if (z < 3) {
    const n = z === 1 ? 3 : 4;
    const sira = meyve.slice(0, n); // ağırdan hafife
    const sahne = karis(rng, sira.slice(0, -1).map((a, i) => kefe(a, sira[i + 1])));
    const enHafif = z === 2 && rng() < 0.5;
    const hedef = enHafif ? sira[n - 1] : sira[0];
    const secenek = karis(rng, sira).map((ad) => ({ k: 'foto', ad }) as G);
    return { istem: enHafif ? 'Terazilere bak. En hafif hangisi?' : 'Terazilere bak. En ağır hangisi?', sahne, secenek, d: secenek.findIndex((g) => g.k === 'foto' && g.ad === hedef), alt: enHafif ? 'hafif' : 'agir' };
  }
  if (z === 4) {
    // Üç terazilik zincir: A = k1 B, B = k2 C, C = k3 D → A kaç D?
    const [A, B, C, D] = meyve;
    const k = karis(rng, [2, 2, 3]).slice(0, 3);
    const top = k[0] * k[1] * k[2];
    const sahne4: G[] = [[A, B, k[0]], [B, C, k[1]], [C, D, k[2]]].map(([x, y, n]) => ({ k: 'terazi', sol: [[x as string, 1]], sag: [[y as string, n as number]], egim: 0 }) as G);
    return { istem: `Terazilere bak. Bir ${FOTO[A].ad} kaç ${FOTO[D].ad} eder?`, sahne: [...karis(rng, sahne4), { k: 'grup', l: [{ k: 'foto', ad: A }, { k: 'metin', m: '=' }, { k: 'soru' }, { k: 'foto', ad: D }] }], ...sayiSik(rng, top, [k[0] + k[1] + k[2], top - 2, top + 2, top / 2, top + 4]), alt: 'zincir3' };
  }
  const [A, B, C] = meyve;
  const k1 = arasi(rng, 2, 3), k2 = arasi(rng, 2, 3);
  const sahne: G[] = [{ k: 'terazi', sol: [[A, 1]], sag: [[B, k1]], egim: 0 }];
  if (rng() < 0.5) {
    sahne.push({ k: 'terazi', sol: [[B, 1]], sag: [[C, k2]], egim: 0 });
    return { istem: `Terazilere bak. Bir ${FOTO[A].ad} kaç ${FOTO[C].ad} eder?`, sahne: [...sahne, { k: 'grup', l: [{ k: 'foto', ad: A }, { k: 'metin', m: '=' }, { k: 'soru' }, { k: 'foto', ad: C }] }], ...sayiSik(rng, k1 * k2, [k1 + k2, k1 * k2 - 1, k1 * k2 + 1, k1, k2, k1 * k2 + 2]), alt: 'zincir' };
  }
  const m = arasi(rng, 2, 3);
  return { istem: `Terazi dengede. ${m} ${FOTO[A].ad} kaç ${FOTO[B].ad} eder?`, sahne: [...sahne, { k: 'grup', l: [{ k: 'foto', ad: A }, { k: 'metin', m: `×${m} =` }, { k: 'soru' }, { k: 'foto', ad: B }] }], ...sayiSik(rng, m * k1, [m + k1, m * k1 - 1, m * k1 + 1, k1, m * k1 + 2]), alt: 'kat' };
}

/* ------------------------------------------------------------------ 10. Parça-Bütün ------------------------------------------------------------------ */
type Hucre = [number, number];
const normal = (l: Hucre[]): Hucre[] => { const r0 = Math.min(...l.map((x) => x[0])), c0 = Math.min(...l.map((x) => x[1])); return l.map(([r, c]) => [r - r0, c - c0] as Hucre).sort((a, b) => a[0] - b[0] || a[1] - b[1]); };
const hk = (l: Hucre[]) => normal(l).map((x) => x.join(':')).join(' ');
function parcaDesen(l: Hucre[], renk: string): G {
  const n = normal(l); const m = Math.max(...n.map((x) => x[0])) + 1, w = Math.max(...n.map((x) => x[1])) + 1;
  const h = new Array(w * m).fill(''); for (const [r, c] of n) h[r * w + c] = renk;
  return w === m ? { k: 'piksel', n: w, h } : { k: 'piksel', n: w, m, h };
}
/** Parçalar yalnız kaydırılarak hedefi tam döşer mi */
export function doser(hedef: Hucre[], parcalar: Hucre[][]): boolean {
  if (parcalar.reduce((t, p) => t + p.length, 0) !== hedef.length) return false;
  const bos = new Set(hedef.map((x) => x.join(':')));
  const ps = parcalar.map(normal);
  const kul = new Array(ps.length).fill(false);
  const ara = (): boolean => {
    if (!bos.size) return true;
    const ilk = [...bos].map((s) => s.split(':').map(Number) as Hucre).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0];
    for (let i = 0; i < ps.length; i++) {
      if (kul[i]) continue;
      const [r0, c0] = ps[i][0];
      const yer = ps[i].map(([r, c]) => `${r - r0 + ilk[0]}:${c - c0 + ilk[1]}`);
      if (!yer.every((y) => bos.has(y))) continue;
      kul[i] = true; yer.forEach((y) => bos.delete(y));
      if (ara()) return true;
      kul[i] = false; yer.forEach((y) => bos.add(y));
    }
    return false;
  };
  return ara();
}
const PRENK = ['k', 'm', 'y', 's'];
function parca(rng: Rng, z: Zorluk): SoruCekirdek {
  const [N, K, P] = z === 1 ? [3, arasi(rng, 4, 6), 2] : z === 2 ? [4, arasi(rng, 6, 8), 2] : z === 3 ? [4, arasi(rng, 8, 10), 3] : [5, arasi(rng, 11, 13), 4];
  const sekil = desenUret(rng, N, K, ['h']);
  const hucreler: Hucre[] = sekil.h.flatMap((v, i) => (v ? [[Math.floor(i / N), i % N] as Hucre] : []));
  // Bölme: P tohumdan sırayla büyüt
  const sahip = new Map<string, number>();
  const tohum = karis(rng, hucreler).slice(0, P);
  tohum.forEach((t, i) => sahip.set(t.join(':'), i));
  let tur = 0;
  while (sahip.size < hucreler.length && tur++ < 400) {
    const p = tur % P;
    const aday = hucreler.filter(([r, c]) => !sahip.has(`${r}:${c}`) && [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]].some(([y, x]) => sahip.get(`${y}:${x}`) === p));
    if (aday.length) { const a = sec(rng, aday); sahip.set(a.join(':'), p); }
  }
  if (sahip.size < hucreler.length) throw new Yeniden('bölme');
  const parcalar: Hucre[][] = Array.from({ length: P }, (_, p) => hucreler.filter((h) => sahip.get(h.join(':')) === p));
  if (parcalar.some((p) => p.length < 2)) throw new Yeniden('küçük parça');
  const grup = (l: Hucre[][]): G => ({ k: 'grup', l: l.map((p, i) => parcaDesen(p, PRENK[i])) });
  const yanlis: G[] = [];
  for (let deneme = 0; deneme < 40 && yanlis.length < 8; deneme++) {
    const i = tam(rng, P);
    const p = normal(parcalar[i]);
    let yeni: Hucre[];
    const t = tam(rng, 3);
    if (t === 0) { // döndür (sayı aynı kalır, döşenemez olmalı)
      yeni = normal(p.map(([r, c]) => [c, -r] as Hucre));
    } else if (t === 1) { // bir hücre ekle
      const [r, c] = sec(rng, p); const [dr, dc] = sec(rng, [[0, 1], [1, 0], [0, -1], [-1, 0]] as const);
      if (p.some((x) => x[0] === r + dr && x[1] === c + dc)) continue;
      yeni = normal([...p, [r + dr, c + dc]]);
    } else { // bir hücre çıkar
      if (p.length < 3) continue;
      yeni = normal(p.filter((_, k) => k !== tam(rng, p.length)));
      if (yeni.length !== p.length - 1) continue;
    }
    const l = parcalar.map((x, k) => (k === i ? yeni : x));
    if (hk(yeni) === hk(p) || doser(hucreler, l)) continue;
    yanlis.push(grup(l));
  }
  return { istem: 'Hangi parçalar birleşince üstteki şekli yapar?', sahne: [pk(sekil)], ...sik(rng, grup(parcalar), yanlis), alt: `${P}parca` };
}

/* ------------------------------------------------------------------ 11. Döndürmeım ------------------------------------------------------------------ */
function dondurSoru(rng: Rng, z: Zorluk): SoruCekirdek {
  const n = z === 1 ? 3 : z === 4 ? 5 : 4;
  const renk = z === 4 ? ['p', 's', 'y'] : z === 3 ? ['p', 's'] : ['p'];
  const d = desenUret(rng, n, z === 1 ? arasi(rng, 4, 5) : z === 2 ? arasi(rng, 5, 7) : z === 3 ? arasi(rng, 6, 8) : arasi(rng, 8, 11), renk);
  const don = [0, 1, 2, 3].map((k) => dondurK(d, k)), ayn = [0, 1, 2, 3].map((k) => dondurK(aynaY(d), k));
  if (new Set([...don, ...ayn].map(dAnahtar)).size < 8) throw new Yeniden('simetrik');
  const k = z === 1 ? sec(rng, [1, 3]) : arasi(rng, 1, 3);
  return { istem: 'Hangisi bu şeklin döndürülmüş hâli?', sahne: [pk(d)], ...sik(rng, pk(don[k]), karis(rng, ayn).map(pk)), alt: `${k * 90}` };
}

/* ------------------------------------------------------------------ 12. Benzetme (ilişki) ------------------------------------------------------------------ */
const buyuk = (x: string) => x.charAt(0).toLocaleUpperCase('tr-TR') + x.slice(1);
const ILISKI_SORU: Record<string, string> = { yuva: 'nerede yaşar?', yemek: 'ne yer?', arac: 'neyle birlikte kullanılır?' };
function benzerlik(rng: Rng, z: Zorluk): SoruCekirdek {
  const ad = z === 1 ? 'yuva' : z === 2 ? 'yemek' : sec(rng, ['yuva', 'yemek', 'arac']);
  const ozel = z === 4 ? Object.entries(ILISKI).filter(([k]) => k !== ad).flatMap(([, v]) => v.ciftler).map(([, y]) => y) : [];
  const { ciftler } = ILISKI[ad];
  const [[a, b], [c, d]] = karis(rng, ciftler);
  if (a === c || b === d) throw new Yeniden('aynı');
  const diger = Object.entries(ILISKI).filter(([k]) => k !== ad).flatMap(([, v]) => v.ciftler).filter(([x]) => x === c).map(([, y]) => y);
  const yanlis = [...(z >= 2 ? diger : []), ...karis(rng, ozel).slice(0, 2), ...karis(rng, ciftler.map(([, y]) => y).filter((y) => y !== d && y !== b))];
  const f = (x: string): G => ({ k: 'foto', ad: x });
  return {
    istem: z === 4 ? `İlk ikilideki ilişkiyi bul. ${buyuk(FOTO[c].ad)} ile hangisi aynı ilişkide?` : `${buyuk(FOTO[a].ad)} → ${FOTO[b].ad}. ${buyuk(FOTO[c].ad)} ${ILISKI_SORU[ad]}`,
    sahne: [{ k: 'grup', l: [f(a), f(b)], ayrac: 'kopru' }, { k: 'grup', l: [f(c), { k: 'soru' }], ayrac: 'kopru' }],
    ...sik(rng, f(d), yanlis.map(f)), alt: ad,
  };
}

/* ------------------------------------------------------------------ 13. İp Takibi (karışık ipler) ------------------------------------------------------------------ */
const BAS_E = ['🐰', '🐶', '🐱', '🐭', '🐻', '🐸'], SON_E = ['🥕', '🦴', '🐟', '🧀', '🍯', '🪰'];
function labirent(rng: Rng, z: Zorluk): SoruCekirdek {
  const n = z === 1 ? 3 : z === 2 ? 4 : z === 3 ? 5 : 6;
  const sutun = z === 1 ? 3 : z === 2 ? 4 : z === 3 ? 6 : 8;
  const ix = karis(rng, [0, 1, 2, 3, 4, 5]).slice(0, n);
  const bas = ix.map((i) => BAS_E[i]), son = karis(rng, ix.map((i) => SON_E[i]));
  const y: number[][] = Array.from({ length: n }, (_, i) => [i]);
  for (let k = 1; k < sutun; k++) { const p = karis(rng, Array.from({ length: n }, (_, i) => i)); for (let i = 0; i < n; i++) y[i].push(p[i]); }
  const q = tam(rng, n);
  const hedef = son[y[q][sutun - 1]];
  const g: G = { k: 'ipler', bas, son, y, q, renkli: z === 1 };
  return { istem: `İpi takip et. ${bas[q]} nereye varır?`, sahne: [g], ...sik(rng, { k: 'emoji', e: hedef }, son.filter((s) => s !== hedef).map((e) => ({ k: 'emoji', e }) as G), Math.min(4, n)), alt: `${n}ip` };
}

/* ------------------------------------------------------------------ 14. Sayı–Miktar ------------------------------------------------------------------ */
function dagit(rng: Rng, l: string[]): G {
  const yer = karis(rng, Array.from({ length: 24 }, (_, i) => i)).slice(0, l.length);
  return { k: 'dizi', l: l.map((e, i) => [e, yer[i] % 6, Math.floor(yer[i] / 6)]) };
}
function sayma(rng: Rng, z: Zorluk): SoruCekirdek {
  const e = sec(rng, EMOJI_OBEK.flat());
  if (z === 1) {
    const n = arasi(rng, 2, 9);
    return { istem: 'Kaç tane var?', sahne: [dagit(rng, Array(n).fill(e))], ...sayiSik(rng, n, [n - 1, n + 1, n + 2, n - 2]), alt: 'say' };
  }
  if (z === 2) {
    const n = arasi(rng, 3, 9);
    const dogru = dagit(rng, Array(n).fill(e));
    const yanlis = karis(rng, [n - 1, n + 1, n + 2, n - 2].filter((x) => x > 0)).map((m) => dagit(rng, Array(m).fill(e)));
    return { istem: `Hangisinde tam ${n} tane var?`, sahne: [{ k: 'sayi', n }], ...sik(rng, dogru, yanlis), alt: 'esle' };
  }
  const obek = sec(rng, EMOJI_OBEK);
  const [h, ...dig] = karis(rng, obek).slice(0, z === 4 ? 4 : 3);
  const n = z === 4 ? arasi(rng, 8, 12) : arasi(rng, 4, 10), m = z === 4 ? arasi(rng, 9, 12) : arasi(rng, 4, 11);
  const l = karis(rng, [...Array(n).fill(h), ...Array.from({ length: m }, () => sec(rng, dig))]);
  return { istem: `Yalnız ${h} resimlerini say. Kaç tane var?`, sahne: [{ k: 'emoji', e: h }, dagit(rng, l)], ...sayiSik(rng, n, [n - 1, n + 1, n + m, n + 2, n - 2]), alt: 'secici' };
}

/* ------------------------------------------------------------------ 15. Yön Takibi ------------------------------------------------------------------ */
const YON: Record<'y' | 'a' | 's' | 'g', [number, number]> = { y: [-1, 0], a: [1, 0], s: [0, -1], g: [0, 1] };
function yon(rng: Rng, z: Zorluk): SoruCekirdek {
  const n = z === 1 ? 3 : z === 2 ? 4 : 5;
  const adim = z === 1 ? 2 : z === 2 ? arasi(rng, 3, 4) : z === 3 ? arasi(rng, 5, 6) : arasi(rng, 7, 9);
  const bas: [number, number] = [tam(rng, n), tam(rng, n)];
  let [r, c] = bas;
  const ok: ('y' | 'a' | 's' | 'g')[] = [];
  for (let i = 0; i < adim; i++) {
    const l = (Object.keys(YON) as ('y' | 'a' | 's' | 'g')[]).filter((k) => { const y = r + YON[k][0], x = c + YON[k][1]; return y >= 0 && x >= 0 && y < n && x < n; });
    const k = sec(rng, l); ok.push(k); r += YON[k][0]; c += YON[k][1];
  }
  if (r === bas[0] && c === bas[1]) throw new Yeniden('başa döndü');
  const esya = karis(rng, sec(rng, EMOJI_OBEK)).slice(0, 4);
  const bosYer = karis(rng, Array.from({ length: n * n }, (_, i) => [Math.floor(i / n), i % n] as [number, number]).filter(([y, x]) => !(y === r && x === c) && !(y === bas[0] && x === bas[1]))).slice(0, 3);
  const nesne: [number, number, string][] = [[r, c, esya[0]], ...bosYer.map(([y, x], i) => [y, x, esya[i + 1]] as [number, number, string])];
  return { istem: 'Robot okları sırayla izliyor. Hangi resme ulaşır?', sahne: [{ k: 'yonizgara', n, bas, ok, nesne }], ...sik(rng, { k: 'emoji', e: esya[0] }, esya.slice(1).map((e) => ({ k: 'emoji', e }) as G)), alt: `${adim}adim` };
}

/* ------------------------------------------------------------------ 16. Fark Bulma ------------------------------------------------------------------ */
function fark(rng: Rng, z: Zorluk): SoruCekirdek {
  const [w, h] = z === 1 ? [3, 2] : z === 2 ? [3, 3] : z === 3 ? [4, 3] : [4, 4];
  const obek = sec(rng, EMOJI_OBEK);
  const a = Array.from({ length: w * h }, () => sec(rng, obek));
  const k = z === 1 ? arasi(rng, 1, 3) : z === 2 ? arasi(rng, 1, 4) : z === 3 ? arasi(rng, 2, 5) : arasi(rng, 4, 7);
  const b = [...a];
  for (const i of karis(rng, Array.from({ length: w * h }, (_, i) => i)).slice(0, k)) b[i] = sec(rng, obek.filter((x) => x !== a[i]));
  const iz = (l: string[]): G => ({ k: 'izgara', n: w, h: l.map((e) => ({ k: 'emoji', e }) as G) });
  const bas = Math.max(1, Math.min(k - tam(rng, 4), 9));
  const secenek = [0, 1, 2, 3].map((i) => ({ k: 'sayi', n: bas + i }) as G);
  return { istem: 'İki resim arasında kaç fark var?', sahne: [{ k: 'grup', l: [iz(a), iz(b)], ayrac: 'fark' }], secenek, d: k - bas, alt: `${k}fark` };
}

/* ------------------------------------------------------------------ 17. Saat Okuma ------------------------------------------------------------------ */
export const saatYazi = (s: number, d: number) => `${s}:${String(d).padStart(2, '0')}`;
function saat(rng: Rng, z: Zorluk): SoruCekirdek {
  const s = arasi(rng, 1, 12);
  if (z === 4) {
    // Zaman hesabı: gösterilen saatten sonra/önce
    const d0 = sec(rng, [0, 15, 30, 45]);
    const [ek_, ad] = sec(rng, [[30, 'Yarım saat sonra'], [60, '1 saat sonra'], [90, 'Bir buçuk saat sonra'], [-30, 'Yarım saat önce'], [-60, '1 saat önce'], [15, 'Çeyrek saat sonra']] as const);
    const top = (((s % 12) * 60 + d0 + ek_) % 720 + 720) % 720;
    const s2 = Math.floor(top / 60) || 12, d2 = top % 60;
    const yan4 = [[s2 + 1, d2], [s2 - 1, d2], [s2, (d2 + 30) % 60], [s, d0], [s2, (d2 + 15) % 60]].map(([a, b]) => [((a - 1 + 12) % 12) + 1, b]).filter(([a, b]) => !(a === s2 && b === d2));
    return { istem: `${ad} saat kaç olur?`, sahne: [{ k: 'saat', s, d: d0 }], ...sik(rng, { k: 'metin', m: saatYazi(s2, d2) }, karis(rng, yan4).map(([a, b]) => ({ k: 'metin', m: saatYazi(a, b) }) as G)), alt: 'hesap' };
  }
  const d = z === 1 ? 0 : z === 2 ? sec(rng, [0, 30]) : sec(rng, [15, 45, 5, 10, 20, 25, 35, 40, 50, 55]);
  const yan: [number, number][] = [];
  const ek = (a: number, b: number) => { a = ((a - 1 + 12) % 12) + 1; b = ((b % 60) + 60) % 60; if (!(a === s && b === d)) yan.push([a, b]); };
  if (d % 5 === 0 && s * 5 !== d) ek(d === 0 ? 12 : d / 5, (s % 12) * 5); // akrep-yelkovan karışıklığı
  ek(s + 1, d); ek(s - 1, d); ek(s, d + 30); ek(s + 1, d + 30); ek(s, 60 - d); ek(s + 2, d);
  if (rng() < 0.5) {
    return { istem: 'Saat kaçı gösteriyor?', sahne: [{ k: 'saat', s, d }], ...sik(rng, { k: 'metin', m: saatYazi(s, d) }, karis(rng, yan).map(([a, b]) => ({ k: 'metin', m: saatYazi(a, b) }) as G)), alt: 'oku' };
  }
  return { istem: `Hangi saat ${saatYazi(s, d)} gösteriyor?`, sahne: [{ k: 'metin', m: saatYazi(s, d) }], ...sik(rng, { k: 'saat', s, d }, karis(rng, yan).map(([a, b]) => ({ k: 'saat', s: a, d: b }) as G)), alt: 'kur' };
}

/* ------------------------------------------------------------------ 18. Para Sayma ------------------------------------------------------------------ */
/** kuruş → "6,50 TL" */
export const tl = (k: number) => `${Math.floor(k / 100)}${k % 100 ? ',' + String(k % 100).padStart(2, '0') : ''} TL`;
function para(rng: Rng, z: Zorluk): SoruCekirdek {
  const torba = (): number[] => {
    if (z === 1) return Array(arasi(rng, 2, 7)).fill(100);
    if (z === 2) return [...Array(arasi(rng, 0, 1)).fill(500), ...Array(arasi(rng, 1, 4)).fill(100), ...Array(arasi(rng, 0, 2)).fill(50)];
    if (z === 4) return [...Array(arasi(rng, 0, 2)).fill(1000), ...Array(arasi(rng, 1, 2)).fill(500), ...Array(arasi(rng, 1, 3)).fill(100), ...Array(arasi(rng, 1, 2)).fill(50), ...Array(arasi(rng, 0, 2)).fill(25)];
    return [...Array(arasi(rng, 0, 1)).fill(1000), ...Array(arasi(rng, 0, 2)).fill(500), ...Array(arasi(rng, 0, 3)).fill(100), ...Array(arasi(rng, 0, 2)).fill(50), ...Array(arasi(rng, 0, 2)).fill(25)];
  };
  const l = torba().sort((a, b) => b - a);
  if (l.length < 2 || l.length > 9) throw new Yeniden('para');
  const top = l.reduce((a, b) => a + b, 0);
  const adim = z === 1 ? [100, 200, -100, -200] : z === 2 ? [50, -50, 100, -100, 150] : [25, -25, 50, -50, 100, -100, 500];
  if (z >= 3 && rng() < (z === 4 ? 0.6 : 0.4)) {
    // Hangi kumbarada tam bu kadar var?
    const yanlis: G[] = [];
    for (let i = 0; i < 20 && yanlis.length < 6; i++) { const t = torba().sort((a, b) => b - a); const s = t.reduce((a, b) => a + b, 0); if (s !== top && t.length >= 2 && t.length <= 9) yanlis.push({ k: 'para', l: t }); }
    return { istem: `Hangisinde tam ${tl(top)} var?`, sahne: [{ k: 'metin', m: tl(top) }], ...sik(rng, { k: 'para', l }, yanlis), alt: 'hangisi' };
  }
  return { istem: 'Toplam kaç lira var?', sahne: [{ k: 'para', l }], ...sik(rng, { k: 'metin', m: tl(top) }, karis(rng, adim).map((a) => top + a).filter((x) => x > 0).map((x) => ({ k: 'metin', m: tl(x) }) as G)), alt: 'topla' };
}


/* ------------------------------------------------------------------ 19. Sayı Örüntüsü ------------------------------------------------------------------ */
function sayidizi(rng: Rng, z: Zorluk): SoruCekirdek {
  const kurallar: Record<Zorluk, string[]> = { 1: ['art1', 'art2', 'azal1'], 2: ['art3', 'art5', 'azal2', 'kat2', 'cift'], 3: ['farkArt', 'kat2art1', 'ikiAdim', 'azal3'], 4: ['fib', 'kare', 'icice', 'kat3eksi'] };
  const tip = sec(rng, kurallar[z]);
  let l: number[] = [];
  const goster = z === 1 ? 4 : 5;
  const N = goster + 1;
  const b = arasi(rng, 1, z === 1 ? 5 : 9);
  switch (tip) {
    case 'art1': l = Array.from({ length: N }, (_, i) => b + i); break;
    case 'art2': l = Array.from({ length: N }, (_, i) => b + 2 * i); break;
    case 'azal1': l = Array.from({ length: N }, (_, i) => b + 6 - i); break;
    case 'art3': l = Array.from({ length: N }, (_, i) => b + 3 * i); break;
    case 'art5': l = Array.from({ length: N }, (_, i) => 5 * (b + i)); break;
    case 'azal2': l = Array.from({ length: N }, (_, i) => b + 12 - 2 * i); break;
    case 'kat2': l = Array.from({ length: N }, (_, i) => (1 + (b % 3)) * 2 ** i); break;
    case 'cift': { const [x, y] = [arasi(rng, 1, 3), arasi(rng, 2, 4)]; l = Array.from({ length: N }, (_, i) => b + Math.floor((i + 1) / 2) * x + Math.floor(i / 2) * y); break; } // +x, +y sırayla
    case 'farkArt': l = [b]; for (let i = 1; i < N; i++) l.push(l[i - 1] + i); break; // +1 +2 +3 …
    case 'kat2art1': l = [arasi(rng, 1, 3)]; for (let i = 1; i < N; i++) l.push(l[i - 1] * 2 + 1); break;
    case 'ikiAdim': { const x = arasi(rng, 3, 5); l = [b + 10]; for (let i = 1; i < N; i++) l.push(i % 2 ? l[i - 1] + x : l[i - 1] - 2); break; } // +x, −2
    case 'azal3': l = Array.from({ length: N }, (_, i) => b + 20 - 3 * i); break;
    case 'fib': { const x = arasi(rng, 1, 3), y = arasi(rng, 1, 4); l = [x, y]; for (let i = 2; i < N; i++) l.push(l[i - 1] + l[i - 2]); break; }
    case 'kare': { const o = arasi(rng, 0, 2); l = Array.from({ length: N }, (_, i) => (i + 1) * (i + 1) + o); break; }
    case 'icice': { const a0 = arasi(rng, 1, 4), b0 = arasi(rng, 10, 20); l = Array.from({ length: N }, (_, i) => (i % 2 ? b0 - 2 * Math.floor(i / 2) : a0 + 3 * (i / 2))); break; } // iki dizi iç içe
    default: { l = [arasi(rng, 2, 3)]; for (let i = 1; i < N; i++) l.push(l[i - 1] * 3 - 1); break; } // kat3eksi
  }
  if (l.some((x) => x < 0) || l[N - 1] > 400) throw new Yeniden('dizi');
  const n = l[N - 1], son = l[N - 2], fark = n - son;
  return {
    istem: 'Sayılar bir kurala göre diziliyor. Sıradaki sayı hangisi?',
    sahne: [{ k: 'grup', l: [...l.slice(0, goster).map((x) => ({ k: 'sayi', n: x }) as G), { k: 'soru' }], ayrac: 'tren' }],
    ...sayiSik(rng, n, [n + 1, n - 1, son + fark + 2, son + fark - 2, n + 2, son * 2, son + 1, n + 10], -1), alt: tip,
  };
}

/* ------------------------------------------------------------------ 20. Şekil Denklemi ------------------------------------------------------------------ */
function sembol(rng: Rng, z: Zorluk): SoruCekirdek {
  const [a, b, c] = karis(rng, sec(rng, EMOJI_OBEK)).slice(0, 3);
  const E = (e: string): G => ({ k: 'emoji', e }), M = (m: string): G => ({ k: 'metin', m }), S = (n: number): G => ({ k: 'sayi', n });
  const satir = (l: G[]): G => ({ k: 'grup', l });
  const va = arasi(rng, 1, z <= 2 ? 5 : 9), vb = arasi(rng, 1, z <= 2 ? 5 : 9), vc = arasi(rng, 1, 6);
  if (va === vb || vb === vc || va === vc) throw new Yeniden('eşit');
  let sahne: G[], hedef: G, cevap: number;
  if (z === 1) { // a + a = 2va → a ?
    sahne = [satir([E(a), M('+'), E(a), M('='), S(2 * va)])]; hedef = satir([E(a), M('='), { k: 'soru' }]); cevap = va;
  } else if (z === 2) { // a + a = 2va, a + b = va+vb → b ?
    sahne = [satir([E(a), M('+'), E(a), M('='), S(2 * va)]), satir([E(a), M('+'), E(b), M('='), S(va + vb)])]; hedef = satir([E(b), M('='), { k: 'soru' }]); cevap = vb;
  } else if (z === 3) { // a+a+a, a+b, b+c → c ?
    sahne = [satir([E(a), M('+'), E(a), M('+'), E(a), M('='), S(3 * va)]), satir([E(a), M('+'), E(b), M('='), S(va + vb)]), satir([E(b), M('+'), E(c), M('='), S(vb + vc)])];
    hedef = satir([E(c), M('='), { k: 'soru' }]); cevap = vc;
  } else { // a+b = x, a−b = y (a>b), c = a+b+? → a×c ya da a+b+c
    if (va <= vb) throw new Yeniden('sıra');
    sahne = [satir([E(a), M('+'), E(b), M('='), S(va + vb)]), satir([E(a), M('−'), E(b), M('='), S(va - vb)]), satir([E(c), M('+'), E(c), M('='), S(2 * vc)])];
    const carp = rng() < 0.5;
    hedef = satir(carp ? [E(a), M('×'), E(c), M('='), { k: 'soru' }] : [E(a), M('+'), E(b), M('+'), E(c), M('='), { k: 'soru' }]);
    cevap = carp ? va * vc : va + vb + vc;
  }
  return { istem: 'Aynı resim hep aynı sayıdır. Soru işaretinin yerine hangi sayı gelir?', sahne: [...sahne, hedef], ...sayiSik(rng, cevap, [cevap + 1, cevap - 1, cevap + 2, cevap * 2, cevap - 2, va, vb]), alt: `z${z}` };
}

/* ------------------------------------------------------------------ 21. Kâğıt Katlama ------------------------------------------------------------------ */
const KAGIT = 'm';
function katlama(rng: Rng, z: Zorluk): SoruCekirdek {
  // Katlanmış kâğıt (sağ yarı) delinir; açılınca delikler katlama çizgisine göre aynalanır
  const [w, h, delik] = z === 1 ? [2, 3, 1] : z === 2 ? [2, 3, arasi(rng, 2, 3)] : z === 3 ? [3, 3, arasi(rng, 2, 4)] : [3, 4, arasi(rng, 3, 5)];
  const yar: Desen = { n: w, m: h, h: new Array(w * h).fill(KAGIT) };
  for (const i of karis(rng, Array.from({ length: w * h }, (_, i) => i)).slice(0, delik)) yar.h[i] = '';
  const birles = (sol: Desen, sag: Desen): Desen => ({ n: sol.n + sag.n, m: sol.m, h: Array.from({ length: sol.m }, (_, r) => [...sol.h.slice(r * sol.n, (r + 1) * sol.n), ...sag.h.slice(r * sag.n, (r + 1) * sag.n)]).flat() });
  if (z === 4 && rng() < 0.5) {
    // İki kez katlanmış: çeyrek delinir, dört yöne açılır
    const ust = birles(yar, aynaY(yar)), cift = birles(yar, yar), tam_ = { n: ust.n, m: ust.m * 2, h: [...ust.h, ...aynaD(ust).h] };
    const yanlis = [{ n: ust.n, m: ust.m * 2, h: [...ust.h, ...ust.h] }, { n: ust.n, m: ust.m * 2, h: [...cift.h, ...aynaD(cift).h] }, { n: ust.n, m: ust.m * 2, h: [...aynaD(ust).h, ...ust.h] }, { n: ust.n, m: ust.m * 2, h: [...cift.h, ...cift.h] }];
    return { istem: 'Kâğıt önce yandan, sonra aşağıdan katlanıp delindi. Açınca nasıl görünür?', sahne: [{ ...pk(yar), cizgi: 'dikey' }], ...sik(rng, pk(tam_), yanlis.map(pk)), alt: 'cift' };
  }
  const dogru = birles(yar, aynaY(yar));
  const yanlis: Desen[] = [birles(yar, yar), birles(yar, aynaD(yar)), birles(yar, aynaY(aynaD(yar))), birles(yar, { ...yar, h: yar.h.map(() => KAGIT) })];
  const tek = { ...dogru, h: [...dogru.h] }; const j = dogru.h.findIndex((x) => x === ''); tek.h[j] = KAGIT; yanlis.push(tek);
  return { istem: 'Kâğıt ortadan katlanıp delindi. Açınca nasıl görünür?', sahne: [{ ...pk(yar), cizgi: 'dikey' }], ...sik(rng, pk(dogru), karis(rng, yanlis).map(pk)), alt: `${delik}delik` };
}

/* ------------------------------------------------------------------ 22. Üst Üste Koyma ------------------------------------------------------------------ */
function ortusme(rng: Rng, z: Zorluk): SoruCekirdek {
  // Saydam kartlar üst üste konur: boyalı kareler birleşir
  const n = z <= 2 ? 3 : 4;
  const kart = z === 4 ? 3 : 2;
  const renkler = z === 1 ? ['k', 'k', 'k'] : ['k', 'm', 'y'];
  const k = z === 1 ? 2 : z === 2 ? 3 : z === 3 ? 4 : 4;
  const kartlar: Desen[] = [];
  const dolu = new Set<number>();
  for (let i = 0; i < kart; i++) {
    const h = new Array(n * n).fill('');
    for (const x of karis(rng, Array.from({ length: n * n }, (_, j) => j).filter((j) => !dolu.has(j))).slice(0, k)) { h[x] = renkler[i]; dolu.add(x); }
    kartlar.push({ n, m: n, h });
  }
  const top: Desen = { n, m: n, h: Array.from({ length: n * n }, (_, j) => kartlar.map((d) => d.h[j]).find(Boolean) || '') };
  const yanlis: Desen[] = [];
  const bozuk = (f: (h: string[]) => void) => { const h = [...top.h]; f(h); yanlis.push({ n, m: n, h }); };
  bozuk((h) => { const i = h.findIndex(Boolean); h[i] = ''; });
  bozuk((h) => { const i = h.findIndex((x) => !x); h[i] = renkler[0]; });
  yanlis.push({ n, m: n, h: [...aynaY(top).h] });
  bozuk((h) => { const i = h.findIndex((x) => x === renkler[1]); const j = h.findIndex((x) => x === renkler[0]); if (i >= 0 && j >= 0 && z > 1) [h[i], h[j]] = [h[j], h[i]]; else h[h.lastIndexOf('')] = renkler[0]; });
  yanlis.push({ n, m: n, h: [...dondur90(top).h] });
  const sahneL: G[] = [];
  kartlar.forEach((d, i) => { if (i) sahneL.push({ k: 'metin', m: '+' }); sahneL.push(pk(d)); });
  return { istem: kart === 3 ? 'Üç saydam kart üst üste konuyor. Hangisi oluşur?' : 'İki saydam kart üst üste konuyor. Hangisi oluşur?', sahne: [{ k: 'grup', l: sahneL }], ...sik(rng, pk(top), karis(rng, yanlis).map(pk)), alt: `${kart}kart` };
}

/* ------------------------------------------------------------------ 23. Mini Sudoku ------------------------------------------------------------------ */
function sudoku(rng: Rng, z: Zorluk): SoruCekirdek {
  const n = z <= 2 ? 3 : 4;
  const sem = karis(rng, sec(rng, EMOJI_OBEK)).slice(0, n);
  // Latin kare: kaydırmalı taban + satır/sütun/sembol karışımı
  const sat = karis(rng, Array.from({ length: n }, (_, i) => i)), sut = karis(rng, Array.from({ length: n }, (_, i) => i));
  const kare = (r: number, c: number) => (sat[r] + sut[c]) % n;
  const bosSay = z === 1 ? 1 : z === 2 ? 3 : z === 3 ? 5 : 8;
  const hucre = karis(rng, Array.from({ length: n * n }, (_, i) => i));
  const hedef = hucre[0], bos = new Set(hucre.slice(0, bosSay));
  // Hedef, verilenlerden tek türlü çıkmalı: tüm çözümleri say
  const tablo: (number | null)[] = Array.from({ length: n * n }, (_, i) => (bos.has(i) ? null : kare(Math.floor(i / n), i % n)));
  const cevaplar = new Set<number>();
  const coz = (k: number): void => {
    if (cevaplar.size > 1) return;
    if (k === n * n) { cevaplar.add(tablo[hedef]!); return; }
    if (tablo[k] !== null && !bos.has(k)) return coz(k + 1);
    const r = Math.floor(k / n), c = k % n;
    for (let v = 0; v < n; v++) {
      let ok = true;
      for (let j = 0; j < n && ok; j++) if ((j !== c && tablo[r * n + j] === v) || (j !== r && tablo[j * n + c] === v)) ok = false;
      if (!ok) continue;
      tablo[k] = v; coz(k + 1); tablo[k] = null;
    }
  };
  coz(0);
  if (cevaplar.size !== 1) throw new Yeniden('çok çözüm');
  const d = kare(Math.floor(hedef / n), hedef % n);
  const h: (G | null)[] = Array.from({ length: n * n }, (_, i) => (i === hedef ? null : bos.has(i) ? ({ k: 'metin', m: '' } as G) : ({ k: 'emoji', e: sem[kare(Math.floor(i / n), i % n)] } as G)));
  return {
    istem: n === 3 ? 'Her satırda ve sütunda her resim bir kez olmalı. Soru işaretine hangisi gelir?' : 'Her satırda ve sütunda dört resmin her biri bir kez olmalı. Soru işaretine hangisi gelir?',
    sahne: [{ k: 'izgara', n, h }], ...sik(rng, { k: 'emoji', e: sem[d] }, [...sem.filter((_, i) => i !== d), ...karis(rng, EMOJI_OBEK.flat()).filter((x) => !sem.includes(x))].map((e) => ({ k: 'emoji', e }) as G)), alt: `${n}x${n}-${bosSay}`,
  };
}

/* ------------------------------------------------------------------ 24. Şifre Çözme ------------------------------------------------------------------ */
function sifre(rng: Rng, z: Zorluk): SoruCekirdek {
  // Her resmin bir rakamı var; anahtara bakıp resim dizisini sayıya çevir
  const adet = z === 1 ? 3 : z === 2 ? 4 : 5;
  const res = karis(rng, sec(rng, EMOJI_OBEK)).slice(0, adet);
  const rak = karis(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, adet);
  const uzun = z === 1 ? 2 : z === 2 ? 3 : z === 3 ? 3 : 4;
  const dizi = Array.from({ length: uzun }, () => tam(rng, adet));
  const sayi = Number(dizi.map((i) => rak[i]).join(''));
  const anahtarG: G = { k: 'grup', l: res.flatMap((e, i) => [{ k: 'emoji', e } as G, { k: 'metin', m: `=${rak[i]}` } as G]) };
  const yanlis = new Set<number>();
  // tipik hatalar: iki rakamın yeri değişir, bir resim komşusuyla karışır, ters okunur
  const ters = Number([...dizi].reverse().map((i) => rak[i]).join('')); if (ters !== sayi) yanlis.add(ters);
  for (let t = 0; t < 30 && yanlis.size < 6; t++) {
    const d = [...dizi]; const i = tam(rng, uzun);
    if (rng() < 0.5 && uzun > 1) { const j = (i + 1) % uzun; [d[i], d[j]] = [d[j], d[i]]; } else d[i] = (d[i] + 1 + tam(rng, adet - 1)) % adet;
    const x = Number(d.map((k) => rak[k]).join('')); if (x !== sayi) yanlis.add(x);
  }
  if (z === 4) {
    // Tersine: sayı verilir, hangi resim dizisi?
    const dz = (d: number[]): G => ({ k: 'grup', l: d.map((i) => ({ k: 'emoji', e: res[i] }) as G) });
    const yl: G[] = [];
    for (let t = 0; t < 30 && yl.length < 6; t++) { const d = [...dizi]; const i = tam(rng, uzun); d[i] = (d[i] + 1 + tam(rng, adet - 1)) % adet; if (d.join() !== dizi.join()) yl.push(dz(d)); }
    yl.push(dz([...dizi].reverse()));
    return { istem: `Anahtara bak. Hangi resim dizisi ${sayi} sayısını yazar?`, sahne: [anahtarG, { k: 'sayi', n: sayi }], ...sik(rng, dz(dizi), yl), alt: 'ters' };
  }
  return { istem: 'Anahtara bak. Resimler hangi sayıyı yazar?', sahne: [anahtarG, { k: 'grup', l: dizi.map((i) => ({ k: 'emoji', e: res[i] }) as G) }], ...sik(rng, { k: 'sayi', n: sayi }, [...yanlis].map((n) => ({ k: 'sayi', n }) as G)), alt: `${uzun}hane` };
}

export const URETEC: Record<MinikTur, (rng: Rng, z: Zorluk) => SoruCekirdek> = {
  oruntu, matris, golge, ayna, kup, farkli, hafiza, renk, terazi, parca, dondur: dondurSoru, benzerlik,
  labirent, sayma, yon, fark, saat, para, sayidizi, sembol, katlama, ortusme, sudoku, sifre,
};
