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

/** kaya döşemesi: m = komşu kaya maskesi (1 üst, 2 sağ, 4 alt, 8 sol), v = çeşit */
function kaya(c: CanvasRenderingContext2D, m: number, v: number, sivi = false): void {
  const r = tohum(m * 31 + v * 977 + 7);
  const T = TILE;
  const g = c.createLinearGradient(0, 0, 0, T);
  g.addColorStop(0, '#5a4234'); g.addColorStop(1, '#3e2c24');
  c.fillStyle = g; c.fillRect(-1, -1, T + 2, T + 2);
  // taş örgüsü
  c.strokeStyle = 'rgba(10,5,3,0.55)'; c.lineWidth = 1;
  const kay = v % 2 ? 8 : 0;
  for (let sira = 0; sira < 2; sira++) {
    const y = sira * 16;
    c.beginPath(); c.moveTo(-1, y + 0.5); c.lineTo(T + 1, y + 0.5); c.stroke();
    const ox = (sira % 2 ? 16 : 0) + kay;
    for (let x = ox % 32; x < T; x += 32) { c.beginPath(); c.moveTo(x + 0.5, y); c.lineTo(x + 0.5, y + 16); c.stroke(); }
    c.fillStyle = 'rgba(255,210,170,0.05)'; c.fillRect(-1, y + 1, T + 2, 2);
  }
  for (let i = 0; i < 16; i++) {
    c.fillStyle = r() < 0.5 ? 'rgba(255,220,190,0.06)' : 'rgba(0,0,0,0.18)';
    const s = 0.8 + r() * 1.8;
    c.fillRect(r() * T, r() * T, s, s);
  }
  if (r() < 0.45) { c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.8; c.beginPath(); let x = 6 + r() * 20, y = 4 + r() * 10; c.moveTo(x, y); for (let i = 0; i < 3; i++) { x += (r() - 0.5) * 10; y += 3 + r() * 5; c.lineTo(x, y); } c.stroke(); }
  if (r() < 0.18) { c.strokeStyle = 'rgba(255,120,40,0.35)'; c.lineWidth = 0.7; c.beginPath(); const y = 18 + r() * 10; c.moveTo(2, y); c.quadraticCurveTo(16, y + (r() - 0.5) * 8, 30, y + (r() - 0.5) * 6); c.stroke(); }
  // açık kenarlar
  const ust = !(m & 1), sag = !(m & 2), alt = !(m & 4), sol = !(m & 8);
  if (ust && !sivi) {
    const k = c.createLinearGradient(0, 0, 0, 9);
    k.addColorStop(0, 'rgba(214,150,95,0.95)'); k.addColorStop(0.25, 'rgba(150,98,64,0.7)'); k.addColorStop(1, 'rgba(120,80,55,0)');
    c.fillStyle = k; c.fillRect(-1, 0, T + 2, 9);
    c.fillStyle = 'rgba(255,214,160,0.9)'; c.fillRect(-1, 0, T + 2, 1.2);
    // ufak çakıllar
    for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(255,200,150,0.25)'; c.beginPath(); c.arc(4 + r() * 24, 2.5 + r() * 2, 0.8 + r(), 0, 7); c.fill(); }
  }
  if (alt) { const k = c.createLinearGradient(0, T - 8, 0, T); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(1, 'rgba(0,0,0,0.55)'); c.fillStyle = k; c.fillRect(-1, T - 8, T + 2, 9); }
  if (sol) { const k = c.createLinearGradient(0, 0, 6, 0); k.addColorStop(0, 'rgba(190,130,90,0.45)'); k.addColorStop(1, 'rgba(190,130,90,0)'); c.fillStyle = k; c.fillRect(0, 0, 6, T); }
  if (sag) { const k = c.createLinearGradient(T - 6, 0, T, 0); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(1, 'rgba(0,0,0,0.45)'); c.fillStyle = k; c.fillRect(T - 6, 0, 6, T); }
  // yuvarlak köşeler
  c.save(); c.globalCompositeOperation = 'destination-out';
  const R = 5;
  const kose = (x: number, y: number, ax: number, ay: number) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + ax * R, y); c.arcTo(x, y, x, y + ay * R, R); c.lineTo(x, y + ay * R); c.closePath(); c.fill(); c.fillRect(Math.min(x, x - ax), Math.min(y, y - ay), 1, 1); };
  if (ust && sol && !sivi) kose(0, 0, 1, 1);
  if (ust && sag && !sivi) kose(T, 0, -1, 1);
  if (alt && sol) kose(0, T, 1, -1);
  if (alt && sag) kose(T, T, -1, -1);
  c.restore();
}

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

function elmas(c: CanvasRenderingContext2D, acik: string, orta: string, koyu: string): void {
  c.save();
  c.shadowColor = orta; c.shadowBlur = 5;
  c.beginPath(); c.moveTo(11, 2); c.lineTo(20, 9); c.lineTo(11, 21); c.lineTo(2, 9); c.closePath();
  const g = c.createLinearGradient(2, 2, 20, 21); g.addColorStop(0, acik); g.addColorStop(0.5, orta); g.addColorStop(1, koyu);
  c.fillStyle = g; c.fill(); c.restore();
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.moveTo(11, 2); c.lineTo(15, 9); c.lineTo(7, 9); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(2, 9); c.lineTo(7, 9); c.lineTo(11, 21); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 0.7;
  c.beginPath(); c.moveTo(11, 2); c.lineTo(20, 9); c.lineTo(11, 21); c.lineTo(2, 9); c.closePath(); c.moveTo(2, 9); c.lineTo(20, 9); c.stroke();
}

function kapiCerceve(c: CanvasRenderingContext2D, renk: string, koyu: string): void {
  // 40 × 70: iç kemer 4..36, taban 66
  c.save();
  c.shadowColor = renk; c.shadowBlur = 6;
  c.fillStyle = '#4a3a30';
  c.beginPath(); c.moveTo(2, 68); c.lineTo(2, 20); c.arc(20, 20, 18, Math.PI, 0); c.lineTo(38, 68); c.closePath(); c.fill();
  c.restore();
  const g = c.createLinearGradient(0, 0, 40, 0); g.addColorStop(0, '#7a6050'); g.addColorStop(0.5, '#a88a70'); g.addColorStop(1, '#5a4438');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(2, 68); c.lineTo(2, 20); c.arc(20, 20, 18, Math.PI, 0); c.lineTo(38, 68); c.lineTo(33, 68); c.lineTo(33, 22); c.arc(20, 22, 13, 0, Math.PI, true); c.lineTo(7, 68); c.closePath(); c.fill();
  c.strokeStyle = renk; c.lineWidth = 1.4;
  c.beginPath(); c.arc(20, 20, 16, Math.PI, 0); c.stroke();
  c.fillStyle = koyu; c.beginPath(); c.moveTo(7, 68); c.lineTo(7, 22); c.arc(20, 22, 13, Math.PI, 0); c.lineTo(33, 68); c.closePath(); c.globalAlpha = 0.9; c.fill(); c.globalAlpha = 1;
  // kilit taşı
  c.fillStyle = renk; c.beginPath(); c.moveTo(20, 1); c.lineTo(24, 6); c.lineTo(20, 10); c.lineTo(16, 6); c.closePath(); c.fill();
}

function kapiIc(c: CanvasRenderingContext2D, tur: 'kor' | 'damla'): void {
  // 26 × 46 panel
  const g = c.createLinearGradient(0, 0, 26, 0);
  if (tur === 'kor') { g.addColorStop(0, '#5a1a0c'); g.addColorStop(0.5, '#9a3a14'); g.addColorStop(1, '#4a140a'); }
  else { g.addColorStop(0, '#0c2a5a'); g.addColorStop(0.5, '#1a5aa0'); g.addColorStop(1, '#0a2048'); }
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 46); c.lineTo(0, 13); c.arc(13, 13, 13, Math.PI, 0); c.lineTo(26, 46); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1;
  for (let y = 18; y < 46; y += 7) { c.beginPath(); c.moveTo(2, y); c.lineTo(24, y); c.stroke(); }
  c.save(); c.translate(13, 22);
  c.fillStyle = tur === 'kor' ? '#ffb040' : '#9ae4ff';
  c.shadowColor = c.fillStyle; c.shadowBlur = 5;
  c.beginPath();
  if (tur === 'kor') { c.moveTo(0, -8); c.bezierCurveTo(5, -2, 7, 2, 5, 6); c.bezierCurveTo(3, 9, -3, 9, -5, 6); c.bezierCurveTo(-7, 2, -3, -2, 0, -8); }
  else { c.moveTo(0, -8); c.bezierCurveTo(3, -3, 6, 1, 6, 4); c.bezierCurveTo(6, 8, 2, 9, 0, 9); c.bezierCurveTo(-2, 9, -6, 8, -6, 4); c.bezierCurveTo(-6, 1, -3, -3, 0, -8); }
  c.fill(); c.restore();
}

function kutu(c: CanvasRenderingContext2D): void {
  const g = c.createLinearGradient(0, 0, 0, 30); g.addColorStop(0, '#8a6a4a'); g.addColorStop(1, '#5a4030');
  c.fillStyle = g; c.beginPath(); c.roundRect(0.5, 0.5, 29, 29, 3); c.fill();
  c.strokeStyle = '#3a2618'; c.lineWidth = 1.2; c.stroke();
  c.strokeStyle = 'rgba(40,24,14,0.8)'; c.lineWidth = 2.2;
  c.beginPath(); c.roundRect(4, 4, 22, 22, 2); c.stroke();
  c.beginPath(); c.moveTo(6, 6); c.lineTo(24, 24); c.moveTo(24, 6); c.lineTo(6, 24); c.stroke();
  c.strokeStyle = 'rgba(255,220,170,0.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(2, 1.5); c.lineTo(28, 1.5); c.stroke();
  for (const [x, y] of [[4, 4], [26, 4], [4, 26], [26, 26]]) { c.fillStyle = '#c8a060'; c.beginPath(); c.arc(x, y, 1.4, 0, 7); c.fill(); }
}

function platform(c: CanvasRenderingContext2D, w: number, h: number): void {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9a8068'); g.addColorStop(0.2, '#6e5a4a'); g.addColorStop(1, '#3e3028');
  c.fillStyle = g; c.beginPath(); c.roundRect(0.5, 0.5, w - 1, h - 1, 3); c.fill();
  c.strokeStyle = '#d8b060'; c.lineWidth = 1.2; c.beginPath(); c.roundRect(2, 2, w - 4, h - 4, 2); c.stroke();
  c.fillStyle = 'rgba(255,230,180,0.6)'; c.fillRect(3, 1, w - 6, 1);
  c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1;
  for (let x = 16; x < w - 4; x += 16) { c.beginPath(); c.moveTo(x, 3); c.lineTo(x, h - 3); c.stroke(); }
}

/** bir bölümün bütün dokularını baker'a ekler (yalnız kurulumda) */
export function gorselleriEkle(b: TextureBaker, t: BolumTanim): void {
  for (let m = 0; m < 16; m++) for (let v = 0; v < 3; v++) b.ekle(`kaya_${m}_${v}`, TILE, TILE, (c) => kaya(c, m, v));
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
  b.ekle('dugme_taban', 30, 8, (c) => { const g = c.createLinearGradient(0, 0, 0, 8); g.addColorStop(0, '#8a7060'); g.addColorStop(1, '#3a2c24'); c.fillStyle = g; c.beginPath(); c.roundRect(0.5, 2, 29, 6, 2); c.fill(); });
  b.ekle('dugme_bas', 20, 6, (c) => { c.save(); c.shadowColor = '#fff'; c.shadowBlur = 3; const g = c.createLinearGradient(0, 0, 0, 6); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#b0b0b0'); c.fillStyle = g; c.beginPath(); c.roundRect(1, 1, 18, 5, 2); c.fill(); c.restore(); });
  b.ekle('kol_taban', 24, 10, (c) => { const g = c.createLinearGradient(0, 0, 0, 10); g.addColorStop(0, '#a08068'); g.addColorStop(1, '#4a3a30'); c.fillStyle = g; c.beginPath(); c.arc(12, 10, 10, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = '#d8b060'; c.lineWidth = 1; c.stroke(); });
  b.ekle('kol_sap', 6, 24, (c) => { c.fillStyle = '#c8c0b0'; c.fillRect(2, 5, 2, 19); c.save(); c.shadowColor = '#fff'; c.shadowBlur = 3; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(3, 4, 3, 0, 7); c.fill(); c.restore(); });
  b.ekle('mesale', 10, 22, (c) => { c.fillStyle = '#5a3a22'; c.beginPath(); c.moveTo(2, 4); c.lineTo(8, 4); c.lineTo(6, 22); c.lineTo(4, 22); c.closePath(); c.fill(); c.fillStyle = '#c89a50'; c.fillRect(1, 3, 8, 3); });
  b.ekle('isaret', 8, 8, (c) => { c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(4, 0.5); c.lineTo(7.5, 4); c.lineTo(4, 7.5); c.lineTo(0.5, 4); c.closePath(); c.fill(); });
  for (const [ad, a, o, k] of [['kristal_kor', '#fff0c0', '#ff7a2a', '#8a1a08'], ['kristal_damla', '#eafcff', '#40b8ff', '#0a3080'], ['kristal_mor', '#f4e0ff', '#b070ff', '#401080']] as const)
    b.ekle(ad, 22, 26, (c) => {
      const r = tohum(ad.length * 17);
      const tas = (x: number, w: number, h: number, e: number) => {
        c.beginPath(); c.moveTo(x - w, 26); c.lineTo(x - w * 0.8 + e, 26 - h * 0.8); c.lineTo(x + e, 26 - h); c.lineTo(x + w * 0.8 + e, 26 - h * 0.8); c.lineTo(x + w, 26); c.closePath();
        const g = c.createLinearGradient(x - w, 26 - h, x + w, 26); g.addColorStop(0, a); g.addColorStop(0.45, o); g.addColorStop(1, k);
        c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.5; c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(x - w * 0.8 + e, 26 - h * 0.8); c.lineTo(x + e, 26 - h); c.lineTo(x + e * 0.5, 26); c.closePath(); c.fill();
      };
      c.save(); c.shadowColor = o; c.shadowBlur = 4;
      tas(6, 3, 12 + r() * 4, -1.5); tas(16, 3.2, 13 + r() * 4, 1.5); tas(11, 4, 22, 0);
      c.restore();
    });
  b.ekle('mantar', 16, 14, (c) => {
    for (const [x, h, r] of [[4, 8, 3.2], [10, 12, 4.2], [14, 6, 2.4]]) {
      c.fillStyle = '#d8e8c0'; c.fillRect(x - 0.7, 14 - h, 1.4, h);
      c.save(); c.shadowColor = '#6affc0'; c.shadowBlur = 4;
      const g = c.createRadialGradient(x, 14 - h, 0, x, 14 - h, r); g.addColorStop(0, '#e0fff0'); g.addColorStop(0.6, '#4ae0a0'); g.addColorStop(1, '#108060');
      c.fillStyle = g; c.beginPath(); c.ellipse(x, 14 - h, r, r * 0.65, 0, Math.PI, 0); c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(x - r * 0.3, 14 - h - r * 0.3, 0.5, 0, 7); c.fill();
    }
  });
  b.ekle('ot', 24, 8, (c) => {
    const r = tohum(3);
    for (let i = 0; i < 16; i++) { const x = 1 + r() * 22, h = 2 + r() * 6; c.strokeStyle = r() < 0.5 ? '#6a7a3a' : '#8a9a4a'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, 8); c.quadraticCurveTo(x + (r() - 0.5) * 4, 8 - h / 2, x + (r() - 0.5) * 5, 8 - h); c.stroke(); }
  });
  b.ekle('cakil', 28, 6, (c) => {
    const r = tohum(11);
    for (let i = 0; i < 7; i++) { const g = c.createLinearGradient(0, 0, 0, 6); g.addColorStop(0, '#9a8070'); g.addColorStop(1, '#4a3a30'); c.fillStyle = g; c.beginPath(); c.ellipse(2 + r() * 24, 4.5, 1.5 + r() * 2.5, 1.2 + r() * 1.4, 0, 0, 7); c.fill(); }
  });
  b.ekle('sarmasik', 14, 48, (c) => {
    const r = tohum(21);
    c.strokeStyle = '#3a5a2a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(7, 0);
    for (let y = 0; y <= 46; y += 4) c.lineTo(7 + Math.sin(y * 0.25) * 3, y);
    c.stroke();
    for (let y = 4; y < 46; y += 5) { const x = 7 + Math.sin(y * 0.25) * 3, yon = (y / 5) % 2 ? 1 : -1; c.fillStyle = r() < 0.5 ? '#5a8a3a' : '#4a7a30'; c.beginPath(); c.ellipse(x + yon * 3, y, 3, 1.6, yon * 0.6, 0, 7); c.fill(); }
  });
  b.ekle('zincir', 8, 64, (c) => {
    for (let y = 2; y < 62; y += 6) { c.strokeStyle = y % 12 === 2 ? '#8a8070' : '#6a6050'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(4, y + 2, y % 12 === 2 ? 2.4 : 1, 3.2, 0, 0, 7); c.stroke(); }
  });
  b.ekle('sancak', 26, 52, (c) => {
    c.fillStyle = '#6a5040'; c.fillRect(0, 0, 26, 3);
    const g = c.createLinearGradient(0, 0, 26, 0); g.addColorStop(0, '#5a1410'); g.addColorStop(0.5, '#902a1a'); g.addColorStop(1, '#5a1410');
    c.fillStyle = g; c.beginPath(); c.moveTo(2, 3); c.lineTo(24, 3); c.lineTo(24, 46); c.lineTo(13, 40); c.lineTo(2, 46); c.closePath(); c.fill();
    c.strokeStyle = '#d8a050'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(4, 5); c.lineTo(22, 5); c.lineTo(22, 43); c.lineTo(13, 38); c.lineTo(4, 43); c.closePath(); c.stroke();
    c.fillStyle = '#ffb040'; c.beginPath(); c.moveTo(13, 12); c.bezierCurveTo(17, 17, 18, 22, 13, 27); c.bezierCurveTo(8, 22, 9, 17, 13, 12); c.fill();
    c.fillStyle = '#6ac8ff'; c.beginPath(); c.arc(13, 31, 2.5, 0, 7); c.fill();
  });
  const boylar = new Set<string>();
  for (const p of t.platformlar ?? []) boylar.add(`${p.w * TILE}x${p.h * TILE}`);
  for (const k of boylar) { const [w, h] = k.split('x').map(Number); b.ekle(`plat_${k}`, w, h, (c) => platform(c, w, h)); }
}

/** atlas dışı, döşenen / ekrana gerilen dokular */
export function tekilleriEkle(b: TextureBaker, karanlik: boolean): void {
  b.tekil('duvar', 128, 128, (c) => {
    const r = tohum(42);
    c.fillStyle = karanlik ? '#0c0808' : '#150e0d'; c.fillRect(0, 0, 128, 128);
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.2;
    for (let y = 0; y < 128; y += 42.67) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(128, y); c.stroke();
      for (let x = Math.round(y / 42.67) % 2 ? 21 : 64; x < 128; x += 86) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 42.67); c.stroke(); }
      c.fillStyle = 'rgba(255,200,160,0.02)'; c.fillRect(0, y + 2, 128, 3);
    }
    for (let i = 0; i < 60; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,220,190,0.04)' : 'rgba(0,0,0,0.2)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 2.5, 1 + r() * 2.5); }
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
      for (let y = 40; y < 220; y += 22) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x + 4, y, 38, 1.5); }
    }
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,190,140,0.03)'; c.fillRect(r() * 256, r() * 256, 2, 2); }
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
