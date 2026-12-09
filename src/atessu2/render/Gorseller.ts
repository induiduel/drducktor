/**
 * Oyunun bütün görselleri: TextureBaker'a pişirme tarifleri. Her şey dünya biriminde çizilir; baker tam cihaz
 * çözünürlüğüne ölçekler. Gradyan, parıltı (shadowBlur) ve gölgeler burada bir kez hesaplanır.
 */
import type { BolumTanim } from '../levels';
import { SIVI_UST, TILE } from '../entities/Varliklar';
import type { TextureBaker } from './TextureBaker';

/** belirlenimci küçük rastgele (yalnız pişirmede) */
function tohum(n: number): () => number {
  let s = n >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export const RENK = {
  kor: 0xff8a2a, damla: 0x4cc3ff, lav: 0xff6a1a, su: 0x3aa8ff, zehir: 0x7dff4a, mesale: 0xffa040,
  grup: [0xffffff, 0xffd34a, 0xc07cff, 0x4ae0d0, 0xff7ab8, 0xffd34a, 0xc07cff, 0x4ae0d0],
};

const SIVI: Record<string, [string, string, string, string]> = {
  lav: ['#fff0a0', '#ffb030', '#ff5a14', '#a8200a'],
  su: ['#e0fbff', '#7fd8ff', '#2c8fe6', '#123f99'],
  zehir: ['#efffc0', '#a8ff5a', '#4cc22a', '#1d5a12'],
};

/** havuz hücresi: yüzey hücresinde üst SIVI_UST birim boş; derinlere doğru koyulaşan, ışık hüzmeli sıvı */
function havuzHucre(c: CanvasRenderingContext2D, tur: string, ust: boolean, kenar = 0): void {
  const [a, b, d, e] = SIVI[tur];
  const y0 = ust ? SIVI_UST : 0;
  const g = c.createLinearGradient(0, y0, 0, TILE);
  if (ust) { g.addColorStop(0, b); g.addColorStop(0.3, d); g.addColorStop(1, e); } else { g.addColorStop(0, d); g.addColorStop(1, e); }
  c.fillStyle = g; c.fillRect(-1, y0, TILE + 2, TILE - y0 + 1);
  const r = tohum(tur.length * 7 + (ust ? 1 : 2));
  // ışık hüzmeleri ve asılı kabarcık/parıltılar
  c.save(); c.globalAlpha = tur === 'lav' ? 0.22 : 0.14; c.fillStyle = a;
  for (let i = 0; i < 2; i++) { const x = r() * TILE; c.beginPath(); c.moveTo(x, y0); c.lineTo(x + 5, y0); c.lineTo(x + 1, TILE); c.lineTo(x - 3, TILE); c.closePath(); c.fill(); }
  c.restore();
  for (let i = 0; i < 6; i++) { c.fillStyle = tur === 'lav' ? 'rgba(255,230,120,0.35)' : 'rgba(255,255,255,0.22)'; c.beginPath(); c.arc(r() * TILE, y0 + 3 + r() * (TILE - y0 - 4), 0.6 + r() * 1.2, 0, 7); c.fill(); }
  if (tur === 'lav') { c.strokeStyle = 'rgba(120,20,0,0.5)'; c.lineWidth = 1; for (let i = 0; i < 2; i++) { c.beginPath(); const y = y0 + 6 + r() * 14; c.moveTo(0, y); c.bezierCurveTo(10, y + 4, 22, y - 4, 32, y + 1); c.stroke(); } }
  if (ust) { c.fillStyle = a; c.globalAlpha = 0.9; c.fillRect(-1, y0, TILE + 2, 1.4); c.globalAlpha = 1; }
  // kaya duvarına değen kenarlar: iç gölge, yüzeyde kıvrılan menisküs, dipte koyulaşma (sert dikdörtgen geçişi yumuşatır)
  const ic = (x0: number, x1: number) => { const k = c.createLinearGradient(x0, 0, x1, 0); k.addColorStop(0, 'rgba(0,0,0,0.55)'); k.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = k; c.fillRect(Math.min(x0, x1), y0, 8, TILE - y0 + 1); };
  if (kenar & 1) { ic(0, 8); if (ust) { c.strokeStyle = a; c.globalAlpha = 0.85; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0.6, y0 - 2.2); c.quadraticCurveTo(1.5, y0 + 0.6, 7, y0 + 0.7); c.stroke(); c.globalAlpha = 1; } }
  if (kenar & 2) { ic(TILE, TILE - 8); if (ust) { c.strokeStyle = a; c.globalAlpha = 0.85; c.lineWidth = 1.2; c.beginPath(); c.moveTo(TILE - 0.6, y0 - 2.2); c.quadraticCurveTo(TILE - 1.5, y0 + 0.6, TILE - 7, y0 + 0.7); c.stroke(); c.globalAlpha = 1; } }
  if (kenar & 4) { const k = c.createLinearGradient(0, TILE - 9, 0, TILE); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(1, 'rgba(0,0,0,0.5)'); c.fillStyle = k; c.fillRect(-1, TILE - 9, TILE + 2, 10); }
}

function radyal(c: CanvasRenderingContext2D, w: number, h: number, duraklar: [number, string][]): void {
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  for (const [o, r] of duraklar) g.addColorStop(o, r);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}

/** Kor: alev gövde; (17, 40) ayak ortası */
function kor(c: CanvasRenderingContext2D): void {
  c.save();
  c.shadowColor = 'rgba(255,110,20,0.9)'; c.shadowBlur = 7;
  c.beginPath();
  c.moveTo(17, 3);
  c.bezierCurveTo(24, 11, 31, 17, 31, 28);
  c.bezierCurveTo(31, 36, 25, 41, 17, 41);
  c.bezierCurveTo(9, 41, 3, 36, 3, 28);
  c.bezierCurveTo(3, 20, 8, 15, 11, 9);
  c.bezierCurveTo(12, 14, 14, 15, 15, 13);
  c.bezierCurveTo(15, 9, 16, 6, 17, 3);
  const g = c.createRadialGradient(17, 30, 1, 17, 28, 20);
  g.addColorStop(0, '#fffbd8'); g.addColorStop(0.32, '#ffd64a'); g.addColorStop(0.68, '#ff7a1a'); g.addColorStop(1, '#d42a12');
  c.fillStyle = g; c.fill();
  c.restore();
  c.strokeStyle = 'rgba(120,20,0,0.35)'; c.lineWidth = 0.8; c.stroke();
  c.save(); c.clip();
  const ic = c.createRadialGradient(17, 33, 0, 17, 31, 11); ic.addColorStop(0, 'rgba(255,255,235,0.9)'); ic.addColorStop(1, 'rgba(255,240,160,0)');
  c.fillStyle = ic; c.fillRect(0, 0, 34, 44);
  const rk = tohum(5);
  for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(255,${200 + Math.floor(rk() * 55)},120,${0.25 + rk() * 0.4})`; c.beginPath(); c.arc(5 + rk() * 24, 10 + rk() * 28, 0.4 + rk() * 0.9, 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(255,230,150,0.5)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(9, 26); c.quadraticCurveTo(12, 16, 17, 9); c.stroke();
  c.restore();
  c.fillStyle = 'rgba(255,70,40,0.35)'; c.beginPath(); c.ellipse(9, 33, 2.4, 1.4, 0, 0, 7); c.ellipse(25, 33, 2.4, 1.4, 0, 0, 7); c.fill();
  c.strokeStyle = '#5a1600'; c.lineWidth = 1.1; c.lineCap = 'round';
  c.beginPath(); c.arc(17, 33.5, 2.4, 0.2, Math.PI - 0.2); c.stroke();
}

/** Damla: su damlası gövde; (17, 40) ayak ortası */
function damla(c: CanvasRenderingContext2D): void {
  c.save();
  c.shadowColor = 'rgba(40,150,255,0.85)'; c.shadowBlur = 7;
  c.beginPath();
  c.moveTo(17, 4);
  c.bezierCurveTo(22, 13, 31, 20, 31, 29);
  c.bezierCurveTo(31, 37, 25, 41, 17, 41);
  c.bezierCurveTo(9, 41, 3, 37, 3, 29);
  c.bezierCurveTo(3, 20, 12, 13, 17, 4);
  const g = c.createRadialGradient(13, 25, 1, 17, 28, 20);
  g.addColorStop(0, '#f2feff'); g.addColorStop(0.3, '#9be6ff'); g.addColorStop(0.7, '#3aa6f0'); g.addColorStop(1, '#1652c0');
  c.fillStyle = g; c.fill();
  c.restore();
  c.strokeStyle = 'rgba(10,40,110,0.35)'; c.lineWidth = 0.8; c.stroke();
  c.save(); c.clip();
  const kn = c.createLinearGradient(31, 20, 22, 30); kn.addColorStop(0, 'rgba(200,245,255,0.55)'); kn.addColorStop(1, 'rgba(200,245,255,0)');
  c.fillStyle = kn; c.fillRect(0, 0, 34, 44);
  c.strokeStyle = 'rgba(220,250,255,0.35)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(17, 35, 10, 4, 0, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
  const rd = tohum(9);
  for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.5; c.beginPath(); c.arc(8 + rd() * 18, 18 + rd() * 18, 0.6 + rd() * 1.1, 0, 7); c.stroke(); }
  c.restore();
  c.fillStyle = 'rgba(255,90,140,0.25)'; c.beginPath(); c.ellipse(9, 34, 2.4, 1.4, 0, 0, 7); c.ellipse(25, 34, 2.4, 1.4, 0, 0, 7); c.fill();
  c.strokeStyle = '#0d2c66'; c.lineWidth = 1.1; c.lineCap = 'round';
  c.beginPath(); c.arc(17, 34.5, 2.4, 0.2, Math.PI - 0.2); c.stroke();
}

function alev(c: CanvasRenderingContext2D, w: number, h: number): void {
  c.beginPath();
  c.moveTo(w / 2, 0);
  c.bezierCurveTo(w * 0.8, h * 0.35, w, h * 0.6, w * 0.85, h * 0.82);
  c.bezierCurveTo(w * 0.7, h, w * 0.3, h, w * 0.15, h * 0.82);
  c.bezierCurveTo(0, h * 0.6, w * 0.2, h * 0.35, w / 2, 0);
  const g = c.createRadialGradient(w / 2, h * 0.72, 0.5, w / 2, h * 0.65, h * 0.55);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#fff0b0'); g.addColorStop(0.75, '#ffffffaa'); g.addColorStop(1, '#ffffff00');
  c.fillStyle = g; c.fill();
}

/** kırpılmış şeklin içinde kenarlardan içe koyulaşma (ortam kapanması) */
function kenarKapanma(c: CanvasRenderingContext2D, w: number, h: number, d: number, a: number): void {
  const k = (x0: number, y0: number, x1: number, y1: number) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); };
  k(0, 0, d, 0); k(w, 0, w - d, 0); k(0, h, 0, h - d); k(0, 0, 0, d * 0.6);
}

/** ince lekeler: gözenek/çizik için küçük yarı saydam noktalar */
function benek(c: CanvasRenderingContext2D, r: () => number, n: number, x: number, y: number, w: number, h: number, acik: string, koyu: string, boy = 1): void {
  for (let i = 0; i < n; i++) { c.fillStyle = r() < 0.5 ? acik : koyu; c.beginPath(); c.ellipse(x + r() * w, y + r() * h, (0.3 + r() * 0.8) * boy, (0.2 + r() * 0.6) * boy, r() * 3, 0, 7); c.fill(); }
}

/** ahşap damarı: hafif dalgalı uzun çizgiler + budak */
function damar(c: CanvasRenderingContext2D, r: () => number, x: number, y: number, w: number, h: number, n: number, yatay = true): void {
  c.lineWidth = 0.45;
  for (let i = 0; i < n; i++) {
    c.strokeStyle = r() < 0.6 ? 'rgba(40,20,8,0.35)' : 'rgba(255,215,160,0.14)';
    const p = (i + 0.3 + r() * 0.4) / n, f = r() * 6, gen = 0.4 + r() * 0.8;
    c.beginPath();
    for (let t = 0; t <= 1.001; t += 0.125) {
      const ax = yatay ? x + t * w : x + p * w + Math.sin(t * 7 + f) * gen;
      const ay = yatay ? y + p * h + Math.sin(t * 7 + f) * gen : y + t * h;
      if (t === 0) c.moveTo(ax, ay); else c.lineTo(ax, ay);
    }
    c.stroke();
  }
  const bx = x + w * (0.2 + r() * 0.6), by = y + h * (0.2 + r() * 0.6);
  c.fillStyle = 'rgba(40,18,6,0.45)'; c.beginPath(); c.ellipse(bx, by, yatay ? 1.6 : 0.9, yatay ? 0.9 : 1.6, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(40,18,6,0.25)'; c.beginPath(); c.ellipse(bx, by, yatay ? 2.8 : 1.6, yatay ? 1.6 : 2.8, 0, 0, 7); c.stroke();
}

/** perçin: koyu taban, metal gövde, sıcak parıltı */
function percin(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.arc(x + 0.3, y + 0.4, r * 1.1, 0, 7); c.fill();
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, 0, x, y, r); g.addColorStop(0, '#fff0c8'); g.addColorStop(0.35, '#d8a860'); g.addColorStop(0.8, '#7a5428'); g.addColorStop(1, '#4a3018');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}

function elmas(c: CanvasRenderingContext2D, acik: string, orta: string, koyu: string): void {
  c.save();
  c.shadowColor = orta; c.shadowBlur = 6;
  c.beginPath(); c.moveTo(11, 2); c.lineTo(20, 9); c.lineTo(11, 21); c.lineTo(2, 9); c.closePath();
  const g = c.createLinearGradient(2, 2, 20, 21); g.addColorStop(0, acik); g.addColorStop(0.35, orta); g.addColorStop(0.75, koyu); g.addColorStop(1, koyu);
  c.fillStyle = g; c.fill(); c.restore();
  c.save(); c.clip();
  // taç yüzleri (üst) ve köşk yüzleri (alt): farklı ışık değerleri
  const yuz = (pts: number[], renk: string) => { c.fillStyle = renk; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
  yuz([11, 2, 15, 9, 7, 9], 'rgba(255,255,255,0.55)');
  yuz([2, 9, 7, 9, 11, 2], 'rgba(255,255,255,0.3)');
  yuz([15, 9, 20, 9, 11, 2], 'rgba(0,0,0,0.12)');
  yuz([2, 9, 7, 9, 11, 21], 'rgba(255,255,255,0.2)');
  yuz([7, 9, 11, 21, 11, 9], 'rgba(255,255,255,0.08)');
  yuz([15, 9, 20, 9, 11, 21], 'rgba(0,0,0,0.28)');
  // iç kırılma ışığı
  const ic = c.createRadialGradient(9, 12, 0, 9, 12, 7); ic.addColorStop(0, 'rgba(255,255,255,0.55)'); ic.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = ic; c.fillRect(0, 0, 22, 23);
  c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 0.4;
  c.beginPath(); c.moveTo(7, 9); c.lineTo(11, 21); c.moveTo(15, 9); c.lineTo(11, 21); c.moveTo(11, 9); c.lineTo(11, 21); c.moveTo(2, 9); c.lineTo(20, 9); c.stroke();
  c.restore();
  // kenar vurgusu yalnız ışık tarafında
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(2.4, 9); c.lineTo(11, 2.3); c.lineTo(15, 5.4); c.stroke();
  c.save(); c.shadowColor = '#fff'; c.shadowBlur = 2; c.fillStyle = '#fff';
  c.beginPath(); c.moveTo(8, 4.6); c.lineTo(8.5, 6); c.lineTo(10, 6.4); c.lineTo(8.5, 6.8); c.lineTo(8, 8.2); c.lineTo(7.5, 6.8); c.lineTo(6, 6.4); c.lineTo(7.5, 6); c.closePath(); c.fill(); c.restore();
}

function kapiCerceve(c: CanvasRenderingContext2D, renk: string, koyu: string): void {
  // 40 × 70: iç kemer 7..33, taban 68
  const dis = () => { c.beginPath(); c.moveTo(2, 68); c.lineTo(2, 20); c.arc(20, 20, 18, Math.PI, 0); c.lineTo(38, 68); c.closePath(); };
  c.save(); c.shadowColor = renk; c.shadowBlur = 7; c.fillStyle = '#3a2c24'; dis(); c.fill(); c.restore();
  // taş kemer gövdesi
  c.save();
  c.beginPath(); c.moveTo(2, 68); c.lineTo(2, 20); c.arc(20, 20, 18, Math.PI, 0); c.lineTo(38, 68); c.lineTo(33, 68); c.lineTo(33, 22); c.arc(20, 22, 13, 0, Math.PI, true); c.lineTo(7, 68); c.closePath(); c.clip();
  const g = c.createLinearGradient(0, 0, 40, 0); g.addColorStop(0, '#5e4a3e'); g.addColorStop(0.15, '#8e7462'); g.addColorStop(0.45, '#a88c74'); g.addColorStop(0.8, '#6e5648'); g.addColorStop(1, '#46362c');
  c.fillStyle = g; c.fillRect(0, 0, 40, 70);
  const r = tohum(renk.length * 31 + renk.charCodeAt(1));
  // taş blok derzleri: kemer üzerinde ışınsal, ayaklarda yatay
  c.lineWidth = 0.7;
  for (let i = 1; i < 7; i++) { const a = Math.PI + (i / 7) * Math.PI, cx = Math.cos(a), sy = Math.sin(a);
    c.strokeStyle = 'rgba(30,18,12,0.55)'; c.beginPath(); c.moveTo(20 + cx * 13, 22 + sy * 13); c.lineTo(20 + cx * 18, 20 + sy * 18); c.stroke();
    c.strokeStyle = 'rgba(255,225,190,0.18)'; c.beginPath(); c.moveTo(20.6 + cx * 13, 22.6 + sy * 13); c.lineTo(20.6 + cx * 18, 20.6 + sy * 18); c.stroke(); }
  for (let y = 30; y < 68; y += 9) for (const [x0, x1] of [[2, 7], [33, 38]]) {
    c.strokeStyle = 'rgba(30,18,12,0.55)'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
    c.strokeStyle = 'rgba(255,225,190,0.16)'; c.beginPath(); c.moveTo(x0, y + 0.8); c.lineTo(x1, y + 0.8); c.stroke(); }
  benek(c, r, 70, 0, 0, 40, 70, 'rgba(255,230,200,0.12)', 'rgba(20,10,6,0.3)', 0.8);
  // çatlak ve yosun
  c.strokeStyle = 'rgba(20,10,6,0.55)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(35, 40); c.lineTo(36.5, 44); c.lineTo(35.4, 47); c.lineTo(36.8, 51); c.stroke();
  for (let i = 0; i < 10; i++) { c.fillStyle = `rgba(${70 + r() * 30},${100 + r() * 30},50,${0.25 + r() * 0.25})`; c.beginPath(); c.arc(3 + r() * 4, 58 + r() * 10, 0.6 + r() * 1.2, 0, 7); c.fill(); }
  // ortam kapanması: iç kenar ve taban koyulaşır
  const ab = c.createLinearGradient(0, 56, 0, 70); ab.addColorStop(0, 'rgba(0,0,0,0)'); ab.addColorStop(1, 'rgba(0,0,0,0.45)'); c.fillStyle = ab; c.fillRect(0, 56, 40, 14);
  c.restore();
  // ışık tarafı kenar vurgusu
  c.strokeStyle = 'rgba(255,230,200,0.35)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(2.5, 66); c.lineTo(2.5, 20); c.arc(20, 20, 17.5, Math.PI, Math.PI * 1.55); c.stroke();
  // büyülü rün oyuğu: parlayan yay
  c.save(); c.shadowColor = renk; c.shadowBlur = 4; c.strokeStyle = renk; c.lineWidth = 1.2;
  c.beginPath(); c.arc(20, 20, 15.6, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 0.4; c.beginPath(); c.arc(20, 20, 15.6, Math.PI * 1.2, Math.PI * 1.5); c.stroke();
  // iç boşluk: derinliğe doğru koyulaşan
  c.save();
  c.beginPath(); c.moveTo(7, 68); c.lineTo(7, 22); c.arc(20, 22, 13, Math.PI, 0); c.lineTo(33, 68); c.closePath(); c.clip();
  c.fillStyle = koyu; c.fillRect(0, 0, 40, 70);
  const ig = c.createRadialGradient(20, 50, 2, 20, 46, 26); ig.addColorStop(0, 'rgba(255,255,255,0.06)'); ig.addColorStop(1, 'rgba(0,0,0,0.4)'); c.fillStyle = ig; c.fillRect(0, 0, 40, 70);
  c.restore();
  // kilit taşı: yüzlü, parlayan
  c.save(); c.shadowColor = renk; c.shadowBlur = 5;
  const kg = c.createLinearGradient(16, 1, 24, 10); kg.addColorStop(0, '#fff'); kg.addColorStop(0.3, renk); kg.addColorStop(1, koyu);
  c.fillStyle = kg; c.beginPath(); c.moveTo(20, 1); c.lineTo(24, 6); c.lineTo(20, 10.5); c.lineTo(16, 6); c.closePath(); c.fill(); c.restore();
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.moveTo(20, 1.4); c.lineTo(22, 6); c.lineTo(18, 6); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.moveTo(20, 10.3); c.lineTo(23.6, 6); c.lineTo(20, 6.5); c.closePath(); c.fill();
}

function kapiIc(c: CanvasRenderingContext2D, tur: 'kor' | 'damla'): void {
  // 26 × 46 panel: tahta kapı kanatları + simge
  const kor = tur === 'kor';
  c.save();
  c.beginPath(); c.moveTo(0, 46); c.lineTo(0, 13); c.arc(13, 13, 13, Math.PI, 0); c.lineTo(26, 46); c.closePath(); c.clip();
  const g = c.createLinearGradient(0, 0, 26, 0);
  if (kor) { g.addColorStop(0, '#4a1408'); g.addColorStop(0.3, '#8a3212'); g.addColorStop(0.55, '#a8461a'); g.addColorStop(1, '#3e1008'); }
  else { g.addColorStop(0, '#0a2250'); g.addColorStop(0.3, '#16508e'); g.addColorStop(0.55, '#2266aa'); g.addColorStop(1, '#081a40'); }
  c.fillStyle = g; c.fillRect(0, 0, 26, 46);
  const r = tohum(kor ? 61 : 67);
  // dikey tahtalar
  for (let x = 0; x < 26; x += 6.5) {
    damar(c, r, x + 0.5, 0, 5.5, 46, 3, false);
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x - 0.4, 0, 0.8, 46);
    c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(x + 0.4, 0, 0.6, 46);
  }
  // metal kuşaklar ve perçinler
  for (const y of [18, 38]) {
    const kg = c.createLinearGradient(0, y - 1.6, 0, y + 1.6); kg.addColorStop(0, '#8a7a68'); kg.addColorStop(0.4, '#4a3e34'); kg.addColorStop(1, '#22180f');
    c.fillStyle = kg; c.fillRect(0, y - 1.6, 26, 3.2);
    c.fillStyle = 'rgba(255,240,210,0.3)'; c.fillRect(0, y - 1.6, 26, 0.5);
    for (const x of [2.5, 9, 17, 23.5]) percin(c, x, y, 0.8);
  }
  // iç ışıma ve kenar kapanması
  const ig = c.createRadialGradient(13, 22, 0, 13, 22, 14); ig.addColorStop(0, kor ? 'rgba(255,170,60,0.35)' : 'rgba(120,210,255,0.35)'); ig.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = ig; c.fillRect(0, 0, 26, 46);
  kenarKapanma(c, 26, 46, 5, 0.5);
  c.restore();
  // simge: parlayan, iki tonlu, vurgulu
  c.save(); c.translate(13, 26);
  const sekil = () => { c.beginPath();
    if (kor) { c.moveTo(0, -8); c.bezierCurveTo(5, -2, 7, 2, 5, 6); c.bezierCurveTo(3, 9, -3, 9, -5, 6); c.bezierCurveTo(-7, 2, -3, -2, 0, -8); }
    else { c.moveTo(0, -8); c.bezierCurveTo(3, -3, 6, 1, 6, 4); c.bezierCurveTo(6, 8, 2, 9, 0, 9); c.bezierCurveTo(-2, 9, -6, 8, -6, 4); c.bezierCurveTo(-6, 1, -3, -3, 0, -8); } };
  c.shadowColor = kor ? '#ffb040' : '#9ae4ff'; c.shadowBlur = 6;
  const sg = c.createRadialGradient(-1, 3, 0, 0, 2, 9);
  if (kor) { sg.addColorStop(0, '#fffbe0'); sg.addColorStop(0.4, '#ffd050'); sg.addColorStop(1, '#ff7a1a'); } else { sg.addColorStop(0, '#f4ffff'); sg.addColorStop(0.4, '#9ae4ff'); sg.addColorStop(1, '#3a9af0'); }
  c.fillStyle = sg; sekil(); c.fill(); c.shadowBlur = 0;
  c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.ellipse(-2.4, 1.5, 0.9, 2.4, 0.3, 0, 7); c.fill();
  c.restore();
}

function kutu(c: CanvasRenderingContext2D): void {
  const r = tohum(77);
  c.save();
  c.beginPath(); c.roundRect(0.5, 0.5, 29, 29, 2.5); c.clip();
  const g = c.createLinearGradient(0, 0, 30, 30); g.addColorStop(0, '#a07a52'); g.addColorStop(0.45, '#7e5c3c'); g.addColorStop(1, '#4e3622');
  c.fillStyle = g; c.fillRect(0, 0, 30, 30);
  // yatay tahtalar + damar
  for (let y = 0; y < 30; y += 7.5) {
    damar(c, r, 0, y + 0.5, 30, 6.5, 4, true);
    c.fillStyle = 'rgba(30,16,6,0.55)'; c.fillRect(0, y - 0.5, 30, 1);
    c.fillStyle = 'rgba(255,225,180,0.14)'; c.fillRect(0, y + 0.5, 30, 0.6);
  }
  // çapraz destekler: hacimli kalaslar
  const kalas = (x0: number, y0: number, x1: number, y1: number) => {
    c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0)); const L = Math.hypot(x1 - x0, y1 - y0);
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, -1.6, L, 4);
    const kg = c.createLinearGradient(0, -2, 0, 2); kg.addColorStop(0, '#b08a5e'); kg.addColorStop(0.5, '#7a5634'); kg.addColorStop(1, '#4a301a');
    c.fillStyle = kg; c.fillRect(0, -2, L, 4);
    c.strokeStyle = 'rgba(40,20,6,0.35)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(0, -0.6); c.lineTo(L, -0.3); c.moveTo(0, 0.9); c.lineTo(L, 1.1); c.stroke();
    c.restore(); };
  kalas(4, 4, 26, 26); kalas(26, 4, 4, 26);
  // çerçeve: dört kenar kalası
  const cer = (x: number, y: number, w: number, h: number, dik: boolean) => {
    const kg = dik ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h); kg.addColorStop(0, '#c09868'); kg.addColorStop(0.45, '#8a6440'); kg.addColorStop(1, '#4a3018');
    c.fillStyle = kg; c.fillRect(x, y, w, h); };
  cer(0, 0, 30, 4.5, false); cer(0, 25.5, 30, 4.5, false); cer(0, 0, 4.5, 30, true); cer(25.5, 0, 4.5, 30, true);
  c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(4.5, 4.5, 21, 1); c.fillRect(4.5, 4.5, 1, 21);
  // metal köşe levhaları
  for (const [x, y, sx, sy] of [[0, 0, 1, 1], [30, 0, -1, 1], [0, 30, 1, -1], [30, 30, -1, -1]]) {
    c.save(); c.translate(x, y); c.scale(sx, sy);
    const mg = c.createLinearGradient(0, 0, 7, 7); mg.addColorStop(0, '#a8a098'); mg.addColorStop(0.5, '#5a544e'); mg.addColorStop(1, '#2e2a26');
    c.fillStyle = mg; c.beginPath(); c.moveTo(0, 0); c.lineTo(8, 0); c.lineTo(8, 2.5); c.lineTo(2.5, 2.5); c.lineTo(2.5, 8); c.lineTo(0, 8); c.closePath(); c.fill();
    c.restore();
    percin(c, x + sx * 3.4, y + sy * 3.4, 1.1);
  }
  benek(c, r, 40, 0, 0, 30, 30, 'rgba(255,230,190,0.12)', 'rgba(20,10,4,0.28)', 0.7);
  kenarKapanma(c, 30, 30, 3, 0.3);
  c.restore();
  // üst ışık kenarı (kontur yok; ton farkı)
  c.fillStyle = 'rgba(255,235,200,0.35)'; c.fillRect(2.5, 0.6, 25, 0.7);
}

export function platform(c: CanvasRenderingContext2D, w: number, h: number): void {
  const r = tohum(w * 31 + h * 7);
  c.save();
  c.beginPath(); c.roundRect(0.5, 0.5, w - 1, h - 1, 3); c.clip();
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a88a6e'); g.addColorStop(Math.min(0.5, 6 / h), '#7a6250'); g.addColorStop(0.55, '#5a4838'); g.addColorStop(1, '#3a2c22');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  // yatay ışık değişimi (blok blok ton farkı)
  for (let x = 0; x < w; x += 16) { c.fillStyle = `rgba(${r() < 0.5 ? '255,230,200' : '0,0,0'},${0.03 + r() * 0.07})`; c.fillRect(x, 0, 16, h); }
  // taş blok derzleri, üst/alt sırada kaydırmalı
  const sira = h > 20 ? Math.round(h / 16) : 1, sh = h / sira;
  for (let s = 0; s < sira; s++) {
    const y = s * sh;
    if (s > 0) { c.fillStyle = 'rgba(20,10,6,0.45)'; c.fillRect(0, y - 0.5, w, 1); c.fillStyle = 'rgba(255,225,190,0.12)'; c.fillRect(0, y + 0.5, w, 0.6); }
    for (let x = (s % 2 ? 8 : 16); x < w - 3; x += 16) {
      c.fillStyle = 'rgba(20,10,6,0.45)'; c.fillRect(x - 0.5, y + 2, 1, sh - 3);
      c.fillStyle = 'rgba(255,225,190,0.12)'; c.fillRect(x + 0.5, y + 2, 0.6, sh - 3);
    }
  }
  // gözenek, çatlak, yosun
  benek(c, r, Math.min(400, (w * h) / 14), 0, 3, w, h - 3, 'rgba(255,230,200,0.12)', 'rgba(15,8,4,0.3)', 0.8);
  c.strokeStyle = 'rgba(15,8,4,0.5)'; c.lineWidth = 0.5;
  for (let i = 0; i < Math.max(1, Math.round(w * h / 900)); i++) { let x = 4 + r() * (w - 8), y = 4 + r() * (h - 6); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (r() - 0.5) * 4; y += 1 + r() * 2.5; c.lineTo(x, y); } c.stroke(); }
  for (let i = 0; i < Math.round(w / 6); i++) { c.fillStyle = `rgba(${80 + r() * 40},${110 + r() * 40},50,${0.3 + r() * 0.3})`; c.beginPath(); c.ellipse(r() * w, h - 1 - r() * 3, 0.8 + r() * 1.6, 0.5 + r() * 0.8, 0, 0, 7); c.fill(); }
  // ortam kapanması: alt ve yanlar
  kenarKapanma(c, w, h, Math.min(6, w / 4), 0.35);
  const ab = c.createLinearGradient(0, h - Math.min(8, h / 2), 0, h); ab.addColorStop(0, 'rgba(0,0,0,0)'); ab.addColorStop(1, 'rgba(0,0,0,0.4)'); c.fillStyle = ab; c.fillRect(0, 0, w, h);
  c.restore();
  // üst yüz: ışık alan sıcak kenar şeridi + ince çimen/toz
  const ust = c.createLinearGradient(0, 0.5, 0, 4); ust.addColorStop(0, 'rgba(255,235,190,0.75)'); ust.addColorStop(0.4, 'rgba(230,190,120,0.35)'); ust.addColorStop(1, 'rgba(230,190,120,0)');
  c.fillStyle = ust; c.beginPath(); c.roundRect(1.5, 0.6, w - 3, 3.4, 2); c.fill();
  for (let i = 0; i < w / 5; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,240,210,0.35)' : 'rgba(70,40,20,0.35)'; c.fillRect(2 + r() * (w - 4), 1 + r() * 2, 0.6 + r(), 0.4); }
}

function dugmeTaban(c: CanvasRenderingContext2D): void {
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(15, 7.6, 15, 1.2, 0, 0, 7); c.fill();
  c.save(); c.beginPath(); c.roundRect(0.5, 2, 29, 6, 2); c.clip();
  const g = c.createLinearGradient(0, 2, 0, 8); g.addColorStop(0, '#b8a090'); g.addColorStop(0.25, '#8a7060'); g.addColorStop(0.7, '#4a3a30'); g.addColorStop(1, '#2a1e18');
  c.fillStyle = g; c.fillRect(0, 0, 30, 8);
  const r = tohum(13); benek(c, r, 24, 0, 2, 30, 6, 'rgba(255,240,220,0.15)', 'rgba(0,0,0,0.3)', 0.6);
  // yuva oluğu
  const o = c.createLinearGradient(0, 2, 0, 4.5); o.addColorStop(0, 'rgba(10,5,3,0.75)'); o.addColorStop(1, 'rgba(10,5,3,0)'); c.fillStyle = o; c.fillRect(5, 2, 20, 2.5);
  kenarKapanma(c, 30, 8, 3, 0.35);
  c.restore();
  c.fillStyle = 'rgba(255,240,220,0.4)'; c.fillRect(1.5, 2.2, 3, 0.6); c.fillRect(25.5, 2.2, 3, 0.6);
  percin(c, 2.7, 5, 0.8); percin(c, 27.3, 5, 0.8);
}

function dugmeBas(c: CanvasRenderingContext2D): void {
  c.save(); c.shadowColor = '#fff'; c.shadowBlur = 3; c.fillStyle = '#d8d8d8'; c.beginPath(); c.roundRect(1, 1, 18, 5, 2); c.fill(); c.restore();
  c.save(); c.beginPath(); c.roundRect(1, 1, 18, 5, 2); c.clip();
  const g = c.createLinearGradient(0, 1, 0, 6); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#ececec'); g.addColorStop(0.7, '#b4b4b4'); g.addColorStop(1, '#808080');
  c.fillStyle = g; c.fillRect(0, 0, 20, 6);
  const p = c.createRadialGradient(7, 2, 0, 7, 2, 6); p.addColorStop(0, 'rgba(255,255,255,0.9)'); p.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = p; c.fillRect(0, 0, 20, 6);
  c.fillStyle = 'rgba(0,0,0,0.15)'; for (let x = 4; x < 17; x += 3) c.fillRect(x, 3.6, 1.4, 0.5);
  kenarKapanma(c, 20, 6, 2.5, 0.25);
  c.restore();
}

function kolTaban(c: CanvasRenderingContext2D): void {
  c.save(); c.beginPath(); c.arc(12, 10, 10, Math.PI, 0); c.closePath(); c.clip();
  const g = c.createRadialGradient(9, 4, 0, 12, 10, 11); g.addColorStop(0, '#d0b090'); g.addColorStop(0.45, '#94765e'); g.addColorStop(0.85, '#5a463a'); g.addColorStop(1, '#3a2c24');
  c.fillStyle = g; c.fillRect(0, 0, 24, 10);
  const r = tohum(19); benek(c, r, 30, 2, 0, 20, 10, 'rgba(255,240,220,0.15)', 'rgba(20,10,6,0.3)', 0.6);
  // kol yuvası
  const y = c.createRadialGradient(12, 10, 0, 12, 10, 4); y.addColorStop(0, 'rgba(0,0,0,0.8)'); y.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = y; c.fillRect(0, 0, 24, 10);
  const ab = c.createLinearGradient(0, 7, 0, 10); ab.addColorStop(0, 'rgba(0,0,0,0)'); ab.addColorStop(1, 'rgba(0,0,0,0.4)'); c.fillStyle = ab; c.fillRect(0, 0, 24, 10);
  c.restore();
  // pirinç kuşak: tek ton yay yerine parlayan/sönen bant
  const bg = c.createLinearGradient(2, 0, 22, 0); bg.addColorStop(0, 'rgba(140,100,40,0.6)'); bg.addColorStop(0.35, 'rgba(255,220,140,0.95)'); bg.addColorStop(1, 'rgba(120,80,30,0.6)');
  c.strokeStyle = bg; c.lineWidth = 1; c.beginPath(); c.arc(12, 10, 9.4, Math.PI, 0); c.stroke();
  percin(c, 5, 8, 0.8); percin(c, 19, 8, 0.8); percin(c, 12, 2.4, 0.7);
}

function kolSap(c: CanvasRenderingContext2D): void {
  const g = c.createLinearGradient(1.8, 0, 4.2, 0); g.addColorStop(0, '#6a6258'); g.addColorStop(0.35, '#f0e8da'); g.addColorStop(0.6, '#b8b0a0'); g.addColorStop(1, '#4a443c');
  c.fillStyle = g; c.fillRect(1.9, 5, 2.2, 19);
  c.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 9; y < 23; y += 4) c.fillRect(1.9, y, 2.2, 0.5);
  const ab = c.createLinearGradient(0, 18, 0, 24); ab.addColorStop(0, 'rgba(0,0,0,0)'); ab.addColorStop(1, 'rgba(0,0,0,0.45)'); c.fillStyle = ab; c.fillRect(1.9, 18, 2.2, 6);
  c.save(); c.shadowColor = '#fff'; c.shadowBlur = 3;
  const t = c.createRadialGradient(2.2, 3, 0, 3, 4, 3); t.addColorStop(0, '#ffffff'); t.addColorStop(0.5, '#f0f0f0'); t.addColorStop(1, '#a8a8a8');
  c.fillStyle = t; c.beginPath(); c.arc(3, 4, 3, 0, 7); c.fill(); c.restore();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(2.1, 3, 0.7, 0, 7); c.fill();
}

function mesale(c: CanvasRenderingContext2D): void {
  const r = tohum(23);
  // sap: konik ahşap, damarlı, yanmış uç
  c.save(); c.beginPath(); c.moveTo(2, 4); c.lineTo(8, 4); c.lineTo(6, 22); c.lineTo(4, 22); c.closePath(); c.clip();
  const g = c.createLinearGradient(2, 0, 8, 0); g.addColorStop(0, '#3a2414'); g.addColorStop(0.35, '#8a5a32'); g.addColorStop(0.6, '#6a4224'); g.addColorStop(1, '#2a180c');
  c.fillStyle = g; c.fillRect(0, 0, 10, 22);
  damar(c, r, 2, 4, 6, 18, 3, false);
  const yan = c.createLinearGradient(0, 4, 0, 10); yan.addColorStop(0, 'rgba(10,4,0,0.7)'); yan.addColorStop(1, 'rgba(10,4,0,0)'); c.fillStyle = yan; c.fillRect(0, 4, 10, 6);
  c.restore();
  // sargı ip
  c.strokeStyle = 'rgba(200,160,100,0.7)'; c.lineWidth = 0.6; for (let y = 12; y < 16; y += 1.2) { c.beginPath(); c.moveTo(3, y); c.lineTo(7, y + 0.7); c.stroke(); }
  // metal kase
  const k = c.createLinearGradient(0, 2.5, 0, 6.5); k.addColorStop(0, '#f0d090'); k.addColorStop(0.35, '#c89a50'); k.addColorStop(1, '#5a3a18');
  c.fillStyle = k; c.beginPath(); c.moveTo(0.8, 3); c.lineTo(9.2, 3); c.lineTo(8.2, 6.4); c.lineTo(1.8, 6.4); c.closePath(); c.fill();
  c.fillStyle = 'rgba(40,20,6,0.5)'; c.fillRect(1.2, 4.6, 7.6, 0.5);
  // içte közler
  for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(255,${120 + r() * 100},40,${0.6 + r() * 0.4})`; c.beginPath(); c.arc(2 + r() * 6, 2.8 + r() * 0.6, 0.5 + r() * 0.5, 0, 7); c.fill(); }
  percin(c, 2.4, 5, 0.5); percin(c, 7.6, 5, 0.5);
}

function kristal(c: CanvasRenderingContext2D, ad: string, a: string, o: string, k: string): void {
  const r = tohum(ad.length * 17 + ad.charCodeAt(8));
  const tas = (x: number, w: number, h: number, e: number) => {
    const ux = x + e, uy = 26 - h;
    c.save(); c.shadowColor = o; c.shadowBlur = 4;
    c.beginPath(); c.moveTo(x - w, 26); c.lineTo(x - w * 0.8 + e, 26 - h * 0.8); c.lineTo(ux, uy); c.lineTo(x + w * 0.8 + e, 26 - h * 0.8); c.lineTo(x + w, 26); c.closePath();
    const g = c.createLinearGradient(x - w, uy, x + w, 26); g.addColorStop(0, a); g.addColorStop(0.35, o); g.addColorStop(0.8, k); g.addColorStop(1, k);
    c.fillStyle = g; c.fill(); c.restore();
    c.save(); c.clip();
    // sol (ışık) yüz, sağ (gölge) yüz
    c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.moveTo(x - w * 0.8 + e, 26 - h * 0.8); c.lineTo(ux, uy); c.lineTo(x + e * 0.5, 26); c.lineTo(x - w, 26); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.moveTo(ux, uy); c.lineTo(x + w * 0.8 + e, 26 - h * 0.8); c.lineTo(x + w, 26); c.lineTo(x + e * 0.5 + w * 0.3, 26); c.closePath(); c.fill();
    // iç kırılma çizgileri
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 0.35;
    for (let i = 0; i < 2; i++) { const yy = uy + h * (0.35 + r() * 0.5); c.beginPath(); c.moveTo(x - w, yy + 1.5); c.lineTo(x + w, yy - 1); c.stroke(); }
    // dip koyulaşma
    const ab = c.createLinearGradient(0, 20, 0, 26); ab.addColorStop(0, 'rgba(0,0,0,0)'); ab.addColorStop(1, 'rgba(0,0,0,0.4)'); c.fillStyle = ab; c.fillRect(0, 0, 22, 26);
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 0.45; c.beginPath(); c.moveTo(x - w * 0.8 + e, 26 - h * 0.8); c.lineTo(ux, uy); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ux - 0.3, uy + 1.4, 0.45, 0, 7); c.fill();
  };
  tas(3, 1.6, 6 + r() * 2, -1); tas(6, 3, 12 + r() * 4, -1.5); tas(19, 1.8, 7 + r() * 2, 1); tas(16, 3.2, 13 + r() * 4, 1.5); tas(11, 4, 22, 0);
  // taban kaya parçaları
  for (let i = 0; i < 5; i++) { const x = 2 + r() * 18; const g = c.createLinearGradient(0, 23, 0, 26); g.addColorStop(0, '#8a7a6e'); g.addColorStop(1, '#4a3e36'); c.fillStyle = g; c.beginPath(); c.ellipse(x, 25.4, 1.4 + r() * 1.6, 1 + r() * 0.6, 0, 0, 7); c.fill(); }
  for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(3 + r() * 16, 6 + r() * 14, 0.3, 0, 7); c.fill(); }
}

function mantar(c: CanvasRenderingContext2D): void {
  for (const [x, h, r] of [[4, 8, 3.2], [10, 12, 4.2], [14, 6, 2.4]]) {
    const sg = c.createLinearGradient(x - 0.9, 0, x + 0.9, 0); sg.addColorStop(0, '#8aa080'); sg.addColorStop(0.4, '#eef8e0'); sg.addColorStop(1, '#6a8060');
    c.fillStyle = sg; c.beginPath(); c.moveTo(x - 0.8, 14); c.quadraticCurveTo(x - 0.5, 14 - h / 2, x - 0.6, 14 - h); c.lineTo(x + 0.6, 14 - h); c.quadraticCurveTo(x + 0.8, 14 - h / 2, x + 1, 14); c.closePath(); c.fill();
    c.save(); c.shadowColor = '#6affc0'; c.shadowBlur = 4;
    const g = c.createRadialGradient(x - r * 0.3, 14 - h - r * 0.3, 0, x, 14 - h, r); g.addColorStop(0, '#f0fff8'); g.addColorStop(0.35, '#8af0c0'); g.addColorStop(0.75, '#2ab888'); g.addColorStop(1, '#0a6048');
    c.fillStyle = g; c.beginPath(); c.ellipse(x, 14 - h, r, r * 0.65, 0, Math.PI, 0); c.closePath(); c.fill(); c.restore();
    // şapka altı lameller
    c.fillStyle = 'rgba(10,60,40,0.6)'; c.beginPath(); c.ellipse(x, 14 - h, r, r * 0.18, 0, 0, Math.PI); c.fill();
    c.strokeStyle = 'rgba(200,255,230,0.35)'; c.lineWidth = 0.25; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x, 14 - h); c.lineTo(x + i * r * 0.4, 14 - h + r * 0.15); c.stroke(); }
    // benekler + parıltı
    c.fillStyle = 'rgba(240,255,250,0.75)'; c.beginPath(); c.arc(x - r * 0.3, 14 - h - r * 0.35, 0.5, 0, 7); c.arc(x + r * 0.4, 14 - h - r * 0.25, 0.35, 0, 7); c.fill();
  }
  c.fillStyle = 'rgba(40,60,30,0.5)'; c.beginPath(); c.ellipse(9, 13.6, 7, 0.8, 0, 0, 7); c.fill();
}

function sarmasik(c: CanvasRenderingContext2D): void {
  const r = tohum(21);
  const yol = (dx: number) => { c.beginPath(); c.moveTo(7 + dx, 0); for (let y = 0; y <= 48; y += 2) c.lineTo(7 + dx + Math.sin(y * 0.25) * 3, y); };
  c.strokeStyle = '#1e3214'; c.lineWidth = 1.6; yol(0.4); c.stroke();
  c.strokeStyle = '#4a6a32'; c.lineWidth = 1; yol(0); c.stroke();
  c.strokeStyle = 'rgba(180,220,140,0.4)'; c.lineWidth = 0.35; yol(-0.4); c.stroke();
  // ince yan filizler
  c.strokeStyle = '#3a5a2a'; c.lineWidth = 0.4;
  for (let y = 6; y < 46; y += 9) { const x = 7 + Math.sin(y * 0.25) * 3, s = r() < 0.5 ? 1 : -1; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * 3, y + 1, x + s * 4, y - 1.5); c.stroke(); }
  // yapraklar: iki tonlu, orta damarlı
  for (let y = 3; y < 47; y += 2.6) {
    const x = 7 + Math.sin(y * 0.25) * 3, yon = Math.round(y / 2.6) % 2 ? 1 : -1, b = 0.8 + r() * 0.5, a = yon * (0.4 + r() * 0.5);
    c.save(); c.translate(x + yon * 2.6 * b, y); c.rotate(a);
    const g = c.createLinearGradient(0, -1.6 * b, 0, 1.6 * b); g.addColorStop(0, r() < 0.5 ? '#8ac05a' : '#7ab04c'); g.addColorStop(0.5, '#4a7a30'); g.addColorStop(1, '#22401a');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 2.8 * b, 1.4 * b, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(200,240,160,0.45)'; c.lineWidth = 0.25; c.beginPath(); c.moveTo(-2.4 * b, 0); c.lineTo(2.4 * b, 0); c.stroke();
    c.restore();
  }
}

function zincir(c: CanvasRenderingContext2D): void {
  for (let y = 2; y < 62; y += 6) {
    const yuz = y % 12 === 2, rx = yuz ? 2.4 : 0.9;
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.7; c.beginPath(); c.ellipse(4.3, y + 2.4, rx, 3.2, 0, 0, 7); c.stroke();
    const g = c.createLinearGradient(4 - rx, 0, 4 + rx, 0); g.addColorStop(0, '#5a5248'); g.addColorStop(0.3, yuz ? '#c8bca8' : '#a89c88'); g.addColorStop(0.7, '#6a6050'); g.addColorStop(1, '#3a342c');
    c.strokeStyle = g; c.lineWidth = 1.3; c.beginPath(); c.ellipse(4, y + 2, rx, 3.2, 0, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(255,245,225,0.6)'; c.lineWidth = 0.35; c.beginPath(); c.ellipse(4, y + 2, rx, 3.2, 0, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
    c.fillStyle = 'rgba(140,70,30,0.35)'; c.beginPath(); c.arc(4 + rx * 0.7, y + 4, 0.5, 0, 7); c.fill();
  }
}

function sancak(c: CanvasRenderingContext2D): void {
  const r = tohum(29);
  const kumas = () => { c.beginPath(); c.moveTo(2, 3); c.lineTo(24, 3); c.lineTo(24, 46); c.lineTo(13, 40); c.lineTo(2, 46); c.closePath(); };
  c.fillStyle = 'rgba(0,0,0,0.3)'; c.save(); c.translate(0.8, 1); kumas(); c.fill(); c.restore();
  c.save(); kumas(); c.clip();
  const g = c.createLinearGradient(0, 0, 26, 0); g.addColorStop(0, '#4a0e0a'); g.addColorStop(0.3, '#9a2e1c'); g.addColorStop(0.55, '#b03a22'); g.addColorStop(1, '#4a0e0a');
  c.fillStyle = g; c.fillRect(0, 0, 26, 52);
  // dikey kıvrım gölgeleri
  for (const [x, a] of [[7, 0.25], [13, -0.15], [19, 0.3]] as const) { const kg = c.createLinearGradient(x - 3, 0, x + 3, 0); kg.addColorStop(0, 'rgba(0,0,0,0)'); kg.addColorStop(0.5, a > 0 ? `rgba(0,0,0,${a})` : `rgba(255,200,160,${-a})`); kg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = kg; c.fillRect(x - 3, 0, 6, 52); }
  // kumaş dokusu
  c.fillStyle = 'rgba(0,0,0,0.08)'; for (let y = 4; y < 46; y += 1.2) c.fillRect(2, y, 22, 0.4);
  benek(c, r, 30, 2, 3, 22, 43, 'rgba(255,200,160,0.12)', 'rgba(20,0,0,0.2)', 0.6);
  const ab = c.createLinearGradient(0, 3, 0, 9); ab.addColorStop(0, 'rgba(0,0,0,0.45)'); ab.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = ab; c.fillRect(0, 0, 26, 10);
  c.restore();
  // altın şerit: parlak-sönük gradyan
  const sg = c.createLinearGradient(0, 5, 0, 43); sg.addColorStop(0, '#ffe0a0'); sg.addColorStop(0.5, '#c88a3a'); sg.addColorStop(1, '#8a5a20');
  c.strokeStyle = sg; c.lineWidth = 0.9; c.beginPath(); c.moveTo(4, 5.5); c.lineTo(22, 5.5); c.lineTo(22, 43); c.lineTo(13, 38); c.lineTo(4, 43); c.closePath(); c.stroke();
  c.fillStyle = 'rgba(255,220,150,0.6)'; for (let x = 5; x < 22; x += 2) { c.beginPath(); c.arc(x, 8, 0.3, 0, 7); c.fill(); }
  // amblem: parlak alev + damla
  c.save(); c.shadowColor = '#ff9030'; c.shadowBlur = 3;
  const ag = c.createRadialGradient(12, 22, 0, 13, 20, 8); ag.addColorStop(0, '#fff4c0'); ag.addColorStop(0.5, '#ffb040'); ag.addColorStop(1, '#d05010');
  c.fillStyle = ag; c.beginPath(); c.moveTo(13, 12); c.bezierCurveTo(17, 17, 18, 22, 13, 27); c.bezierCurveTo(8, 22, 9, 17, 13, 12); c.fill(); c.restore();
  c.save(); c.shadowColor = '#40b0ff'; c.shadowBlur = 3;
  const dg = c.createRadialGradient(12.2, 30.2, 0, 13, 31, 2.6); dg.addColorStop(0, '#eaffff'); dg.addColorStop(0.5, '#6ac8ff'); dg.addColorStop(1, '#1a60c0');
  c.fillStyle = dg; c.beginPath(); c.arc(13, 31, 2.5, 0, 7); c.fill(); c.restore();
  // çubuk: yuvarlak ahşap + uç topuzları
  const cg = c.createLinearGradient(0, 0, 0, 3); cg.addColorStop(0, '#b08a68'); cg.addColorStop(0.5, '#6a5040'); cg.addColorStop(1, '#3a2a20');
  c.fillStyle = cg; c.beginPath(); c.roundRect(0, 0, 26, 3, 1.5); c.fill();
  percin(c, 1.5, 1.5, 1.3); percin(c, 24.5, 1.5, 1.3);
  // püsküller
  for (const x of [2.2, 23.8]) { c.strokeStyle = '#c89040'; c.lineWidth = 0.4; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x, 45.5); c.lineTo(x + i * 0.6, 50); c.stroke(); } }
}

/** bir bölümün bütün dokularını baker'a ekler (yalnız kurulumda) */
export function gorselleriEkle(b: TextureBaker, t: BolumTanim): void {
  for (const tur of ['lav', 'su', 'zehir']) for (let k = 0; k < 8; k++) { b.ekle(`havuz_${tur}_ust_${k}`, TILE, TILE, (c) => havuzHucre(c, tur, true, k)); b.ekle(`havuz_${tur}_ic_${k}`, TILE, TILE, (c) => havuzHucre(c, tur, false, k)); }
  b.ekle('kor', 34, 44, (c) => kor(c));
  b.ekle('damla', 34, 44, (c) => damla(c));
  b.ekle('alev', 14, 20, (c, w, h) => alev(c, w, h));
  b.ekle('goz_kor', 8, 10, (c) => { c.fillStyle = '#fffaf0'; c.beginPath(); c.ellipse(4, 5, 3.3, 4.4, 0, 0, 7); c.fill(); });
  b.ekle('bebek_kor', 5, 6, (c) => { c.fillStyle = '#3a0c00'; c.beginPath(); c.ellipse(2.5, 3, 2, 2.7, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(3.2, 1.8, 0.8, 0, 7); c.fill(); });
  b.ekle('bebek_damla', 5, 6, (c) => { c.fillStyle = '#0a2050'; c.beginPath(); c.ellipse(2.5, 3, 2, 2.7, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(3.2, 1.8, 0.8, 0, 7); c.fill(); });
  b.ekle('parlak', 10, 14, (c) => { c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(5, 7, 2.4, 5.5, 0.45, 0, 7); c.fill(); });
  b.ekle('yildiz', 16, 16, (c) => { c.save(); c.shadowColor = '#fff'; c.shadowBlur = 3; c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 1.6 : 7.5; c.lineTo(8 + Math.cos(a) * r, 8 + Math.sin(a) * r); } c.closePath(); c.fill(); c.restore(); });
  b.ekle('kabarcik', 8, 8, (c) => { c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 0.9; c.beginPath(); c.arc(4, 4, 3, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(3, 3, 0.9, 0, 7); c.fill(); });
  b.ekle('isik', 64, 64, (c, w, h) => radyal(c, w, h, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.6)'], [0.6, 'rgba(255,255,255,0.18)'], [1, 'rgba(255,255,255,0)']]));
  b.ekle('nokta', 8, 8, (c, w, h) => radyal(c, w, h, [[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,0.75)'], [1, 'rgba(255,255,255,0)']]));
  b.ekle('elmas_kor', 22, 23, (c) => elmas(c, '#fff0c0', '#ff6a2a', '#a8180a'));
  b.ekle('elmas_damla', 22, 23, (c) => elmas(c, '#e8fcff', '#3ab0ff', '#0a3a9a'));
  b.ekle('kapi_kor', 40, 70, (c) => kapiCerceve(c, '#ff9a3a', '#1a0804'));
  b.ekle('kapi_damla', 40, 70, (c) => kapiCerceve(c, '#5ac8ff', '#04101a'));
  b.ekle('kapiic_kor', 26, 46, (c) => kapiIc(c, 'kor'));
  b.ekle('kapiic_damla', 26, 46, (c) => kapiIc(c, 'damla'));
  b.ekle('kutu', 30, 30, (c) => kutu(c));
  b.ekle('dugme_taban', 30, 8, (c) => dugmeTaban(c));
  b.ekle('dugme_bas', 20, 6, (c) => dugmeBas(c));
  b.ekle('kol_taban', 24, 10, (c) => kolTaban(c));
  b.ekle('kol_sap', 6, 24, (c) => kolSap(c));
  b.ekle('mesale', 10, 22, (c) => mesale(c));
  b.ekle('isaret', 8, 8, (c) => { c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(4, 0.5); c.lineTo(7.5, 4); c.lineTo(4, 7.5); c.lineTo(0.5, 4); c.closePath(); c.fill(); });
  for (const [ad, a, o, k] of [['kristal_kor', '#fff0c0', '#ff7a2a', '#8a1a08'], ['kristal_damla', '#eafcff', '#40b8ff', '#0a3080'], ['kristal_mor', '#f4e0ff', '#b070ff', '#401080']] as const)
    b.ekle(ad, 22, 26, (c) => kristal(c, ad, a, o, k));
  b.ekle('mantar', 16, 14, (c) => mantar(c));
  b.ekle('ot', 24, 8, (c) => {
    const r = tohum(3);
    for (let i = 0; i < 16; i++) { const x = 1 + r() * 22, h = 2 + r() * 6; c.strokeStyle = r() < 0.5 ? '#6a7a3a' : '#8a9a4a'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, 8); c.quadraticCurveTo(x + (r() - 0.5) * 4, 8 - h / 2, x + (r() - 0.5) * 5, 8 - h); c.stroke(); }
  });
  b.ekle('cakil', 28, 6, (c) => {
    const r = tohum(11);
    for (let i = 0; i < 7; i++) { const g = c.createLinearGradient(0, 0, 0, 6); g.addColorStop(0, '#9a8070'); g.addColorStop(1, '#4a3a30'); c.fillStyle = g; c.beginPath(); c.ellipse(2 + r() * 24, 4.5, 1.5 + r() * 2.5, 1.2 + r() * 1.4, 0, 0, 7); c.fill(); }
  });
  b.ekle('sarmasik', 14, 48, (c) => sarmasik(c));
  b.ekle('zincir', 8, 64, (c) => zincir(c));
  b.ekle('sancak', 26, 52, (c) => sancak(c));
  const boylar = new Set<string>();
  for (const p of t.platformlar ?? []) boylar.add(`${p.w * TILE}x${p.h * TILE}`);
  for (const k of boylar) { const [w, h] = k.split('x').map(Number); b.ekle(`plat_${k}`, w, h, (c) => platform(c, w, h)); }
}

/** atlas dışı, döşenen / ekrana gerilen dokular */
export function tekilleriEkle(b: TextureBaker, karanlik: boolean): void {
  b.tekil('duvar', 128, 128, (c) => {
    const r = tohum(42);
    c.fillStyle = karanlik ? '#0c0808' : '#150e0d'; c.fillRect(0, 0, 128, 128);
    // tuğla tuğla ton farkı, üst ışık / alt gölge kenarı, derz gölgesi
    const bh = 128 / 3;
    for (let sr = 0; sr < 3; sr++) {
      const y = sr * bh, kay = sr % 2 ? 21 : 64;
      const xs = [kay - 86, kay, kay + 86].filter((x) => x < 128);
      for (const x0 of xs) {
        const x1 = Math.min(128, x0 + 86), xa = Math.max(0, x0);
        c.fillStyle = r() < 0.5 ? `rgba(255,210,170,${0.01 + r() * 0.025})` : `rgba(0,0,0,${0.05 + r() * 0.12})`; c.fillRect(xa, y, x1 - xa, bh);
        const ug = c.createLinearGradient(0, y, 0, y + 6); ug.addColorStop(0, 'rgba(255,215,180,0.05)'); ug.addColorStop(1, 'rgba(255,215,180,0)'); c.fillStyle = ug; c.fillRect(xa, y + 1, x1 - xa, 6);
        const ag = c.createLinearGradient(0, y + bh - 8, 0, y + bh); ag.addColorStop(0, 'rgba(0,0,0,0)'); ag.addColorStop(1, 'rgba(0,0,0,0.3)'); c.fillStyle = ag; c.fillRect(xa, y + bh - 8, x1 - xa, 8);
      }
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, y - 0.7, 128, 1.4);
      for (let x = kay; x < 128; x += 86) { c.fillRect(x - 0.7, y, 1.4, bh); c.fillStyle = 'rgba(255,210,170,0.03)'; c.fillRect(x + 0.7, y, 1, bh); c.fillStyle = 'rgba(0,0,0,0.5)'; }
    }
    // çatlaklar
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.6;
    for (let i = 0; i < 6; i++) { let x = r() * 128, y = r() * 128; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 8; y += 2 + r() * 4; c.lineTo(x, y); } c.stroke(); }
    for (let i = 0; i < 120; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,220,190,0.04)' : 'rgba(0,0,0,0.2)'; c.fillRect(r() * 128, r() * 128, 0.6 + r() * 2.5, 0.6 + r() * 2.5); }
  }, true);
  for (const tur of ['lav', 'su', 'zehir']) b.tekil(`dalga_${tur}`, 64, 14, (c) => {
    const [a, bb, d, e] = SIVI[tur];
    const g = c.createLinearGradient(0, 0, 0, 14); g.addColorStop(0, bb); g.addColorStop(0.5, d); g.addColorStop(1, e);
    c.fillStyle = g; c.fillRect(0, 2, 64, 12);
    c.beginPath(); c.moveTo(0, 2);
    for (let x = 0; x <= 64; x += 2) c.lineTo(x, 2 + Math.sin(x / 64 * Math.PI * 4) * 1.3);
    c.lineTo(64, 0); c.lineTo(0, 0); c.closePath(); c.globalCompositeOperation = 'destination-out'; c.fill(); c.globalCompositeOperation = 'source-over';
    c.strokeStyle = a; c.lineWidth = 1.2; c.beginPath();
    for (let x = 0; x <= 64; x += 2) c.lineTo(x, 2.4 + Math.sin(x / 64 * Math.PI * 4) * 1.3);
    c.stroke();
    const r = tohum(tur.length * 99);
    for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.ellipse(r() * 64, 5 + r() * 6, 2 + r() * 4, 0.7, 0, 0, 7); c.fill(); }
  }, true);
  b.tekil('sutun', 256, 256, (c) => {
    const r = tohum(7);
    for (const x of [30, 150]) {
      const g = c.createLinearGradient(x, 0, x + 46, 0); g.addColorStop(0, 'rgba(40,24,18,0.0)'); g.addColorStop(0.3, 'rgba(48,30,22,0.75)'); g.addColorStop(1, 'rgba(18,10,8,0.8)');
      c.fillStyle = g; c.fillRect(x, 0, 46, 256);
      c.fillStyle = 'rgba(70,46,32,0.6)'; c.fillRect(x - 6, 20, 58, 10); c.fillRect(x - 6, 226, 58, 10);
      for (let y = 40; y < 220; y += 22) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x + 4, y, 38, 1.5); c.fillStyle = 'rgba(255,200,160,0.05)'; c.fillRect(x + 4, y + 1.5, 38, 1); }
      for (const yx of [12, 22, 32]) { c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x + yx, 30, 1.5, 196); c.fillStyle = 'rgba(255,200,160,0.04)'; c.fillRect(x + yx - 1, 30, 1, 196); }
      c.fillStyle = 'rgba(255,200,160,0.06)'; c.fillRect(x - 6, 20, 58, 1.5); c.fillRect(x - 6, 226, 58, 1.5);
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x - 6, 30, 58, 2); c.fillRect(x - 6, 236, 58, 2);
    }
    for (let i = 0; i < 90; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,190,140,0.03)' : 'rgba(0,0,0,0.12)'; c.fillRect(r() * 256, r() * 256, 2, 2); }
  }, true);
  b.tekil('gok', 4, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    if (karanlik) { g.addColorStop(0, '#020104'); g.addColorStop(1, '#0a0608'); }
    else { g.addColorStop(0, '#120708'); g.addColorStop(0.6, '#2a110c'); g.addColorStop(1, '#4a1a0c'); }
    c.fillStyle = g; c.fillRect(0, 0, 4, 256);
  });
  b.tekil('golge', 160, 90, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}
