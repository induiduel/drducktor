/**
 * Ateş ve Su — sabit adımlı AABB platform fiziği (paket yok; kendi yazımımız).
 *   - Birim: 1 kare. x sağa, y aşağı artar. Adım 1/60 sn; aynı girdiyle aynı sonuç (Math.random yok).
 *   - Önce X sonra Y ekseninde hareket edilir, çakışma eksen eksen çözülür; karakter 0,35 kareye kadar basamağı kendi çıkar.
 *   - Katılar: duvar (#), sıvı havuzlarının tabanı (yüzey karenin 0,3 altında), kapalı geçitler, platformlar, kutular.
 *   - Sıvılar: Kor (ateş) lavdan geçer, sudan söner; Damla (su) sudan geçer, lavda buharlaşır; zehir ikisini de bitirir.
 *   - Düğme üstünde biri (ya da kutu) durdukça, kol son itildiği yönde kaldıkça hedefi etkin: geçit açılır, platform kayar.
 *   - Anahtar: dokunan alır, hedefi kalıcı etkin olur (kilitli geçit açılır, köprü kalkar).
 *   - Tahterevalli ve makara: iki ucu bağlı iki tabla; ağır gelen taraf iner, öbürü kalkar (karakter 1, kutu 1, taş 2); eşitse durur.
 *   - Taş (T): kutudan ağır, yavaş itilir.
 *   - Düşen tahta: üstünde ~0,6 sn durulunca düşer, dünyanın altına inince yerine döner. Dikenli ezici: alt yüzüne değen biter.
 * Bu modül istemcide (oyun döngüsü) ve sınamada çalışır; `adim` verilen dünyayı yerinde günceller (kopyasını `dunyaKopya` verir).
 */
import type { AtesSuBolum } from './atesSuBolumler';

export const ADIM = 1 / 60;
export const YERCEKIMI = 38;
export const HIZ = 5.5;
export const ZIPLA = 13.2;
export const DUSME_SINIR = 18;
export const KAR_G = 0.7;
export const KAR_Y = 0.9;
export const KUTU = 0.9;
export const SIVI_DERIN = 0.55;
const BASAMAK = 0.6;
const KOYOTE = 6;
const KENAR = 0.3;
const TAVAN_KAYMA = 0.25;
const PLATFORM_HIZ = 2.5;
const E = 1e-6;

/** Girdi bitleri */
export const SOL = 1, SAG = 2, YUKARI = 4;

export type Kim = 'ates' | 'su';
export type Neden = 'lav' | 'su' | 'zehir' | 'diken';
export interface Kutu { x: number; y: number; w: number; h: number }
export interface Karakter { x: number; y: number; vx: number; vy: number; yerde: number; yon: 1 | -1; olu: boolean; kapida: boolean }
export interface KutuDurum { x: number; y: number; vy: number; agir?: boolean }
export interface Dunya {
  t: number;
  ates: Karakter;
  su: Karakter;
  kutular: KutuDurum[];
  /** platformların şu anki sol üst köşesi */
  platformlar: { x: number; y: number; sayac?: number; vy?: number }[];
  /** kollar: true = sağa itilmiş (etkin) */
  kollar: boolean[];
  /** elmas dizini → alındı mı */
  elmas: boolean[];
  /** tahterevalli/makara konumu: -1 (A yukarıda) … 1 (A aşağıda) */
  terazi: number[];
  /** anahtar alındı mı */
  anahtar: boolean[];
  /** ilk ölüm ve nedeni */
  olum: { kim: Kim; neden: Neden } | null;
}

export type Hucre = '#' | ' ' | 'L' | 'W' | 'Z';
export interface Hazir {
  bolum: AtesSuBolum;
  g: number; y: number;
  hucre: Hucre[][];
  elmaslar: { x: number; y: number; renk: Kim }[];
  kapilar: Record<Kim, { x: number; y: number }>;
  baslangic: Record<Kim, { x: number; y: number }>;
  kutuBas: { x: number; y: number; agir?: boolean }[];
}

/** Bölüm haritasını çözümler (harf → hücre, nesneler) */
export function hazirla(bolum: AtesSuBolum): Hazir {
  const y = bolum.harita.length, g = bolum.harita[0].length;
  const hucre: Hucre[][] = [];
  const elmaslar: Hazir['elmaslar'] = [];
  const kapilar = {} as Hazir['kapilar'], baslangic = {} as Hazir['baslangic'];
  const kutuBas: Hazir['kutuBas'] = [];
  bolum.harita.forEach((satir, j) => {
    const s: Hucre[] = [];
    for (let i = 0; i < g; i++) {
      const c = satir[i] ?? '#';
      s.push(c === '#' || c === 'L' || c === 'W' || c === 'Z' ? c : ' ');
      if (c === 'r') elmaslar.push({ x: i, y: j, renk: 'ates' });
      if (c === 'b') elmaslar.push({ x: i, y: j, renk: 'su' });
      if (c === 'a') baslangic.ates = { x: i, y: j };
      if (c === 's') baslangic.su = { x: i, y: j };
      if (c === 'A') kapilar.ates = { x: i, y: j };
      if (c === 'S') kapilar.su = { x: i, y: j };
      if (c === 'k') kutuBas.push({ x: i, y: j });
      if (c === 'T') kutuBas.push({ x: i, y: j, agir: true });
    }
    hucre.push(s);
  });
  return { bolum, g, y, hucre, elmaslar, kapilar, baslangic, kutuBas };
}

const yeniKarakter = (p: { x: number; y: number }): Karakter => ({ x: p.x + (1 - KAR_G) / 2, y: p.y + 1 - KAR_Y, vx: 0, vy: 0, yerde: 0, yon: 1, olu: false, kapida: false });

export function yeniDunya(h: Hazir): Dunya {
  return {
    t: 0,
    ates: yeniKarakter(h.baslangic.ates),
    su: yeniKarakter(h.baslangic.su),
    kutular: h.kutuBas.map((k) => ({ x: k.x + (1 - KUTU) / 2, y: k.y + 1 - KUTU, vy: 0, ...(k.agir ? { agir: true } : {}) })),
    terazi: (h.bolum.teraziler || []).map((t) => t.bas ?? 0),
    anahtar: (h.bolum.anahtarlar || []).map(() => false),
    platformlar: h.bolum.platformlar.map((p) => ({ x: p.x, y: p.y })),
    kollar: h.bolum.kollar.map((k) => !!k.acik),
    elmas: h.elmaslar.map(() => false),
    olum: null,
  };
}

export const dunyaKopya = (d: Dunya): Dunya => ({
  ...d, ates: { ...d.ates }, su: { ...d.su }, kutular: d.kutular.map((k) => ({ ...k })), platformlar: d.platformlar.map((p) => ({ ...p })),
  kollar: d.kollar.slice(), elmas: d.elmas.slice(), terazi: d.terazi.slice(), anahtar: d.anahtar.slice(), olum: d.olum ? { ...d.olum } : null,
});

const kesisir = (a: Kutu, b: Kutu) => a.x < b.x + b.w - E && a.x + a.w > b.x + E && a.y < b.y + b.h - E && a.y + a.h > b.y + E;
const karKutu = (k: Karakter): Kutu => ({ x: k.x, y: k.y, w: KAR_G, h: KAR_Y });
const kutuKutu = (k: KutuDurum): Kutu => ({ x: k.x, y: k.y, w: KUTU, h: KUTU });

/** Hedef etkin mi: üstüne basılan düğme ya da etkin kol */
export function etkinler(h: Hazir, d: Dunya): Set<string> {
  const s = new Set<string>();
  const govdeler = [karKutu(d.ates), karKutu(d.su), ...d.kutular.map(kutuKutu)];
  for (const b of h.bolum.dugmeler) {
    const alan = { x: b.x + 0.1, y: b.y + 0.75, w: 0.8, h: 0.25 };
    if (govdeler.some((g) => kesisir(g, alan))) s.add(b.hedef);
  }
  h.bolum.kollar.forEach((k, i) => { if (d.kollar[i]) s.add(k.hedef); });
  (h.bolum.anahtarlar || []).forEach((k, i) => { if (d.anahtar[i]) s.add(k.hedef); });
  return s;
}

export const TABLA_H = 0.3;
/** Tahterevalli/makara tablaları: [A, B] */
export function tablalar(h: Hazir, d: Dunya, i: number): [Kutu, Kutu] {
  const t = (h.bolum.teraziler || [])[i], o = d.terazi[i];
  return [{ x: t.a.x, y: t.a.y + o * t.genlik, w: t.w, h: TABLA_H }, { x: t.b.x, y: t.b.y - o * t.genlik, w: t.w, h: TABLA_H }];
}

/** Bir kutunun çakıştığı katılar (kendisi hariç) */
function katilar(h: Hazir, d: Dunya, r: Kutu, etkin: Set<string>, haricKutu: number, kutularDahil: boolean): Kutu[] {
  const l: Kutu[] = [];
  const x0 = Math.max(0, Math.floor(r.x)), x1 = Math.min(h.g - 1, Math.floor(r.x + r.w - E));
  const y0 = Math.max(0, Math.floor(r.y)), y1 = Math.min(h.y - 1, Math.floor(r.y + r.h - E));
  if (r.x < 0) l.push({ x: -1, y: r.y, w: 1, h: r.h });
  if (r.x + r.w > h.g) l.push({ x: h.g, y: r.y, w: 1, h: r.h });
  if (r.y < 0) l.push({ x: r.x, y: -1, w: r.w, h: 1 });
  if (r.y + r.h > h.y) l.push({ x: r.x, y: h.y, w: r.w, h: 1 });
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const c = h.hucre[j][i];
    if (c === '#') l.push({ x: i, y: j, w: 1, h: 1 });
    else if (c !== ' ') l.push({ x: i, y: j + SIVI_DERIN, w: 1, h: 1 - SIVI_DERIN });
  }
  for (const k of h.bolum.gecitler) if (!etkin.has(k.id) !== !!k.ters) l.push(k);
  h.bolum.platformlar.forEach((p, i) => { if (d.platformlar[i].vy === undefined) l.push({ x: d.platformlar[i].x, y: d.platformlar[i].y, w: p.w, h: p.h }); });
  (h.bolum.teraziler || []).forEach((_, i) => l.push(...tablalar(h, d, i)));
  if (kutularDahil) d.kutular.forEach((k, i) => { if (i !== haricKutu) l.push(kutuKutu(k)); });
  return l.filter((s) => kesisir(r, s));
}

/** Kutuyu bir eksende taşır; çakışırsa durur. Döner: gerçekten gidilen yol */
function tasi(h: Hazir, d: Dunya, r: Kutu, dx: number, dy: number, etkin: Set<string>, haric: number, kutular: boolean): number {
  if (dx) {
    r.x += dx;
    for (const s of katilar(h, d, r, etkin, haric, kutular)) r.x = dx > 0 ? Math.min(r.x, s.x - r.w) : Math.max(r.x, s.x + s.w);
    return dx;
  }
  const y0 = r.y;
  r.y += dy;
  for (const s of katilar(h, d, r, etkin, haric, kutular)) r.y = dy > 0 ? Math.min(r.y, s.y - r.h) : Math.max(r.y, s.y + s.h);
  return r.y - y0;
}

const ustunde = (g: Kutu, z: Kutu) => Math.abs(g.y + g.h - z.y) < 0.05 && g.x < z.x + z.w - 0.05 && g.x + g.w > z.x + 0.05;

function platformlariYurut(h: Hazir, d: Dunya, etkin: Set<string>) {
  h.bolum.platformlar.forEach((p, i) => {
    const cur = d.platformlar[i];
    if (p.dus) {
      if (cur.vy !== undefined) {
        cur.vy = Math.min(DUSME_SINIR, cur.vy + YERCEKIMI * ADIM); cur.y += cur.vy * ADIM;
        if (cur.y > h.y + 3) { cur.x = p.x; cur.y = p.y; delete cur.vy; cur.sayac = 0; }
        return;
      }
      const z: Kutu = { x: cur.x, y: cur.y, w: p.w, h: p.h };
      const yuklu = [d.ates, d.su].some((k) => ustunde(karKutu(k), z)) || d.kutular.some((k) => ustunde(kutuKutu(k), z));
      cur.sayac = yuklu || cur.sayac ? (cur.sayac || 0) + 1 : 0;
      // titreme payı: 36 adım sonra düşer
      if ((cur.sayac || 0) > 36) cur.vy = 0;
      return;
    }
    let hx = p.x, hy = p.y;
    if (p.oto) {
      // uçlarda kısa mola: binmek ve inmek kolay olsun
      const yar = p.oto * 60, f = (d.t % (2 * yar)) / yar, k = Math.min(1, Math.max(0, (f <= 1 ? f : 2 - f) * 1.5 - 0.25));
      hx = p.x + p.dx * k; hy = p.y + p.dy * k;
    } else if (etkin.has(p.hedef || '')) { hx = p.x + p.dx; hy = p.y + p.dy; }
    const adim = p.oto ? 1 : PLATFORM_HIZ * ADIM;
    const mx = Math.max(-adim, Math.min(adim, hx - cur.x)), my = Math.max(-adim, Math.min(adim, hy - cur.y));
    if (!mx && !my) return;
    const once: Kutu = { x: cur.x, y: cur.y, w: p.w, h: p.h };
    cur.x += mx; cur.y += my;
    tasiyiciYurut(h, d, once, mx, my, etkin);
  });
}

/** Hareketli bir katı (platform, tabla) `once`dan (mx, my) kadar kaydı: üstündekileri taşı, çarptıklarını it */
function tasiyiciYurut(h: Hazir, d: Dunya, once: Kutu, mx: number, my: number, etkin: Set<string>) {
  {
    const binenler: Kutu[] = [];
    const govde = [d.ates, d.su].map((k) => ({ k, r: karKutu(k) }));
    for (const g of govde) if (ustunde(g.r, once)) binenler.push(g.r);
    const kutuR = d.kutular.map((k) => ({ k, r: kutuKutu(k) }));
    for (const g of kutuR) if (ustunde(g.r, once)) binenler.push(g.r);
    const sonra: Kutu = { x: once.x + mx, y: once.y + my, w: once.w, h: once.h };
    for (const g of [...govde, ...kutuR]) {
      if (binenler.includes(g.r)) {
        // Binen: platformla birlikte taşınır (kendi katılarına çarparsa durur)
        if (mx) tasi(h, d, g.r, mx, 0, etkin, -1, false);
        g.r.y = sonra.y - g.r.h;
      } else if (kesisir(g.r, sonra)) {
        if (my < 0 || (!mx && g.r.y + g.r.h / 2 < sonra.y + sonra.h / 2)) g.r.y = sonra.y - g.r.h;
        else if (my > 0) g.r.y = sonra.y + sonra.h;
        else g.r.x = mx > 0 ? sonra.x + sonra.w : sonra.x - g.r.w;
      }
      g.k.x = g.r.x; g.k.y = g.r.y;
    }
  }
}

const TERAZI_HIZ = 1.6;
function terazileriYurut(h: Hazir, d: Dunya, etkin: Set<string>) {
  (h.bolum.teraziler || []).forEach((t, i) => {
    const [a, b] = tablalar(h, d, i);
    const agirlik = (z: Kutu) => [d.ates, d.su].filter((k) => !k.olu && ustunde(karKutu(k), z)).length
      + d.kutular.reduce((n, k) => n + (ustunde(kutuKutu(k), z) ? (k.agir ? 2 : 1) : 0), 0);
    const yon = Math.sign(agirlik(a) - agirlik(b));
    if (!yon) return;
    const o = Math.max(-1, Math.min(1, d.terazi[i] + (yon * TERAZI_HIZ * ADIM) / t.genlik));
    const dy = (o - d.terazi[i]) * t.genlik;
    if (!dy) return;
    d.terazi[i] = o;
    tasiyiciYurut(h, d, a, 0, dy, etkin);
    tasiyiciYurut(h, d, b, 0, -dy, etkin);
  });
}

function karakterYurut(h: Hazir, d: Dunya, k: Karakter, giris: number, etkin: Set<string>) {
  if (k.olu) return;
  const yon = (giris & SAG ? 1 : 0) - (giris & SOL ? 1 : 0);
  k.vx = yon * HIZ;
  if (yon) k.yon = yon as 1 | -1;
  if (giris & YUKARI && k.yerde > 0 && k.vy >= 0) { k.vy = -ZIPLA; k.yerde = 0; }
  k.vy = Math.min(DUSME_SINIR, k.vy + YERCEKIMI * ADIM);

  const r = karKutu(k);
  const dx = k.vx * ADIM;
  if (dx) {
    const x0 = r.x;
    tasi(h, d, r, dx, 0, etkin, -1, true);
    if (Math.abs(r.x - x0 - dx) > E) {
      // Önündeki kutuyu it (yalnız yerdeyken ve kutu tam önündeyse)
      const on: Kutu = { x: dx > 0 ? r.x + r.w : r.x - 0.02, y: r.y + 0.05, w: 0.02, h: r.h - 0.1 };
      const ki = d.kutular.findIndex((b) => kesisir(kutuKutu(b), { ...on, x: dx > 0 ? on.x : on.x }));
      if (ki >= 0 && k.yerde > 0) {
        const kr = kutuKutu(d.kutular[ki]);
        const yavas = d.kutular[ki].agir ? 0.35 : 0.7;
        tasi(h, d, kr, (x0 + dx - r.x) * yavas, 0, etkin, ki, true);
        d.kutular[ki].x = kr.x;
        r.x = x0; tasi(h, d, r, dx * yavas, 0, etkin, -1, true);
      } else {
        // Basamak (yerde 0,6) ya da kenar yardımı (havada 0,3): biraz yukarı kalkıp yeniden dene — köşeye takılıp kaymasın
        const dene = { ...r, x: x0 };
        const yuk = tasi(h, d, dene, 0, -(k.yerde > 0 ? BASAMAK : KENAR), etkin, -1, true);
        tasi(h, d, dene, dx, 0, etkin, -1, true);
        if (Math.abs(dene.x - r.x) > E && dene.x !== x0) { tasi(h, d, dene, 0, -yuk, etkin, -1, true); r.x = dene.x; r.y = dene.y; }
      }
    }
  }
  const oncekiVy = k.vy;
  let gidilen = tasi(h, d, r, 0, k.vy * ADIM, etkin, -1, true);
  if (oncekiVy < 0 && Math.abs(gidilen - k.vy * ADIM) > E) {
    // Tavan köşesi: başın ucu sürttüyse yana kaydırıp zıplamayı sürdür
    for (const kay of [TAVAN_KAYMA, -TAVAN_KAYMA]) {
      const dene = { ...r, y: r.y - gidilen };
      const gx = tasi(h, d, dene, kay, 0, etkin, -1, true);
      if (Math.abs(dene.x - r.x - gx) > E) continue;
      const gy = tasi(h, d, dene, 0, k.vy * ADIM, etkin, -1, true);
      if (Math.abs(gy - k.vy * ADIM) < E) { r.x = dene.x; r.y = dene.y; gidilen = gy; break; }
    }
  }
  if (Math.abs(gidilen - k.vy * ADIM) > E) {
    if (oncekiVy > 0) k.yerde = KOYOTE;
    k.vy = 0;
  } else if (k.yerde > 0) k.yerde--;
  k.x = r.x; k.y = r.y;
}

function kutuYurut(h: Hazir, d: Dunya, i: number, etkin: Set<string>) {
  const b = d.kutular[i];
  b.vy = Math.min(DUSME_SINIR, b.vy + YERCEKIMI * ADIM);
  const r = kutuKutu(b);
  const g = tasi(h, d, r, 0, b.vy * ADIM, etkin, i, true);
  if (Math.abs(g - b.vy * ADIM) > E) b.vy = 0;
  b.x = r.x; b.y = r.y;
}

/** Karakterin altındaki sıvıyla temas: ölüm nedeni ya da null */
export function siviTemas(h: Hazir, kim: Kim, k: Karakter): Neden | null {
  const alt = k.y + KAR_Y;
  const j = Math.floor(alt - SIVI_DERIN + 0.02);
  if (j < 0 || j >= h.y || Math.abs(alt - (j + SIVI_DERIN)) > 0.06) return null;
  for (let i = Math.floor(k.x); i <= Math.floor(k.x + KAR_G - E); i++) {
    const c = h.hucre[j]?.[i];
    if (!c || c === '#' || c === ' ') continue;
    const ortak = Math.min(k.x + KAR_G, i + 1) - Math.max(k.x, i);
    if (ortak < 0.2) continue;
    if (c === 'Z') return 'zehir';
    if (c === 'L' && kim === 'su') return 'lav';
    if (c === 'W' && kim === 'ates') return 'su';
  }
  return null;
}

/** Tek adım: girdiler (her karakter için bit) uygulanır. `yerel` verilirse ölüm/elmas yalnız o karakterler için denetlenir. */
export function adim(h: Hazir, d: Dunya, giris: Record<Kim, number>, yerel: Kim[] = ['ates', 'su']) {
  if (d.olum) return;
  let etkin = etkinler(h, d);
  platformlariYurut(h, d, etkin);
  terazileriYurut(h, d, etkin);
  for (let i = 0; i < d.kutular.length; i++) kutuYurut(h, d, i, etkin);
  karakterYurut(h, d, d.ates, giris.ates, etkin);
  karakterYurut(h, d, d.su, giris.su, etkin);
  // Kollar: üstünden geçen karakterin yönüne yatar
  h.bolum.kollar.forEach((kol, i) => {
    const alan = { x: kol.x + 0.2, y: kol.y, w: 0.6, h: 1 };
    for (const k of [d.ates, d.su]) if (kesisir(karKutu(k), alan) && Math.abs(k.vx) > 0.5) d.kollar[i] = k.vx > 0;
  });
  (h.bolum.anahtarlar || []).forEach((a, i) => {
    if (d.anahtar[i]) return;
    if ([d.ates, d.su].some((k) => !k.olu && kesisir(karKutu(k), { x: a.x + 0.2, y: a.y + 0.2, w: 0.6, h: 0.6 }))) d.anahtar[i] = true;
  });
  etkin = etkinler(h, d);
  for (const kim of ['ates', 'su'] as Kim[]) {
    const k = d[kim];
    k.kapida = kapidaMi(h, kim, k);
    if (!yerel.includes(kim)) continue;
    h.elmaslar.forEach((e, i) => {
      if (d.elmas[i] || e.renk !== kim) return;
      if (kesisir(karKutu(k), { x: e.x + 0.25, y: e.y + 0.25, w: 0.5, h: 0.5 })) d.elmas[i] = true;
    });
    const n = siviTemas(h, kim, k);
    if (n && !d.olum) { k.olu = true; d.olum = { kim, neden: n }; }
    for (const [i, p] of h.bolum.platformlar.entries()) {
      if (!p.diken || d.olum) continue;
      const q = d.platformlar[i];
      if (kesisir(karKutu(k), { x: q.x + 0.05, y: q.y + p.h - 0.02, w: p.w - 0.1, h: 0.25 })) { k.olu = true; d.olum = { kim, neden: 'diken' }; }
    }
    if (k.y > h.y + 1 && !d.olum) { k.olu = true; d.olum = { kim, neden: 'zehir' }; }
  }
  d.t++;
}

export function kapidaMi(h: Hazir, kim: Kim, k: Karakter): boolean {
  const p = h.kapilar[kim];
  const ox = k.x + KAR_G / 2;
  return ox > p.x + 0.1 && ox < p.x + 0.9 && k.y + KAR_Y > p.y + 0.5 && k.y < p.y + 1;
}

export const ikisiKapida = (d: Dunya) => d.ates.kapida && d.su.kapida && !d.olum;
