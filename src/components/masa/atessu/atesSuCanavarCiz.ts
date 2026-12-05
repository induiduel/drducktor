/**
 * Ateş ve Su — canavar çizimleri (hikâye: docs/atessu-hikaye.md §3, katalog: atesSuCanavar.ts).
 *
 * Her canavar Dr. Ducktor'un "korkmuş bir deneyi": ürkünç-sevimli, okunaklı siluet, kendine özgü palet.
 * Sözleşme atesSuCizOrtak.ts ile aynı: 100 birimlik kutu, orijin zemin ortası, yukarı negatif y, animasyon yalnız `o.t`'den.
 *
 * Boyut: bütün canavarlar ortak ölçekte (100 birim = 2,2 kare) çizilir; patronlar tam 100 birim yüksekliktedir.
 * Her çizici kendi "tasarım alanında" çalışır: yükseklik 100, genişlik 100·(en/boy); sarmalayıcı bunu hedef boya küçültür.
 *
 * `canavarCiz` ortak durumları uygular: vuruş (beyaz parlama + sarsıntı), dost (pastel renk, mutlu gözler, kalp),
 * saldırı (her çizici kendi hamlesini `o.saldiri` ile çizer).
 */
import { CANAVARLAR } from '../../../services/masa/motor/atesSuCanavar';
import type { CizOpt, Cizici } from './atesSuCizOrtak';
import { elips, golge, hale, kirp } from './atesSuCizOrtak';

type X = CanvasRenderingContext2D;

/* ------------------------------------------------------------ ortak durum ------------------------------------------------------------ */

/** Çizim süresince geçerli renk dönüşümü (dost → pastel, vuruş → beyaza) ve çizgi kalınlığı. */
let DOST = false;
let BEYAZ = 0;
let L = 2.5;
const OUT = '#1e1424';

function hex(h: string): [number, number, number] {
  let s = h.replace('#', '');
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  const n = parseInt(s.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const karis = (a: [number, number, number], b: [number, number, number], k: number) =>
  a.map((v, i) => Math.round(v + (b[i] - v) * k)) as [number, number, number];

/** Renk dönüştürücü: bütün renkler buradan geçer. `a` saydamlık. */
function c(h: string, a = 1): string {
  let r = hex(h);
  if (DOST) {
    const gri = (r[0] + r[1] + r[2]) / 3;
    r = karis(r, [gri, gri, gri], 0.35);
    r = karis(r, [255, 236, 246], 0.42);
  }
  if (BEYAZ > 0) r = karis(r, [255, 255, 255], BEYAZ);
  return a >= 1 ? `rgb(${r[0]},${r[1]},${r[2]})` : `rgba(${r[0]},${r[1]},${r[2]},${a})`;
}
const out = () => c(DOST ? '#6a4a68' : OUT);

function dk(x: X, y0: number, y1: number, ...renk: string[]) {
  const g = x.createLinearGradient(0, y0, 0, y1);
  renk.forEach((r, i) => g.addColorStop(i / Math.max(1, renk.length - 1), c(r)));
  return g;
}
function rd(x: X, cx: number, cy: number, r: number, ...renk: string[]) {
  const g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r);
  renk.forEach((k, i) => g.addColorStop(i / Math.max(1, renk.length - 1), c(k)));
  return g;
}
/** dolgu + kalın kontur */
function s(x: X, d: string, dolgu: string | CanvasGradient, kalin = L) {
  const p = new Path2D(d);
  x.fillStyle = dolgu; x.fill(p);
  x.strokeStyle = out(); x.lineWidth = kalin; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(p);
}
function e(x: X, cx: number, cy: number, rx: number, ry: number, dolgu: string | CanvasGradient, kontur = true, aci = 0) {
  x.beginPath(); x.ellipse(cx, cy, rx, ry, aci, 0, Math.PI * 2);
  x.fillStyle = dolgu; x.fill();
  if (kontur) { x.strokeStyle = out(); x.lineWidth = L; x.stroke(); }
}
function yol(x: X, d: string, dolgu?: string | CanvasGradient, cz?: string, kalin = 2) {
  const p = new Path2D(d);
  if (dolgu) { x.fillStyle = dolgu; x.fill(p); }
  if (cz) { x.strokeStyle = cz; x.lineWidth = kalin; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(p); }
}
function cizgi(x: X, d: string, renk: string, kalin = L) { yol(x, d, undefined, renk, kalin); }
/** parlama lekesi */
function parla(x: X, cx: number, cy: number, rx: number, ry: number, a = 0.55, aci = -0.5) {
  elips(x, cx, cy, rx, ry, `rgba(255,255,255,${a})`, undefined, 0, aci);
}

/** Göz: dost iken mutlu kapalı yay; değilse sklera + bebek + ışık; ara sıra kırpar. */
function goz(x: X, cx: number, cy: number, r: number, o: CizOpt, tohum = 0, renk = '#ffffff', bebek = '#1a1020', ofke = 0) {
  if (DOST) {
    cizgi(x, `M${cx - r} ${cy + r * 0.2} Q${cx} ${cy - r * 1.1} ${cx + r} ${cy + r * 0.2}`, out(), L * 1.1);
    return;
  }
  if (kirp(o.t, tohum)) { cizgi(x, `M${cx - r} ${cy} L${cx + r} ${cy}`, out(), L); return; }
  e(x, cx, cy, r, r * 1.08, c(renk));
  const b = o.saldiri ? r * 0.38 : r * 0.55;
  e(x, cx + r * 0.25, cy + r * 0.08, b, b * 1.1, c(bebek), false);
  elips(x, cx + r * 0.05, cy - r * 0.3, r * 0.22, r * 0.22, '#fff');
  if (ofke) cizgi(x, `M${cx - r * 1.1} ${cy - r * 1.1 - ofke} L${cx + r * 1.1} ${cy - r * 0.7 + ofke}`, out(), L * 1.2);
}
/** Parlayan (bebeği olmayan) göz — ateş/buz/gölge yaratıkları için */
function isikGoz(x: X, cx: number, cy: number, r: number, o: CizOpt, renk: string, tohum = 0) {
  if (DOST) { goz(x, cx, cy, r, o, tohum); return; }
  if (kirp(o.t, tohum)) { cizgi(x, `M${cx - r} ${cy} L${cx + r} ${cy}`, c(renk), L); return; }
  hale(x, cx, cy, r * 3, c(renk), 0.5);
  e(x, cx, cy, r, r * (o.saldiri ? 0.6 : 0.9), c(renk), false);
  elips(x, cx - r * 0.25, cy - r * 0.25, r * 0.35, r * 0.3, '#fff');
}
/** Ağız: saldırıda açık dişli, dostken gülümseme, normalde küçük kıvrık */
function agiz(x: X, cx: number, cy: number, w: number, o: CizOpt, dis = true) {
  if (DOST) { cizgi(x, `M${cx - w} ${cy} Q${cx} ${cy + w * 0.9} ${cx + w} ${cy}`, out(), L); return; }
  if (o.saldiri) {
    s(x, `M${cx - w} ${cy - w * 0.15} Q${cx} ${cy + w * 1.5} ${cx + w} ${cy - w * 0.15} Z`, c('#3a0d1c'));
    if (dis) {
      const d = w / 2.5;
      yol(x, `M${cx - w * 0.8} ${cy - w * 0.1} l${d * 0.5} ${d} l${d * 0.5} ${-d} l${d * 0.5} ${d} l${d * 0.5} ${-d} Z`, c('#fff'));
      yol(x, `M${cx + w * 0.8} ${cy - w * 0.1} l${-d * 0.5} ${d} l${-d * 0.5} ${-d} Z`, c('#fff'));
    }
    return;
  }
  cizgi(x, `M${cx - w} ${cy} Q${cx - w / 2} ${cy + w * 0.35} ${cx} ${cy} Q${cx + w / 2} ${cy + w * 0.35} ${cx + w} ${cy}`, out(), L * 0.9);
}

const sn = Math.sin;
const PI = Math.PI;

/* ------------------------------------------------------------ çiziciler ------------------------------------------------------------ */
/* Tasarım alanı: y ∈ [-100, 0], x ∈ [-W/2, W/2]; W = 100·en/boy. Yüz sağa (+x) bakar. */

/** Kıvılcım Böceği — W150. Kor kabuklu uğur böceği, kanat aralığından kıvılcım. */
const kivilcimBocegi: Cizici = (x, o) => {
  const t = o.t, f = t * 14;
  golge(x, 60);
  // bacaklar
  for (let i = 0; i < 3; i++) {
    const bx = -30 + i * 28, a = sn(f + i * 2.1) * 10;
    cizgi(x, `M${bx} -30 L${bx + a - 6} -12 L${bx + a + 2} -2`, out(), L * 2);
  }
  // kanatlar (açılıp kapanır)
  const ac = o.saldiri ? 0.9 : 0.25 + Math.abs(sn(t * 9)) * 0.25;
  x.save(); x.globalAlpha *= 0.6;
  e(x, -20, -70, 36, 14, c('#ffd27a', 0.7), false, -ac);
  e(x, 10, -74, 30, 12, c('#fff1b0', 0.6), false, -ac - 0.3);
  x.restore();
  // kabuk
  s(x, 'M-58 -26 C-62 -70 -20 -92 18 -84 C48 -78 58 -52 52 -26 Z', rd(x, -5, -55, 70, '#ffb347', '#e8461d', '#7a1408'));
  cizgi(x, 'M-8 -86 C-14 -60 -10 -40 -4 -26', out(), L);
  for (const [px, py, r] of [[-35, -55, 9], [-18, -36, 6], [14, -60, 8], [30, -38, 6]]) e(x, px, py, r, r, c('#4a0d0a'), false);
  parla(x, -28, -70, 16, 6);
  // kafa
  e(x, 60, -36, 26, 24, rd(x, 60, -36, 26, '#5a2a2e', '#2a1016'));
  cizgi(x, `M60 -58 Q66 -84 ${80 + sn(t * 5) * 4} -90`, out(), L);
  cizgi(x, `M70 -56 Q86 -76 ${98 + sn(t * 5 + 1) * 4} -76`, out(), L);
  hale(x, 80 + sn(t * 5) * 4, -90, 12, c('#ffcf4a'), 0.9);
  hale(x, 98 + sn(t * 5 + 1) * 4, -76, 10, c('#ffcf4a'), 0.9);
  isikGoz(x, 66, -40, 8, o, '#ffe066', 1);
  agiz(x, 66, -24, 8, o);
  // kıvılcımlar
  if (!DOST) for (let i = 0; i < 5; i++) {
    const p = (t * 1.3 + i / 5) % 1;
    const kx = -10 + sn(i * 7.3) * 30 - p * 20, ky = -84 - p * 60;
    hale(x, kx, ky, 9 * (1 - p), c('#ffb02e'), 1 - p);
    elips(x, kx, ky, 2.6 * (1 - p), 2.6 * (1 - p), c('#fff6c0'));
  }
};

/** Toz Faresi — W120. Kum renkli, toz bulutu kuyruklu; durmadan zıplar. */
const tozFaresi: Cizici = (x, o) => {
  const t = o.t, z = Math.abs(sn(t * 5)), h = z * 10;
  golge(x, 44 - h);
  x.save(); x.translate(0, -h);
  const sq = 1 + (1 - z) * 0.08;
  x.scale(sq, 2 - sq);
  // kuyruk
  cizgi(x, `M-38 -28 C-62 -30 -58 ${-60 + sn(t * 6) * 8} -48 -72`, out(), L * 3);
  cizgi(x, `M-38 -28 C-62 -30 -58 ${-60 + sn(t * 6) * 8} -48 -72`, c('#c79b6b'), L * 1.4);
  // toz bulutu
  if (!DOST) for (let i = 0; i < 4; i++) {
    const p = (t * 0.9 + i / 4) % 1;
    elips(x, -50 - p * 22, -20 - p * 16 + sn(i) * 6, 6 + p * 8, 5 + p * 6, c('#d9bb8f', 0.5 * (1 - p)));
  }
  // ayaklar
  e(x, -18, -6, 12, 6, c('#a4774c'));
  e(x, 22, -6, 12, 6, c('#a4774c'));
  // gövde
  s(x, 'M-44 -24 C-48 -70 -8 -84 20 -78 C48 -70 58 -46 52 -24 C46 -8 -36 -6 -44 -24 Z', rd(x, 0, -45, 60, '#f2d6a6', '#d1a46d', '#8d5f37'));
  for (const [px, py] of [[-28, -48], [-10, -66], [-30, -32]]) e(x, px, py, 4, 3, c('#b3855a', 0.8), false);
  e(x, 10, -36, 22, 16, c('#fbe9cc'), false);
  // kulaklar
  e(x, -2, -84, 16, 18, rd(x, -2, -84, 18, '#f0c9a0', '#b68155'), true, -0.3);
  e(x, -2, -82, 9, 11, c('#f4a4a8'), false, -0.3);
  e(x, 24, -82, 14, 16, rd(x, 24, -82, 16, '#f0c9a0', '#b68155'), true, 0.3);
  e(x, 24, -80, 8, 10, c('#f4a4a8'), false, 0.3);
  // burun / bıyık
  e(x, 56, -44, 6, 5, c('#5a2c34'));
  for (const dy of [-4, 2]) cizgi(x, `M50 ${-42 + dy} L66 ${-46 + dy * 2}`, out(), 1.2);
  goz(x, 30, -56, 8, o, 2, '#fff', '#2a1a10');
  agiz(x, 42, -34, 7, o);
  parla(x, -18, -64, 12, 5);
  x.restore();
};

/** Cam Yarasa — W160. Saydam kristal kanatlı, mor parıltılı. */
const camYarasa: Cizici = (x, o) => {
  const t = o.t, k = sn(t * 10) * (o.saldiri ? 0.7 : 0.5), y0 = -55 + sn(t * 3) * 4;
  x.save(); x.translate(0, y0);
  for (const yon of [-1, 1]) {
    x.save(); x.scale(yon, 1); x.rotate(-k);
    const d = 'M10 -4 L40 -36 L78 -26 L70 -6 L58 4 L46 -4 L36 10 L24 0 Z';
    x.save(); x.globalAlpha *= 0.55; yol(x, d, dk(x, -36, 10, '#e9f7ff', '#9bd8ff', '#b59cff')); x.restore();
    yol(x, d, undefined, out(), L);
    cizgi(x, 'M14 -4 L40 -34 M40 -34 L46 -4 M40 -34 L70 -6', c('#ffffff', 0.85), 1.2);
    elips(x, 48, -22, 6, 3, 'rgba(255,255,255,0.6)', undefined, 0, -0.5);
    x.restore();
  }
  // gövde
  s(x, 'M-18 -6 C-20 -32 20 -32 18 -6 C18 14 -18 14 -18 -6 Z', rd(x, 0, -6, 24, '#8a7bd8', '#4b3a92', '#241a52'));
  // kulaklar
  s(x, 'M-14 -22 L-18 -44 L-4 -28 Z', c('#5b4aa8'));
  s(x, 'M14 -22 L18 -44 L4 -28 Z', c('#5b4aa8'));
  goz(x, -7, -12, 6, o, 3, '#fff7a8', '#401a60');
  goz(x, 8, -12, 6, o, 3, '#fff7a8', '#401a60');
  agiz(x, 0, 2, 6, o);
  if (!o.saldiri && !DOST) { yol(x, 'M-5 1 l2 5 l2 -5 Z', '#fff'); yol(x, 'M3 1 l2 5 l2 -5 Z', '#fff'); }
  parla(x, -8, -22, 5, 2.5);
  x.restore();
  // parıltılar
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.7 + i / 3) % 1;
    const a = sn(p * PI);
    hale(x, -60 + i * 55, -80 + sn(i * 3) * 10, 10 * a, c('#d5c8ff'), a);
  }
};

/** Donuk Kuğu (patron) — W89. Buz kuğu, buz taç, kristal kanatlar, nefesinden kar. */
const donukKugu: Cizici = (x, o) => {
  const t = o.t, nf = sn(t * 2) * 1.5, kn = sn(t * 2.4) * (o.saldiri ? 0.35 : 0.1);
  golge(x, 44);
  hale(x, 0, -50, 70, c('#bdeaff'), 0.35);
  // ayaklar
  cizgi(x, 'M-6 -16 L-8 -2 M8 -16 L10 -2', c('#7fb7d8'), L * 2);
  e(x, -10, -2, 8, 3, c('#7fb7d8'));
  e(x, 12, -2, 8, 3, c('#7fb7d8'));
  // arka kanat
  x.save(); x.translate(-10, -44); x.rotate(-kn - 0.15);
  s(x, 'M0 0 C-30 -10 -46 -40 -40 -64 L-30 -48 L-26 -66 L-16 -46 L-8 -60 L0 -40 C6 -20 6 -8 0 0 Z', dk(x, -66, 0, '#ffffff', '#b8e6ff', '#5fa9d6'));
  x.restore();
  // gövde
  s(x, `M-38 -30 C-44 ${-56 + nf} -10 -64 20 -56 C38 -50 42 -30 32 -18 C18 -6 -28 -6 -38 -30 Z`, rd(x, 0, -36, 50, '#ffffff', '#cfefff', '#6fb0da'));
  // boyun + kafa
  s(x, `M14 -52 C2 -70 0 -84 10 -90 C20 -96 34 -92 34 -84 C34 -78 24 -76 20 -72 C18 -66 24 -60 28 -54 Z`, dk(x, -96, -50, '#ffffff', '#d6f2ff', '#8cc6e6'));
  // gaga
  const ga = o.saldiri ? 7 : 0;
  s(x, `M32 -86 L46 ${-82 - ga * 0.3} L34 -80 Z`, c('#3d6b9a'));
  if (o.saldiri) s(x, `M33 -80 L45 ${-74 + ga * 0.2} L33 -77 Z`, c('#2b4c72'));
  isikGoz(x, 24, -86, 3.8, o, '#4fd0ff', 4);
  // taç
  s(x, 'M8 -92 L6 -108 L13 -98 L17 -114 L21 -99 L28 -108 L26 -92 Z', dk(x, -114, -92, '#ffffff', '#9fe3ff', '#4aa6e0'));
  hale(x, 17, -110, 6 + sn(t * 4) * 2, c('#ffffff'), 0.9);
  // ön kanat (sivri buz tüyler)
  x.save(); x.translate(-4, -40); x.rotate(kn * 0.6);
  s(x, 'M0 0 C-14 -14 -38 -18 -50 -10 L-40 -6 L-52 2 L-38 4 L-46 12 L-26 10 C-14 10 -4 6 0 0 Z', dk(x, -18, 12, '#ffffff', '#c4ecff', '#7cbde6'));
  cizgi(x, 'M-6 -2 L-36 -6 M-8 2 L-34 6', c('#ffffff', 0.9), 1.2);
  x.restore();
  parla(x, -16, -48, 12, 5);
  // kar nefesi / buz parçacıkları
  for (let i = 0; i < 6; i++) {
    const p = (t * 0.6 + i / 6) % 1;
    const kx = -40 + ((i * 37) % 80), ky = -10 - p * 90;
    x.save(); x.globalAlpha *= sn(p * PI) * 0.9; x.translate(kx, ky); x.rotate(t + i);
    cizgi(x, 'M-3 0 L3 0 M0 -3 L0 3', c('#ffffff'), 1.2);
    x.restore();
  }
  if (o.saldiri && !DOST) for (let i = 0; i < 4; i++) hale(x, 50 + i * 8, -82 + sn(t * 9 + i) * 3, 8, c('#dff6ff'), 0.8);
};

/** Kül Akrebi — W180. Kül grisi zırh, kor iğneli kuyruk. */
const kulAkrebi: Cizici = (x, o) => {
  const t = o.t, f = t * 12;
  golge(x, 80);
  // bacaklar
  for (let i = 0; i < 4; i++) {
    const bx = -36 + i * 18, a = sn(f + i * 1.6) * 6;
    cizgi(x, `M${bx} -30 L${bx - 10 + a} -38 L${bx - 18 + a} -2`, out(), L * 1.6);
    cizgi(x, `M${bx} -30 L${bx - 10 + a} -38 L${bx - 18 + a} -2`, c('#6b5a56'), L * 0.6);
  }
  // kuyruk (segmentler) — saldırıda öne çakar
  const ks = o.saldiri ? 1 : 0.35 + sn(t * 2) * 0.08;
  const segs: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = PI * 0.95 - i * (0.33 + ks * 0.12);
    const r = 34 + i * 2;
    const prev = segs[i - 1] ?? [-50, -36];
    segs.push([prev[0] + Math.cos(a) * r * 0.42, prev[1] - Math.abs(sn(a)) * r * 0.5 - 4]);
  }
  segs.forEach(([sx, sy], i) => e(x, sx, sy, 11 - i, 10 - i, rd(x, sx, sy, 11, '#8e7c77', '#4a3c3a')));
  const [ux, uy] = segs[5];
  s(x, `M${ux - 4} ${uy - 4} Q${ux + 14} ${uy - 14} ${ux + 22} ${uy + 4} Q${ux + 8} ${uy + 2} ${ux + 2} ${uy + 6} Z`, rd(x, ux + 8, uy, 14, '#fff0a0', '#ff7a1a', '#b12a0a'));
  hale(x, ux + 18, uy + 2, 18 + sn(t * 8) * 4, c('#ff8a2a'), 0.8);
  // gövde
  s(x, 'M-58 -30 C-60 -52 -20 -56 20 -52 C44 -50 56 -40 54 -26 C40 -16 -50 -14 -58 -30 Z', rd(x, -5, -38, 60, '#a8968f', '#6a5853', '#2e2320'));
  for (let i = 0; i < 4; i++) cizgi(x, `M${-40 + i * 18} -52 Q${-36 + i * 18} -36 ${-40 + i * 18} -22`, c('#3a2c29'), 1.4);
  // köz çatlakları
  cizgi(x, 'M-30 -40 l6 -4 l4 6 l8 -3', c('#ff8a2a'), 1.5);
  // kıskaçlar
  const kc = o.saldiri ? 12 : sn(t * 4) * 3;
  for (const [cy, d] of [[-40, 0], [-22, 1]]) {
    cizgi(x, `M44 ${cy} L66 ${cy - 6 + d * 8}`, out(), L * 2.6);
    s(x, `M64 ${cy - 6 + d * 8} C70 ${cy - 22 + d * 8} 90 ${cy - 22 + d * 8} 88 ${cy - 8 + d * 8 - kc * 0.2} L72 ${cy - 6 + d * 8} L86 ${cy + 2 + d * 8 + kc * 0.3} C80 ${cy + 10 + d * 8} 66 ${cy + 6 + d * 8} 64 ${cy - 6 + d * 8} Z`, rd(x, 76, cy + d * 8, 20, '#b8a49c', '#5a4844'));
  }
  isikGoz(x, 40, -44, 4.5, o, '#ffb04a', 5);
  isikGoz(x, 50, -42, 4, o, '#ffb04a', 5);
  parla(x, -20, -48, 16, 4);
};

/** Kurmalı Asker — W60. Teneke oyuncak asker, sırtında dönen kurma anahtarı, süngülü tüfek. */
const kurmaliAsker: Cizici = (x, o) => {
  const t = o.t, f = t * 6, a = sn(f) * 5;
  golge(x, 26);
  // kurma anahtarı (arkada, döner)
  x.save(); x.translate(-24, -54); x.scale(Math.cos(t * 5), 1);
  cizgi(x, 'M0 0 L-8 0', out(), L * 2);
  s(x, 'M-8 -2 C-14 -16 -26 -12 -22 0 C-26 12 -14 16 -8 2 Z', dk(x, -16, 16, '#ffe08a', '#c8921e'));
  x.restore();
  // bacaklar
  s(x, `M-10 -30 L${-12 + a} -4 L${-2 + a} -4 L-2 -30 Z`, c('#2a2f6a'));
  s(x, `M2 -30 L${2 - a} -4 L${12 - a} -4 L10 -30 Z`, c('#2a2f6a'));
  e(x, -6 + a, -3, 8, 4, c('#1a1a1a'));
  e(x, 7 - a, -3, 8, 4, c('#1a1a1a'));
  // gövde
  s(x, 'M-16 -30 L-16 -58 C-16 -64 16 -64 16 -58 L16 -30 Z', dk(x, -64, -30, '#ff6b5a', '#c8261e', '#7c1010'));
  cizgi(x, 'M-16 -48 L16 -48', c('#f5d36a'), 2.5);
  for (const yy of [-55, -42, -35]) e(x, 0, yy, 2, 2, c('#f5d36a'), false);
  cizgi(x, 'M-14 -60 L14 -32 ', c('#ffffff', 0.85), 2.5);
  // kol + tüfek
  const kol = o.saldiri ? -1.1 : -0.15 + sn(t * 2) * 0.05;
  x.save(); x.translate(10, -54); x.rotate(kol);
  s(x, 'M-3 0 L3 0 L4 20 L-4 20 Z', c('#c8261e'));
  s(x, 'M-2 18 L26 18 L26 22 L-2 22 Z', c('#6b4325'));
  cizgi(x, 'M24 20 L36 20', c('#d8dde6'), 2);
  yol(x, 'M36 18 L44 20 L36 22 Z', c('#eef2f8'), out(), 1);
  x.restore();
  // kafa
  e(x, 0, -72, 13, 12, rd(x, 0, -72, 14, '#ffe4c8', '#e8b48e'));
  e(x, -10, -70, 3, 2, c('#ff9a9a', 0.6), false);
  goz(x, 5, -73, 3.5, o, 6, '#fff', '#111', o.saldiri ? 2 : 0);
  agiz(x, 5, -65, 3.5, o, false);
  // uzun şapka (busby)
  s(x, 'M-13 -78 C-15 -100 -8 -104 0 -104 C10 -104 15 -98 13 -78 Z', dk(x, -104, -78, '#3a3a48', '#121218'));
  cizgi(x, 'M-13 -80 L13 -80', c('#f5d36a'), 2.5);
  cizgi(x, 'M8 -74 Q14 -70 10 -64', c('#f5d36a'), 1.4);
  parla(x, -6, -96, 3, 6, 0.3, 0);
};

/** Mürekkep Balçığı — W150. Koyu lacivert damla, ezilip uzar, mürekkep damlatır. */
const murekkepBalcigi: Cizici = (x, o) => {
  const t = o.t, q = sn(t * 4) * (o.saldiri ? 0.18 : 0.08);
  golge(x, 62);
  x.save(); x.scale(1 + q, 1 - q);
  const ust = -86 + sn(t * 2) * 3;
  s(x, `M-64 0 C-70 -30 -40 ${ust} 0 ${ust} C40 ${ust} 70 -30 64 0 C40 6 20 -2 0 4 C-20 -2 -40 6 -64 0 Z`, rd(x, -10, -45, 80, '#4b4fb0', '#1e2266', '#0a0b2a'));
  // tepe damlası
  s(x, `M-10 ${ust + 4} C-6 ${ust - 14} 2 ${ust - 18} 6 ${ust - 22} C8 ${ust - 12} 12 ${ust - 2} 6 ${ust + 4} Z`, c('#2a2f84'));
  parla(x, -30, -60, 16, 7, 0.5);
  parla(x, -46, -40, 4, 4, 0.5);
  // gözler (yamuk)
  goz(x, -4, -46, 11, o, 7, '#fff', '#0a0b2a');
  goz(x, 26, -42, 8, o, 7.2, '#fff', '#0a0b2a');
  agiz(x, 12, -22, 12, o);
  x.restore();
  // damlalar
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.5 + i / 3) % 1;
    const dx = -48 + i * 44;
    e(x, dx, -6 + p * 4, 5 + p * 8, 2 + p * 1.5, c('#1e2266', 0.8 * (1 - p)), false);
  }
};

/** Şimşek Martısı — W200. Fırtına grisi martı, kanat uçlarında şimşek. */
const simsekMartisi: Cizici = (x, o) => {
  const t = o.t, k = sn(t * 8) * 0.55, y0 = -50 + sn(t * 4) * 5;
  x.save(); x.translate(0, y0); x.rotate(o.saldiri ? 0.35 : 0);
  const kanat = (on: boolean) => {
    x.save(); x.translate(-6, -6); x.rotate(on ? k : -k * 0.8); x.scale(1, on ? 1 : -1);
    if (!on) x.globalAlpha *= 0.85;
    s(x, 'M0 0 C-20 -30 -60 -40 -92 -30 L-80 -22 L-88 -14 L-70 -10 L-76 -2 C-50 4 -20 4 0 0 Z', dk(x, -40, 4, '#ffffff', '#b9c4d6', '#4f5d78'));
    cizgi(x, 'M-92 -30 L-80 -22 L-88 -14 L-70 -10 L-76 -2', c('#2a3344'), L * 1.6);
    if (!DOST) {
      const b = (t * 7) % 1 < 0.5;
      cizgi(x, b ? 'M-92 -30 l-8 -10 l8 2 l-6 -12' : 'M-88 -14 l-12 -4 l6 6 l-12 0', c('#fff36a'), 2.4);
      hale(x, -94, -28, 16, c('#fff36a'), 0.7);
    }
    x.restore();
  };
  kanat(false);
  // kuyruk
  s(x, 'M-40 0 L-66 -6 L-60 6 L-68 14 L-38 10 Z', c('#5a6680'));
  // gövde
  s(x, 'M-44 2 C-40 -20 20 -24 40 -12 C52 -4 46 14 20 14 C-10 16 -36 14 -44 2 Z', rd(x, 0, -4, 50, '#ffffff', '#dde3ee', '#8592ab'));
  // kafa
  e(x, 44, -16, 16, 14, rd(x, 44, -16, 16, '#ffffff', '#c9d1e0'));
  // gaga
  const ag = o.saldiri ? 6 : 0;
  s(x, `M56 -18 L82 ${-14 - ag * 0.3} L58 -12 Z`, c('#ffb23a'));
  s(x, `M58 -12 L78 ${-8 + ag} L57 -8 Z`, c('#e07a12'));
  e(x, 74, -12 + ag * 0.5, 3, 2, c('#ff3a2a'), false);
  goz(x, 46, -20, 5, o, 8, '#fff36a', '#1a1a2a', 2);
  kanat(true);
  x.restore();
};

/** Ayna İkizi — W78. Gümüş, aynalı siluet (Kor/Damla benzeri damla gövde), kayan parıltı bantları. */
const aynaIkizi: Cizici = (x, o) => {
  const t = o.t, b = sn(t * 3) * 2;
  golge(x, 32);
  const gov = `M0 ${-98 + b} C14 -80 34 -62 34 -36 C34 -12 18 0 0 0 C-18 0 -34 -12 -34 -36 C-34 -62 -14 -80 0 ${-98 + b} Z`;
  // çift yansıma (titreşen kenar)
  x.save(); x.globalAlpha *= 0.35; x.translate(sn(t * 7) * 3, 0); yol(x, gov, c('#b7c8ff')); x.restore();
  s(x, gov, dk(x, -98, 0, '#ffffff', '#c6ccd8', '#8b93a8', '#e6eaf2', '#6c7590'));
  // kayan parıltı bantları
  x.save(); x.clip(new Path2D(gov));
  for (let i = 0; i < 2; i++) {
    const p = ((t * 0.6 + i * 0.5) % 1) * 160 - 60;
    x.save(); x.translate(p - 40, -50); x.rotate(-0.5);
    const g = x.createLinearGradient(-10, 0, 10, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(-10, -100, 20, 200);
    x.restore();
  }
  // kırık ayna çatlağı
  cizgi(x, 'M-20 -60 L-6 -48 L-12 -34 L4 -22', c('#ffffff', 0.9), 1.2);
  x.restore();
  yol(x, gov, undefined, c('#4a5370'), L);
  // ters gözler (aynalı: sola bakar)
  if (DOST) { goz(x, -10, -44, 6, o); goz(x, 10, -44, 6, o); } else {
    for (const gx of [-10, 10]) {
      if (kirp(o.t, 9)) { cizgi(x, `M${gx - 6} -44 L${gx + 6} -44`, out(), L); continue; }
      e(x, gx, -44, 6, 7, c('#2a3048'));
      elips(x, gx - 2, -46, 2.4, 2.4, c('#bfe8ff'));
    }
  }
  if (DOST) agiz(x, 0, -28, 7, o);
  else if (o.saldiri) s(x, 'M-9 -30 L9 -30 L0 -20 Z', c('#2a3048'));
  else cizgi(x, 'M-8 -26 Q0 -32 8 -26', c('#2a3048'), L);
  // parıltı yıldızı
  const yp = Math.abs(sn(t * 2.5));
  x.save(); x.translate(22, -70); x.scale(yp, yp);
  yol(x, 'M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2 Z', '#fff');
  x.restore();
};

/** Magma Ördeği (patron) — W100. Dev lav ördek, çatlak parlayan deri, tepesinde duman. */
const magmaOrdegi: Cizici = (x, o) => {
  const t = o.t, f = t * 4, nb = sn(t * 2) * 2, at = o.saldiri ? 6 : 0;
  golge(x, 48);
  hale(x, 0, -45, 80, c('#ff5a1a'), 0.35 + sn(t * 3) * 0.08);
  // ayaklar (paytak)
  for (const [bx, ph] of [[-16, 0], [14, PI]]) {
    const k = Math.max(0, sn(f + ph)) * 5;
    s(x, `M${bx - 4} -18 L${bx - 4} ${-6 - k} L${bx - 14} ${-k} L${bx + 14} ${-k} L${bx + 4} ${-6 - k} L${bx + 4} -18 Z`, c('#ff8a1a'));
  }
  x.save(); x.translate(at, nb);
  // gövde
  const gov = 'M-46 -38 C-50 -66 -20 -74 4 -70 C30 -66 46 -52 44 -30 C42 -10 20 -6 -6 -6 C-34 -6 -44 -18 -46 -38 Z';
  s(x, gov, rd(x, -4, -40, 60, '#5a2a22', '#2c1210', '#140606'));
  // parlayan çatlaklar
  x.save(); x.clip(new Path2D(gov));
  const pa = 0.75 + sn(t * 5) * 0.25;
  x.globalAlpha *= pa;
  for (const d of ['M-40 -40 L-26 -46 L-18 -36 L-4 -42 L8 -30 L24 -36', 'M-30 -20 L-16 -24 L-8 -14 L10 -18 L20 -12', 'M-20 -62 L-14 -52 L-2 -58 L12 -50 L30 -54', 'M26 -60 L32 -46 L40 -44']) {
    cizgi(x, d, c('#ff6a1a'), 5); cizgi(x, d, c('#ffe27a'), 1.8);
  }
  x.restore();
  // kanat
  s(x, 'M-34 -52 C-20 -60 6 -56 10 -42 C4 -28 -18 -26 -36 -30 L-44 -36 Z', rd(x, -14, -44, 30, '#6a2c22', '#2a0e0a'));
  cizgi(x, 'M-30 -44 L-6 -46 M-30 -36 L-4 -38', c('#ff8a2a'), 2);
  // kafa
  s(x, 'M6 -66 C0 -90 18 -100 30 -96 C44 -92 48 -78 42 -64 C36 -56 14 -56 6 -66 Z', rd(x, 26, -78, 26, '#64302a', '#2a100c'));
  cizgi(x, 'M14 -88 L22 -80 L18 -72 L28 -66', c('#ffb23a'), 2.2);
  // gaga (saldırıda açık, içi lav)
  const ga = o.saldiri ? 8 : 1;
  s(x, `M40 -80 C50 -82 60 -80 62 ${-74 - ga * 0.4} L42 -72 Z`, dk(x, -84, -70, '#ffcf3a', '#ff7a12'));
  s(x, `M42 -72 L60 ${-70 + ga} C52 ${-64 + ga} 46 -64 40 -66 Z`, dk(x, -72, -60, '#ff9a2a', '#c8400a'));
  if (o.saldiri && !DOST) hale(x, 54, -70, 14, c('#ffe27a'), 0.9);
  isikGoz(x, 30, -82, 5.5, o, '#ffd23a', 10);
  if (!DOST) cizgi(x, 'M22 -92 L38 -86', out(), L * 1.4);
  // tepe ateşi
  for (let i = 0; i < 3; i++) {
    const h = 14 + sn(t * 9 + i * 2) * 5;
    const bx = 16 + i * 7;
    yol(x, `M${bx - 5} -94 Q${bx - 4} ${-94 - h * 0.6} ${bx + sn(t * 6 + i) * 3} ${-94 - h} Q${bx + 4} ${-94 - h * 0.6} ${bx + 5} -94 Z`, dk(x, -94 - h, -94, '#fff1a0', '#ff8a1a', '#ff3a0a'));
  }
  x.restore();
  // lav damlaları / duman
  if (!DOST) for (let i = 0; i < 4; i++) {
    const p = (t * 0.5 + i / 4) % 1;
    elips(x, 24 + sn(i * 2) * 10 + p * 10, -100 - p * 20, 4 + p * 6, 4 + p * 6, c('#3a2a2a', 0.4 * (1 - p)));
  }
};

/** Pas Timsahı — W250. Pas pullu, perçinli uzun çene. */
const pasTimsahi: Cizici = (x, o) => {
  const t = o.t, f = t * 7, ac = o.saldiri ? 0.4 : 0.05 + Math.abs(sn(t * 1.5)) * 0.04;
  golge(x, 110);
  // bacaklar
  for (const [bx, ph] of [[-60, 0], [-34, PI], [30, PI], [56, 0]]) {
    const a = sn(f + ph) * 6;
    s(x, `M${bx - 6} -30 L${bx - 8 + a} -4 L${bx + 8 + a} -4 L${bx + 6} -30 Z`, c('#7a4a2a'));
    cizgi(x, `M${bx - 8 + a} -2 l-3 3 M${bx + a} -2 l0 3 M${bx + 8 + a} -2 l3 3`, out(), 1.6);
  }
  // kuyruk
  const kq = sn(t * 3) * 8;
  s(x, `M-70 -30 C-90 -34 -110 ${-40 + kq} -124 ${-30 + kq} C-104 ${-20 + kq * 0.5} -88 -16 -70 -16 Z`, dk(x, -40, -16, '#b86a3a', '#6a3a1e'));
  // gövde
  s(x, 'M-74 -18 C-80 -50 -40 -62 0 -60 C40 -60 64 -54 70 -36 C66 -20 40 -14 0 -14 C-40 -14 -66 -12 -74 -18 Z', dk(x, -62, -14, '#d68a4a', '#9c5a2e', '#5a3018'));
  e(x, 0, -22, 60, 8, c('#e8c08a', 0.7), false);
  // pullar (sırt dikenleri) + perçinler
  for (let i = 0; i < 8; i++) {
    const px = -66 + i * 17;
    s(x, `M${px} -56 L${px + 6} -68 L${px + 12} -57 Z`, c('#a85a2a'), 1.6);
    e(x, px + 6, -44, 2, 2, c('#e8c08a'), false);
  }
  cizgi(x, 'M-40 -40 l10 4 m30 -8 l12 6 m22 -4 l8 6', c('#3e7a6a', 0.8), 2);
  // kafa + çene
  x.save(); x.translate(64, -36);
  x.save(); x.rotate(-ac);
  s(x, 'M0 -14 C10 -26 30 -22 60 -14 L60 -2 L0 2 Z', dk(x, -26, 2, '#d68a4a', '#9c5a2e'));
  for (let i = 0; i < 5; i++) yol(x, `M${12 + i * 10} 0 l4 6 l4 -6 Z`, c('#f4efe0'));
  goz(x, 16, -20, 6, o, 11, '#ffe27a', '#2a1a0a', 2);
  e(x, 56, -10, 2, 1.5, out(), false);
  x.restore();
  x.save(); x.rotate(ac);
  s(x, 'M0 0 L58 0 C58 10 30 14 0 12 Z', dk(x, 0, 14, '#c47a3e', '#7a4422'));
  for (let i = 0; i < 4; i++) yol(x, `M${16 + i * 11} 0 l4 -6 l4 6 Z`, c('#f4efe0'));
  x.restore();
  x.restore();
  parla(x, -30, -54, 28, 4, 0.35, 0);
};

/** Robot Ördek — W89. Perçinli metal ördek, anten ışığı, paletli ayak. */
const robotOrdek: Cizici = (x, o) => {
  const t = o.t, f = t * 8, z = Math.abs(sn(f)) * 2;
  golge(x, 38);
  // ayaklar
  for (const [bx, ph] of [[-12, 0], [12, PI]]) {
    const a = sn(f + ph) * 5;
    cizgi(x, `M${bx} -24 L${bx + a} -8`, c('#5a6270'), L * 2.4);
    s(x, `M${bx + a - 8} -8 L${bx + a + 14} -8 L${bx + a + 10} 0 L${bx + a - 10} 0 Z`, c('#ff9a2a'));
  }
  x.save(); x.translate(0, -z);
  // gövde (yumurta kazan)
  s(x, 'M-36 -40 C-38 -64 -12 -70 6 -68 C28 -66 38 -54 36 -36 C34 -18 18 -20 0 -20 C-22 -20 -34 -22 -36 -40 Z', rd(x, -4, -44, 50, '#e6ecf4', '#9aa6b8', '#4c5668'));
  cizgi(x, 'M-34 -44 L34 -44', c('#4c5668'), 1.4);
  for (let i = 0; i < 6; i++) e(x, -28 + i * 11, -40, 1.8, 1.8, c('#d8e0ea'), true);
  // kontrol paneli
  s(x, 'M-14 -34 L10 -34 L10 -24 L-14 -24 Z', c('#2a3240'), 1.6);
  for (let i = 0; i < 3; i++) e(x, -9 + i * 7, -29, 2, 2, c(['#ff4a4a', '#ffd23a', '#4ad07a'][(i + Math.floor(t * 3)) % 3]), false);
  // kanat (pervane kapağı)
  s(x, 'M-30 -56 C-14 -58 0 -52 -2 -42 C-14 -38 -26 -40 -34 -46 Z', dk(x, -58, -40, '#c4ccd8', '#6c7688'));
  // kafa
  s(x, 'M4 -66 C0 -90 18 -96 28 -92 C40 -88 40 -72 34 -64 C28 -58 10 -58 4 -66 Z', rd(x, 22, -78, 22, '#f0f4fa', '#8a96aa'));
  e(x, 10, -86, 1.6, 1.6, c('#d8e0ea'));
  e(x, 30, -66, 1.6, 1.6, c('#d8e0ea'));
  // gaga (menteşeli)
  const ga = o.saldiri ? 7 : 1;
  s(x, `M36 -80 L56 ${-78 - ga * 0.2} L56 -74 L36 -72 Z`, dk(x, -82, -72, '#ffc23a', '#e07a12'));
  s(x, `M36 -72 L54 ${-72 + ga} L52 ${-68 + ga} L36 -68 Z`, c('#c8600a'));
  // vizör göz
  if (DOST) goz(x, 24, -80, 5, o);
  else {
    s(x, 'M14 -84 L34 -84 L34 -76 L14 -76 Z', c('#1a2030'), 1.6);
    const gx = 18 + ((sn(t * 2) + 1) / 2) * 12;
    hale(x, gx, -80, 8, c(o.saldiri ? '#ff3a3a' : '#4af0ff'), 0.9);
    elips(x, gx, -80, 3, 2.4, c(o.saldiri ? '#ff6a6a' : '#aaffff'));
  }
  // anten
  cizgi(x, 'M20 -94 L18 -108', out(), L);
  const yan = (t * 2) % 1 < 0.5;
  hale(x, 18, -110, 10, c('#ff4a4a'), yan ? 0.9 : 0.25);
  e(x, 18, -110, 3.5, 3.5, c(yan ? '#ff6a5a' : '#8a2a2a'));
  parla(x, -16, -58, 10, 4);
  x.restore();
};

/** Etobur Lale — W58. Saksıda dişli lale; salınır, saldırıda uzanıp ısırır. */
const etoburLale: Cizici = (x, o) => {
  const t = o.t, sw = sn(t * 1.8) * 6, uz = o.saldiri ? 18 : 0;
  golge(x, 26);
  // saksı
  s(x, 'M-22 -26 L22 -26 L17 0 L-17 0 Z', dk(x, -26, 0, '#e0784a', '#a8462a'));
  s(x, 'M-25 -32 L25 -32 L25 -24 L-25 -24 Z', c('#c85a34'));
  cizgi(x, 'M-12 -14 l6 -4 l4 6', c('#7a2a1a'), 1.2);
  // sap
  const hx = sw + uz, hy = -78 - uz * 0.4;
  cizgi(x, `M0 -30 C${-8} -50 ${hx + 8} -58 ${hx} ${hy + 12}`, out(), L * 3);
  cizgi(x, `M0 -30 C${-8} -50 ${hx + 8} -58 ${hx} ${hy + 12}`, c('#4aa84a'), L * 1.4);
  // yapraklar
  s(x, `M0 -36 C-20 ${-44 + sw * 0.3} -28 -58 -24 -64 C-12 -56 -4 -46 0 -36 Z`, dk(x, -64, -36, '#7ad46a', '#2e8a3a'));
  s(x, `M2 -42 C18 ${-50 - sw * 0.3} 26 -62 22 -70 C10 -62 4 -52 2 -42 Z`, dk(x, -70, -42, '#7ad46a', '#2e8a3a'));
  // çiçek kafa (lale kaseleri = çene)
  x.save(); x.translate(hx, hy); x.rotate(sw * 0.02 + (o.saldiri ? 0.25 : 0));
  const ac = o.saldiri ? 12 : 2 + Math.abs(sn(t * 2)) * 2;
  s(x, 'M-18 -4 C-22 -22 -14 -30 -8 -30 L-4 -20 L0 -32 L4 -20 L8 -30 C14 -30 22 -22 18 -4 Z', dk(x, -32, -4, '#ff8ab4', '#e0306a', '#8a1040'));
  x.save(); x.translate(0, ac * 0.5);
  s(x, `M-18 ${-4 + ac * 0.3} C-16 12 16 12 18 ${-4 + ac * 0.3} Z`, dk(x, -6, 12, '#e0306a', '#7a0c38'));
  x.restore();
  if (ac > 4 && !DOST) {
    yol(x, `M-16 -4 L16 -4 L16 ${-4 + ac * 0.8} L-16 ${-4 + ac * 0.8} Z`, c('#3a0a1c'));
    for (let i = 0; i < 4; i++) yol(x, `M${-14 + i * 8} -4 l3 5 l3 -5 Z`, '#fff');
    for (let i = 0; i < 4; i++) yol(x, `M${-14 + i * 8} ${-4 + ac * 0.8} l3 -5 l3 5 Z`, '#fff');
  }
  if (DOST) { goz(x, -6, -16, 3.5, o); goz(x, 6, -16, 3.5, o); } else {
    goz(x, -6, -16, 4, o, 12, '#fff8b0', '#2a0a14', 1.5);
    goz(x, 6, -16, 4, o, 12, '#fff8b0', '#2a0a14', 1.5);
  }
  parla(x, -10, -24, 3, 5, 0.5, 0.2);
  x.restore();
};

/** Kitap Kurdu — W275. Halkalı yeşil kurt, yuvarlak gözlük, sırtında sayfa parçası. */
const kitapKurdu: Cizici = (x, o) => {
  const t = o.t, n = 7;
  golge(x, 120);
  const pts: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const ph = t * 6 - i * 0.9;
    const r = 22 + (i === n - 1 ? 6 : 0) - Math.abs(i - 4) * 0.6;
    pts.push([-110 + i * 34 + (o.saldiri && i === n - 1 ? 10 : 0), -r - Math.max(0, sn(ph)) * 14, r]);
  }
  pts.forEach(([px, py, r], i) => {
    if (i === n - 1) return;
    e(x, px, py, r, r, rd(x, px, py, r, '#c8f07a', '#7ab83a', '#3a6a1e'));
    cizgi(x, `M${px - r * 0.6} ${py - r * 0.75} Q${px} ${py - r * 0.95} ${px + r * 0.6} ${py - r * 0.75}`, c('#3a6a1e'), 1.4);
    parla(x, px - r * 0.35, py - r * 0.45, r * 0.3, r * 0.15);
  });
  // sırtta sayfa parçası
  const [sx, sy] = pts[3];
  x.save(); x.translate(sx, sy - 26); x.rotate(sn(t * 3) * 0.1);
  s(x, 'M-14 -8 L12 -10 L14 6 L-12 8 Z', c('#fbf3dc'), 1.6);
  for (let i = 0; i < 3; i++) cizgi(x, `M-9 ${-4 + i * 4} L9 ${-5 + i * 4}`, c('#8a7a5a'), 0.8);
  x.restore();
  // kafa
  const [hx, hy, hr] = pts[n - 1];
  e(x, hx, hy, hr, hr * 0.95, rd(x, hx, hy, hr, '#d8f88a', '#8acc44', '#3e7a22'));
  e(x, hx - 14, hy + 8, 5, 3, c('#ff9aa0', 0.6), false);
  // gözlük
  if (DOST) { goz(x, hx + 2, hy - 6, 6, o); goz(x, hx + 18, hy - 6, 6, o); } else {
    goz(x, hx + 2, hy - 6, 7, o, 13, '#fff', '#1a2a0a');
    goz(x, hx + 18, hy - 6, 7, o, 13, '#fff', '#1a2a0a');
  }
  e(x, hx + 2, hy - 6, 10, 10, c('#bfe4ff', 0.18), false);
  e(x, hx + 18, hy - 6, 10, 10, c('#bfe4ff', 0.18), false);
  x.beginPath(); x.arc(hx + 2, hy - 6, 10, 0, PI * 2); x.moveTo(hx + 28, hy - 6); x.arc(hx + 18, hy - 6, 10, 0, PI * 2);
  x.strokeStyle = c('#6a3a1a'); x.lineWidth = L * 1.1; x.stroke();
  cizgi(x, `M${hx + 8} ${hy - 7} L${hx + 12} ${hy - 7}`, c('#6a3a1a'), L);
  agiz(x, hx + 14, hy + 10, 8, o);
  // antenler
  cizgi(x, `M${hx - 4} ${hy - hr + 2} Q${hx - 6} ${hy - hr - 14} ${hx - 14 + sn(t * 4) * 3} ${hy - hr - 18}`, out(), L);
  e(x, hx - 14 + sn(t * 4) * 3, hy - hr - 18, 3, 3, c('#ffd23a'));
};

/** Kristal Köstebek — W133. Kadife mor köstebek, sırtında renkli kristaller, kazıcı pençeler. */
const kristalKostebek: Cizici = (x, o) => {
  const t = o.t, z = Math.max(0, sn(t * 3.2)) * 8;
  golge(x, 56 - z);
  x.save(); x.translate(0, -z);
  // kristaller (arkada)
  const kr: [number, number, number, number, string][] = [[-38, -62, 0.5, 26, '#ff4a6a'], [-18, -76, 0.15, 34, '#4ad0ff'], [4, -74, -0.2, 28, '#ffd23a'], [-50, -46, 0.9, 18, '#6aff8a'], [20, -64, -0.5, 20, '#c46aff']];
  for (const [kx, ky, a, h, renk] of kr) {
    x.save(); x.translate(kx, ky + 12); x.rotate(-a);
    hale(x, 0, -h * 0.6, h * 0.8, c(renk), 0.35 + sn(t * 3 + kx) * 0.15);
    s(x, `M-7 0 L-7 ${-h * 0.7} L0 ${-h} L7 ${-h * 0.7} L7 0 Z`, dk(x, -h, 0, '#ffffff', renk, renk));
    cizgi(x, `M0 ${-h} L0 0`, c('#ffffff', 0.6), 1);
    x.restore();
  }
  // gövde
  s(x, 'M-58 -24 C-62 -58 -30 -70 0 -68 C30 -66 50 -50 54 -30 C52 -14 30 -8 0 -8 C-34 -8 -56 -10 -58 -24 Z', rd(x, -6, -40, 60, '#8a6aa8', '#5a3e7a', '#2a1a3e'));
  for (let i = 0; i < 6; i++) cizgi(x, `M${-48 + i * 14} -20 l3 -5`, c('#b89ad8', 0.6), 1);
  // pençeler
  const p = o.saldiri ? 10 : sn(t * 6) * 3;
  for (const [py, d] of [[-16, 0], [-28, 1]]) {
    s(x, `M${36 + d * 4} ${py} C${46 + p} ${py - 8} ${60 + p} ${py - 4} ${62 + p} ${py + 2} L${58 + p} ${py + 2} L${60 + p} ${py + 6} L${54 + p} ${py + 5} L${54 + p} ${py + 9} C${46} ${py + 8} ${38 + d * 4} ${py + 6} ${36 + d * 4} ${py} Z`, dk(x, py - 8, py + 9, '#ffd4dc', '#e8949e'));
  }
  // burun (yıldız burun)
  e(x, 58, -40, 9, 7, rd(x, 58, -40, 9, '#ffc4d4', '#e06a8a'));
  for (let i = 0; i < 6; i++) {
    const a = i * PI / 3 + sn(t * 5) * 0.1;
    e(x, 62 + Math.cos(a) * 8, -40 + sn(a) * 7, 3, 3, c('#ff9ab4'), false);
  }
  // küçük gözler (köstebek: kısık) — saldırıda açılır
  if (DOST || o.saldiri) goz(x, 38, -50, 4, o, 14, '#fff', '#2a1a3e');
  else cizgi(x, 'M33 -50 Q38 -47 43 -50', out(), L);
  agiz(x, 46, -28, 6, o);
  parla(x, -24, -58, 14, 5, 0.35);
  x.restore();
};

/** Kondüktör Golem (patron) — W82. Kömür-demir dev; baca şapka tüter, saldırıda kolunu kaldırır. */
const kondukturGolem: Cizici = (x, o) => {
  const t = o.t, f = t * 3, ag = sn(f) * 2.5;
  golge(x, 44);
  hale(x, 0, -40, 60, c('#ff7a2a'), 0.18);
  // bacaklar
  for (const [bx, ph] of [[-16, 0], [16, PI]]) {
    const k = Math.max(0, sn(f + ph)) * 4;
    s(x, `M${bx - 10} -30 L${bx + 10} -30 L${bx + 11} ${-k - 2} L${bx - 11} ${-k - 2} Z`, dk(x, -30, 0, '#4a4e58', '#22242a'));
    s(x, `M${bx - 14} ${-k - 8} L${bx + 14} ${-k - 8} L${bx + 14} ${-k} L${bx - 14} ${-k} Z`, c('#2a2c32'));
  }
  x.save(); x.translate(0, ag * 0.4);
  // arka kol
  s(x, 'M-34 -62 L-46 -58 L-48 -30 L-36 -28 Z', dk(x, -62, -28, '#3a3c44', '#1a1a20'));
  e(x, -42, -26, 9, 8, rd(x, -42, -26, 9, '#3a3c44', '#121216'));
  // gövde (ocak kazanı)
  s(x, 'M-34 -28 L-38 -64 C-38 -74 38 -74 38 -64 L34 -28 C30 -22 -30 -22 -34 -28 Z', rd(x, -8, -50, 50, '#5a5e6a', '#2c2e36', '#111216'));
  for (const yy of [-64, -36]) { cizgi(x, `M-36 ${yy} L36 ${yy}`, c('#7a7e8a'), 2); for (let i = 0; i < 7; i++) e(x, -30 + i * 10, yy, 1.6, 1.6, c('#9aa0ac'), false); }
  // ocak kapağı (içi kor)
  const kor = 0.7 + sn(t * 6) * 0.3;
  s(x, 'M-14 -58 L14 -58 L14 -40 C14 -38 -14 -38 -14 -40 Z', c('#1a1a1e'), 2);
  x.save(); x.globalAlpha *= kor;
  yol(x, 'M-11 -55 L11 -55 L11 -42 L-11 -42 Z', dk(x, -55, -42, '#fff0a0', '#ff7a1a', '#c8300a'));
  x.restore();
  for (let i = 0; i < 4; i++) cizgi(x, `M${-9 + i * 6} -55 L${-9 + i * 6} -42`, c('#1a1a1e'), 1.4);
  hale(x, 0, -48, 22, c('#ff8a2a'), 0.5 * kor);
  // kömür topakları
  for (const [kx, ky, r] of [[-24, -30, 5], [22, -32, 4], [-28, -50, 3]]) e(x, kx, ky, r, r * 0.8, c('#1a1a20'), false);
  // kafa
  s(x, 'M-20 -72 L-22 -90 C-22 -96 22 -96 22 -90 L20 -72 Z', rd(x, 0, -84, 24, '#4a4e58', '#1e2026'));
  isikGoz(x, -8, -82, 4, o, '#ffb43a', 15);
  isikGoz(x, 10, -82, 4, o, '#ffb43a', 15);
  if (!DOST) cizgi(x, 'M-14 -88 L-2 -86 M4 -86 L16 -88', out(), L * 1.4);
  // bıyık / ızgara ağız
  if (o.saldiri && !DOST) s(x, 'M-10 -77 L10 -77 L8 -71 L-8 -71 Z', c('#ff6a1a'), 1.6);
  else if (DOST) agiz(x, 0, -76, 6, o);
  else cizgi(x, 'M-10 -75 Q-5 -72 0 -75 Q5 -72 10 -75', c('#9aa0ac'), 2.4);
  // kondüktör şapkası = baca
  s(x, 'M-24 -94 L24 -94 L28 -90 L-28 -90 Z', c('#1a2a4a'));
  s(x, 'M-14 -94 L-12 -116 L12 -116 L14 -94 Z', dk(x, -116, -94, '#2a3a5a', '#121a2e'));
  cizgi(x, 'M-13 -100 L13 -100', c('#f5d36a'), 2.4);
  s(x, 'M-16 -120 L16 -120 L14 -114 L-14 -114 Z', c('#3a3c44'));
  // duman puf'ları
  for (let i = 0; i < 4; i++) {
    const p = (t * 0.6 + i / 4) % 1;
    const dx = sn(p * 5 + i) * 6 - p * 14, dy = -124 - p * 40;
    const r = 6 + p * 12;
    elips(x, dx, dy, r, r * 0.85, c(DOST ? '#ffffff' : '#6a6c74', 0.75 * (1 - p)), c('#3a3c44', 0.4 * (1 - p)), 1);
  }
  // ön kol (saldırıda kalkar)
  x.save(); x.translate(36, -62); x.rotate(o.saldiri ? -2.3 : 0.08 + sn(f) * 0.06);
  s(x, 'M-6 0 L6 0 L8 30 L-6 32 Z', dk(x, 0, 32, '#4a4e58', '#22242a'));
  s(x, 'M-11 28 L11 28 L13 44 L-11 46 Z', rd(x, 0, 36, 14, '#5a5e6a', '#1a1a20'));
  for (let i = 0; i < 3; i++) cizgi(x, `M${-8 + i * 7} 40 L${-8 + i * 7} 46`, out(), 1.4);
  x.restore();
  x.restore();
};

/** Simya Gölgesi — W73. Kazandan sızan mor buhar; dalgalanan saydam kuyruk, parlak gözler. */
const simyaGolgesi: Cizici = (x, o) => {
  const t = o.t, y0 = sn(t * 2) * 4;
  x.save(); x.translate(0, y0);
  hale(x, 0, -60, 50, c('#9a4aff'), 0.35);
  // dalgalanan kuyruk + gövde (katmanlı saydam)
  for (let k = 0; k < 3; k++) {
    const pts: string[] = [];
    const w = 30 - k * 6;
    let d = `M${-w} -64 C${-w - 4} -92 ${w + 4} -92 ${w} -64`;
    for (let i = 1; i <= 6; i++) {
      const yy = -64 + i * 10, gen = w * (1 - i / 7);
      const dx = sn(t * 4 - i * 0.8 + k) * (4 + i * 1.6);
      pts.push(`${gen + dx} ${yy}`);
    }
    d += ' L' + pts.join(' L');
    for (let i = 6; i >= 1; i--) {
      const yy = -64 + i * 10, gen = w * (1 - i / 7);
      const dx = sn(t * 4 - i * 0.8 + k) * (4 + i * 1.6);
      d += ` L${-gen + dx} ${yy}`;
    }
    d += ' Z';
    x.save(); x.globalAlpha *= [0.45, 0.6, 0.75][k];
    yol(x, d, dk(x, -92, -4, ['#5a2a9a', '#3a1a6a', '#1a0a3a'][k], '#2a0a4a'));
    x.restore();
    if (k === 0) { x.save(); x.globalAlpha *= 0.6; yol(x, d, undefined, out(), L); x.restore(); }
  }
  // kafa parlaması (kazan buharı tozları)
  for (let i = 0; i < 5; i++) {
    const p = (t * 0.5 + i / 5) % 1;
    elips(x, sn(i * 4 + t) * 22, -90 - p * 20, 2 * (1 - p), 2 * (1 - p), c('#e0b0ff', 1 - p));
  }
  // gözler + ağız
  isikGoz(x, -9, -74, 5, o, '#7affd4', 16);
  isikGoz(x, 9, -74, 5, o, '#7affd4', 16);
  if (DOST) agiz(x, 0, -62, 6, o);
  else if (o.saldiri) { s(x, 'M-8 -64 C-6 -52 6 -52 8 -64 Z', c('#0a0414')); hale(x, 0, -60, 10, c('#7affd4'), 0.5); } else elips(x, 0, -62, 3, 2.5, c('#0a0414'));
  // kollar (buhar dalları)
  for (const yon of [-1, 1]) {
    const u = o.saldiri ? 14 : 0;
    cizgi(x, `M${yon * 22} -58 Q${yon * (34 + u)} ${-50 + sn(t * 3 + yon) * 6} ${yon * (30 + u)} -36`, c('#4a1a8a', 0.7), 6);
  }
  x.restore();
};

/* ------------------------------------------------------------ kayıt + sarmalayıcı ------------------------------------------------------------ */

const HAM: Record<string, Cizici> = {
  kivilcimBocegi, tozFaresi, camYarasa, donukKugu, kulAkrebi, kurmaliAsker, murekkepBalcigi, simsekMartisi,
  aynaIkizi, magmaOrdegi, pasTimsahi, robotOrdek, etoburLale, kitapKurdu, kristalKostebek, kondukturGolem, simyaGolgesi,
};

/** 100 birim = 2,2 kare; patronlar tam 100 birim. */
const BIRIM_KARE = 100 / 2.2;
function hedefBoy(id: string) {
  const t = CANAVARLAR[id];
  if (!t) return 60;
  return t.patron ? 100 : Math.min(100, t.boy[1] * BIRIM_KARE);
}

/** Kalp (dost canavar üstünde süzülür) */
function kalp(x: X, cx: number, cy: number, r: number) {
  yol(x, `M${cx} ${cy + r} C${cx - r * 1.6} ${cy - r * 0.2} ${cx - r * 0.8} ${cy - r * 1.4} ${cx} ${cy - r * 0.5} C${cx + r * 0.8} ${cy - r * 1.4} ${cx + r * 1.6} ${cy - r * 0.2} ${cx} ${cy + r} Z`, '#ff7aa8', '#8a2a4a', 1.4);
  elips(x, cx - r * 0.45, cy - r * 0.45, r * 0.25, r * 0.18, 'rgba(255,255,255,0.7)');
}

function sar(id: string, ham: Cizici): Cizici {
  return (x, o) => {
    const h = hedefBoy(id);
    const k = h / 100;
    const onceki: [boolean, number, number] = [DOST, BEYAZ, L];
    DOST = !!o.dost;
    BEYAZ = 0;
    L = Math.min(6, 2.6 / k);
    x.save(); x.scale(k, k); ham(x, o); x.restore();
    [DOST, BEYAZ, L] = onceki;
  };
}

export const CANAVAR_CIZ: Record<string, Cizici> = Object.fromEntries(Object.entries(HAM).map(([id, c0]) => [id, sar(id, c0)]));

/**
 * Canavarı ortak durumlarıyla çizer (yerel 100 birimlik kutuda; çağıran ölçekler/taşır, `yon` için x'i aynalar).
 * vurus: beyaz parlama + sarsıntı; dost: pastel renkler, mutlu gözler, süzülen kalp; saldiri: çizicinin hamle pozu.
 */
export function canavarCiz(x: X, id: string, o: CizOpt) {
  const ham = HAM[id];
  if (!ham) { elips(x, 0, -30, 25, 30, '#8a6aa8', OUT, 2.5); return; }
  const h = hedefBoy(id);
  const k = h / 100;
  const v = Math.max(0, Math.min(1, o.vurus ?? 0));
  const onceki: [boolean, number, number] = [DOST, BEYAZ, L];
  DOST = !!o.dost;
  BEYAZ = v * 0.85;
  L = Math.min(6, 2.6 / k);
  x.save();
  if (v > 0) x.translate(sn(o.t * 95) * v * 4, sn(o.t * 71) * v * 1.5);
  if (DOST) x.globalAlpha *= 0.92;
  x.save(); x.scale(k, k); ham(x, o); x.restore();
  if (DOST) {
    const p = (o.t * 0.6) % 1;
    x.save(); x.globalAlpha *= Math.sin(p * PI);
    const ks = Math.max(0.4, k); // kalp canavarla birlikte ölçeklenir (küçüklerde dev kalmasın)
    kalp(x, (8 + Math.sin(o.t * 3) * 4) * ks, -h - (8 + p * 14) * ks, 6 * ks);
    x.restore();
  }
  x.restore();
  [DOST, BEYAZ, L] = onceki;
}
