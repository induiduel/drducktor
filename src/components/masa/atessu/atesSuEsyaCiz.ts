/**
 * Ateş ve Su — eşya çizimleri: simya malzemeleri, iksir şişeleri, hazine sandıkları ve hikâye eşyaları.
 *
 * Sözleşme atesSuCizOrtak.ts: 100 birimlik kutu, orijin tabanın ortası, yukarı negatif y; simgeler ~80 birim.
 * Animasyon yalnız `o.t`'ye bağlıdır (durum yok).
 */

import type { Iksir } from '../../../services/masa/motor/atesSuSimya';
import { type CizOpt, type Cizici, yol, elips, golge, dikey, hale, yolAl } from './atesSuCizOrtak';

type X = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const MUREKKEP = '#3a2a1e';

/* ------------------------------------------------------------ renk yardımcıları ------------------------------------------------------------ */

function hexAyir(c: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split('').map((s) => s + s).join('') : m[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
/** k > 0: beyaza, k < 0: siyaha karıştır (yalnız #hex; başka biçim olduğu gibi döner) */
function ton(c: string, k: number): string {
  const p = hexAyir(c);
  if (!p) return c;
  const h = k > 0 ? 255 : 0, a = Math.abs(k);
  const [r, g, b] = p.map((v) => Math.round(v + (h - v) * a));
  return `rgb(${r},${g},${b})`;
}
function saydam(c: string, a: number): string {
  const p = hexAyir(c);
  return p ? `rgba(${p[0]},${p[1]},${p[2]},${a})` : c;
}
const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a})`;

/** Sözde rastgele, tohumlu (çizimde sabit desen için) */
const sr = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

function parilti(x: X, cx: number, cy: number, r: number, renk = '#fff', a = 1) {
  x.save(); x.globalAlpha *= a; x.fillStyle = renk;
  x.beginPath();
  x.moveTo(cx, cy - r); x.quadraticCurveTo(cx, cy, cx + r, cy); x.quadraticCurveTo(cx, cy, cx, cy + r);
  x.quadraticCurveTo(cx, cy, cx - r, cy); x.quadraticCurveTo(cx, cy, cx, cy - r); x.fill();
  x.restore();
}
/** Zamanla yanıp sönen parıltı */
const pirilti = (x: X, t: number, cx: number, cy: number, r: number, faz: number, renk = '#fff') => {
  const s = Math.max(0, Math.sin(t * 3 + faz));
  if (s > 0.05) parilti(x, cx, cy, r * s, renk, s);
};

function damlaYolu(x: X, cx: number, ust: number, alt: number, gen: number) {
  const r = gen / 2, cy = alt - r;
  x.beginPath();
  x.moveTo(cx, ust);
  x.bezierCurveTo(cx + r * 0.3, ust + (cy - ust) * 0.45, cx + r, cy - r * 0.6, cx + r, cy);
  x.arc(cx, cy, r, 0, Math.PI);
  x.bezierCurveTo(cx - r, cy - r * 0.6, cx - r * 0.3, ust + (cy - ust) * 0.45, cx, ust);
  x.closePath();
}

function disli(x: X, cx: number, cy: number, r: number, dis: number, aci: number, dolgu: string, cizgi: string) {
  x.save(); x.translate(cx, cy); x.rotate(aci);
  x.beginPath();
  for (let i = 0; i < dis * 2; i++) {
    const a0 = (i / (dis * 2)) * TAU, a1 = ((i + 1) / (dis * 2)) * TAU, rr = i % 2 ? r * 0.78 : r;
    x.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr); x.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr);
  }
  x.closePath(); x.fillStyle = dolgu; x.fill(); x.strokeStyle = cizgi; x.lineWidth = 2; x.lineJoin = 'round'; x.stroke();
  elips(x, 0, 0, r * 0.32, r * 0.32, cizgi);
  x.restore();
}


/* ------------------------------------------------------------ malzemeler ------------------------------------------------------------ */

const korTozu: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 34);
  hale(x, 0, -20, 46, '#ff7a2b', 0.45 + 0.15 * Math.sin(t * 3));
  // kor yığını
  yol(x, 'M-36 0 C-34 -16 -20 -34 -4 -36 C14 -38 32 -18 36 0 Z', dikey(x, -38, 0, '#ffd36b', '#ff7a2b', '#b8361a'), '#7a2410', 2.5);
  for (let i = 0; i < 14; i++) {
    const px = (sr(i) - 0.5) * 56, py = -4 - sr(i + 9) * 26 * (1 - Math.abs(px) / 40);
    const n = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7);
    elips(x, px, py, 2.6, 2.2, `rgba(255,${200 + 55 * n | 0},${120 * n | 0},${0.5 + 0.5 * n})`);
  }
  // yükselen kıvılcımlar
  for (let i = 0; i < 5; i++) {
    const p = (t * 0.6 + i / 5) % 1;
    const px = (sr(i + 3) - 0.5) * 40 + Math.sin(p * 8 + i) * 4;
    x.save(); x.globalAlpha = 1 - p; elips(x, px, -30 - p * 46, 2.4 * (1 - p) + 0.6, 2.4 * (1 - p) + 0.6, '#ffe39a'); x.restore();
  }
  yol(x, 'M-22 -22 C-14 -30 -4 -32 4 -31', undefined, 'rgba(255,255,255,0.6)', 3);
};

const ciy: Cizici = (x, o) => {
  const t = o.t, sal = Math.sin(t * 1.6) * 0.05;
  golge(x, 38);
  x.save(); x.translate(0, -8); x.rotate(sal);
  // yaprak
  yol(x, 'M-44 0 C-30 -30 20 -34 44 -6 C20 14 -24 16 -44 0 Z', dikey(x, -30, 14, '#8fe07a', '#3c9c4a'), '#25602e', 2.5);
  yol(x, 'M-40 0 C-10 -6 20 -8 42 -6', undefined, '#25602e', 2);
  for (let i = 0; i < 4; i++) yol(x, `M${-28 + i * 16} ${-2 - i * 0.6} l8 -10`, undefined, 'rgba(37,96,46,0.6)', 1.5);
  // damla
  const nef = 1 + Math.sin(t * 2.4) * 0.03;
  x.save(); x.translate(4, -10); x.scale(1 / nef, nef);
  damlaYolu(x, 0, -58, 0, 34);
  const g = x.createRadialGradient(-6, -18, 2, 0, -16, 26);
  g.addColorStop(0, '#e9fbff'); g.addColorStop(0.5, '#8fd6ff'); g.addColorStop(1, '#2f84d6');
  x.fillStyle = g; x.fill(); x.strokeStyle = '#1d5a9c'; x.lineWidth = 2.5; x.stroke();
  elips(x, -7, -20, 4, 7, 'rgba(255,255,255,0.85)', undefined, 0, -0.4);
  elips(x, 7, -8, 2, 2, 'rgba(255,255,255,0.6)');
  x.restore();
  x.restore();
  pirilti(x, t, 26, -62, 6, 0);
};

const catlakToprak: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 40);
  const zip = Math.max(0, Math.sin(t * 2.2)) ** 8 * 2;
  x.save(); x.translate(0, -zip);
  yol(x, 'M-40 -4 L-34 -34 L-12 -50 L14 -48 L36 -32 L40 -6 L22 2 L-24 2 Z', dikey(x, -50, 2, '#c99460', '#8a5a33', '#5e3a1e'), '#3d2412', 2.5);
  yol(x, 'M-34 -34 L-12 -50 L14 -48 L36 -32 L10 -28 L-14 -30 Z', 'rgba(255,230,190,0.35)');
  yol(x, 'M-4 -46 L-8 -32 L2 -24 L-6 -10 L0 0', undefined, '#3d2412', 2.5);
  yol(x, 'M2 -24 L18 -20 L26 -30', undefined, '#3d2412', 2);
  yol(x, 'M-8 -32 L-24 -26 L-30 -14', undefined, '#3d2412', 2);
  yol(x, 'M18 -20 L22 -6', undefined, '#3d2412', 1.5);
  for (let i = 0; i < 5; i++) elips(x, -26 + i * 13, -10 - sr(i) * 12, 1.8, 1.4, 'rgba(61,36,18,0.6)');
  x.restore();
};

const yankiKristali: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 30);
  // ses halkaları
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.5 + i / 3) % 1;
    x.save(); x.globalAlpha = (1 - p) * 0.7; elips(x, 0, -42, 18 + p * 30, 18 + p * 30, undefined, '#b9a6ff', 2); x.restore();
  }
  hale(x, 0, -42, 40, '#a58bff', 0.4);
  const kr = (d: string, a: string, b: string) => yol(x, d, dikey(x, -84, 0, a, b), '#4a3593', 2.5);
  kr('M-22 -2 L-30 -30 L-20 -48 L-12 -30 L-10 -2 Z', '#e3d8ff', '#7b62d9');
  kr('M18 -2 L28 -26 L22 -46 L12 -30 L10 -2 Z', '#e3d8ff', '#7b62d9');
  kr('M-12 -2 L-14 -50 L0 -82 L14 -50 L12 -2 Z', '#f6f1ff', '#9b84f0');
  yol(x, 'M0 -82 L0 -2', undefined, 'rgba(74,53,147,0.4)', 1.5);
  yol(x, 'M-8 -54 L-4 -70', undefined, 'rgba(255,255,255,0.9)', 3);
  const sh = (Math.sin(t * 2) + 1) / 2;
  x.save(); x.globalAlpha = 0.5; yol(x, `M-12 ${-50 + sh * 40} L12 ${-56 + sh * 40}`, undefined, '#fff', 3); x.restore();
  pirilti(x, t, 10, -72, 6, 1); pirilti(x, t, -24, -40, 4, 3);
};

const buzTuyu: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 26);
  x.save(); x.translate(0, -44 + Math.sin(t * 1.5) * 3); x.rotate(-0.5 + Math.sin(t * 1.2) * 0.08);
  hale(x, 0, 0, 40, '#bff2ff', 0.4);
  yol(x, 'M0 -40 C18 -28 20 10 4 38 L0 44 L-4 38 C-20 10 -18 -28 0 -40 Z', dikey(x, -40, 40, '#ffffff', '#c6efff', '#7ccbec'), '#3d8db5', 2.5);
  yol(x, 'M0 -36 L0 52', undefined, '#3d8db5', 2.5);
  for (let i = 0; i < 7; i++) {
    const y = -28 + i * 9;
    yol(x, `M0 ${y} l12 -6`, undefined, 'rgba(61,141,181,0.55)', 1.5);
    yol(x, `M0 ${y} l-12 -6`, undefined, 'rgba(61,141,181,0.55)', 1.5);
  }
  yol(x, 'M-6 -24 C-10 -10 -10 4 -8 14', undefined, 'rgba(255,255,255,0.9)', 3);
  x.restore();
  pirilti(x, t, 22, -70, 6, 0, '#e6fbff'); pirilti(x, t, -24, -30, 5, 2, '#e6fbff');
};

const kulTuzu: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 38);
  const kristal = (cx: number, h: number, w: number, egim: number, i: number) => {
    x.save(); x.translate(cx, 0); x.rotate(egim);
    yol(x, `M${-w} 0 L${-w} ${-h * 0.75} L0 ${-h} L${w} ${-h * 0.75} L${w} 0 Z`, dikey(x, -h, 0, '#e2e2e6', '#8f8f99', '#5e5e68'), '#35353d', 2.5);
    yol(x, `M0 ${-h} L0 0`, undefined, 'rgba(53,53,61,0.35)', 1.5);
    yol(x, `M${-w * 0.5} ${-h * 0.7} L${-w * 0.5} ${-h * 0.2}`, undefined, 'rgba(255,255,255,0.7)', 2.5);
    const n = 0.5 + 0.5 * Math.sin(t * 3 + i * 2);
    hale(x, w * 0.3, -h * 0.45, 8, '#ff8a3a', 0.6 * n);
    elips(x, w * 0.3, -h * 0.45, 2, 2, `rgba(255,${150 + 80 * n | 0},60,${0.5 + 0.5 * n})`);
    x.restore();
  };
  kristal(-22, 44, 10, -0.35, 0); kristal(22, 50, 10, 0.3, 1); kristal(0, 70, 13, 0, 2);
  elips(x, -34, -2, 6, 4, '#7d7d88', '#35353d', 2); elips(x, 32, -2, 5, 3.5, '#7d7d88', '#35353d', 2);
};

const disliYagi: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 38);
  disli(x, 22, -60, 18, 8, t * 0.8, '#c9a64a', '#6b5115');
  // yağdanlık
  yol(x, 'M-30 0 L-30 -36 C-30 -46 -2 -46 -2 -36 L-2 0 Z', dikey(x, -46, 0, '#d9d9e0', '#8a8f99'), '#3c4048', 2.5);
  yol(x, 'M-2 -30 L26 -42 L28 -38 L-2 -22 Z', '#a7acb6', '#3c4048', 2);
  elips(x, -16, -46, 8, 3.5, '#6f747e', '#3c4048', 2);
  yol(x, 'M-24 -6 L-24 -32', undefined, 'rgba(255,255,255,0.65)', 3);
  yol(x, 'M-30 -18 L-2 -18', undefined, '#3c4048', 2);
  // damla
  const p = (t * 0.7) % 1;
  x.save(); x.translate(30, -36 + p * 32); x.globalAlpha = p < 0.85 ? 1 : (1 - p) / 0.15;
  const s = 0.5 + Math.min(1, p * 3) * 0.5; x.scale(s, s);
  damlaYolu(x, 0, -10, 10, 13);
  x.fillStyle = dikey(x, -10, 10, '#ffe58a', '#e0a51b'); x.fill(); x.strokeStyle = '#8a5d0a'; x.lineWidth = 2; x.stroke();
  elips(x, -2, 2, 1.6, 2.6, 'rgba(255,255,255,0.8)');
  x.restore();
  elips(x, 30, -2, 9 + p * 3, 2.5, '#e0a51b', '#8a5d0a', 1.5);
};

const bataklikSporu: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 30);
  hale(x, 0, -50, 44, '#9dff8a', 0.35);
  // mantar
  yol(x, 'M-8 0 C-10 -14 -8 -26 -6 -32 L6 -32 C8 -26 10 -14 8 0 Z', dikey(x, -32, 0, '#f4ecd4', '#c7b98e'), '#5c5236', 2.5);
  const nef = 1 + Math.sin(t * 2) * 0.04;
  x.save(); x.translate(0, -32); x.scale(nef, 1 / nef);
  yol(x, 'M-34 0 C-34 -26 34 -26 34 0 C20 4 -20 4 -34 0 Z', dikey(x, -24, 2, '#a6e58a', '#3f8a5a', '#24563c'), '#173b28', 2.5);
  for (let i = 0; i < 5; i++) elips(x, -22 + i * 11, -8 - sr(i) * 10, 3, 2.4, `rgba(220,255,170,${0.6 + 0.4 * Math.sin(t * 3 + i)})`);
  x.restore();
  // püsküren sporlar
  for (let i = 0; i < 12; i++) {
    const p = (t * 0.35 + i / 12) % 1;
    const a = -Math.PI / 2 + (sr(i) - 0.5) * 2.2;
    const r = 10 + p * 40;
    const px = Math.cos(a) * r + Math.sin(t * 2 + i) * 3, py = -52 + Math.sin(a) * r;
    x.save(); x.globalAlpha = Math.sin(p * Math.PI);
    hale(x, px, py, 6, '#d6ff8a', 0.8); elips(x, px, py, 1.8, 1.8, '#f4ffd6');
    x.restore();
  }
};

function bulutYolu(x: X, w: number, h: number) {
  x.beginPath();
  x.moveTo(-w, 0);
  x.bezierCurveTo(-w * 1.25, -h * 0.1, -w * 1.05, -h * 0.75, -w * 0.6, -h * 0.65);
  x.bezierCurveTo(-w * 0.55, -h * 1.15, w * 0.05, -h * 1.3, w * 0.15, -h * 0.85);
  x.bezierCurveTo(w * 0.45, -h * 1.15, w * 1.0, -h * 0.85, w * 0.8, -h * 0.4);
  x.bezierCurveTo(w * 1.2, -h * 0.35, w * 1.15, 0, w * 0.9, 0);
  x.closePath();
}

const bulutPamugu: Cizici = (x, o) => {
  const t = o.t, yuk = Math.sin(t * 1.6) * 5;
  x.save(); x.globalAlpha = 0.9 - yuk * 0.02; golge(x, 30 - yuk); x.restore();
  x.save(); x.translate(0, -28 + yuk);
  hale(x, 0, -18, 46, '#e8f6ff', 0.6);
  bulutYolu(x, 36, 36);
  x.fillStyle = dikey(x, -44, 0, '#ffffff', '#eaf4ff', '#b8d4ec'); x.fill();
  x.strokeStyle = '#7d9cbc'; x.lineWidth = 2.5; x.lineJoin = 'round'; x.stroke();
  yol(x, 'M-22 -26 C-18 -34 -8 -36 -2 -32', undefined, 'rgba(255,255,255,1)', 4);
  // yüz
  elips(x, -9, -14, 2.2, 3, '#3d5670'); elips(x, 9, -14, 2.2, 3, '#3d5670');
  yol(x, 'M-4 -8 Q0 -5 4 -8', undefined, '#3d5670', 2);
  elips(x, -16, -9, 4, 2.4, 'rgba(255,160,190,0.5)'); elips(x, 16, -9, 4, 2.4, 'rgba(255,160,190,0.5)');
  x.restore();
};

const gumusDamla: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 26);
  x.save(); x.translate(0, -4);
  damlaYolu(x, 0, -80, 0, 50);
  const g = x.createLinearGradient(-25, -60, 25, 0);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, '#c9d1dc'); g.addColorStop(0.55, '#7f8a99'); g.addColorStop(0.75, '#e4e9f0'); g.addColorStop(1, '#6b7584');
  x.fillStyle = g; x.fill();
  x.save(); x.clip();
  // ayna yansıması: süzülen parlak bant
  const p = ((t * 0.4) % 1.4) - 0.2;
  x.save(); x.globalAlpha = 0.7; x.translate(-40 + p * 80, -40); x.rotate(0.5);
  x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(-4, -60, 8, 120); x.fillRect(8, -60, 3, 120); x.restore();
  // küçük yüz yansıması
  elips(x, 0, -24, 10, 10, 'rgba(255,255,255,0.15)');
  elips(x, -3.5, -26, 1.4, 2, 'rgba(40,48,60,0.5)'); elips(x, 3.5, -26, 1.4, 2, 'rgba(40,48,60,0.5)');
  yol(x, 'M-3 -21 Q0 -19 3 -21', undefined, 'rgba(40,48,60,0.5)', 1.2);
  x.restore();
  damlaYolu(x, 0, -80, 0, 50); x.strokeStyle = '#3c4552'; x.lineWidth = 2.5; x.stroke();
  elips(x, -11, -28, 4.5, 9, 'rgba(255,255,255,0.95)', undefined, 0, -0.3);
  x.restore();
  pirilti(x, t, 20, -66, 7, 0); pirilti(x, t, -22, -12, 4, 2.5);
};

const ejderKulu: Cizici = (x, o) => {
  const t = o.t, n = 0.5 + 0.5 * Math.sin(t * 2.5);
  golge(x, 34);
  hale(x, 0, -34, 46, '#ff5a1f', 0.3 + 0.25 * n);
  // pul
  const d = 'M0 -74 C26 -64 38 -36 30 -14 C24 0 -24 0 -30 -14 C-38 -36 -26 -64 0 -74 Z';
  yol(x, d, dikey(x, -74, 0, '#5b4a4a', '#2c2222', '#1a1212'), '#0d0808', 3);
  // kor damarları
  x.save(); x.shadowColor = '#ff6a1f'; x.shadowBlur = 8 + n * 8;
  const k = `rgba(255,${120 + 100 * n | 0},40,${0.7 + 0.3 * n})`;
  yol(x, 'M0 -66 L0 -8', undefined, k, 2.5);
  yol(x, 'M0 -50 C-10 -44 -18 -36 -22 -22 M0 -50 C10 -44 18 -36 22 -22', undefined, k, 2);
  yol(x, 'M0 -30 C-8 -26 -12 -20 -14 -12 M0 -30 C8 -26 12 -20 14 -12', undefined, k, 1.8);
  x.restore();
  yol(x, 'M-18 -54 C-12 -64 -4 -68 4 -68', undefined, 'rgba(255,255,255,0.25)', 3);
  // tüten duman
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.4 + i / 3) % 1;
    x.save(); x.globalAlpha = 0.35 * (1 - p);
    elips(x, Math.sin(p * 6 + i) * 6 + (i - 1) * 8, -76 - p * 20, 5 + p * 8, 4 + p * 6, '#6b6060');
    x.restore();
  }
};

const pasPulu: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 34);
  x.save(); x.translate(0, -38); x.rotate(Math.sin(t * 1.3) * 0.06);
  const d = 'M0 -38 C30 -34 40 -6 30 18 C20 34 -20 34 -30 18 C-40 -6 -30 -34 0 -38 Z';
  const g = x.createRadialGradient(-8, -16, 4, 0, 0, 44);
  g.addColorStop(0, '#f2a25c'); g.addColorStop(0.6, '#c3612a'); g.addColorStop(1, '#7a3414');
  yol(x, d, g, '#4a1d08', 3);
  // pas lekeleri ve kabartı
  for (let i = 0; i < 9; i++) elips(x, (sr(i) - 0.5) * 44, (sr(i + 5) - 0.5) * 50, 3 + sr(i + 2) * 4, 2 + sr(i + 7) * 3, 'rgba(110,44,14,0.5)');
  yol(x, 'M-22 -6 C-10 0 10 0 22 -6 M-18 12 C-6 18 6 18 18 12', undefined, 'rgba(74,29,8,0.6)', 2);
  yol(x, 'M-16 -26 C-8 -32 4 -32 12 -30', undefined, 'rgba(255,220,170,0.7)', 3);
  x.restore();
  pirilti(x, t, 24, -70, 5, 1, '#ffd2a0');
};

const bakirTel: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 36);
  // makara
  elips(x, 0, -40, 34, 34, dikey(x, -74, -6, '#8a5a2a', '#5e3a18'), '#3a220c', 2.5);
  const g = x.createLinearGradient(-30, 0, 30, 0);
  g.addColorStop(0, '#9a4a1c'); g.addColorStop(0.4, '#ffb070'); g.addColorStop(0.6, '#e07b3a'); g.addColorStop(1, '#8a3a14');
  x.save(); x.beginPath(); x.arc(0, -40, 28, 0, TAU); x.clip();
  x.fillStyle = g; x.fillRect(-30, -70, 60, 60);
  for (let i = 0; i < 12; i++) { const y = -66 + i * 5; yol(x, `M-30 ${y} Q0 ${y + 3} 30 ${y}`, undefined, 'rgba(90,32,8,0.55)', 1.4); }
  x.restore();
  elips(x, 0, -40, 28, 28, undefined, '#5a2008', 2.5);
  elips(x, 0, -40, 9, 9, '#3a220c', '#1e1004', 2);
  // çıkan kıvrık uç + kıvılcım
  yol(x, 'M26 -26 C40 -20 34 -6 44 -4 C50 -2 50 -12 44 -12', undefined, '#d6763a', 3.5);
  yol(x, 'M26 -26 C40 -20 34 -6 44 -4', undefined, 'rgba(255,220,180,0.6)', 1.2);
  const s = Math.max(0, Math.sin(t * 5)) ** 4;
  if (s > 0.1) { hale(x, 44, -12, 12, '#8fe8ff', s); parilti(x, 44, -12, 7 * s, '#e8fbff'); }
  yol(x, 'M-18 -60 C-10 -66 0 -68 8 -66', undefined, 'rgba(255,255,255,0.6)', 3);
};

const altinPolen: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 30);
  hale(x, 0, -40, 48, '#ffd84a', 0.5);
  // polen yığını, küçük taneler
  yol(x, 'M-32 0 C-28 -20 -12 -30 0 -30 C12 -30 28 -20 32 0 Z', dikey(x, -30, 0, '#fff2a8', '#f3c22a', '#b5800a'), '#7a5406', 2.5);
  for (let i = 0; i < 18; i++) {
    const px = (sr(i) - 0.5) * 50, py = -4 - sr(i + 11) * 22 * (1 - Math.abs(px) / 34);
    elips(x, px, py, 2, 2, 'rgba(255,250,210,0.85)', 'rgba(150,100,10,0.5)', 0.8);
  }
  // havada dönen taneler
  for (let i = 0; i < 9; i++) {
    const a = t * 0.9 + (i / 9) * TAU, r = 22 + sr(i) * 12;
    const px = Math.cos(a) * r, py = -48 + Math.sin(a) * r * 0.5 - Math.sin(t * 2 + i) * 4;
    elips(x, px, py, 2.4, 2.4, '#ffe36b', '#a8770a', 1);
  }
  pirilti(x, t, -18, -64, 7, 0); pirilti(x, t, 20, -54, 6, 2); pirilti(x, t, 4, -80, 5, 4);
};

const murekkepOzu: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 26);
  // şişe
  yol(x, 'M-24 0 L-24 -38 C-24 -46 -10 -48 -10 -56 L-10 -64 L10 -64 L10 -56 C10 -48 24 -46 24 -38 L24 0 Z', 'rgba(200,220,255,0.25)', '#26304a', 2.5);
  x.save();
  x.beginPath(); x.rect(-22, -40, 44, 38); x.clip();
  const dal = Math.sin(t * 2) * 2;
  yol(x, `M-24 ${-34 + dal} Q0 ${-38 - dal} 24 ${-34 + dal} L24 0 L-24 0 Z`, dikey(x, -38, 0, '#3a4fa8', '#18204a', '#0b0f26'));
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.5 + i / 3) % 1;
    x.save(); x.globalAlpha = 0.5 * (1 - p);
    elips(x, (i - 1) * 9 + Math.sin(t + i) * 3, -6 - p * 26, 3 + p * 3, 2 + p * 3, '#7d8fe0'); x.restore();
  }
  x.restore();
  yol(x, 'M-18 -6 L-18 -34', undefined, 'rgba(255,255,255,0.55)', 3);
  elips(x, 0, -66, 12, 4, '#8a6a4a', '#3d2a18', 2);
  yol(x, 'M-10 -66 L-10 -76 C-10 -80 10 -80 10 -76 L10 -66', '#b08a5e', '#3d2a18', 2);
  // tüy kalem
  x.save(); x.translate(8, -74); x.rotate(0.4 + Math.sin(t * 1.4) * 0.05);
  yol(x, 'M0 0 C6 -14 10 -30 4 -44 C-6 -30 -6 -14 0 0 Z', dikey(x, -44, 0, '#ffffff', '#cfd8ef'), '#4a5478', 2);
  yol(x, 'M0 4 L2 -40', undefined, '#4a5478', 1.5);
  x.restore();
  // damlayan mürekkep lekesi
  elips(x, -14, -2, 12, 3, '#18204a');
};

const gokkusagiTasi: Cizici = (x, o) => {
  const t = o.t, h0 = t * 60;
  golge(x, 30);
  hale(x, 0, -40, 48, hsl(h0, 90, 70), 0.55);
  const yuzler: [string, number][] = [
    ['M0 -78 L-30 -50 L-10 -44 Z', 0], ['M0 -78 L-10 -44 L10 -44 Z', 30], ['M0 -78 L10 -44 L30 -50 Z', 60],
    ['M-30 -50 L-10 -44 L0 -2 Z', 120], ['M-10 -44 L10 -44 L0 -2 Z', 180], ['M10 -44 L30 -50 L0 -2 Z', 240],
  ];
  for (const [d, k] of yuzler) yol(x, d, hsl(h0 + k, 85, 62 + (k % 60 === 0 ? 8 : -4)));
  yol(x, 'M0 -78 L-30 -50 L0 -2 L30 -50 Z', undefined, '#2c2050', 2.5);
  yol(x, 'M-30 -50 L-10 -44 L10 -44 L30 -50 M-10 -44 L0 -78 L10 -44 M-10 -44 L0 -2 L10 -44', undefined, 'rgba(44,32,80,0.45)', 1.5);
  yol(x, 'M-4 -70 L-20 -52', undefined, 'rgba(255,255,255,0.9)', 3);
  pirilti(x, t, 20, -70, 7, 0); pirilti(x, t, -24, -26, 5, 2);
};

const buharSisesi: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 30);
  // şişe gövdesi
  const govde = 'M-12 -62 L-12 -50 C-30 -44 -32 -30 -32 -20 C-32 -4 -20 0 0 0 C20 0 32 -4 32 -20 C32 -30 30 -44 12 -50 L12 -62 Z';
  yol(x, govde, 'rgba(210,235,255,0.35)');
  x.save(); x.clip(yolAl(govde));
  // dönen buhar
  for (let i = 0; i < 6; i++) {
    const a = t * 2 + (i / 6) * TAU;
    const px = Math.cos(a) * 16, py = -24 + Math.sin(a * 1.5) * 10 - (i % 2) * 6;
    x.save(); x.globalAlpha = 0.65; elips(x, px, py, 12, 9, '#ffffff'); x.restore();
  }
  hale(x, 0, -22, 26, '#ffffff', 0.5);
  x.restore();
  yol(x, govde, undefined, '#3a5870', 2.5);
  yol(x, 'M-24 -30 C-26 -20 -22 -10 -16 -6', undefined, 'rgba(255,255,255,0.85)', 3);
  // pirinç ağız bandı + mantar
  yol(x, 'M-14 -62 L14 -62 L14 -56 L-14 -56 Z', '#d9a441', '#6b4a10', 2);
  yol(x, 'M-10 -62 L-9 -74 L9 -74 L10 -62 Z', '#b08055', '#4a2e14', 2);
  // ağızdan süzülen ince buhar
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.5 + i / 3) % 1;
    x.save(); x.globalAlpha = 0.5 * (1 - p);
    elips(x, Math.sin(p * 7 + i) * 6, -78 - p * 18, 4 + p * 5, 3 + p * 4, '#ffffff'); x.restore();
  }
};

const yonca: Cizici = (x, o) => {
  const t = o.t, dort = o.ifade === 'dort';
  golge(x, 28);
  if (dort) hale(x, 0, -44, 48, '#b8ff7a', 0.5 + 0.2 * Math.sin(t * 3));
  const sal = Math.sin(t * 1.8) * 0.06;
  // sap
  yol(x, 'M0 0 C2 -12 -4 -24 0 -38', undefined, '#2f7a34', 4);
  x.save(); x.translate(0, -40); x.rotate(sal);
  const n = dort ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i - (n - 1) / 2) * (dort ? Math.PI / 2 : (2 * Math.PI) / 3) + (dort ? 0 : 0);
    const aa = dort ? -Math.PI / 4 + i * (Math.PI / 2) : a;
    x.save(); x.rotate(aa + Math.PI / 2);
    // kalp biçimli yaprak (merkezden yukarı)
    yol(x, 'M0 0 C-4 -8 -22 -14 -18 -26 C-14 -36 -2 -32 0 -24 C2 -32 14 -36 18 -26 C22 -14 4 -8 0 0 Z',
      dikey(x, -34, 0, dort ? '#b9f27a' : '#9ee07a', dort ? '#3fa83a' : '#3c9a40'), '#1f5a24', 2.5);
    yol(x, 'M0 -4 L0 -22', undefined, 'rgba(31,90,36,0.45)', 1.5);
    yol(x, 'M-12 -26 C-10 -30 -6 -30 -4 -28', undefined, 'rgba(255,255,255,0.6)', 2);
    x.restore();
  }
  elips(x, 0, 0, 3, 3, '#2f7a34');
  x.restore();
  if (dort) { pirilti(x, t, 26, -74, 7, 0, '#fff8c0'); pirilti(x, t, -28, -30, 5, 2, '#fff8c0'); }
};

export const MALZEME_CIZ: Record<string, Cizici> = {
  korTozu, ciy, catlakToprak, yonca, yankiKristali, buzTuyu, kulTuzu, disliYagi, bataklikSporu,
  bulutPamugu, gumusDamla, ejderKulu, pasPulu, bakirTel, altinPolen, murekkepOzu, gokkusagiTasi, buharSisesi,
};

/* ------------------------------------------------------------ iksirler ------------------------------------------------------------ */

let yildizSise: Path2D | null = null;
/** Şişe gövdesi (boyun hariç), boynun alt ucu y=-58 civarı */
function siseYolu(sise: Iksir['sise']): { govde: Path2D; boyunY: number; ust: number; alt: number } {
  switch (sise) {
    case 'uzun':
      return { govde: yolAl('M-8 -70 L-8 -62 C-18 -58 -20 -50 -20 -40 L-20 -6 C-20 -2 -16 0 -12 0 L12 0 C16 0 20 -2 20 -6 L20 -40 C20 -50 18 -58 8 -62 L8 -70 Z'), boyunY: -70, ust: -56, alt: 0 };
    case 'kalp':
      return { govde: yolAl('M-8 -64 L-8 -56 C-14 -60 -36 -60 -36 -38 C-36 -20 -14 -8 0 0 C14 -8 36 -20 36 -38 C36 -60 14 -60 8 -56 L8 -64 Z'), boyunY: -64, ust: -56, alt: 0 };
    case 'yildiz': {
      if (yildizSise) return { govde: yildizSise, boyunY: -66, ust: -58, alt: -2 }; // sabit yol: bir kez kurulur
      const p = new Path2D();
      p.moveTo(-8, -66); p.lineTo(-8, -56);
      const cx = 0, cy = -30;
      for (let i = 0; i <= 10; i++) {
        const a = -Math.PI / 2 - (Math.PI / 5) * 0.5 + (i / 10) * TAU, r = i % 2 ? 32 : 16;
        if (i === 0) continue;
        p.lineTo(cx + Math.cos(a + Math.PI / 10) * r * (i % 2 ? 1 : 1.1), cy + Math.sin(a + Math.PI / 10) * r);
      }
      p.lineTo(8, -56); p.lineTo(8, -66); p.closePath();
      yildizSise = p;
      return { govde: p, boyunY: -66, ust: -58, alt: -2 };
    }
    default:
      return { govde: yolAl('M-8 -68 L-8 -56 C-26 -52 -34 -40 -34 -26 C-34 -8 -18 0 0 0 C18 0 34 -8 34 -26 C34 -40 26 -52 8 -56 L8 -68 Z'), boyunY: -68, ust: -54, alt: 0 };
  }
}

export function iksirCiz(x: X, iksir: Iksir, o: CizOpt) {
  const t = o.t, ozel = iksir.id === 'yasamOzu';
  const renk = ozel ? '#ffffff' : o.renk(iksir.renk) || '#7fd8cf';
  const { govde, boyunY, ust, alt } = siseYolu(iksir.sise);
  golge(x, 30);
  if (ozel) hale(x, 0, -32, 60, '#fff3c0', 0.55 + 0.2 * Math.sin(t * 2));
  else hale(x, 0, -28, 44, renk, 0.25);
  // cam iç zemin
  x.fillStyle = 'rgba(225,240,255,0.28)'; x.fill(govde);
  // sıvı
  x.save(); x.clip(govde);
  const sev = ust + (alt - ust) * 0.32;
  const dal = (k: number) => Math.sin(t * 2.4 + k * 0.12) * 2.2 + Math.sin(t * 1.3 + k * 0.05) * 1.2;
  const sivi = new Path2D();
  sivi.moveTo(-40, sev + dal(-40));
  for (let k = -40; k <= 40; k += 5) sivi.lineTo(k, sev + dal(k));
  sivi.lineTo(40, 4); sivi.lineTo(-40, 4); sivi.closePath();
  if (ozel) {
    const g = x.createLinearGradient(-30, 0, 30, 0);
    g.addColorStop(0, '#ff7a2b'); g.addColorStop(0.5, '#fff0d0'); g.addColorStop(1, '#3aa0ff');
    x.fillStyle = g; x.fill(sivi);
    x.save(); x.clip(sivi);
    // dönen iki renkli öz: ateş + su sarmalı
    const cy = (sev + alt) / 2;
    x.translate(0, cy); x.rotate(t * 1.6);
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 2; i++) {
      x.save(); x.rotate(i * Math.PI);
      const c = i ? '#4fb4ff' : '#ff8a3a';
      yol(x, 'M0 0 C10 -4 18 -14 12 -22 C6 -28 -6 -22 -2 -14', undefined, c, 5);
      hale(x, 10, -12, 14, c, 0.8);
      x.restore();
    }
    x.globalCompositeOperation = 'source-over';
    x.restore();
    hale(x, 0, (sev + alt) / 2, 16, '#ffffff', 0.9);
  } else {
    x.fillStyle = dikey(x, sev, alt, ton(renk, 0.25), renk, ton(renk, -0.35)); x.fill(sivi);
  }
  // yüzey parıltı çizgisi
  x.beginPath();
  for (let k = -40; k <= 40; k += 5) x.lineTo(k, sev + dal(k));
  x.strokeStyle = 'rgba(255,255,255,0.65)'; x.lineWidth = 2; x.stroke();
  // kabarcıklar
  for (let i = 0; i < 6; i++) {
    const p = (t * (0.35 + sr(i) * 0.3) + sr(i + 4)) % 1;
    const bx = (sr(i + 8) - 0.5) * 36 + Math.sin(t * 3 + i) * 2, by = alt - 4 - p * (alt - sev - 4);
    const br = 1.6 + sr(i + 1) * 2.4;
    x.save(); x.globalAlpha = Math.min(1, (1 - p) * 3);
    elips(x, bx, by, br, br, 'rgba(255,255,255,0.25)', 'rgba(255,255,255,0.85)', 1.1);
    x.restore();
  }
  // camın iç gölgesi
  const ig = x.createLinearGradient(-36, 0, 36, 0);
  ig.addColorStop(0, 'rgba(0,0,0,0.18)'); ig.addColorStop(0.3, 'rgba(0,0,0,0)'); ig.addColorStop(0.8, 'rgba(0,0,0,0)'); ig.addColorStop(1, 'rgba(0,0,0,0.25)');
  x.fillStyle = ig; x.fillRect(-40, -80, 80, 84);
  x.restore();
  // dış çizgi
  x.strokeStyle = ozel ? '#7a5a20' : '#2a3a4c'; x.lineWidth = 3; x.lineJoin = 'round'; x.stroke(govde);
  // cam parıltısı
  x.save(); x.clip(govde);
  yol(x, `M-20 ${ust + 8} C-26 ${ust + 18} -26 ${ust + 30} -22 ${ust + 40}`, undefined, 'rgba(255,255,255,0.85)', 4);
  elips(x, 16, ust + 10, 2.5, 4, 'rgba(255,255,255,0.7)');
  x.restore();
  // boyun bandı + mantar
  yol(x, `M-10 ${boyunY + 4} L10 ${boyunY + 4} L10 ${boyunY - 1} L-10 ${boyunY - 1} Z`, ozel ? '#f3c969' : '#c9a66b', ozel ? '#7a5a20' : '#5a4022', 2);
  yol(x, `M-7 ${boyunY - 1} L-8 ${boyunY - 13} C-8 ${boyunY - 16} 8 ${boyunY - 16} 8 ${boyunY - 13} L7 ${boyunY - 1} Z`, dikey(x, boyunY - 16, boyunY, '#d9a77a', '#94643a'), '#4a2e14', 2);
  yol(x, `M-4 ${boyunY - 12} L-4 ${boyunY - 4}`, undefined, 'rgba(255,255,255,0.4)', 1.5);
  if (ozel) {
    for (let i = 0; i < 4; i++) pirilti(x, t, Math.cos(i * 1.7 + t * 0.5) * 34, -34 + Math.sin(i * 2.3 + t * 0.5) * 30, 6, i * 1.6, '#fff8d8');
  } else {
    pirilti(x, t, 24, ust - 6, 5, sr(iksir.id.length) * 6);
  }
}

/* ------------------------------------------------------------ sandıklar ------------------------------------------------------------ */

export type SandikCizTuru = 'tahta' | 'gumus' | 'altin' | 'lanetli';

interface SandikPalet { govde: [string, string]; cizgi: string; kusak: [string, string]; kusakCizgi: string; isik: string; kilit: string }
const SANDIK_PALET: Record<SandikCizTuru, SandikPalet> = {
  tahta: { govde: ['#c98a4e', '#7c4a22'], cizgi: '#3e2410', kusak: ['#9aa0a8', '#5d636c'], kusakCizgi: '#2d3036', isik: '#ffd88a', kilit: '#c9a24a' },
  gumus: { govde: ['#8aa0b8', '#4c5f76'], cizgi: '#1f2a38', kusak: ['#f2f6fb', '#9aa6b4'], kusakCizgi: '#3b4656', isik: '#cfeaff', kilit: '#e6edf5' },
  altin: { govde: ['#c0463a', '#7a1f1a'], cizgi: '#3e0e0a', kusak: ['#ffe58a', '#c48a12'], kusakCizgi: '#6b4606', isik: '#fff1a0', kilit: '#ffd84a' },
  lanetli: { govde: ['#6a3a96', '#2e1648'], cizgi: '#14081f', kusak: ['#4a4a5a', '#22222c'], kusakCizgi: '#0c0c12', isik: '#c27bff', kilit: '#8a5ac0' },
};

/** Ducktor işareti: ördek kafatasımsı amblem */
function ducktorIsareti(x: X, cx: number, cy: number, s: number, renk: string, cizgi: string) {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  yol(x, 'M-10 -2 C-12 -14 -2 -18 4 -14 C8 -12 8 -8 6 -6 L16 -6 C20 -6 20 0 16 1 L6 2 C6 8 2 10 -2 10 C-8 10 -10 6 -10 -2 Z', renk, cizgi, 1.6);
  elips(x, -2, -6, 2.6, 2.6, cizgi);
  yol(x, 'M-4 4 L-4 8 M0 4 L0 9 M4 4 L4 8', undefined, cizgi, 1.2);
  x.restore();
}

export function sandikCiz(x: X, tur: SandikCizTuru, o: CizOpt) {
  const t = o.t, p = SANDIK_PALET[tur] ?? SANDIK_PALET.tahta;
  const acik = Math.max(0, Math.min(1, o.acik ?? 0));
  const lanet = tur === 'lanetli';
  golge(x, 48);
  // titreme: kapalıyken lanetli sandık arada bir sarsılır
  const sars = lanet && acik === 0 ? Math.sin(t * 40) * Math.max(0, Math.sin(t * 1.3)) ** 12 * 1.5 : 0;
  x.save(); x.translate(sars, 0);
  if (lanet) {
    for (let i = 0; i < 4; i++) {
      const q = (t * 0.3 + i / 4) % 1;
      x.save(); x.globalAlpha = 0.45 * Math.sin(q * Math.PI);
      const wx = -30 + i * 20 + Math.sin(q * 6 + i) * 6;
      yol(x, `M${wx} ${-20 - q * 50} c6 -8 -6 -12 0 -20`, undefined, '#b77cff', 4);
      x.restore();
    }
  }
  // içerden ışık (kapak arkasında)
  if (acik > 0) {
    x.save(); x.globalAlpha = acik;
    const g = x.createLinearGradient(0, -44, 0, -110);
    g.addColorStop(0, saydam(p.isik, 0.9)); g.addColorStop(1, saydam(p.isik, 0));
    x.fillStyle = g;
    x.beginPath(); x.moveTo(-36, -44); x.lineTo(-52, -110); x.lineTo(52, -110); x.lineTo(36, -44); x.closePath(); x.fill();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.32 + Math.sin(t + i) * 0.04;
      x.save(); x.globalAlpha = acik * (0.25 + 0.15 * Math.sin(t * 3 + i));
      x.strokeStyle = p.isik; x.lineWidth = 5; x.lineCap = 'round';
      x.beginPath(); x.moveTo(0, -46); x.lineTo(Math.cos(a) * 70, -46 + Math.sin(a) * 70); x.stroke();
      x.restore();
    }
    x.restore();
  }
  // gövde
  const govde = 'M-46 -44 L46 -44 L44 -4 C44 -1 42 0 39 0 L-39 0 C-42 0 -44 -1 -44 -4 Z';
  yol(x, govde, dikey(x, -44, 0, p.govde[0], p.govde[1]), p.cizgi, 3);
  if (tur === 'tahta' || tur === 'lanetli') for (const y of [-30, -16]) yol(x, `M-44 ${y} L44 ${y}`, undefined, saydam(p.cizgi, 0.45), 1.6);
  // ağız içi (açıkken)
  if (acik > 0) {
    yol(x, 'M-44 -44 L44 -44 L42 -40 L-42 -40 Z', '#1a0e06');
    x.save(); x.globalAlpha = acik; hale(x, 0, -44, 40, p.isik, 0.9); x.restore();
  }
  // kuşaklar
  const kg = dikey(x, -44, 0, p.kusak[0], p.kusak[1]);
  for (const kx of [-32, 32]) yol(x, `M${kx - 5} -44 L${kx + 5} -44 L${kx + 5} 0 L${kx - 5} 0 Z`, kg, p.kusakCizgi, 2);
  yol(x, 'M-46 -44 L46 -44 L46 -38 L-46 -38 Z', kg, p.kusakCizgi, 2);
  for (const kx of [-32, 32]) for (const ky of [-30, -10]) elips(x, kx, ky, 1.6, 1.6, p.kusakCizgi);
  // kapak (menteşe arkada, y=-44; açıldıkça yukarı döner ve kısalır)
  const yuk = 34 * Math.cos(acik * Math.PI * 0.55);
  const kapakAlt = -44, kapakUst = kapakAlt - Math.max(4, yuk);
  x.save();
  const kapak = new Path2D();
  if (acik < 0.98) {
    kapak.moveTo(-48, kapakAlt);
    kapak.lineTo(-48, kapakAlt - (kapakAlt - kapakUst) * 0.45);
    kapak.bezierCurveTo(-48, kapakUst, 48, kapakUst, 48, kapakAlt - (kapakAlt - kapakUst) * 0.45);
    kapak.lineTo(48, kapakAlt); kapak.closePath();
  }
  // açıkken kapağın iç yüzü arkada, yukarıda görünür
  if (acik > 0) {
    const ic = new Path2D();
    const h = 10 + acik * 26;
    ic.moveTo(-46, kapakUst); ic.lineTo(-50, kapakUst - h); ic.bezierCurveTo(-40, kapakUst - h - 10, 40, kapakUst - h - 10, 50, kapakUst - h); ic.lineTo(46, kapakUst); ic.closePath();
    x.fillStyle = dikey(x, kapakUst - h, kapakUst, ton(p.govde[1], -0.3), p.govde[1]); x.fill(ic);
    x.strokeStyle = p.cizgi; x.lineWidth = 3; x.lineJoin = 'round'; x.stroke(ic);
    x.save(); x.globalAlpha = 0.5 * acik; x.fillStyle = p.isik; x.fill(ic); x.restore();
  }
  if (acik < 0.98) {
    x.fillStyle = dikey(x, kapakUst, kapakAlt, ton(p.govde[0], 0.15), p.govde[0]); x.fill(kapak);
    x.strokeStyle = p.cizgi; x.lineWidth = 3; x.lineJoin = 'round'; x.stroke(kapak);
    if (yuk > 10) {
      for (const kx of [-32, 32]) {
        x.save(); x.clip(kapak);
        x.fillStyle = dikey(x, kapakUst, kapakAlt, p.kusak[0], p.kusak[1]); x.fillRect(kx - 5, kapakUst - 4, 10, kapakAlt - kapakUst + 4);
        x.restore();
      }
      x.save(); x.clip(kapak);
      yol(x, `M-36 ${kapakUst + 6} C-20 ${kapakUst + 1} 20 ${kapakUst + 1} 36 ${kapakUst + 6}`, undefined, 'rgba(255,255,255,0.35)', 3);
      x.restore();
      x.strokeStyle = p.cizgi; x.lineWidth = 3; x.stroke(kapak);
    }
  }
  x.restore();
  // kilit
  if (acik < 0.5) {
    x.save(); x.globalAlpha = 1 - acik * 2;
    yol(x, 'M-8 -50 L8 -50 L8 -32 C8 -28 -8 -28 -8 -32 Z', dikey(x, -50, -28, ton(p.kilit, 0.3), p.kilit), p.kusakCizgi, 2);
    yol(x, 'M0 -44 L0 -36', undefined, p.kusakCizgi, 2.5);
    elips(x, 0, -44, 2.4, 2.4, p.kusakCizgi);
    x.restore();
  }
  if (lanet) {
    const n = 0.5 + 0.5 * Math.sin(t * 2.4);
    x.save(); x.shadowColor = '#c27bff'; x.shadowBlur = 6 + 8 * n;
    ducktorIsareti(x, 0, -18, 1.1, `rgba(220,190,255,${0.7 + 0.3 * n})`, '#14081f');
    x.restore();
  }
  // parıltılar
  if (acik > 0) {
    for (let i = 0; i < 7; i++) {
      const q = (t * 0.6 + i / 7) % 1;
      const px = (sr(i) - 0.5) * 70 + Math.sin(q * 5 + i) * 6, py = -48 - q * 60 * acik;
      x.save(); x.globalAlpha = acik * Math.sin(q * Math.PI);
      parilti(x, px, py, 3 + sr(i + 3) * 4, i % 2 ? '#ffffff' : p.isik);
      x.restore();
    }
  } else if (tur === 'altin' || tur === 'gumus') {
    pirilti(x, t, 34, -58, 6, 0); pirilti(x, t, -38, -20, 4, 2.2);
  }
  x.restore();
}

/* ------------------------------------------------------------ hikâye eşyaları ------------------------------------------------------------ */

const karaKazan: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 50);
  // borular (arkada)
  yol(x, 'M-40 -60 L-40 -92 L-14 -92', undefined, '#2a2d33', 8);
  yol(x, 'M-40 -60 L-40 -92 L-14 -92', undefined, '#5d636c', 4);
  yol(x, 'M42 -56 L42 -84 C42 -94 30 -94 26 -94 L18 -94', undefined, '#2a2d33', 8);
  yol(x, 'M42 -56 L42 -84 C42 -94 30 -94 26 -94 L18 -94', undefined, '#5d636c', 4);
  // ayaklar
  for (const kx of [-30, 30]) yol(x, `M${kx - 4} -10 L${kx * 1.25} 0 L${kx * 1.25 + (kx > 0 ? -8 : 8)} 0 L${kx + 4} -10 Z`, '#1c1d22', '#0a0a0c', 2);
  // gövde
  const govde = 'M-44 -54 C-48 -30 -36 -8 0 -8 C36 -8 48 -30 44 -54 Z';
  yol(x, govde, dikey(x, -54, -8, '#3c3f48', '#1d1e24', '#0d0d10'), '#050507', 3);
  // perçinler
  for (let i = 0; i < 7; i++) elips(x, -36 + i * 12, -40 + Math.abs(i - 3) * 1.6, 1.8, 1.8, '#6b707a');
  // 4 vana
  const vanaR = ['#ff6a2b', '#4fb4ff', '#7ee07a', '#f3c969'];
  for (let i = 0; i < 4; i++) {
    const vx = -27 + i * 18, vy = -26 + Math.abs(i - 1.5) * 2;
    yol(x, `M${vx} ${vy + 6} L${vx} ${vy}`, undefined, '#5d636c', 3);
    x.save(); x.translate(vx, vy); x.rotate(t * (i % 2 ? -0.8 : 0.8));
    elips(x, 0, 0, 6, 6, vanaR[i], '#050507', 2);
    yol(x, 'M-6 0 L6 0 M0 -6 L0 6', undefined, '#050507', 1.6);
    x.restore();
    elips(x, vx, vy, 1.6, 1.6, '#050507');
  }
  // ağız + yeşil sıvı
  elips(x, 0, -54, 44, 9, '#0d0d10', '#050507', 3);
  x.save(); elips(x, 0, -54, 40, 7);
  x.clip();
  elips(x, 0, -53, 40, 7, dikey(x, -60, -46, '#c8ff6a', '#3fbf3a'));
  for (let i = 0; i < 5; i++) {
    const q = (t * 1.2 + i / 5) % 1;
    elips(x, -28 + i * 14, -54, 3 + q * 4, 2 + q * 2, `rgba(220,255,160,${1 - q})`);
  }
  x.restore();
  elips(x, 0, -54, 44, 9, undefined, '#5d636c', 2);
  hale(x, 0, -60, 50, '#8aff5a', 0.35 + 0.1 * Math.sin(t * 3));
  // fokurdayan kabarcıklar
  for (let i = 0; i < 6; i++) {
    const q = (t * 0.7 + i / 6) % 1;
    const bx = (sr(i) - 0.5) * 60 + Math.sin(q * 6 + i) * 4, by = -58 - q * 34, br = 3 + sr(i + 3) * 4;
    x.save(); x.globalAlpha = 1 - q;
    elips(x, bx, by, br, br, 'rgba(160,255,120,0.4)', '#b6ff8a', 1.5);
    elips(x, bx - br * 0.35, by - br * 0.35, br * 0.25, br * 0.25, '#fff');
    x.restore();
  }
  yol(x, 'M-34 -46 C-36 -34 -30 -22 -22 -16', undefined, 'rgba(255,255,255,0.18)', 4);
  ducktorIsareti(x, 0, -14, 0.7, '#8a8f99', '#050507');
};

const vakMektubu: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 40);
  x.save(); x.translate(0, -36 + Math.sin(t * 1.5) * 2); x.rotate(-0.08 + Math.sin(t * 1.2) * 0.03);
  yol(x, 'M-44 -28 L44 -28 L44 28 L-44 28 Z', dikey(x, -28, 28, '#fff8e6', '#ecd9ae'), '#6b5232', 2.5);
  yol(x, 'M-44 -28 L0 6 L44 -28', 'rgba(220,196,150,0.6)', '#6b5232', 2.5);
  yol(x, 'M-44 28 L-10 0 M44 28 L10 0', undefined, 'rgba(107,82,50,0.5)', 2);
  // ördek mühür
  elips(x, 0, 6, 13, 13, dikey(x, -7, 19, '#e64a3a', '#9a1f16'), '#5a0e08', 2);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; elips(x, Math.cos(a) * 13, 6 + Math.sin(a) * 13, 2.6, 2.6, '#c4302a'); }
  yol(x, 'M-6 8 C-7 0 -1 -2 2 1 L8 1 C9 3 7 4 5 4 L2 4 C3 9 0 11 -3 11 C-6 11 -6 9 -6 8 Z', '#ffd0c8');
  elips(x, -1, 2, 1, 1, '#5a0e08');
  yol(x, 'M-6 2 C-4 -2 -1 -3 2 -2', undefined, 'rgba(255,255,255,0.5)', 1.5);
  x.restore();
};

const ducktorAfisi: Cizici = (x, o) => {
  const t = o.t;
  x.save(); x.translate(0, -44); x.rotate(Math.sin(t * 1.1) * 0.03);
  yol(x, 'M-36 -44 L36 -44 L38 -8 L34 40 L-34 42 L-38 6 Z', dikey(x, -44, 42, '#f6e7c0', '#dcc28a'), '#6b5232', 2.5);
  // yırtık köşe
  yol(x, 'M34 40 L26 34 L30 28 L38 30', '#c6a868', '#6b5232', 1.5);
  // raptiye
  elips(x, 0, -40, 4, 4, '#d9443a', '#5a0e08', 1.5);
  x.fillStyle = '#7a1f16'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = 'bold 13px sans-serif'; x.fillText('KAYIP', 0, -28);
  x.font = 'bold 11px sans-serif'; x.fillText('DENEY!', 0, -15);
  // çizim çerçevesi
  yol(x, 'M-26 -6 L26 -6 L26 26 L-26 26 Z', 'rgba(255,255,255,0.35)', '#6b5232', 1.5);
  // alev
  yol(x, 'M-12 22 C-22 16 -18 4 -12 -2 C-12 4 -8 6 -6 4 C-6 12 -2 16 -12 22 Z', '#ff8a3a', '#7a2410', 1.6);
  // damla
  x.save(); damlaYolu(x, 12, -2, 22, 14); x.fillStyle = '#6cb4f5'; x.fill(); x.strokeStyle = '#1d5a9c'; x.lineWidth = 1.6; x.stroke(); x.restore();
  elips(x, -14, 10, 1, 1.4, '#3a1206'); elips(x, -10, 10, 1, 1.4, '#3a1206');
  elips(x, 10, 13, 1, 1.4, '#123a66'); elips(x, 14, 13, 1, 1.4, '#123a66');
  yol(x, 'M-2 10 L2 10', undefined, '#6b5232', 1.2);
  x.font = 'bold 7px sans-serif'; x.fillStyle = MUREKKEP; x.fillText('ÖDÜL: 100', 0, 34);
  x.restore();
};

const defter: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 42);
  x.save(); x.translate(0, -30);
  // sayfalar kenarı
  yol(x, 'M-40 -26 L36 -30 L38 20 L-38 24 Z', '#f4ecd8', '#6b5a40', 2);
  for (let i = 0; i < 3; i++) yol(x, `M${-38 + i} ${22 + i * 2} L${38 + i} ${18 + i * 2}`, undefined, '#b8a882', 1.2);
  // kapak
  yol(x, 'M-42 -30 L36 -34 L36 18 L-42 22 Z', dikey(x, -34, 22, '#3e7a5c', '#1f4634'), '#0f2219', 2.5);
  yol(x, 'M-42 -30 L-34 -30.4 L-34 21.6 L-42 22 Z', '#16301f');
  // kayış + toka
  yol(x, 'M14 -33 L22 -33.4 L22 18.6 L14 19 Z', '#6b3e1e', '#2e1608', 1.5);
  yol(x, 'M12 -6 L24 -6.4 L24 2 L12 2.4 Z', '#d9a441', '#6b4a10', 1.5);
  // ördek amblemi + soru işareti
  ducktorIsareti(x, -12, -6, 0.9, '#d9c38a', '#0f2219');
  x.fillStyle = 'rgba(217,195,138,0.8)'; x.font = 'bold 10px serif'; x.textAlign = 'center'; x.fillText('?', -12, 16);
  yol(x, 'M-30 -26 L30 -29', undefined, 'rgba(255,255,255,0.25)', 2.5);
  // dışarı sarkan ayraç
  const s = Math.sin(t * 2) * 2;
  yol(x, `M-2 20 L-2 32 L1 ${29 + s} L4 32 L4 20`, '#c4302a', '#5a0e08', 1.2);
  x.restore();
};

const haritaParcasi: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 40);
  x.save(); x.translate(0, -40 + Math.sin(t * 1.4) * 2); x.rotate(0.06);
  const d = 'M-40 -30 L-26 -34 L-18 -28 L-4 -36 L12 -30 L26 -36 L40 -28 L36 -10 L42 6 L34 22 L38 32 L20 30 L6 36 L-10 30 L-24 36 L-38 28 L-34 10 L-42 -6 Z';
  yol(x, d, dikey(x, -36, 36, '#f4e2b0', '#d8b874'), '#6b5232', 2.5);
  x.save(); x.clip(yolAl(d));
  hale(x, -30, 26, 30, '#a07a3a', 0.4); hale(x, 34, -28, 24, '#a07a3a', 0.4);
  // yol (kesik çizgi), dağlar, su
  x.setLineDash([4, 4]);
  yol(x, 'M-34 18 C-20 10 -16 -10 0 -6 C14 -2 12 14 24 12', undefined, '#9a2a1e', 2);
  x.setLineDash([]);
  yol(x, 'M-30 -8 L-24 -20 L-18 -8 Z M-20 -8 L-14 -16 L-8 -8 Z', '#a08a6a', '#5a4632', 1.4);
  yol(x, 'M8 22 C14 18 20 26 26 22 C30 20 34 24 36 22', undefined, '#4a8ac8', 2);
  // X işareti (atan)
  const n = 1 + Math.sin(t * 4) * 0.12;
  x.save(); x.translate(24, 12); x.scale(n, n);
  yol(x, 'M-5 -5 L5 5 M5 -5 L-5 5', undefined, '#c4302a', 3);
  x.restore();
  // pusula
  x.save(); x.translate(26, -18);
  elips(x, 0, 0, 7, 7, 'rgba(255,255,255,0.3)', '#5a4632', 1.2);
  yol(x, 'M0 -6 L2 0 L0 6 L-2 0 Z', '#5a4632');
  yol(x, 'M0 -6 L2 0 L-2 0 Z', '#c4302a');
  x.restore();
  x.restore();
  x.restore();
};

const simyaTezgahi: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 48);
  // üçayak
  yol(x, 'M-30 0 L-20 -40 M30 0 L20 -40 M0 2 L0 -38', undefined, '#4a3220', 5);
  yol(x, 'M-24 -18 L24 -18', undefined, '#4a3220', 3.5);
  // ateş
  const f = Math.sin(t * 8) * 2;
  hale(x, 0, -34, 26, '#ffa040', 0.6);
  yol(x, `M-12 -28 C-14 -36 -6 -40 -4 ${-48 + f} C0 -40 4 -44 6 ${-50 - f} C10 -42 16 -36 12 -28 Z`, dikey(x, -50, -28, '#ffe08a', '#ff7a2b'), '#b8361a', 1.6);
  // kazan
  yol(x, 'M-32 -76 C-36 -54 -22 -40 0 -40 C22 -40 36 -54 32 -76 Z', dikey(x, -76, -40, '#c08050', '#8a4e24', '#4e2a10'), '#2e1608', 3);
  yol(x, 'M-34 -76 L34 -76 L34 -71 L-34 -71 Z', '#d9a441', '#6b4a10', 2);
  yol(x, 'M-24 -66 C-26 -58 -22 -50 -16 -46', undefined, 'rgba(255,255,255,0.35)', 3);
  // pembe-mavi sıvı
  elips(x, 0, -76, 30, 5, dikey(x, -81, -71, '#ffc0e0', '#b07af0'));
  for (let i = 0; i < 4; i++) {
    const q = (t * 0.8 + i / 4) % 1;
    const bx = (sr(i) - 0.5) * 40, by = -78 - q * 22, br = 2.5 + sr(i + 2) * 3;
    x.save(); x.globalAlpha = 1 - q; elips(x, bx, by, br, br, 'rgba(255,220,250,0.4)', '#f0c8ff', 1.4); x.restore();
  }
  // karıştırma kaşığı
  x.save(); x.translate(8, -78); x.rotate(0.5 + Math.sin(t * 2) * 0.2);
  yol(x, 'M0 0 L0 -28', undefined, '#7a4d24', 4);
  x.restore();
  pirilti(x, t, -30, -92, 5, 0, '#ffe0f4');
};

const mekanikOrdek: Cizici = (x, o) => {
  const t = o.t;
  golge(x, 50, 6);
  // gövde silueti
  const govde = 'M-48 -6 C-52 -30 -40 -48 -14 -50 L6 -50 C6 -60 2 -66 6 -76 C12 -92 36 -92 40 -76 C42 -68 38 -62 34 -58 C38 -52 44 -44 46 -30 C48 -14 42 -6 30 -6 Z';
  const g = dikey(x, -92, -6, '#5a6676', '#363f4c', '#1e242d');
  yol(x, govde, g, '#0c1016', 3);
  // gaga
  yol(x, 'M38 -80 L52 -76 L38 -70 Z', '#c48a12', '#3a2804', 2);
  // perçin çizgileri, paneller
  yol(x, 'M-40 -30 C-20 -34 10 -34 40 -30 M-30 -44 L-30 -8 M0 -48 L0 -8 M28 -44 L28 -8', undefined, 'rgba(12,16,22,0.6)', 1.6);
  for (let i = 0; i < 9; i++) elips(x, -40 + i * 10, -29 + Math.abs(i - 4) * 0.3, 1.2, 1.2, '#8a96a8');
  // yanan pencereler
  const pen: [number, number][] = [[-38, -40], [-20, -40], [-10, -20], [-38, -20], [12, -40], [12, -20], [36, -18]];
  pen.forEach(([px, py], i) => {
    const yanik = Math.sin(t * 0.7 + i * 2.1) > -0.6;
    if (yanik) hale(x, px + 3, py + 4, 10, '#ffd36b', 0.5);
    yol(x, `M${px} ${py} L${px + 7} ${py} L${px + 7} ${py + 8} L${px} ${py + 8} Z`, yanik ? '#ffe39a' : '#2a303a', '#0c1016', 1.4);
    yol(x, `M${px + 3.5} ${py} L${px + 3.5} ${py + 8}`, undefined, '#0c1016', 0.8);
  });
  // göz (yuvarlak pencere)
  const gn = 0.5 + 0.5 * Math.sin(t * 2);
  hale(x, 24, -76, 12, '#8aff5a', 0.5 * gn + 0.3);
  elips(x, 24, -76, 5, 5, `rgba(180,255,140,${0.7 + 0.3 * gn})`, '#0c1016', 2);
  // kapı
  yol(x, 'M-6 -6 L-6 -18 C-6 -24 6 -24 6 -18 L6 -6 Z', '#6b3e1e', '#0c1016', 1.6);
  // baca + duman
  yol(x, 'M-30 -48 L-30 -64 L-22 -64 L-22 -48 Z', '#2a303a', '#0c1016', 2);
  for (let i = 0; i < 3; i++) {
    const q = (t * 0.35 + i / 3) % 1;
    x.save(); x.globalAlpha = 0.5 * (1 - q);
    elips(x, -26 + Math.sin(q * 5 + i) * 5 - q * 10, -68 - q * 26, 4 + q * 8, 3 + q * 6, '#8a8f99'); x.restore();
  }
  // kanat dişlisi
  disli(x, -14, -26, 10, 8, t * 0.6, '#8a7440', '#2a2010');
};

export const ESYA_CIZ: Record<string, Cizici> = { karaKazan, vakMektubu, ducktorAfisi, defter, haritaParcasi, simyaTezgahi, mekanikOrdek };
