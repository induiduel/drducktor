/**
 * Ateş ve Su — karakter/canavar/eşya çizimlerinin ortak sözleşmesi.
 *
 * Her çizici aynı imzayı kullanır: `(x, o)`; çağıran tuvali önceden ölçekler ve taşır:
 *   - Yerel birim: 100 birimlik kutu. Orijin AYAK/ZEMİN ORTASI (0,0); yukarı NEGATİF y. Gövde yaklaşık y ∈ [-100, 0], x ∈ [-50, 50].
 *   - Eşyalar (malzeme, iksir, sandık…) için orijin yine tabanın ortası; simge ~80 birim yükseklikte.
 * `o.t` saniye cinsinden zaman: nefes, göz kırpma, salınım gibi döngüsel animasyonlar yalnız buna bağlıdır (durum tutulmaz).
 * Renkler: `o.renk('--a-kor')` jetonu çözer; karaktere özgü renkler dosyanın PALET sabitinde durabilir.
 */

export interface CizOpt {
  /** zaman (sn) */
  t: number;
  /** jeton → renk (ör. '--a-kor' → '#ff6a2b') */
  renk: (jeton: string) => string;
  /** 1: sağa bakar, -1: sola (çizici x'i aynalar) */
  yon?: 1 | -1;
  /** karakter ifadesi; tanımadığı değeri çizici varsayılana çevirir */
  ifade?: string;
  /** canavar: arınmış/dost (yumuşak renk, mutlu gözler) */
  dost?: boolean;
  /** canavar: saldırı evresi (ağız açık, uzanma) */
  saldiri?: boolean;
  /** canavar: vurulma sarsıntısı 0…1 (1 = az önce vuruldu) */
  vurus?: number;
  /** sandık: açılma 0…1 */
  acik?: number;
}

/** Düz renk ya da gradyan/desen */
export type Boya = string | CanvasGradient | CanvasPattern;

export type Cizici = (x: CanvasRenderingContext2D, o: CizOpt) => void;

/** SVG yol dizesini doldur/çiz */
const yolBellek = new Map<string, Path2D>();
/** Path2D önbelleği: aynı SVG dizesi her karede yeniden ayrıştırılmaz */
export function yolAl(d: string): Path2D {
  let p = yolBellek.get(d);
  if (!p) { if (yolBellek.size > 4000) yolBellek.clear(); p = new Path2D(d); yolBellek.set(d, p); }
  return p;
}

export function yol(x: CanvasRenderingContext2D, d: string, dolgu?: Boya, cizgi?: Boya, kalin = 2) {
  const p = yolAl(d);
  if (dolgu) { x.fillStyle = dolgu; x.fill(p); }
  if (cizgi) { x.strokeStyle = cizgi; x.lineWidth = kalin; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(p); }
}

export function elips(x: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, dolgu?: Boya, cizgi?: Boya, kalin = 2, aci = 0) {
  x.beginPath(); x.ellipse(cx, cy, rx, ry, aci, 0, Math.PI * 2);
  if (dolgu) { x.fillStyle = dolgu; x.fill(); }
  if (cizgi) { x.strokeStyle = cizgi; x.lineWidth = kalin; x.stroke(); }
}

/** Yumuşak zemin gölgesi */
export function golge(x: CanvasRenderingContext2D, rx: number, ry = rx * 0.18) {
  x.save(); x.globalAlpha *= 0.22; elips(x, 0, 0, rx, ry, '#000'); x.restore();
}

/** Göz kırpma: ~4 sn'de bir 0,12 sn kapalı. `tohum` farklı karakterler eşzamanlı kırpmasın diye. */
export const kirp = (t: number, tohum = 0) => ((t + tohum * 1.37) % 4.1) < 0.12;

/** Doğrusal renk gradyanı kısayolu (dikey) */
export function dikey(x: CanvasRenderingContext2D, y0: number, y1: number, ...duraklar: string[]) {
  const g = x.createLinearGradient(0, y0, 0, y1);
  duraklar.forEach((c, i) => g.addColorStop(i / Math.max(1, duraklar.length - 1), c));
  return g;
}

/** Işıma (glow): kaynağın etrafına yumuşak hale */
export function hale(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, renk: string, guc = 0.5) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, renk); g.addColorStop(1, 'transparent');
  x.save(); x.globalAlpha *= guc; x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); x.restore();
}

/** Çağıran için: tuvalde (cx, cy) ayak noktasına `boy` piksel yüksekliğinde çizer */
export function yerlestir(x: CanvasRenderingContext2D, c: Cizici, cx: number, cy: number, boy: number, o: CizOpt) {
  x.save(); x.translate(cx, cy); const s = boy / 100; x.scale(s * (o.yon ?? 1), s); c(x, o); x.restore();
}

/** Önbellekli yerleştirme: çizici, nesne başına küçük bir hazır görsele `hz` kare/sn hızında yeniden çizilir; aradaki
 * karelerde yalnız drawImage. Çizici uzayında (100 birim = boy) x∈[-SX,SX], y∈[-SU,SA] kutusu yakalanır. */
type OnbellekGorsel = { c: HTMLCanvasElement | OffscreenCanvas; anahtar: string; kare: number };
const onbellek = new Map<string | number, OnbellekGorsel>();
const SX = 120, SU = 200, SA = 50;
export function yerlestirOnbellekli(x: CanvasRenderingContext2D, kimlik: string | number, anahtar: string, c: Cizici, cx: number, cy: number, boy: number, o: CizOpt, hz = 15) {
  const m = x.getTransform();
  // Görsel boyutu 32 piksellik basamaklara oturtulur: kamera yakınlaşırken her karede her canavar için yeni tuval ayrılıp
  // (bellek çöpü + GPU doku yüklemesi) takılma yapıyordu. Basamak içinde aynı tuval kullanılır, drawImage hedefe ölçekler.
  const gen = Math.ceil(SX * 2 * Math.hypot(m.a, m.b) * boy / 100 / 32) * 32, olc = gen / (SX * 2), yuk = Math.ceil((SU + SA) * olc);
  if (gen < 2 || yuk < 2 || gen * yuk > 512 * 512) { yerlestir(x, c, cx, cy, boy, o); return; }
  const kare = Math.floor(o.t * hz), tamAnahtar = anahtar + '|' + gen + 'x' + yuk + '|' + (o.yon ?? 1);
  let g = onbellek.get(kimlik);
  if (!g || g.c.width !== gen || g.c.height !== yuk) {
    const yeni = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(gen, yuk) : Object.assign(document.createElement('canvas'), { width: gen, height: yuk });
    g = { c: yeni, anahtar: '', kare: -1 };
    if (onbellek.size > 300) onbellek.clear();
    onbellek.set(kimlik, g);
  }
  if (g.kare !== kare || g.anahtar !== tamAnahtar) {
    const y = g.c.getContext('2d') as CanvasRenderingContext2D | null;
    if (!y) { yerlestir(x, c, cx, cy, boy, o); return; }
    y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, gen, yuk);
    y.setTransform(olc * (o.yon ?? 1), 0, 0, olc, SX * olc, SU * olc);
    c(y, { ...o, t: kare / hz });
    g.kare = kare; g.anahtar = tamAnahtar;
  }
  const s = boy / 100; // hedef: çizici birimi → dünya birimi
  x.drawImage(g.c, cx - SX * s, cy - SU * s, SX * 2 * s, (SU + SA) * s);
}
