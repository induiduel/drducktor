/**
 * Mekanizma görünümü — `mekanik/` altındaki düzeneklerin çizimi.
 * Görseller kurulumda Canvas2D ile elle boyanmış gibi (çok duraklı gradyan, ışık/gölge tarafı, perçin, aşınma, alt gölge)
 * TextureBaker'a pişirilir (mekanikDokulariEkle); burada Sprite/TilingSprite olarak kurulur.
 * guncelle() çoğunlukla yalnız konum/ölçü/saydamlık yazar. Yalnız biçimi her karede değişen sıvı/ışın ögeleri Graphics kalır.
 * Durum her mekanizmanın kendi `durum` nesnesindedir (düz veri); çizim yalnız okur.
 */
import { Container, Graphics, Sprite, TilingSprite } from 'pixi.js';
import { PlatTur, Hucre, TILE } from '../entities/Varliklar';
import type { World } from '../entities/World';
import type { Camera } from './Camera';
import type { TextureBaker } from './TextureBaker';

const RENK = {
  akinti: 0x63d8ff, koruk: 0xbfe6d0, isik: 0xffe9a0, surf: 0xff8a30, miknatis: 0xff5a5a,
};

type C = CanvasRenderingContext2D;
type Durak = [number, string];

// ───────────────────────── ortak boyama yardımcıları ─────────────────────────

/** belirlenimci sözde rastgele üreteç (xorshift) */
export function tohumUret(n: number): () => number {
  let s = (n * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export function dogrusal(c: C, x0: number, y0: number, x1: number, y1: number, d: Durak[]): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [o, r] of d) g.addColorStop(o, r);
  return g;
}

export function radyal(c: C, x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, d: Durak[]): CanvasGradient {
  const g = c.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (const [o, r] of d) g.addColorStop(o, r);
  return g;
}

/** yumuşak elips alt gölge (ortam kapanması) */
export function altGolge(c: C, cx: number, cy: number, rx: number, ry: number, a = 0.45): void {
  c.save(); c.translate(cx, cy); c.scale(1, ry / rx);
  c.fillStyle = radyal(c, 0, 0, 0, 0, 0, rx, [[0, `rgba(0,0,0,${a})`], [0.6, `rgba(0,0,0,${a * 0.5})`], [1, 'rgba(0,0,0,0)']]);
  c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fill(); c.restore();
}

/** perçin: gömme gölgesi + sol üstten aydınlanan kubbe + parlama noktası */
export function percin(c: C, x: number, y: number, r = 1.3, ton: 'celik' | 'pirinc' = 'celik'): void {
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.arc(x + r * 0.35, y + r * 0.4, r * 1.15, 0, 7); c.fill();
  const [a, o, k] = ton === 'pirinc' ? ['#fff0b8', '#c8963c', '#5a3a12'] : ['#f4f8fc', '#9aa4b2', '#3a404a'];
  c.fillStyle = radyal(c, x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r, [[0, a], [0.5, o], [1, k]]);
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(x - r * 0.38, y - r * 0.42, r * 0.28, 0, 7); c.fill();
}

/** aşınma: ince çizikler ve lekeler (açık ve koyu) */
export function asinma(c: C, r: () => number, x: number, y: number, w: number, h: number, n: number, guc = 1): void {
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const px = x + r() * w, py = y + r() * h, u = 1 + r() * 3.5, a = r() * Math.PI;
    c.strokeStyle = r() < 0.5 ? `rgba(255,255,255,${0.12 * guc})` : `rgba(0,0,0,${0.18 * guc})`;
    c.lineWidth = 0.35 + r() * 0.35;
    c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * u, py + Math.sin(a) * u * 0.4); c.stroke();
  }
  for (let i = 0; i < n * 0.6; i++) {
    c.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.1 * guc})` : `rgba(255,255,255,${0.07 * guc})`;
    c.beginPath(); c.arc(x + r() * w, y + r() * h, 0.3 + r() * 0.9, 0, 7); c.fill();
  }
}

/** ahşap damarı ve budak */
export function ahsapDamar(c: C, r: () => number, x: number, y: number, w: number, h: number, yatay = true): void {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const n = Math.max(4, Math.round((yatay ? h : w) / 1.6));
  for (let i = 0; i < n; i++) {
    const o = (i + r() * 0.6) / n;
    c.strokeStyle = r() < 0.7 ? `rgba(50,22,6,${0.18 + r() * 0.22})` : `rgba(255,220,170,${0.1 + r() * 0.12})`;
    c.lineWidth = 0.3 + r() * 0.5;
    c.beginPath();
    if (yatay) { const yy = y + o * h; c.moveTo(x, yy); c.bezierCurveTo(x + w * 0.33, yy + (r() - 0.5) * 2.4, x + w * 0.66, yy + (r() - 0.5) * 2.4, x + w, yy + (r() - 0.5) * 1.2); }
    else { const xx = x + o * w; c.moveTo(xx, y); c.bezierCurveTo(xx + (r() - 0.5) * 2.4, y + h * 0.33, xx + (r() - 0.5) * 2.4, y + h * 0.66, xx + (r() - 0.5) * 1.2, y + h); }
    c.stroke();
  }
  if (r() < 0.8) {
    const bx = x + w * (0.2 + r() * 0.6), by = y + h * (0.25 + r() * 0.5), br = Math.min(w, h) * (0.08 + r() * 0.06);
    c.fillStyle = radyal(c, bx, by, 0, bx, by, br * 2.2, [[0, 'rgba(40,16,4,0.85)'], [0.45, 'rgba(90,44,14,0.5)'], [1, 'rgba(90,44,14,0)']]);
    c.beginPath(); c.ellipse(bx, by, br * 2.2, br * 1.2, 0, 0, 7); c.fill();
  }
  c.restore();
}

/** üst kenar parlaması + alt kenar kapanma gölgesi (hacim) */
function hacim(c: C, x: number, y: number, w: number, h: number, ust = 0.35, alt = 0.4): void {
  c.fillStyle = dogrusal(c, 0, y, 0, y + h, [[0, `rgba(255,255,255,${ust})`], [0.18, 'rgba(255,255,255,0)'], [0.7, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${alt})`]]);
  c.fillRect(x, y, w, h);
}

// ───────────────────────── mekanizma dokuları ─────────────────────────

/** testere: 64×64, bıçak yarıçapı 26 (sprite ölçeği = yaricap / 26) */
const TESTERE_R = 26;
function testere(c: C): void {
  const r = tohumUret(91), m = 32, R = TESTERE_R;
  c.save(); c.translate(m, m);
  // dişler: kancalı, kesici ucu parlak
  const n = 18;
  for (let k = 0; k < n; k++) {
    const q = (k / n) * Math.PI * 2;
    const p = (a: number, rr: number): [number, number] => [Math.cos(q + a) * rr, Math.sin(q + a) * rr];
    c.beginPath();
    c.moveTo(...p(0, R - 3)); c.lineTo(...p(0.04, R + 5.2)); c.quadraticCurveTo(...p(0.16, R + 3.6), ...p(0.3, R + 0.5)); c.lineTo(...p(0.35, R - 3)); c.closePath();
    c.fillStyle = radyal(c, 0, 0, R - 3, 0, 0, R + 5.5, [[0, '#59616e'], [0.45, '#b9c2cd'], [0.8, '#eef3f8'], [1, '#8994a2']]);
    c.fill();
    c.strokeStyle = 'rgba(20,24,30,0.35)'; c.lineWidth = 0.5; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(...p(0.035, R + 4.4)); c.lineTo(...p(0.01, R + 0.5)); c.stroke();
  }
  // gövde diski
  c.fillStyle = radyal(c, -9, -10, 1, 0, 0, R, [[0, '#f2f5f8'], [0.3, '#c3cbd5'], [0.7, '#848f9e'], [1, '#4b5361']]);
  c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
  // fırçalanmış eş merkezli izler
  for (let i = 0; i < 22; i++) {
    const rr = 8 + r() * (R - 9), a0 = r() * 6.28;
    c.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(20,24,30,0.12)'; c.lineWidth = 0.4;
    c.beginPath(); c.arc(0, 0, rr, a0, a0 + 0.8 + r() * 2); c.stroke();
  }
  // kenar oluğu
  c.strokeStyle = 'rgba(25,30,38,0.5)'; c.lineWidth = 1.1; c.beginPath(); c.arc(0, 0, R - 4.5, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 0.6; c.beginPath(); c.arc(0, 0, R - 3.6, 3.4, 5.6); c.stroke();
  // soğutma yarıkları
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    c.lineCap = 'round';
    c.strokeStyle = '#1c2028'; c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, 13.5, a, a + 0.62); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 0.6; c.beginPath(); c.arc(0, 0, 15, a + 0.05, a + 0.6); c.stroke();
  }
  // pas ve kir lekeleri
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28, rr = 6 + r() * (R - 8), x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    c.fillStyle = radyal(c, x, y, 0, x, y, 2.5, [[0, 'rgba(130,70,30,0.32)'], [1, 'rgba(130,70,30,0)']]);
    c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fill();
  }
  // çapraz metal parlaması
  c.save(); c.beginPath(); c.arc(0, 0, R, 0, 7); c.clip();
  c.fillStyle = dogrusal(c, -R, -R, R, R, [[0.2, 'rgba(255,255,255,0)'], [0.38, 'rgba(255,255,255,0.4)'], [0.44, 'rgba(255,255,255,0.05)'], [0.56, 'rgba(255,255,255,0.18)'], [0.62, 'rgba(255,255,255,0)']]);
  c.fillRect(-R, -R, R * 2, R * 2);
  c.restore();
  c.strokeStyle = 'rgba(20,24,30,0.45)'; c.lineWidth = 0.8; c.beginPath(); c.arc(0, 0, R - 0.4, 0, 7); c.stroke();
  // göbek
  altGolge(c, 0.8, 1, 9, 9, 0.5);
  c.fillStyle = radyal(c, -2.5, -2.5, 0.5, 0, 0, 7.5, [[0, '#ffffff'], [0.35, '#aab3c0'], [1, '#2c313a']]);
  c.beginPath(); c.arc(0, 0, 7.2, 0, 7); c.fill();
  c.fillStyle = radyal(c, 0, 0, 0, 0, 0, 2.6, [[0, '#0a0c10'], [1, '#3a404a']]); c.beginPath(); c.arc(0, 0, 2.4, 0, 7); c.fill();
  for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283 + 0.3; percin(c, Math.cos(a) * 4.8, Math.sin(a) * 4.8, 0.9); }
  c.restore();
}

function yayTaban(c: C): void {
  const r = tohumUret(12);
  altGolge(c, 16, 9.4, 15, 2, 0.5);
  c.fillStyle = dogrusal(c, 0, 0, 0, 9, [[0, '#7d948a'], [0.25, '#55695f'], [0.75, '#34433c'], [1, '#1d2622']]);
  c.beginPath(); c.roundRect(1.5, 1, 29, 8, 2.4); c.fill();
  hacim(c, 1.5, 1, 29, 8, 0.4, 0.35);
  // uyarı şeritleri
  c.save(); c.beginPath(); c.rect(5, 4, 22, 2.8); c.clip();
  for (let x = 2; x < 30; x += 4) { c.fillStyle = 'rgba(240,200,60,0.75)'; c.beginPath(); c.moveTo(x, 4); c.lineTo(x + 2, 4); c.lineTo(x, 6.8); c.lineTo(x - 2, 6.8); c.closePath(); c.fill(); }
  c.restore();
  c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(5, 6.6, 22, 0.6);
  asinma(c, r, 2, 1.5, 28, 7, 18);
  percin(c, 3.6, 5, 1); percin(c, 28.4, 5, 1);
}

function yaySarmal(c: C): void {
  // 24×20: arka teller koyu, ön teller açık; her tel boru gibi gölgeli
  c.lineCap = 'round';
  const tur = 4, ad = 20 / tur;
  for (let k = 0; k < tur; k++) {
    const y0 = 1 + k * ad;
    c.strokeStyle = '#2c5446'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(3, y0 + ad * 0.5); c.lineTo(21, y0); c.stroke();
  }
  for (let k = 0; k < tur; k++) {
    const y0 = 1 + k * ad;
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2.8; c.beginPath(); c.moveTo(21, y0 + 0.5); c.lineTo(3, y0 + ad * 0.5 + 0.5); c.stroke();
    c.strokeStyle = dogrusal(c, 0, y0, 0, y0 + ad, [[0, '#d8fff0'], [0.4, '#7ad8b6'], [1, '#2e7a62']]); c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(21, y0); c.lineTo(3, y0 + ad * 0.5); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(19, y0 - 0.3); c.lineTo(6, y0 + ad * 0.35 - 0.3); c.stroke();
  }
}

function yayUst(c: C): void {
  const r = tohumUret(5);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.roundRect(1, 2, 26, 6, 2.5); c.fill();
  c.fillStyle = dogrusal(c, 0, 0, 0, 6.5, [[0, '#d8fff0'], [0.2, '#8ae6c4'], [0.6, '#4fae8e'], [1, '#26684f']]);
  c.beginPath(); c.roundRect(0.5, 0.5, 27, 6, 2.5); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.65)'; c.beginPath(); c.roundRect(2.5, 1, 23, 1, 0.5); c.fill();
  // tırtıklı basma yüzeyi
  for (let x = 4; x < 25; x += 2.2) { c.fillStyle = 'rgba(20,60,45,0.35)'; c.fillRect(x, 2.4, 0.8, 2.2); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x - 0.6, 2.4, 0.5, 2.2); }
  asinma(c, r, 1, 1, 26, 5, 10);
  percin(c, 2.6, 3.6, 0.8); percin(c, 25.4, 3.6, 0.8);
}

function fanGovde(c: C): void {
  const r = tohumUret(33);
  altGolge(c, 16, 17, 15, 14, 0.45);
  c.fillStyle = radyal(c, 10, 9, 1, 15, 15, 14.5, [[0, '#a9b8c4'], [0.55, '#5f707c'], [0.85, '#3a4852'], [1, '#1e272e']]);
  c.beginPath(); c.arc(15, 15, 14, 0, 7); c.fill();
  asinma(c, r, 3, 3, 24, 24, 26);
  // iç kuyu
  c.fillStyle = radyal(c, 15, 15, 2, 15, 15, 11, [[0, '#2c3c46'], [0.8, '#101a20'], [1, '#05090c']]);
  c.beginPath(); c.arc(15, 15, 10.8, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 0.8; c.beginPath(); c.arc(15, 15, 11.6, 3.5, 5.9); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 0.8; c.beginPath(); c.arc(15, 15, 11.6, 0.4, 2.8); c.stroke();
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; percin(c, 15 + Math.cos(a) * 12.6, 15 + Math.sin(a) * 12.6, 1); }
}

function fanPervane(c: C): void {
  c.save(); c.translate(11, 11);
  for (let k = 0; k < 5; k++) {
    c.save(); c.rotate((k / 5) * Math.PI * 2);
    c.fillStyle = dogrusal(c, 0, -3, 0, 3, [[0, '#e6f8ff'], [0.45, '#8fcbe6'], [1, '#3a6a84']]);
    c.beginPath(); c.moveTo(1.5, -1.6); c.bezierCurveTo(5, -4.4, 9.5, -3.6, 10, -0.6); c.bezierCurveTo(8, 1.6, 4, 2, 1.5, 1.6); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(2, -1.5); c.bezierCurveTo(5, -3.8, 8.6, -3.2, 9.6, -0.8); c.stroke();
    c.restore();
  }
  c.fillStyle = radyal(c, -1, -1, 0.3, 0, 0, 3.4, [[0, '#ffffff'], [0.4, '#9aa8b4'], [1, '#2a343c']]);
  c.beginPath(); c.arc(0, 0, 3.2, 0, 7); c.fill();
  c.restore();
}

/** rüzgâr akımı izleri; yatay (48×24) ya da dikey (24×48) döşenir */
function ruzgar(c: C, w: number, h: number, dikey: boolean): void {
  const r = tohumUret(dikey ? 61 : 62);
  c.clearRect(0, 0, w, h);
  c.fillStyle = 'rgba(154,216,255,0.06)'; c.fillRect(0, 0, w, h);
  c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const u = 4 + r() * 22, a = 2 + r() * ((dikey ? w : h) - 4), s = 6 + r() * (34 - u);
    const [x0, y0, x1, y1] = dikey ? [a, s, a, s + u] : [s, a, s + u, a];
    c.strokeStyle = dogrusal(c, x0, y0, x1, y1, [[0, 'rgba(216,244,255,0)'], [0.6, `rgba(216,244,255,${0.25 + r() * 0.35})`], [1, 'rgba(255,255,255,0)']]);
    c.lineWidth = 0.6 + r() * 1.1;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }
}

/** taşıma bandı: lastik kayış + çapraz kabartmalar (16×10, yatay döşenir) */
function bantDoku(c: C, yon: 1 | -1): void {
  c.fillStyle = dogrusal(c, 0, 0, 0, 10, [[0, '#6a6058'], [0.14, '#4a423c'], [0.5, '#2e2924'], [1, '#14110e']]);
  c.fillRect(0, 0, 16, 10);
  c.fillStyle = 'rgba(200,180,120,0.55)'; c.fillRect(0, 0, 16, 0.9);
  c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, 0.9, 16, 0.5);
  c.save(); if (yon < 0) { c.translate(16, 0); c.scale(-1, 1); }
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(5.5, 3); c.lineTo(10, 5.8); c.lineTo(5.5, 8.6); c.stroke();
  c.strokeStyle = dogrusal(c, 0, 2.5, 0, 8.5, [[0, '#f0e6b8'], [1, '#8a7a4a']]); c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(5, 2.6); c.lineTo(9.5, 5.4); c.lineTo(5, 8.2); c.stroke();
  c.restore();
  c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(0, 1.5, 16, 0.6);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(15.4, 1.4, 0.6, 8.6);
}

function makara(c: C): void {
  c.fillStyle = radyal(c, 3.6, 3.4, 0.3, 5, 5, 5, [[0, '#eef2f6'], [0.45, '#8a929c'], [1, '#2a2e34']]);
  c.beginPath(); c.arc(5, 5, 4.8, 0, 7); c.fill();
  c.strokeStyle = 'rgba(20,20,24,0.6)'; c.lineWidth = 0.6;
  for (let k = 0; k < 3; k++) { const a = k * 2.094; c.beginPath(); c.moveTo(5 + Math.cos(a) * 1.4, 5 + Math.sin(a) * 1.4); c.lineTo(5 + Math.cos(a) * 3.8, 5 + Math.sin(a) * 3.8); c.stroke(); }
  percin(c, 5, 5, 1.1);
}

function boru(c: C): void {
  const r = tohumUret(44);
  altGolge(c, 16, 30.5, 14, 2.2, 0.5);
  // gövde silindiri (dikey ışık/gölge)
  c.fillStyle = dogrusal(c, 0, 8, 0, 30, [[0, '#d8ccb8'], [0.2, '#aa9c86'], [0.55, '#7a6c5a'], [0.85, '#4a4036'], [1, '#2a241e']]);
  c.beginPath(); c.roundRect(2, 8, 26, 22, 4); c.fill();
  // kuşaklar
  for (const x of [7, 19]) {
    c.fillStyle = dogrusal(c, 0, 8, 0, 30, [[0, '#9a8a70'], [0.5, '#5a4c3c'], [1, '#2a2018']]);
    c.fillRect(x, 7.5, 3.2, 23);
    c.fillStyle = 'rgba(255,240,210,0.35)'; c.fillRect(x, 8, 0.7, 22);
    percin(c, x + 1.6, 11, 0.8, 'pirinc'); percin(c, x + 1.6, 26.5, 0.8, 'pirinc');
  }
  asinma(c, r, 3, 9, 24, 20, 30);
  // isli ağız
  c.fillStyle = dogrusal(c, 0, 5.5, 0, 18, [[0, '#7a6e62'], [0.4, '#4a4038'], [1, '#1c1814']]);
  c.beginPath(); c.roundRect(25, 5.5, 7, 12.5, 2); c.fill();
  c.fillStyle = radyal(c, 31.5, 11.7, 0.5, 31.5, 11.7, 5, [[0, '#ff9a40'], [0.35, '#6a2a10'], [1, '#120c08']]);
  c.beginPath(); c.ellipse(31, 11.7, 1.6, 4.6, 0, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(25.5, 6, 5.5, 0.8);
  // is lekesi
  c.fillStyle = radyal(c, 25, 9, 0, 25, 9, 6, [[0, 'rgba(10,8,6,0.45)'], [1, 'rgba(10,8,6,0)']]); c.fillRect(18, 3, 12, 12);
  hacim(c, 2, 8, 26, 22, 0.25, 0.25);
}

/** vagon gövdesi (24×14, yatay döşenir): ahşap kalaslar ve demir kuşak */
function vagonDoku(c: C): void {
  const r = tohumUret(71);
  c.fillStyle = dogrusal(c, 0, 0, 0, 14, [[0, '#c08a52'], [0.35, '#8a5a30'], [1, '#3e2410']]);
  c.fillRect(0, 0, 24, 14);
  ahsapDamar(c, r, 0, 2.5, 24, 9);
  c.fillStyle = 'rgba(30,14,4,0.55)'; c.fillRect(0, 7, 24, 0.6);
  // üst ve alt demir şerit
  for (const y of [0, 11.4]) {
    c.fillStyle = dogrusal(c, 0, y, 0, y + 2.6, [[0, '#a8b0b8'], [0.5, '#5a626c'], [1, '#2a3038']]);
    c.fillRect(0, y, 24, 2.6);
  }
  // dikey demir kuşak + perçinler
  c.fillStyle = dogrusal(c, 10, 0, 14, 0, [[0, '#3a4048'], [0.4, '#9aa2ac'], [1, '#2a3038']]);
  c.fillRect(10, 0, 3.6, 14);
  percin(c, 11.8, 4.2, 0.85); percin(c, 11.8, 9.6, 0.85);
  asinma(c, r, 0, 0, 24, 14, 18);
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, 0.2, 24, 0.5);
}

function vagonUc(c: C): void {
  c.fillStyle = dogrusal(c, 0, 0, 6, 0, [[0, '#2a3038'], [0.35, '#8a929c'], [1, '#4a525c']]);
  c.beginPath(); c.roundRect(0, 0, 6, 14, [3, 0, 0, 3]); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(1.2, 1, 0.6, 12);
  percin(c, 3, 3.5, 0.9); percin(c, 3, 10.5, 0.9);
}

function tekerKucuk(c: C): void {
  c.fillStyle = radyal(c, 3.2, 3, 0.3, 5, 5, 5, [[0, '#7a6a5a'], [0.6, '#3a2a1a'], [1, '#120c06']]);
  c.beginPath(); c.arc(5, 5, 4.8, 0, 7); c.fill();
  c.strokeStyle = 'rgba(200,190,170,0.5)'; c.lineWidth = 0.5; c.beginPath(); c.arc(5, 5, 4.1, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(160,150,130,0.7)'; c.lineWidth = 0.7;
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; c.beginPath(); c.moveTo(5 - Math.cos(a) * 3.6, 5 - Math.sin(a) * 3.6); c.lineTo(5 + Math.cos(a) * 3.6, 5 + Math.sin(a) * 3.6); c.stroke(); }
  percin(c, 5, 5, 1.1);
}

/**
 * diken şeridi: kanonik çerçeve 10×16 (uç yukarıda, 5 birimlik taban altta); `yon` dönüşümle yerleşir.
 * yukari/asagi 10×16 yatay, sag/sol 16×10 dikey döşenir.
 */
function diken(c: C, yon: 'yukari' | 'asagi' | 'sag' | 'sol'): void {
  if (yon === 'asagi') c.transform(-1, 0, 0, -1, 10, 16);
  else if (yon === 'sag') c.transform(0, 1, -1, 0, 16, 0);
  else if (yon === 'sol') c.transform(0, 1, 1, 0, 0, 0);
  // taban rayı
  c.fillStyle = dogrusal(c, 0, 11, 0, 16, [[0, '#8a8a98'], [0.3, '#5a5a68'], [1, '#22222a']]);
  c.fillRect(0, 11, 10, 5);
  c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(0, 11, 10, 0.6);
  percin(c, 5, 13.8, 0.8);
  // diken: sol yüz aydınlık, sağ yüz gölgede (iki yüzlü koni)
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.moveTo(0.6, 11.4); c.lineTo(5.4, 0.6); c.lineTo(9.8, 11.4); c.closePath(); c.fill();
  c.fillStyle = dogrusal(c, 0, 0, 0, 11, [[0, '#ffffff'], [0.4, '#dfe4ec'], [1, '#8a92a0']]);
  c.beginPath(); c.moveTo(0.5, 11); c.lineTo(5, 0.3); c.lineTo(5, 11); c.closePath(); c.fill();
  c.fillStyle = dogrusal(c, 0, 0, 0, 11, [[0, '#b8c0cc'], [0.5, '#6a7280'], [1, '#2e323c']]);
  c.beginPath(); c.moveTo(5, 0.3); c.lineTo(9.5, 11); c.lineTo(5, 11); c.closePath(); c.fill();
  // kenar parlaması ve pas
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(5, 0.6); c.lineTo(1.2, 10.6); c.stroke();
  c.fillStyle = radyal(c, 6.5, 9.5, 0, 6.5, 9.5, 2.5, [[0, 'rgba(140,70,30,0.45)'], [1, 'rgba(140,70,30,0)']]); c.fillRect(3, 7, 7, 4);
  c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.arc(4.9, 1.4, 0.45, 0, 7); c.fill();
}

function portal(c: C): void {
  const m = 22;
  c.fillStyle = radyal(c, m, m, 0, m, m, 22, [[0, 'rgba(255,240,255,0.0)'], [0.55, 'rgba(208,138,255,0.0)'], [0.72, 'rgba(208,138,255,0.35)'], [1, 'rgba(208,138,255,0)']]);
  c.fillRect(0, 0, 44, 44);
  // girdap içi
  c.fillStyle = radyal(c, m, m, 0, m, m, 14, [[0, 'rgba(255,255,255,0.95)'], [0.25, 'rgba(230,180,255,0.75)'], [0.7, 'rgba(110,40,180,0.65)'], [1, 'rgba(40,10,80,0.8)']]);
  c.beginPath(); c.arc(m, m, 14, 0, 7); c.fill();
  c.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const a0 = (k / 4) * Math.PI * 2;
    c.strokeStyle = `rgba(255,230,255,${0.35 + k * 0.1})`; c.lineWidth = 1;
    c.beginPath();
    for (let s = 0; s <= 20; s++) { const t = s / 20, a = a0 + t * 3.2, rr = 2 + t * 11; const x = m + Math.cos(a) * rr, y = m + Math.sin(a) * rr; if (s) c.lineTo(x, y); else c.moveTo(x, y); }
    c.stroke();
  }
  // taş çerçeve halkası
  c.lineWidth = 4;
  c.strokeStyle = dogrusal(c, 0, 4, 0, 40, [[0, '#f0d0ff'], [0.4, '#a060e0'], [1, '#3a1460']]);
  c.beginPath(); c.arc(m, m, 16, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 0.8; c.beginPath(); c.arc(m, m, 17.2, 3.6, 5.6); c.stroke();
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; const x = m + Math.cos(a) * 16, y = m + Math.sin(a) * 16; c.fillStyle = radyal(c, x - 0.4, y - 0.4, 0, x, y, 1.6, [[0, '#ffffff'], [0.5, '#e0a8ff'], [1, '#6a2aa0']]); c.beginPath(); c.arc(x, y, 1.5, 0, 7); c.fill(); }
}

function kukurt(c: C): void {
  const r = tohumUret(17);
  c.fillStyle = radyal(c, 15, 15, 0, 15, 15, 15, [[0, 'rgba(255,240,120,0.35)'], [1, 'rgba(255,240,120,0)']]); c.fillRect(0, 0, 30, 30);
  altGolge(c, 15, 24, 10, 3, 0.4);
  // kristal kümesi
  const kristal = (x: number, y: number, w: number, h: number, a: number) => {
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = dogrusal(c, -w, 0, w, 0, [[0, '#fff6b0'], [0.5, '#e6cf40'], [1, '#8a7210']]);
    c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w * 0.7, -h); c.lineTo(0, -h - w); c.lineTo(w * 0.7, -h); c.lineTo(w, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.moveTo(-w * 0.6, -1); c.lineTo(-w * 0.5, -h); c.lineTo(0, -h - w * 0.9); c.lineTo(-w * 0.1, -1); c.closePath(); c.fill();
    c.restore();
  };
  kristal(9, 22, 3.2, 8, -0.5); kristal(21, 22, 3, 7, 0.45); kristal(15, 23, 4.2, 12, 0.05); kristal(12, 24, 2.4, 4, -0.9); kristal(18.5, 24, 2.2, 4, 0.9);
  c.fillStyle = dogrusal(c, 0, 20, 0, 26, [[0, '#a89030'], [1, '#4a3c10']]);
  c.beginPath(); c.ellipse(15, 23.5, 9, 3, 0, 0, 7); c.fill();
  for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(8 + r() * 14, 8 + r() * 12, 0.35 + r() * 0.4, 0, 7); c.fill(); }
}

function kaya(c: C): void {
  const r = tohumUret(29);
  c.save(); c.translate(18, 19);
  c.beginPath();
  const n = 11;
  for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI * 2, rr = 15 + (k % n === 0 ? 0 : (r() - 0.5) * 3.4); const x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.95; if (k) c.lineTo(x, y); else c.moveTo(x, y); }
  c.closePath();
  c.fillStyle = radyal(c, -6, -7, 1, 0, 0, 17, [[0, '#c8b4a4'], [0.35, '#9a8474'], [0.75, '#6a5448'], [1, '#3a2a24']]);
  c.fill();
  c.save(); c.clip();
  // yüzey kırıkları ve fasetler
  for (let i = 0; i < 6; i++) {
    const a = r() * 6.28, rr = r() * 10;
    c.fillStyle = r() < 0.5 ? 'rgba(255,240,220,0.14)' : 'rgba(30,20,16,0.2)';
    c.beginPath(); c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); c.lineTo(Math.cos(a + 0.8) * (rr + 6), Math.sin(a + 0.8) * (rr + 6)); c.lineTo(Math.cos(a + 1.5) * (rr + 3), Math.sin(a + 1.5) * (rr + 3)); c.closePath(); c.fill();
  }
  c.strokeStyle = 'rgba(30,18,14,0.55)'; c.lineWidth = 0.7;
  c.beginPath(); c.moveTo(-3, -12); c.lineTo(0, -4); c.lineTo(-2, 3); c.lineTo(3, 10); c.stroke();
  c.strokeStyle = 'rgba(255,240,220,0.3)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-2.3, -12); c.lineTo(0.7, -4); c.stroke();
  asinma(c, r, -15, -15, 30, 30, 40);
  // alt gölge tarafı
  c.fillStyle = dogrusal(c, -10, -10, 10, 14, [[0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.45)']]); c.fillRect(-17, -17, 34, 34);
  c.restore();
  c.restore();
}

function kemikTile(c: C): void {
  const r = tohumUret(55);
  c.fillStyle = dogrusal(c, 0, 0, 0, 10, [[0, '#fffaf0'], [0.3, '#ece2ca'], [0.7, '#c8b894'], [1, '#7a6a50']]);
  c.fillRect(0, 0.5, 16, 8.5);
  c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(0, 1.3, 16, 0.6);
  for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(120,100,70,0.3)'; c.beginPath(); c.ellipse(1 + r() * 14, 3 + r() * 5, 0.5 + r() * 0.8, 0.3, 0, 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(110,90,60,0.35)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(2, 5); c.quadraticCurveTo(8, 4, 13, 5.6); c.stroke();
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, 8.4, 16, 0.6);
}

function kemikUc(c: C): void {
  for (const [x, y] of [[6, 3.6], [6, 8.4]]) {
    c.fillStyle = radyal(c, x - 1.6, y - 1.6, 0.3, x, y, 4, [[0, '#ffffff'], [0.45, '#ece2ca'], [1, '#8a7a5a']]);
    c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill();
  }
  c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.ellipse(6, 6, 1.4, 0.6, 0, 0, 7); c.fill();
}

function fener(c: C): void {
  c.fillStyle = radyal(c, 10, 10, 0, 10, 10, 10, [[0, 'rgba(255,240,170,0.7)'], [0.5, 'rgba(255,224,138,0.3)'], [1, 'rgba(255,224,138,0)']]); c.fillRect(0, 0, 20, 20);
  c.fillStyle = radyal(c, 8, 8, 0.5, 10, 10, 7, [[0, '#ffffff'], [0.3, '#fff2b0'], [0.75, '#ffc848'], [1, '#c07a10']]);
  c.beginPath(); c.arc(10, 10, 6.8, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(7.6, 7.4, 2.2, 1.4, -0.6, 0, 7); c.fill();
  c.strokeStyle = 'rgba(150,80,10,0.45)'; c.lineWidth = 0.6; c.beginPath(); c.arc(10, 10, 6.6, 0.3, 2.6); c.stroke();
}

function kabarcik(c: C): void {
  c.fillStyle = radyal(c, 15, 15, 6, 15, 15, 13.5, [[0, 'rgba(159,232,255,0.05)'], [0.75, 'rgba(159,232,255,0.22)'], [0.95, 'rgba(220,250,255,0.85)'], [1, 'rgba(159,232,255,0)']]);
  c.beginPath(); c.arc(15, 15, 13.5, 0, 7); c.fill();
  // gökkuşağı yansıması
  c.strokeStyle = 'rgba(255,180,240,0.35)'; c.lineWidth = 1; c.beginPath(); c.arc(15, 15, 11.8, 0.2, 1.4); c.stroke();
  c.strokeStyle = 'rgba(180,255,200,0.3)'; c.lineWidth = 1; c.beginPath(); c.arc(15, 15, 11.8, 1.5, 2.4); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(10.5, 9.5, 3.4, 2, -0.7, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(19.5, 20.5, 1.2, 0, 7); c.fill();
}

function golge(c: C): void {
  const puf = [[11, 18, 9], [20, 12, 11], [29, 18, 9], [23, 23, 8], [15, 23, 7]] as const;
  for (const [x, y, rr] of puf) { c.fillStyle = radyal(c, x, y + 2, 0, x, y + 2, rr + 2, [[0, 'rgba(20,8,40,0.5)'], [1, 'rgba(20,8,40,0)']]); c.beginPath(); c.arc(x, y + 2, rr + 2, 0, 7); c.fill(); }
  for (const [x, y, rr] of puf) { c.fillStyle = radyal(c, x - rr * 0.35, y - rr * 0.4, 0.5, x, y, rr, [[0, '#d2c2f0'], [0.4, '#9a86c8'], [1, '#4a3878']]); c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); }
  // gözler
  for (const x of [16, 24]) { c.fillStyle = radyal(c, x, 16, 0, x, 16, 2.4, [[0, '#ffe6ff'], [0.5, '#e070ff'], [1, 'rgba(120,30,160,0)']]); c.beginPath(); c.ellipse(x, 16, 2.2, 1.4, 0, 0, 7); c.fill(); }
}

function salon(c: C): void {
  c.lineWidth = 3.4;
  c.strokeStyle = dogrusal(c, 0, 2, 0, 34, [[0, '#f0d8ff'], [0.45, '#c07cff'], [1, '#4a1a7a']]);
  c.beginPath(); c.arc(18, 18, 14, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 0.7; c.beginPath(); c.arc(18, 18, 15.4, 3.6, 5.5); c.stroke();
  c.strokeStyle = 'rgba(30,0,60,0.45)'; c.lineWidth = 0.7; c.beginPath(); c.arc(18, 18, 12.4, 0.4, 2.8); c.stroke();
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const x = 18 + Math.cos(a) * 14, y = 18 + Math.sin(a) * 14; c.fillStyle = radyal(c, x - 0.6, y - 0.6, 0, x, y, 2.6, [[0, '#ffffff'], [0.4, '#e0b0ff'], [1, '#5a2090']]); c.beginPath(); c.moveTo(x, y - 2.6); c.lineTo(x + 2, y); c.lineTo(x, y + 2.6); c.lineTo(x - 2, y); c.closePath(); c.fill(); }
}

function miknatis(c: C): void {
  const r = tohumUret(8);
  altGolge(c, 10, 30.5, 9, 1.6, 0.45);
  c.fillStyle = dogrusal(c, 2, 0, 18, 0, [[0, '#7a1818'], [0.25, '#ff8a80'], [0.5, '#e04a44'], [1, '#6a1010']]);
  c.beginPath(); c.roundRect(2, 2, 16, 28, 4); c.fill();
  hacim(c, 2, 2, 16, 28, 0.35, 0.3);
  // kutup başlığı
  c.fillStyle = dogrusal(c, 2, 0, 18, 0, [[0, '#6a7078'], [0.3, '#ffffff'], [0.55, '#c8d0d8'], [1, '#4a5058']]);
  c.fillRect(2, 10, 16, 6);
  c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(2, 15.4, 16, 0.6);
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.font = 'bold 5px sans-serif'; c.textAlign = 'center'; c.fillText('N', 10, 8.2); c.fillText('S', 10, 24.5);
  asinma(c, r, 2, 2, 16, 28, 14);
  percin(c, 4.5, 13, 0.7); percin(c, 15.5, 13, 0.7);
}

function sarmasikTile(c: C): void {
  // 16×28 dikey döşenir: kıvrımlı gövde + iki yaprak
  c.lineCap = 'round';
  c.strokeStyle = '#1e4a2a'; c.lineWidth = 4; c.beginPath(); c.moveTo(7, 0); c.bezierCurveTo(10, 9, 4, 19, 7, 28); c.stroke();
  c.strokeStyle = dogrusal(c, 4, 0, 10, 0, [[0, '#2e7a44'], [0.5, '#6ad08a'], [1, '#2a6a3a']]); c.lineWidth = 3; c.beginPath(); c.moveTo(7, 0); c.bezierCurveTo(10, 9, 4, 19, 7, 28); c.stroke();
  c.strokeStyle = 'rgba(220,255,220,0.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(6.4, 1); c.bezierCurveTo(9.2, 9, 3.4, 19, 6.4, 27); c.stroke();
  const yaprak = (x: number, y: number, a: number) => {
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = 'rgba(0,30,10,0.3)'; c.beginPath(); c.ellipse(4.5, 0.8, 4.5, 2.3, 0, 0, 7); c.fill();
    c.fillStyle = dogrusal(c, 0, -2.4, 0, 2.4, [[0, '#a8f0b0'], [0.45, '#4ab06a'], [1, '#1e5a30']]);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(4, -3.2, 8.5, 0); c.quadraticCurveTo(4, 3, 0, 0); c.fill();
    c.strokeStyle = 'rgba(20,60,30,0.55)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(0.5, 0); c.lineTo(7.5, 0); c.stroke();
    c.restore();
  };
  yaprak(8.5, 7, -0.4); yaprak(5.5, 21, Math.PI + 0.4);
}

function bulutTile(c: C): void {
  // 22×24 yatay döşenir: kırılgan bulut kümeleri
  const puf = [[11, 13, 10], [3, 15, 7], [19, 15, 7], [7, 9, 6], [16, 9, 6]] as const;
  for (const [x, y, rr] of puf) { c.fillStyle = 'rgba(60,70,120,0.22)'; c.beginPath(); c.arc(x, y + 2, rr, 0, 7); c.fill(); }
  for (const [x, y, rr] of puf) { c.fillStyle = radyal(c, x - rr * 0.35, y - rr * 0.45, 0.5, x, y, rr, [[0, '#ffffff'], [0.5, '#e4eaff'], [1, '#9aa8e0']]); c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(120,130,190,0.45)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(8, 14); c.lineTo(10, 17); c.lineTo(9, 20); c.stroke();
}

function guverteTile(c: C): void {
  const r = tohumUret(66);
  for (let i = 0; i < 4; i++) {
    const y = i * 8;
    c.fillStyle = dogrusal(c, 0, y, 0, y + 8, [[0, i % 2 ? '#c49660' : '#b88a54'], [0.6, '#8a5e32'], [1, '#5a3a1c']]);
    c.fillRect(0, y, 32, 8);
    ahsapDamar(c, r, 0, y + 0.6, 32, 7);
    c.fillStyle = 'rgba(30,14,4,0.6)'; c.fillRect(0, y + 7.4, 32, 0.6);
    c.fillStyle = 'rgba(255,230,190,0.3)'; c.fillRect(0, y, 32, 0.5);
    const ek = (i * 11 + 5) % 32;
    c.fillStyle = 'rgba(30,14,4,0.55)'; c.fillRect(ek, y, 0.6, 7.4);
    c.fillStyle = '#3a3a40'; c.beginPath(); c.arc(ek + 2, y + 4, 0.6, 0, 7); c.fill(); c.beginPath(); c.arc(ek - 1.6, y + 4, 0.6, 0, 7); c.fill();
  }
  asinma(c, r, 0, 0, 32, 32, 20);
}

function gelgitTile(c: C): void {
  // 32×14 yatay döşenir: köpüklü su şeridi
  c.fillStyle = dogrusal(c, 0, 3, 0, 14, [[0, 'rgba(160,220,255,0.9)'], [0.3, 'rgba(58,168,255,0.75)'], [1, 'rgba(20,80,180,0.55)']]);
  c.beginPath(); c.moveTo(0, 4); for (let x = 0; x <= 32; x += 2) c.lineTo(x, 4 + Math.sin((x / 32) * Math.PI * 4) * 1.2); c.lineTo(32, 14); c.lineTo(0, 14); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(235,250,255,0.9)'; c.lineWidth = 1.4; c.beginPath(); for (let x = 0; x <= 32; x += 2) { const y = 3.6 + Math.sin((x / 32) * Math.PI * 4) * 1.2; if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
  for (const [x, y, rr] of [[6, 3, 1.2], [14, 4.5, 0.8], [23, 2.8, 1], [28, 5, 0.6]] as const) { c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(0, 7, 32, 0.8);
}

function buzTile(c: C): void {
  // 32×10 yatay döşenir: donmuş yüzey kabuğu
  const r = tohumUret(81);
  c.fillStyle = dogrusal(c, 0, 0, 0, 10, [[0, '#f4feff'], [0.25, '#bdf0ff'], [0.7, '#7ac8e8'], [1, '#3a88b0']]);
  c.fillRect(0, 1, 32, 9);
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(0, 1, 32, 1);
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 0.5;
  for (let i = 0; i < 4; i++) { let x = 2 + r() * 28, y = 3 + r() * 3; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 2; k++) { x += (r() - 0.5) * 7; y += r() * 3; c.lineTo(x, y); } c.stroke(); }
  for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.arc(r() * 32, 3 + r() * 6, 0.3 + r() * 0.5, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(20,70,110,0.35)'; c.fillRect(0, 9.2, 32, 0.8);
}

function musluk(c: C): void {
  // 20×28; yerel köken (4,16) → mekanizma koordinatı (0,0)
  const r = tohumUret(14);
  c.save(); c.translate(4, 16);
  const metal = (x0: number, x1: number): CanvasGradient => dogrusal(c, x0, 0, x1, 0, [[0, '#3a464c'], [0.3, '#c8d4da'], [0.55, '#8a9aa2'], [1, '#2a343a']]);
  // boru gövdesi
  c.fillStyle = metal(2, 8); c.fillRect(2, -4, 6, 12);
  // çıkış ağzı
  c.fillStyle = dogrusal(c, 0, 6, 0, 11, [[0, '#d8e2e8'], [0.4, '#7a8a92'], [1, '#2a343a']]); c.beginPath(); c.roundRect(2, 6, 10, 5, 1.5); c.fill();
  c.fillStyle = '#101418'; c.beginPath(); c.ellipse(9.5, 10.8, 2, 0.7, 0, 0, 7); c.fill();
  // vana kutusu
  c.fillStyle = dogrusal(c, 0, -14, 0, -2, [[0, '#c0ccd2'], [0.4, '#7a8a92'], [1, '#2e3a40']]); c.beginPath(); c.roundRect(-2, -14, 16, 12, 3); c.fill();
  hacim(c, -2, -14, 16, 12, 0.4, 0.3);
  asinma(c, r, -1, -13, 14, 10, 12);
  percin(c, 0.5, -11.5, 0.8); percin(c, 11.5, -11.5, 0.8); percin(c, 0.5, -4.5, 0.8); percin(c, 11.5, -4.5, 0.8);
  // kırmızı volan
  c.fillStyle = radyal(c, 5, -9.4, 0.3, 6, -8, 3.6, [[0, '#ffb0a0'], [0.5, '#d03a2a'], [1, '#5a1008']]); c.beginPath(); c.arc(6, -8, 3.4, 0, 7); c.fill();
  c.fillStyle = '#5a1008'; c.beginPath(); c.arc(6, -8, 1.2, 0, 7); c.fill();
  c.restore();
}

function damla(c: C): void {
  c.fillStyle = radyal(c, 2, 4, 0.2, 2.5, 4.4, 2.6, [[0, '#ffffff'], [0.4, '#dff4ff'], [1, '#8ac8f0']]);
  c.beginPath(); c.moveTo(2.5, 0); c.quadraticCurveTo(5, 4, 4.4, 5.2); c.arc(2.5, 4.8, 2, 0.2, Math.PI - 0.2); c.quadraticCurveTo(0, 4, 2.5, 0); c.fill();
}

function tuccar(c: C): void {
  // 60×56, köken (30,50)
  const r = tohumUret(101);
  c.save(); c.translate(30, 50);
  altGolge(c, 0, 1, 27, 4, 0.5);
  // çadır direkleri
  for (const x of [-21, 19]) { c.fillStyle = dogrusal(c, x, 0, x + 3, 0, [[0, '#2a1a0c'], [0.5, '#7a5530'], [1, '#2a1a0c']]); c.fillRect(x, -36, 3, 36); }
  // tezgâh
  c.fillStyle = dogrusal(c, 0, -12, 0, 2, [[0, '#9a6a3a'], [0.4, '#6a4a2a'], [1, '#3a2410']]); c.fillRect(-22, -12, 44, 14);
  ahsapDamar(c, r, -22, -9, 44, 10, false);
  c.fillStyle = dogrusal(c, 0, -14, 0, -9, [[0, '#d8a060'], [0.5, '#8a5a30'], [1, '#4a2e14']]); c.beginPath(); c.roundRect(-24, -14, 48, 5, 1.5); c.fill();
  c.fillStyle = 'rgba(255,230,180,0.45)'; c.fillRect(-23, -13.6, 46, 0.8);
  // tüccar
  c.fillStyle = dogrusal(c, 4, 0, 18, 0, [[0, '#3a6a4a'], [0.4, '#6aa07a'], [1, '#2a4a34']]); c.beginPath(); c.roundRect(3, -25, 14, 13, [5, 5, 0, 0]); c.fill();
  c.fillStyle = radyal(c, 8.5, -31.5, 0.5, 10, -30, 6.5, [[0, '#ffe0c0'], [0.6, '#e0a878'], [1, '#8a5a3a']]); c.beginPath(); c.arc(10, -30, 6, 0, 7); c.fill();
  c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(8, -30.5, 0.8, 0, 7); c.arc(12.2, -30.5, 0.8, 0, 7); c.fill();
  c.fillStyle = dogrusal(c, 0, -38, 0, -32, [[0, '#c04a3a'], [1, '#6a1a14']]); c.beginPath(); c.ellipse(10, -34.5, 6.8, 3, 0, Math.PI, 0); c.fill();
  // mallar
  for (const [x, renk] of [[-18, '#ff6a4a'], [-12, '#6ac8ff'], [-6, '#ffd040']] as const) {
    c.fillStyle = radyal(c, x - 1, -16.5, 0.3, x, -15.5, 2.6, [[0, '#ffffff'], [0.4, renk], [1, '#1a1010']]); c.beginPath(); c.arc(x, -15.6, 2.4, 0, 7); c.fill();
  }
  // tente: çizgili, kıvrımlı saçak
  c.beginPath(); c.moveTo(-26, -34); c.lineTo(26, -34); c.lineTo(18, -47); c.lineTo(-18, -47); c.closePath();
  c.save(); c.clip();
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f0e0c0' : '#c84a3a'; c.fillRect(-26 + i * 6.5, -48, 6.5, 15); }
  c.fillStyle = dogrusal(c, 0, -47, 0, -34, [[0, 'rgba(255,255,255,0.3)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.35)']]); c.fillRect(-26, -48, 52, 15);
  c.restore();
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#e0d0b0' : '#a83a2c'; c.beginPath(); c.arc(-22.75 + i * 6.5, -34, 3.25, 0, Math.PI); c.fill(); }
  // asılı fener
  c.strokeStyle = '#2a1a0c'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-16, -34); c.lineTo(-16, -30); c.stroke();
  c.fillStyle = radyal(c, -16, -26, 0, -16, -26, 8, [[0, 'rgba(255,220,120,0.6)'], [1, 'rgba(255,220,120,0)']]); c.fillRect(-24, -34, 16, 16);
  c.fillStyle = radyal(c, -17, -27, 0.3, -16, -26, 3.6, [[0, '#ffffff'], [0.4, '#ffd070'], [1, '#a05a10']]); c.beginPath(); c.roundRect(-18.5, -30, 5, 7, 1.5); c.fill();
  c.restore();
}

function cesme(c: C): void {
  // 48×48, köken (24,44)
  const r = tohumUret(102);
  c.save(); c.translate(24, 44);
  altGolge(c, 0, 0, 22, 4, 0.5);
  // havuz
  c.fillStyle = dogrusal(c, 0, -12, 0, 0, [[0, '#a8b8c0'], [0.4, '#6a7a82'], [1, '#2e3a40']]); c.beginPath(); c.ellipse(0, -5, 20, 7, 0, 0, 7); c.fill();
  c.fillStyle = dogrusal(c, 0, -10, 0, -3, [[0, '#bfe8ff'], [1, '#2a8ae6']]); c.beginPath(); c.ellipse(0, -7.5, 16.5, 4.2, 0, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(-6, -8.6, 5, 1, 0, 0, 7); c.fill();
  // sütun
  c.fillStyle = dogrusal(c, -6, 0, 6, 0, [[0, '#4a5a62'], [0.3, '#c0ccd2'], [0.6, '#8a9aa2'], [1, '#3a464c']]); c.fillRect(-5, -30, 10, 23);
  for (const y of [-26, -15]) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-5, y, 10, 0.7); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-5, y + 0.7, 10, 0.5); }
  asinma(c, r, -5, -30, 10, 22, 12);
  // taç kase
  c.fillStyle = dogrusal(c, 0, -38, 0, -28, [[0, '#d8e2e8'], [0.4, '#8a9aa2'], [1, '#3a464c']]); c.beginPath(); c.ellipse(0, -31, 10, 4.5, 0, 0, 7); c.fill();
  c.fillStyle = radyal(c, -1, -35, 0.5, 0, -33.5, 5.4, [[0, '#ffffff'], [0.35, '#bfe8ff'], [1, '#2a8ae6']]); c.beginPath(); c.arc(0, -34, 5, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(-1.6, -35.6, 1.2, 0, 7); c.fill();
  c.restore();
}

function tabela(c: C): void {
  // 40×48, köken (20,44)
  const r = tohumUret(103);
  c.save(); c.translate(20, 44);
  altGolge(c, 0, 0, 8, 2, 0.5);
  c.fillStyle = dogrusal(c, -2, 0, 2, 0, [[0, '#2a1a0c'], [0.5, '#8a6038'], [1, '#2a1a0c']]); c.fillRect(-1.8, -27, 3.6, 27);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.roundRect(-14, -41, 31, 18, 3); c.fill();
  c.fillStyle = dogrusal(c, 0, -43, 0, -25, [[0, '#c49460'], [0.5, '#8a6a42'], [1, '#4a3018']]); c.beginPath(); c.roundRect(-15, -43, 30, 18, 3); c.fill();
  ahsapDamar(c, r, -14, -42, 28, 16);
  hacim(c, -15, -43, 30, 18, 0.35, 0.35);
  c.fillStyle = 'rgba(255,230,180,0.75)'; c.fillRect(-10, -38.5, 20, 1.6); c.fillStyle = 'rgba(255,230,180,0.55)'; c.fillRect(-10, -34.5, 15, 1.6); c.fillRect(-10, -30.5, 18, 1.6);
  percin(c, -12.5, -40.5, 0.8); percin(c, 12.5, -40.5, 0.8); percin(c, -12.5, -27.5, 0.8); percin(c, 12.5, -27.5, 0.8);
  c.restore();
}

/** mekanizma dokuları — sahne kurulumunda duzenekDokulariEkle içinden çağrılır */
export function mekanikDokulariEkle(b: TextureBaker): void {
  b.ekle('mk_testere', 64, 64, testere);
  b.ekle('mk_yay_taban', 32, 10, yayTaban);
  b.ekle('mk_yay_sarmal', 24, 20, yaySarmal);
  b.ekle('mk_yay_ust', 28, 8, yayUst);
  b.ekle('mk_fan_govde', 30, 30, fanGovde);
  b.ekle('mk_fan_pervane', 22, 22, fanPervane);
  b.ekle('mk_makara', 10, 10, makara);
  b.ekle('mk_boru', 32, 32, boru);
  b.ekle('mk_vagon_uc', 6, 14, vagonUc);
  b.ekle('mk_teker_k', 10, 10, tekerKucuk);
  b.ekle('mk_portal', 44, 44, portal);
  b.ekle('mk_kukurt', 30, 30, kukurt);
  b.ekle('mk_kaya', 36, 36, kaya);
  b.ekle('mk_kemik_uc', 12, 12, kemikUc);
  b.ekle('mk_fener', 20, 20, fener);
  b.ekle('mk_kabarcik', 30, 30, kabarcik);
  b.ekle('mk_golge', 40, 34, golge);
  b.ekle('mk_salon', 36, 36, salon);
  b.ekle('mk_miknatis', 20, 32, miknatis);
  b.ekle('mk_musluk', 20, 28, musluk);
  b.ekle('mk_damla', 5, 7, damla);
  b.ekle('mk_tuccar', 60, 56, tuccar);
  b.ekle('mk_cesme', 48, 48, cesme);
  b.ekle('mk_tabela', 40, 48, tabela);
  b.tekil('mk_ruzgar_y_t', 48, 24, (c, w, h) => ruzgar(c, w, h, false), true);
  b.tekil('mk_ruzgar_d_t', 24, 48, (c, w, h) => ruzgar(c, w, h, true), true);
  b.tekil('mk_bant_t', 16, 10, (c) => bantDoku(c, 1), true);
  b.tekil('mk_bant_sol_t', 16, 10, (c) => bantDoku(c, -1), true);
  b.tekil('mk_vagon_t', 24, 14, vagonDoku, true);
  b.tekil('mk_diken_yukari_t', 10, 16, (c) => diken(c, 'yukari'), true);
  b.tekil('mk_diken_asagi_t', 10, 16, (c) => diken(c, 'asagi'), true);
  b.tekil('mk_diken_sag_t', 16, 10, (c) => diken(c, 'sag'), true);
  b.tekil('mk_diken_sol_t', 16, 10, (c) => diken(c, 'sol'), true);
  b.tekil('mk_kemik_t', 16, 10, kemikTile, true);
  b.tekil('mk_sarmasik_t', 16, 28, sarmasikTile, true);
  b.tekil('mk_bulut_t', 22, 24, bulutTile, true);
  b.tekil('mk_guverte_t', 32, 32, guverteTile, true);
  b.tekil('mk_gelgit_t', 32, 14, gelgitTile, true);
  b.tekil('mk_buz_t', 32, 10, buzTile, true);
}

const DIKEN_DOKU: Record<string, string> = { yukari: 'mk_diken_yukari_t', asagi: 'mk_diken_asagi_t', sag: 'mk_diken_sag_t', sol: 'mk_diken_sol_t' };

function GraphicsKap(ad: string): Graphics { const g = new Graphics(); g.label = ad; return g; }

export class MekanikGorunum {
  private readonly kok = new Container();
  /** dinamik sıvılar (musluk, taşkın) — zeminin arkasında ayrı katman */
  private readonly siviKok = new Container();
  /** mekanizma adı → çizim düğümleri */
  private readonly dugum = new Map<string, Container[]>();
  private zaman = 0;

  constructor(private readonly w: World, private readonly b: TextureBaker, katman: Container, siviKatman?: Container) {
    katman.addChild(this.kok);
    (siviKatman ?? katman).addChild(this.siviKok);
    for (const k of w.mekanik) this.kur(k.m.ad, k.durum);
    this.etkilesimleriKur(katman);
  }

  private sprite(ad: string, ax = 0, ay = 0): Sprite { const s = new Sprite(this.b.al(ad)); s.anchor.set(ax, ay); return s; }
  private doseme(ad: string, w: number, h: number): TilingSprite { return new TilingSprite({ texture: this.b.al(ad), width: Math.max(1, w), height: Math.max(1, h) }); }

  /** tüccar, çeşme ve tabela (etkileşim ipucu HUD'da; burada dünya nesnesi) */
  private etkilesimleriKur(katman: Container): void {
    for (const e of this.w.etkilesimler) {
      const s = e.tur === 'tuccar' ? this.sprite('mk_tuccar', 0.5, 50 / 56) : e.tur === 'cesme' ? this.sprite('mk_cesme', 0.5, 44 / 48) : this.sprite('mk_tabela', 0.5, 44 / 48);
      s.position.set(e.x, e.y);
      s.label = 'etkilesim:' + e.tur;
      katman.addChild(s);
    }
  }

  private kur(ad: string, durum: unknown): void {
    const d = durum as Record<string, unknown> | unknown[];
    const liste: Container[] = [];
    const ekle = <T extends Container>(c: T): T => { c.label ||= ad; this.kok.addChild(c); liste.push(c); return c; };
    const ekleSivi = <T extends Container>(c: T): T => { this.siviKok.addChild(c); liste.push(c); return c; };
    const dizi = Array.isArray(d) ? d : [];
    if (ad === 'akinti' || ad === 'lavSurfu') {
      // durağan akım alanı: kurulumda bir kez çizilir
      for (const z of dizi as { x: number; y: number; w: number; h: number; dx: number }[]) {
        const g = ekle(GraphicsKap(ad));
        const renk = ad === 'lavSurfu' ? RENK.surf : RENK.akinti;
        g.rect(z.x, z.y, z.w, z.h).fill({ color: renk, alpha: 0.08 });
        const n = Math.max(1, Math.floor(z.h / 14));
        const ok = Math.sign(z.dx) || 1;
        for (let i = 0; i < n; i++) {
          const yy = z.y + 8 + i * 14, mx = z.x + z.w / 2;
          g.moveTo(mx - ok * 12, yy - 5).lineTo(mx + ok * 13, yy).lineTo(mx - ok * 12, yy + 5).closePath().fill({ color: renk, alpha: 0.18 });
          g.moveTo(mx - ok * 10, yy - 3.5).lineTo(mx + ok * 11, yy).lineTo(mx - ok * 10, yy + 3.5).closePath().fill({ color: renk, alpha: 0.45 });
          g.moveTo(mx - ok * 9, yy - 2.6).lineTo(mx + ok * 8, yy - 0.4).stroke({ width: 1, color: 0xffffff, alpha: 0.4 });
        }
      }
    } else if (ad === 'gelgit') {
      for (const z of dizi as { x: number; w: number }[]) { const s = ekle(this.doseme('mk_gelgit_t', z.w, 14)); s.label = `gelgit:${z.x}`; s.position.set(z.x, 0); }
    } else if (ad === 'buz') {
      for (const z of dizi as { x: number; w: number }[]) { const s = ekle(this.doseme('mk_buz_t', z.w, 10)); s.position.set(z.x, 0); s.visible = false; }
    } else if (ad === 'koruk') {
      for (const z of dizi as { x: number; y: number; w: number; h: number }[]) {
        const g = ekle(GraphicsKap(ad));
        g.rect(z.x, z.y, z.w, z.h).fill({ color: RENK.koruk, alpha: 0.06 });
        const n = Math.floor(z.h / 16);
        for (let i = 0; i < n; i++) {
          g.moveTo(z.x, z.y + i * 16).lineTo(z.x + z.w * 0.5, z.y + i * 16 + 8).lineTo(z.x, z.y + i * 16 + 16).stroke({ width: 3, color: RENK.koruk, alpha: 0.1 });
          g.moveTo(z.x, z.y + i * 16).lineTo(z.x + z.w * 0.5, z.y + i * 16 + 8).lineTo(z.x, z.y + i * 16 + 16).stroke({ width: 1.2, color: 0xeafff4, alpha: 0.3 });
        }
      }
    } else if (ad === 'kukurt') {
      for (const z of dizi as { x: number; y: number }[]) { const s = ekle(this.sprite('mk_kukurt', 0.5, 0.6)); s.position.set(z.x + TILE / 2, z.y + TILE / 2); }
    } else if (ad === 'dusenKaya') {
      for (const z of dizi as { x: number }[]) { const s = ekle(this.sprite('mk_kaya', 0.5, 0.5)); s.position.set(z.x, 0); }
    } else if (ad === 'kemikKopru') {
      for (const z of dizi as { x: number; y: number; w: number }[]) {
        const k = ekle(new Container());
        k.addChild(this.doseme('mk_kemik_t', z.w, 10));
        for (const x of [0, z.w]) { const u = this.sprite('mk_kemik_uc', 0.5, 0.5); u.position.set(x, 4.5); k.addChild(u); }
        k.position.set(z.x, z.y);
      }
    } else if (ad === 'fenerBaligi') {
      for (const z of dizi as { x: number; y: number }[]) {
        const g = ekle(this.sprite('mk_fener', 0.5, 0.5));
        const is = new Sprite(this.b.al('isik')); is.anchor.set(0.5); is.tint = 0xffe08a; is.width = is.height = 120; is.alpha = 0.32; this.kok.addChild(is); liste.push(is);
        g.position.set(z.x + TILE / 2, z.y + TILE / 2);
      }
    } else if (ad === 'havaKabarcigi') {
      for (const z of dizi as { x: number; y: number }[]) { const s = ekle(this.sprite('mk_kabarcik', 0.5, 0.5)); s.position.set(z.x, z.y); }
    } else if (ad === 'golgeBulutu') {
      for (const z of dizi as { x: number; y: number }[]) { const s = ekle(this.sprite('mk_golge', 0.5, 0.5)); s.position.set(z.x, z.y); }
    } else if (ad === 'donenSalon') {
      dizi.forEach(() => { const s = ekle(this.sprite('mk_salon', 0.5, 0.5)); s.position.set(16, 16); });
    } else if (ad === 'isinlanma') {
      for (const z of dizi as { ax: number; ay: number; bx: number; by: number }[]) {
        for (const [x, y] of [[z.ax, z.ay], [z.bx, z.by]]) { const s = ekle(this.sprite('mk_portal', 0.5, 0.5)); s.position.set(x, y); }
      }
    } else if (ad === 'boru') {
      for (const z of dizi as { x: number; y: number; yon: 1 | -1 }[]) {
        const s = ekle(this.sprite('mk_boru'));
        if (z.yon > 0) s.position.set(z.x, z.y); else { s.scale.x = -1; s.position.set(z.x + TILE, z.y); }
      }
    } else if (ad === 'miktaris') {
      for (const z of dizi as { x: number; y: number; yaricap: number }[]) {
        const k = ekle(new Container());
        const halka = new Graphics();
        halka.circle(0, 0, z.yaricap).fill({ color: RENK.miknatis, alpha: 0.035 });
        for (const [rr, a] of [[1, 0.2], [0.72, 0.1], [0.44, 0.06]]) halka.circle(0, 0, z.yaricap * rr).stroke({ width: 1.2, color: RENK.miknatis, alpha: a });
        k.addChild(halka);
        k.addChild(this.sprite('mk_miknatis', 0.5, 0.5));
        k.position.set(z.x, z.y);
      }
    } else if (ad === 'sarmasik') {
      for (const z of dizi as { x: number; y: number; boy: number }[]) { const s = ekle(this.doseme('mk_sarmasik_t', 16, z.boy)); s.position.set(z.x, z.y); }
    } else if (ad === 'vagon') {
      for (const z of dizi as { w: number }[]) {
        const k = ekle(new Container());
        k.addChild(this.doseme('mk_vagon_t', z.w, 14));
        const sol = this.sprite('mk_vagon_uc'); k.addChild(sol);
        const sag = this.sprite('mk_vagon_uc'); sag.scale.x = -1; sag.x = z.w; k.addChild(sag);
        for (const x of [5, z.w - 5]) { const t = this.sprite('mk_teker_k', 0.5, 0.5); t.position.set(x, 14); k.addChild(t); }
      }
    } else if (ad === 'kirilganBulut') {
      for (const z of dizi as { x: number; y: number; w: number }[]) { const s = ekle(this.doseme('mk_bulut_t', z.w, 24)); s.position.set(z.x, z.y - 3); }
    } else if (ad === 'egikGuverte') {
      for (const z of dizi as { x: number; y: number; w: number; h: number }[]) { const s = ekle(this.doseme('mk_guverte_t', z.w, z.h)); s.position.set(z.x, z.y); }
    } else if (ad === 'diken') {
      for (const z of dizi as { x: number; y: number; yon: string }[]) { const s = ekle(this.doseme(DIKEN_DOKU[z.yon] ?? DIKEN_DOKU.yukari, 1, 1)); s.visible = false; }
    } else if (ad === 'testere') {
      for (const z of dizi as { yaricap: number }[]) { const s = ekle(this.sprite('mk_testere', 0.5, 0.5)); s.scale.set(z.yaricap / TESTERE_R); }
    } else if (ad === 'yay') {
      for (const z of dizi as { x: number; y: number }[]) {
        const k = ekle(new Container());
        const sarmal = this.sprite('mk_yay_sarmal'); sarmal.x = 4; k.addChild(sarmal);
        const taban = this.sprite('mk_yay_taban'); taban.y = TILE - 10; k.addChild(taban);
        k.addChild(this.sprite('mk_yay_ust'));
        k.position.set(z.x, z.y);
      }
    } else if (ad === 'bant') {
      for (const z of dizi as { plat: number; dx: number }[]) {
        const k = ekle(new Container());
        const p = this.w.platformlar[z.plat];
        const pw = p ? p.w : TILE;
        k.addChild(this.doseme(z.dx < 0 ? 'mk_bant_sol_t' : 'mk_bant_t', pw, 10));
        for (const x of [4.5, pw - 4.5]) { const m = this.sprite('mk_makara', 0.5, 0.5); m.position.set(x, 5); k.addChild(m); }
        if (p) k.position.set(p.x, p.y);
      }
    } else if (ad === 'vantilator') {
      for (const z of dizi as { x: number; y: number; w: number; h: number; yonX: number }[]) {
        const k = ekle(new Container());
        const ak = this.doseme(z.yonX !== 0 ? 'mk_ruzgar_y_t' : 'mk_ruzgar_d_t', z.w - 4, z.h - 4); ak.position.set(2, 2); k.addChild(ak);
        k.addChild(this.sprite('mk_fan_govde', 0.5, 0.5));
        k.addChild(this.sprite('mk_fan_pervane', 0.5, 0.5));
        k.position.set(z.x, z.y);
      }
    } else if (ad === 'musluk') {
      for (const z of dizi as { x: number; y: number }[]) {
        const k = ekle(new Container());
        const govde = this.sprite('mk_musluk'); govde.position.set(-4, -16); k.addChild(govde);
        for (let i = 0; i < 3; i++) { const dm = this.sprite('mk_damla', 0.5, 0.5); dm.position.set(8, 16 + i * 7); dm.visible = false; k.addChild(dm); }
        k.position.set(z.x, z.y);
        ekleSivi(GraphicsKap(ad + ':sivi'));
      }
    } else if (ad === 'taskin') {
      for (let i = 0; i < dizi.length; i++) ekleSivi(GraphicsKap(ad));
    } else if (ad === 'isik') {
      for (let i = 0; i < dizi.length; i++) ekle(GraphicsKap(ad));
    }
    this.dugum.set(ad, liste);
  }

  guncelle(_alfa: number, t: number, _dt: number, kam: Camera): void {
    this.zaman = t;
    for (const k of this.w.mekanik) {
      const liste = this.dugum.get(k.m.ad);
      if (!liste) continue;
      const d = k.durum;
      const gor = (c: Container, x: number, y: number, w: number, h: number) => { c.visible = kam.gorunur(x - 8, y - 8, w + 16, h + 16); };
      switch (k.m.ad) {
        case 'gelgit': {
          const s = d as { x: number; w: number; yuzey: number; oran: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i] as TilingSprite; if (!g) continue; const z = s[i]; g.position.set(z.x, z.yuzey - 4); g.alpha = 0.6 + z.oran * 0.4; g.tilePosition.x = this.zaman * 10; gor(g, z.x, z.yuzey - 8, z.w, 14); }
          break;
        }
        case 'buz': {
          const s = d as { x: number; w: number; donma: number; catlak: number; yuzey: number }[];
          for (let i = 0; i < s.length; i++) {
            const g = liste[i]; if (!g) continue; const z = s[i];
            g.position.set(z.x, z.yuzey - 8);
            if (z.donma <= 0.02) { g.visible = false; continue; }
            g.alpha = Math.min(1, 0.6 + 0.35 * z.donma + z.catlak * 0.3);
            (g as TilingSprite).tint = z.catlak > 0 ? 0xffffff : 0xe8f8ff;
            gor(g, z.x, z.yuzey - 8, z.w, 10);
          }
          break;
        }
        case 'egikGuverte': {
          const s = d as { x: number; y: number; w: number; h: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; gor(g, z.x, z.y, z.w, z.h); }
          break;
        }
        case 'koruk': {
          const s = d as { x: number; y: number; w: number; h: number; guc: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; g.alpha = 0.25 + z.guc * 0.75; gor(g, z.x, z.y, z.w, z.h); }
          break;
        }
        case 'kukurt': {
          const s = d as { x: number; y: number; sis: number; pat: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; g.position.set(z.x + TILE / 2, z.y + TILE / 2); g.scale.set(0.7 + z.sis * 0.5 + z.pat * 0.4); g.alpha = z.pat > 0.3 ? 0.3 : 0.95; gor(g, z.x, z.y, TILE, TILE); }
          break;
        }
        case 'dusenKaya': {
          const s = d as { x: number; y: number; dusuyor: boolean }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; g.position.set(z.x, z.y); g.alpha = z.dusuyor ? 1 : 0.5; gor(g, z.x - 16, z.y - 16, 32, 32); }
          break;
        }
        case 'kemikKopru': {
          const s = d as { x: number; y: number; w: number; kirik: boolean; sarsinti: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; g.position.set(z.x, z.y); g.rotation = z.sarsinti > 0 ? Math.sin(this.zaman * 40) * 0.06 * z.sarsinti : 0; g.alpha = z.kirik ? Math.max(0, 1 - (1 - z.sarsinti) * 2) : 1; gor(g, z.x, z.y, z.w, 10); }
          break;
        }
        case 'fenerBaligi': {
          const s = d as { x: number; y: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i * 2]; const is = liste[i * 2 + 1]; if (!g) continue; g.position.set(s[i].x + TILE / 2, s[i].y + TILE / 2 + Math.sin(this.zaman * 2.4 + i) * 1.5); is.position.set(s[i].x + TILE / 2, s[i].y + TILE / 2); is.alpha = 0.22 + Math.sin(this.zaman * 3 + i) * 0.08; gor(g, s[i].x, s[i].y, TILE, TILE); }
          break;
        }
        case 'havaKabarcigi':
        case 'golgeBulutu': {
          const s = d as { x: number; y: number; alindi: boolean }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; g.position.set(z.x, z.y + Math.sin(this.zaman * 2 + i) * 2); g.alpha = z.alindi ? 0.15 : 1; g.visible = !z.alindi ? kam.gorunur(z.x - 20, z.y - 20, 40, 40) : false; }
          break;
        }
        case 'donenSalon': {
          const s = d as { donme: number; etkin: boolean }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; g.rotation = s[i].donme * Math.PI * 2; g.alpha = s[i].etkin ? 0.95 : 0.35; }
          break;
        }
        case 'isinlanma': {
          const s = d as { ax: number; ay: number; bx: number; by: number }[];
          for (let i = 0; i < s.length; i++) {
            const z = s[i]; const g1 = liste[i * 2], g2 = liste[i * 2 + 1]; if (!g1 || !g2) continue;
            for (let k = 0; k < 2; k++) {
              const g = k ? g2 : g1, x = k ? z.bx : z.ax, y = k ? z.by : z.ay;
              g.position.set(x, y); g.scale.set(1 + Math.sin(this.zaman * 4 + i + k) * 0.08); g.alpha = 0.8 + Math.sin(this.zaman * 5 + k) * 0.2;
              g.rotation = this.zaman * (k ? -1.2 : 1.2);
            }
          }
          break;
        }
        case 'boru': {
          const s = d as { x: number; y: number; ates: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; g.alpha = 0.8 + s[i].ates * 0.2; (g as Sprite).tint = s[i].ates > 0.05 ? 0xffd8c0 : 0xffffff; gor(g, s[i].x, s[i].y, TILE, TILE); }
          break;
        }
        case 'miktaris': {
          const s = d as { x: number; y: number; yaricap: number; etkin: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; g.alpha = 0.5 + s[i].etkin * 0.5; g.position.set(s[i].x, s[i].y); }
          break;
        }
        case 'sarmasik': {
          const s = d as { x: number; y: number; boy: number; buyume: number }[];
          for (let i = 0; i < s.length; i++) {
            const g = liste[i] as TilingSprite; if (!g) continue; const z = s[i]; const h = z.boy * z.buyume;
            g.height = Math.max(1, h); g.tilePosition.y = h; g.position.set(z.x, z.y + z.boy - h); gor(g, z.x, z.y, 16, z.boy);
          }
          break;
        }
        case 'vagon': {
          const s = d as { w: number; plat: number }[];
          for (let i = 0; i < s.length; i++) {
            const g = liste[i]; const p = this.w.platformlar[s[i].plat]; if (!g || !p) continue;
            g.position.set(p.x, p.y - 14);
            const ac = p.x / 5;
            (g.children[3] as Sprite).rotation = ac; (g.children[4] as Sprite).rotation = ac;
            gor(g, p.x, p.y - 14, p.w, 20);
          }
          break;
        }
        case 'kirilganBulut': {
          const s = d as { x: number; y: number; w: number; kirik: boolean; bekle: number; yenilen: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; g.alpha = z.kirik ? Math.max(0, 0.15 - z.bekle / z.yenilen * 0.15) : 1; gor(g, z.x, z.y, z.w, 20); }
          break;
        }
        case 'diken': {
          const s = d as { x: number; y: number; w: number; h: number; yon: string; anim: number }[];
          for (let i = 0; i < s.length; i++) {
            const g = liste[i] as TilingSprite; if (!g) continue; const z = s[i];
            const a = z.anim; if (a <= 0.02) { g.visible = false; continue; }
            const kalin = 5, dikey = z.yon === 'yukari' || z.yon === 'asagi';
            const H = kalin + Math.max(0, (dikey ? z.h : z.w) - kalin) * a;
            if (dikey) {
              const n = Math.max(1, Math.round(z.w / 10));
              g.width = z.w; g.height = H; g.tileScale.set(z.w / n / 10, H / 16);
              g.position.set(z.x, z.yon === 'yukari' ? z.y + z.h - H : z.y);
            } else {
              const n = Math.max(1, Math.round(z.h / 10));
              g.width = H; g.height = z.h; g.tileScale.set(H / 16, z.h / n / 10);
              g.position.set(z.yon === 'sag' ? z.x : z.x + z.w - H, z.y);
            }
            gor(g, z.x, z.y, z.w, z.h);
          }
          break;
        }
        case 'testere': {
          const s = d as { merkezX: number; merkezY: number; aci: number; yaricap: number }[];
          for (let i = 0; i < s.length; i++) {
            const g = liste[i]; if (!g) continue; const z = s[i];
            g.position.set(z.merkezX, z.merkezY); g.rotation = z.aci;
            gor(g, z.merkezX - z.yaricap, z.merkezY - z.yaricap, z.yaricap * 2, z.yaricap * 2);
          }
          break;
        }
        case 'yay': {
          const s = d as { x: number; y: number; sikisma: number }[];
          for (let i = 0; i < s.length; i++) {
            const g = liste[i]; if (!g) continue; const z = s[i];
            g.position.set(z.x, z.y);
            const ust = 1 + z.sikisma * 6, alt = TILE - 9;
            const sarmal = g.children[0] as Sprite, plaka = g.children[2] as Sprite;
            plaka.position.set(2, ust);
            sarmal.y = ust + 5; sarmal.height = Math.max(2, alt - sarmal.y);
            gor(g, z.x, z.y, TILE, TILE);
          }
          break;
        }
        case 'bant': {
          const s = d as { plat: number; dx: number }[];
          for (let i = 0; i < s.length; i++) {
            const g = liste[i]; if (!g) continue; const z = s[i];
            const p = this.w.platformlar[z.plat]; if (!p) { g.visible = false; continue; }
            const gorunur = kam.gorunur(p.x - 8, p.y - 8, p.w + 16, 28);
            g.visible = gorunur; if (!gorunur) continue;
            g.position.set(p.x, p.y);
            const yon = Math.sign(z.dx) || 1;
            const kayis = g.children[0] as TilingSprite;
            const ad = yon < 0 ? 'mk_bant_sol_t' : 'mk_bant_t';
            if (kayis.texture !== this.b.al(ad)) kayis.texture = this.b.al(ad);
            kayis.tilePosition.x = (this.zaman * 34 * yon) % 16;
            const ac = this.zaman * 34 * yon / 4.5;
            g.children[1].rotation = ac; g.children[2].rotation = ac;
          }
          break;
        }
        case 'vantilator': {
          const s = d as { x: number; y: number; w: number; h: number; yonX: number; yonY: number; acik: boolean }[];
          for (let i = 0; i < s.length; i++) {
            const g = liste[i]; if (!g) continue; const z = s[i];
            const gorunur = kam.gorunur(z.x - 8, z.y - 8, z.w + 16, z.h + 16);
            g.visible = gorunur; if (!gorunur) continue;
            g.position.set(z.x, z.y);
            const ak = g.children[0] as TilingSprite, govde = g.children[1], pervane = g.children[2];
            ak.visible = z.acik;
            if (z.acik) { ak.tilePosition.set(this.zaman * 120 * z.yonX, this.zaman * 120 * z.yonY); ak.alpha = 0.85 + Math.sin(this.zaman * 9 + i) * 0.15; }
            // fan gövdesi: akımın ters kenarında
            const fx = z.w / 2 - z.yonX * (z.w / 2 - 14), fy = z.h / 2 - z.yonY * (z.h / 2 - 14);
            govde.position.set(fx, fy); pervane.position.set(fx, fy);
            pervane.rotation = this.zaman * (z.acik ? 12 : 0.5);
          }
          break;
        }
        case 'musluk': {
          const s = d as { x: number; y: number; doluluk: number; tur: number; ek: { x: number; y: number; w: number; h: number } | null }[];
          for (let i = 0; i < s.length; i++) {
            const g = liste[i * 2], lg = liste[i * 2 + 1] as Graphics;
            if (!g || !lg) continue; const z = s[i];
            const gorunur = kam.gorunur(z.x - 8, z.y - 16, 64, 80);
            g.visible = gorunur; lg.visible = gorunur;
            if (!gorunur) continue;
            g.position.set(z.x, z.y);
            const akis = z.doluluk > 0.02 && z.doluluk < 0.99;
            const lav = z.tur === Hucre.Lav;
            for (let k2 = 0; k2 < 3; k2++) {
              const dm = g.children[1 + k2] as Sprite;
              dm.visible = akis; if (!akis) continue;
              dm.tint = lav ? 0xff9a50 : 0xbfe8ff;
              dm.y = 14 + ((this.zaman * 40 + k2 * 7) % 21);
            }
            lg.clear();
            if (z.ek) {
              const e = z.ek, renk = lav ? 0xff7a30 : 0x5ac8ff, koyu = lav ? 0xa02a08 : 0x1a6ab8;
              lg.rect(e.x, e.y, e.w, e.h).fill({ color: renk, alpha: 0.6 });
              lg.rect(e.x, e.y + e.h * 0.55, e.w, e.h * 0.45).fill({ color: koyu, alpha: 0.3 });
              for (let x = e.x + 4; x < e.x + e.w; x += 8) {
                const yy = e.y + Math.sin(this.zaman * 4 + x * 0.08) * 1.6;
                lg.circle(x, yy, 3).fill({ color: renk, alpha: 0.75 });
              }
              lg.rect(e.x, e.y - 1, e.w, 1.5).fill({ color: 0xffffff, alpha: 0.35 });
            }
          }
          break;
        }
        case 'taskin': {
          const s = d as { x: number; w: number; yuzey: number; tur: number; ek: { y: number; h: number } | null }[];
          for (let i = 0; i < s.length; i++) {
            const lg = liste[i] as Graphics; if (!lg) continue; const z = s[i];
            const gorunur = kam.gorunur(z.x - 8, z.yuzey - 16, z.w + 16, 40);
            lg.visible = gorunur; if (!gorunur) continue;
            lg.clear();
            if (!z.ek) continue;
            const e = z.ek, renk = z.tur === Hucre.Lav ? 0xff6a30 : z.tur === Hucre.Su ? 0x5ac8ff : 0x9aff5a;
            lg.rect(z.x, e.y, z.w, e.h).fill({ color: renk, alpha: 0.5 });
            lg.rect(z.x, e.y + e.h * 0.5, z.w, e.h * 0.5).fill({ color: 0x000000, alpha: 0.12 });
            for (let x = z.x + 6; x < z.x + z.w; x += 16) {
              const yy = e.y + Math.sin(this.zaman * 3 + x * 0.05) * 2;
              lg.circle(x, yy, 4).fill({ color: renk, alpha: 0.7 });
            }
            lg.rect(z.x, e.y - 2, z.w, 3).fill({ color: renk, alpha: 0.9 });
            lg.rect(z.x, e.y - 2, z.w, 1).fill({ color: 0xffffff, alpha: 0.4 });
          }
          break;
        }
        case 'isik': {
          const s = d as { x: number; y: number; parcalar: { x1: number; y1: number; x2: number; y2: number }[]; aynalar: { x: number; y: number; egik: string }[]; alici: { x: number; y: number } | null; isabet: boolean }[];
          for (let i = 0; i < s.length; i++) {
            const g = liste[i] as Graphics; if (!g) continue; const z = s[i];
            const ilk = z.parcalar.find((p) => p.x1 !== 0 || p.y1 !== 0);
            const gorunur = !ilk || kam.gorunur(Math.min(ilk.x1, ilk.x2) - 24, Math.min(ilk.y1, ilk.y2) - 24, Math.abs(ilk.x2 - ilk.x1) + 48, Math.abs(ilk.y2 - ilk.y1) + 48);
            g.visible = gorunur; if (!gorunur) continue;
            g.clear();
            const renk = z.isabet ? 0xfff6c8 : RENK.isik;
            const salinim = 0.72 + Math.sin(this.zaman * 6) * 0.12;
            for (let k2 = 0; k2 < z.parcalar.length; k2++) {
              const p = z.parcalar[k2];
              if (p.x1 === 0 && p.y1 === 0 && p.x2 === 0 && p.y2 === 0) continue;
              g.moveTo(p.x1, p.y1).lineTo(p.x2, p.y2).stroke({ width: 9, color: renk, alpha: 0.08 * salinim });
              g.moveTo(p.x1, p.y1).lineTo(p.x2, p.y2).stroke({ width: 4.5, color: renk, alpha: 0.2 * salinim });
              g.moveTo(p.x1, p.y1).lineTo(p.x2, p.y2).stroke({ width: 1.6, color: 0xffffff, alpha: 0.75 * salinim });
            }
            // kaynak
            g.circle(z.x + 1, z.y + 1.5, 8).fill({ color: 0x000000, alpha: 0.3 });
            g.circle(z.x, z.y, 7.5).fill({ color: 0x5a4c2a });
            g.circle(z.x - 1, z.y - 1, 6).fill({ color: 0x9a8a5a });
            g.circle(z.x, z.y, 3.6).fill({ color: renk, alpha: 0.95 });
            g.circle(z.x - 1, z.y - 1, 1.3).fill({ color: 0xffffff, alpha: 0.9 });
            // aynalar
            for (let k2 = 0; k2 < z.aynalar.length; k2++) {
              const a = z.aynalar[k2];
              const s2 = a.egik === '/' ? 10 : -10;
              g.moveTo(a.x - 10, a.y + s2 + 1.5).lineTo(a.x + 10, a.y - s2 + 1.5).stroke({ width: 5, color: 0x000000, alpha: 0.3 });
              g.moveTo(a.x - 10, a.y + s2).lineTo(a.x + 10, a.y - s2).stroke({ width: 4.5, color: 0x4a5a6a });
              g.moveTo(a.x - 9, a.y + s2 * 0.9 - 0.8).lineTo(a.x + 9, a.y - s2 * 0.9 - 0.8).stroke({ width: 2, color: 0xe8f4ff, alpha: 0.95 });
              g.circle(a.x, a.y, 2.6).fill({ color: 0x8a9ab0 });
              g.circle(a.x - 0.6, a.y - 0.6, 1).fill({ color: 0xffffff, alpha: 0.8 });
            }
            // alıcı
            if (z.alici) {
              g.circle(z.alici.x, z.alici.y, 12).stroke({ width: 4, color: 0x000000, alpha: 0.25 });
              g.circle(z.alici.x, z.alici.y, 12).stroke({ width: 2.5, color: renk, alpha: 0.85 });
              g.circle(z.alici.x, z.alici.y, 6).fill({ color: renk, alpha: z.isabet ? 0.95 : 0.3 });
              g.circle(z.alici.x - 1.5, z.alici.y - 1.5, 1.6).fill({ color: 0xffffff, alpha: 0.7 });
            }
          }
          break;
        }
      }
    }
  }

  yokEt(): void { this.kok.destroy({ children: true }); this.siviKok.destroy({ children: true }); this.dugum.clear(); }
}

export type { PlatTur };
