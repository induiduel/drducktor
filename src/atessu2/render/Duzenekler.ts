/**
 * Düzenek ve madde görünümleri: katı cisimler (kutu, taş, kütük), platform türleri (taş, asansör, geçit, kalkan köprü,
 * halatlı sal, makara kefeleri), çark, buhar bacası, ateş perdesi, soğumuş lav (obsidyen), sandık, canavar, mermiler
 * (ateş topu / su balonu), atış yörüngesi önizlemesi ve sıvı yüzeyi dalga tepeleri.
 * Dokular kurulumda pişirilir; guncelle() bellek ayırmaz (sprite'lar kurulumda üretilir, yalnız konum/görünürlük değişir).
 */
import { Container, Sprite, TilingSprite } from 'pixi.js';
import { Cisim, Hucre, PlatTur, SIVI_UST, TILE, Tur, YANMA_SURE, type Karakter } from '../entities/Varliklar';
import { MERMI_G, MERMI_SURTUNME, type World } from '../entities/World';
import { CANAVAR_DONGU, CANAVAR_KARE, SANDIK_KARE } from './EskiGorseller';
import type { Camera } from './Camera';
import type { Parcaciklar } from './Parcacik';
import { rastgele } from './Parcacik';
import type { TextureBaker } from './TextureBaker';
import { platform } from './Gorseller';
import { ahsapDamar, altGolge, asinma, dogrusal, mekanikDokulariEkle, percin, radyal } from './MekanikGorunum';

function tohum(n: number): () => number {
  let s = n >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
type C = CanvasRenderingContext2D;

function tahtaDoku(c: C, w: number, h: number, ac: string, koyu: string, r: () => number): void {
  c.fillStyle = dogrusal(c, 0, 0, 0, h, [[0, ac], [0.55, koyu], [1, koyu]]); c.fillRect(0, 0, w, h);
  ahsapDamar(c, r, 0, 0, w, h);
  // kenar hacmi: üst ışık, alt kapanma
  c.fillStyle = dogrusal(c, 0, 0, 0, h, [[0, 'rgba(255,235,200,0.35)'], [0.2, 'rgba(255,235,200,0)'], [0.75, 'rgba(0,0,0,0)'], [1, 'rgba(20,8,0,0.4)']]);
  c.fillRect(0, 0, w, h);
}

function buzBlok(c: C): void {
  const r = tohum(73);
  altGolge(c, 15, 29, 14, 1.6, 0.4);
  c.fillStyle = dogrusal(c, 0, 0, 30, 30, [[0, '#f4feff'], [0.25, '#c8f0fb'], [0.55, '#8cd2ec'], [0.85, '#4e9cc4'], [1, '#2e6e96']]);
  c.beginPath(); c.roundRect(1, 1, 28, 28, 4); c.fill();
  c.save(); c.beginPath(); c.roundRect(1, 1, 28, 28, 4); c.clip();
  // iç derinlik: merkezde koyu çekirdek, kenarda buzlu ışık
  c.fillStyle = radyal(c, 17, 18, 2, 15, 15, 17, [[0, 'rgba(40,110,160,0.35)'], [0.6, 'rgba(40,110,160,0)'], [1, 'rgba(255,255,255,0.35)']]); c.fillRect(0, 0, 30, 30);
  // kırılma bantları
  for (let i = 0; i < 3; i++) { const o = 4 + i * 9 + r() * 3; c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.moveTo(o, 30); c.lineTo(o + 4, 30); c.lineTo(o + 16, 0); c.lineTo(o + 12, 0); c.closePath(); c.fill(); }
  // hava kabarcıkları
  for (let i = 0; i < 14; i++) { const x = 4 + r() * 22, y = 4 + r() * 22, rr = 0.3 + r() * 0.9; c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); c.fillStyle = 'rgba(30,90,130,0.3)'; c.beginPath(); c.arc(x + rr * 0.4, y + rr * 0.4, rr * 0.6, 0, 7); c.fill(); }
  // çatlaklar: koyu gövde + açık kenar
  for (let i = 0; i < 4; i++) {
    let x = 4 + r() * 22, y = 4 + r() * 22;
    const yol: [number, number][] = [[x, y]];
    for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 9; y += (r() - 0.5) * 9; yol.push([x, y]); }
    for (const [renk, gen, dx] of [['rgba(30,90,130,0.45)', 0.9, 0.4], ['rgba(255,255,255,0.85)', 0.5, 0]] as const) {
      c.strokeStyle = renk; c.lineWidth = gen; c.beginPath(); yol.forEach(([px, py], k) => k ? c.lineTo(px + dx, py + dx) : c.moveTo(px + dx, py + dx)); c.stroke();
    }
  }
  c.restore();
  // pah ve kırağı kenarı
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(3, 26); c.lineTo(3, 5); c.quadraticCurveTo(3, 3, 5, 3); c.lineTo(26, 3); c.stroke();
  c.strokeStyle = 'rgba(20,70,110,0.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(27, 5); c.lineTo(27, 25); c.quadraticCurveTo(27, 27, 25, 27); c.lineTo(4, 27); c.stroke();
  for (let i = 0; i < 10; i++) { c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(2 + r() * 26, 1.6 + r() * 1.2, 0.4 + r() * 0.5, 0, 7); c.fill(); }
  // parlak yüz ve yıldız parıltısı
  c.fillStyle = dogrusal(c, 4, 5, 12, 12, [[0, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]); c.beginPath(); c.moveTo(4, 5); c.lineTo(14, 5); c.lineTo(5, 15); c.closePath(); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(7, 4.5); c.lineTo(7.5, 6.5); c.lineTo(9.5, 7); c.lineTo(7.5, 7.5); c.lineTo(7, 9.5); c.lineTo(6.5, 7.5); c.lineTo(4.5, 7); c.lineTo(6.5, 6.5); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(20,60,95,0.55)'; c.lineWidth = 0.6; c.beginPath(); c.roundRect(1.3, 1.3, 27.4, 27.4, 4); c.stroke();
}

function tasBlok(c: C): void {
  const r = tohum(41);
  altGolge(c, 15, 29, 15, 1.6, 0.45);
  c.fillStyle = dogrusal(c, 0, 0, 30, 30, [[0, '#b8b3ae'], [0.35, '#8e8884'], [0.7, '#6a6460'], [1, '#3e3835']]);
  c.beginPath(); c.roundRect(0.5, 0.5, 29, 29, 3); c.fill();
  c.save(); c.beginPath(); c.roundRect(0.5, 0.5, 29, 29, 3); c.clip();
  // taş damarları (yumuşak katmanlar)
  for (let i = 0; i < 5; i++) { const y = r() * 30; c.fillStyle = r() < 0.5 ? 'rgba(255,250,240,0.06)' : 'rgba(30,20,16,0.08)'; c.beginPath(); c.ellipse(15, y, 20, 2 + r() * 3, (r() - 0.5) * 0.4, 0, 7); c.fill(); }
  // tane dokusu (iki katman)
  for (let i = 0; i < 70; i++) { c.fillStyle = r() < 0.5 ? `rgba(255,255,255,${0.08 + r() * 0.1})` : `rgba(0,0,0,${0.12 + r() * 0.14})`; c.fillRect(r() * 29 + 0.5, r() * 29 + 0.5, 0.6 + r() * 1.2, 0.6 + r() * 1.2); }
  // pah: sol üst aydınlık, sağ alt gölge
  c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(30, 0); c.lineTo(27, 3); c.lineTo(3, 3); c.lineTo(3, 27); c.lineTo(0, 30); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.moveTo(30, 0); c.lineTo(30, 30); c.lineTo(0, 30); c.lineTo(3, 27); c.lineTo(27, 27); c.lineTo(27, 3); c.closePath(); c.fill();
  // kırıklar: koyu yarık + alt kenar ışığı
  const kirik = (yol: [number, number][], kal: number) => {
    c.strokeStyle = 'rgba(20,14,12,0.65)'; c.lineWidth = kal; c.beginPath(); yol.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 0.4; c.beginPath(); yol.forEach(([x, y], k) => k ? c.lineTo(x + 0.6, y + 0.5) : c.moveTo(x + 0.6, y + 0.5)); c.stroke();
  };
  kirik([[7, 3], [11, 11], [9, 18], [14, 26]], 0.9); kirik([[22, 4], [19, 12], [21, 15]], 0.7); kirik([[11, 11], [16, 13]], 0.5);
  // kenar çentikleri
  for (const [x, y] of [[27, 22], [4, 14], [18, 27.5]] as const) { c.fillStyle = 'rgba(30,22,20,0.5)'; c.beginPath(); c.arc(x, y, 1.3, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.arc(x - 0.4, y - 0.4, 0.6, 0, 7); c.fill(); }
  c.restore();
  // yosun: koyu taban, açık uçlar, aşağı sarkan damlalar
  for (let i = 0; i < 12; i++) { const x = 1 + i * 2.5 + r(), rr = 1.3 + r() * 1.1; c.fillStyle = 'rgba(40,80,30,0.8)'; c.beginPath(); c.arc(x, 1.8 + r(), rr, 0, 7); c.fill(); }
  for (let i = 0; i < 4; i++) { const x = 3 + r() * 24, u = 2 + r() * 4; c.fillStyle = 'rgba(50,100,40,0.7)'; c.beginPath(); c.ellipse(x, 2 + u / 2, 0.9, u / 2, 0, 0, 7); c.fill(); }
  for (let i = 0; i < 14; i++) { c.fillStyle = r() < 0.5 ? 'rgba(130,190,90,0.8)' : 'rgba(170,220,110,0.6)'; c.beginPath(); c.arc(1 + r() * 28, 0.8 + r() * 1.8, 0.4 + r() * 0.6, 0, 7); c.fill(); }
  c.fillStyle = dogrusal(c, 0, 25, 0, 30, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.35)']]); c.fillRect(1, 25, 28, 4.5);
}

function kutuk(c: C): void {
  const w = 44, h = 22, r = tohum(23);
  altGolge(c, 21, 21, 20, 1.4, 0.45);
  c.fillStyle = dogrusal(c, 0, 0, 0, h, [[0, '#b0804a'], [0.2, '#8a5a30'], [0.55, '#6a4220'], [1, '#2e180a']]);
  c.beginPath(); c.roundRect(3, 0.5, w - 9, h - 1, 9); c.fill();
  c.save(); c.beginPath(); c.roundRect(3, 0.5, w - 9, h - 1, 9); c.clip();
  // kabuk sırtları: koyu yarık + açık kabarık kenar
  for (let i = 0; i < 9; i++) {
    const y = 1.5 + i * 2.3 + r() * 0.8;
    c.strokeStyle = 'rgba(30,14,4,0.55)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(4, y); c.bezierCurveTo(14, y + (r() - 0.5) * 1.6, 26, y + (r() - 0.5) * 1.6, 36, y + (r() - 0.5)); c.stroke();
    c.strokeStyle = 'rgba(230,180,120,0.18)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(4, y - 0.7); c.bezierCurveTo(14, y - 0.7, 26, y - 0.7, 36, y - 0.7); c.stroke();
  }
  // budak ve yosun
  c.fillStyle = radyal(c, 17, 13, 0, 17, 13, 3, [[0, '#2a1206'], [0.6, '#5a3216'], [1, 'rgba(90,50,22,0)']]); c.beginPath(); c.ellipse(17, 13, 3, 2, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(220,170,110,0.35)'; c.lineWidth = 0.4; c.beginPath(); c.ellipse(17, 13, 2.2, 1.4, 0, 3.4, 5.8); c.stroke();
  for (let i = 0; i < 10; i++) { c.fillStyle = r() < 0.6 ? 'rgba(70,120,50,0.75)' : 'rgba(130,180,80,0.6)'; c.beginPath(); c.arc(8 + r() * 22, 1 + r() * 2.2, 0.6 + r() * 0.9, 0, 7); c.fill(); }
  // gövde hacmi
  c.fillStyle = dogrusal(c, 0, 0, 0, h, [[0, 'rgba(255,230,180,0.3)'], [0.25, 'rgba(255,230,180,0)'], [0.7, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.45)']]); c.fillRect(0, 0, w, h);
  c.restore();
  // kesik uç: yıllık halkalar, çatlak, testere izi
  const cx = w - 8, cy = h / 2;
  c.fillStyle = radyal(c, cx - 1, cy - 2, 0.5, cx, cy, 10.5, [[0, '#f6d8a0'], [0.4, '#e0b070'], [0.8, '#b07a40'], [1, '#6a3e18']]);
  c.beginPath(); c.ellipse(cx, cy, 6, 10.5, 0, 0, 7); c.fill();
  for (let k = 1; k < 7; k++) { c.strokeStyle = k % 2 ? 'rgba(120,64,24,0.5)' : 'rgba(150,90,40,0.3)'; c.lineWidth = 0.45; c.beginPath(); c.ellipse(cx + (r() - 0.5) * 0.3, cy, k * 0.82, k * 1.45, 0, 0, 7); c.stroke(); }
  c.strokeStyle = 'rgba(60,28,8,0.7)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 2.5, cy - 4); c.lineTo(cx + 3.6, cy - 8); c.stroke();
  c.fillStyle = 'rgba(255,240,210,0.35)'; c.beginPath(); c.ellipse(cx - 2, cy - 4, 1.6, 3, -0.2, 0, 7); c.fill();
  c.strokeStyle = 'rgba(58,30,12,0.8)'; c.lineWidth = 1.1; c.beginPath(); c.ellipse(cx, cy, 6, 10.5, 0, 0, 7); c.stroke();
  // sol uç: gölgede kalan kesik
  c.fillStyle = radyal(c, 5, cy, 0.5, 5, cy, 10, [[0, '#7a4a22'], [0.6, '#4a2a14'], [1, '#2a160a']]);
  c.beginPath(); c.ellipse(5, cy, 4, 10, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(160,110,60,0.3)'; c.lineWidth = 0.4; for (let k = 1; k < 4; k++) { c.beginPath(); c.ellipse(5, cy, k * 0.9, k * 2.3, 0, 1.6, 4.7); c.stroke(); }
}

function kutukKabuk(c: C): void {
  // döşenen kabuk çizgileri (dikey tekrar): yuvarlanırken kayar
  const r = tohum(7);
  c.clearRect(0, 0, 30, 22);
  for (let i = 0; i < 6; i++) {
    const y = i * (22 / 6) + 0.6 + r() * 0.6;
    c.strokeStyle = 'rgba(30,14,4,0.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(10, y + (r() - 0.5) * 2, 20, y + (r() - 0.5) * 2, 30, y + (r() - 0.5) * 1.5); c.stroke();
    c.strokeStyle = 'rgba(230,180,120,0.22)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(1, y - 0.9); c.lineTo(29, y - 0.9 + (r() - 0.5)); c.stroke();
    // kısa çatlaklar
    for (let k = 0; k < 2; k++) { const x = 2 + r() * 26; c.strokeStyle = 'rgba(20,8,2,0.45)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x, y + 0.5); c.lineTo(x + (r() - 0.5) * 2, y + 1.8 + r()); c.stroke(); }
  }
  c.fillStyle = 'rgba(40,20,8,0.7)'; c.beginPath(); c.ellipse(14, 9, 2.5, 1.6, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(220,170,110,0.35)'; c.lineWidth = 0.4; c.beginPath(); c.ellipse(14, 9, 3.4, 2.2, 0, 3.3, 6); c.stroke();
}

function sal(c: C, w: number, h: number): void {
  const r = tohum(w);
  const n = Math.max(3, Math.round(w / 15));
  const pw = w / n;
  for (let i = 0; i < n; i++) {
    c.save(); c.translate(i * pw, 0);
    const ton = r();
    tahtaDoku(c, pw - 1, h, ton < 0.5 ? '#c08c58' : '#b07c48', ton < 0.5 ? '#6a4020' : '#5a3418', r);
    asinma(c, r, 0, 0, pw - 1, h, 6);
    // çivi başları
    for (const y of [2.6, h - 2.6]) percin(c, pw / 2 - 0.5, y, 0.7);
    // ıslak alt kenar
    c.fillStyle = 'rgba(20,40,50,0.25)'; c.fillRect(0, h - 2, pw - 1, 2);
    c.restore();
    c.fillStyle = 'rgba(10,4,0,0.6)'; c.fillRect(i * pw + pw - 1, 0, 1, h);
  }
  // bağ ipleri: gölge + burgulu ip
  for (const x of [8, w - 8]) {
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 2.4, 0.6); c.lineTo(x + 3.6, h + 0.6); c.moveTo(x + 3.6, 0.6); c.lineTo(x - 2.4, h + 0.6); c.stroke();
    c.strokeStyle = '#d8b878'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 3, 0); c.lineTo(x + 3, h); c.moveTo(x + 3, 0); c.lineTo(x - 3, h); c.stroke();
    c.strokeStyle = 'rgba(90,60,20,0.7)'; c.lineWidth = 0.4;
    for (let k = 1; k < 6; k++) { const t = k / 6; c.beginPath(); c.moveTo(x - 3 + 6 * t - 0.7, h * t - 0.4); c.lineTo(x - 3 + 6 * t + 0.7, h * t + 0.4); c.stroke(); }
    c.fillStyle = radyal(c, x - 0.5, h / 2 - 0.5, 0.2, x, h / 2, 2, [[0, '#f4e0b0'], [1, '#8a6a30']]); c.beginPath(); c.arc(x, h / 2, 1.8, 0, 7); c.fill();
  }
  c.fillStyle = 'rgba(255,230,180,0.3)'; c.fillRect(0, 0.4, w, 1);
}

function kefe(c: C, w: number): void {
  const r = tohum(w + 9);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.roundRect(1.2, 2.2, w - 1.4, 10, 3); c.fill();
  c.fillStyle = dogrusal(c, 0, 1, 0, 11, [[0, '#e4eaf0'], [0.2, '#b4bcc6'], [0.6, '#7a8490'], [1, '#3a424c']]);
  c.beginPath(); c.roundRect(0.5, 1, w - 1, 10, 3); c.fill();
  // fırçalanmış metal
  for (let i = 0; i < Math.round(w / 2); i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'; c.fillRect(1 + r() * (w - 6), 2 + r() * 8, 2 + r() * 6, 0.35); }
  asinma(c, r, 1, 2, w - 2, 8, Math.round(w / 3));
  // pas akıntıları
  for (let i = 0; i < Math.max(1, Math.round(w / 30)); i++) { const x = 4 + r() * (w - 8); c.fillStyle = dogrusal(c, 0, 6, 0, 11, [[0, 'rgba(150,80,30,0.45)'], [1, 'rgba(150,80,30,0)']]); c.fillRect(x, 6, 1.4 + r(), 5); }
  c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(3, 1.8, w - 6, 0.9);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(3, 4, w - 6, 0.5);
  for (let x = 6; x < w - 3; x += 10) percin(c, x, 7.2, 1.2);
  c.strokeStyle = 'rgba(30,36,44,0.55)'; c.lineWidth = 0.7; c.beginPath(); c.roundRect(0.5, 1, w - 1, 10, 3); c.stroke();
}

function teker(c: C, boy: number, r: number, kol: boolean): void {
  const m = boy / 2;
  c.save(); c.translate(m, m);
  // jant: tahta halka, metal kuşak
  c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 3; c.shadowOffsetY = 1;
  c.strokeStyle = radyal(c, -r * 0.3, -r * 0.3, 1, 0, 0, r, [[0, '#f0c080'], [0.6, '#a87440'], [0.85, '#6a4420'], [1, '#3a2410']]);
  c.lineWidth = r * 0.24; c.beginPath(); c.arc(0, 0, r * 0.84, 0, 7); c.stroke();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = 'rgba(255,230,180,0.45)'; c.lineWidth = 0.6; c.beginPath(); c.arc(0, 0, r * 0.95, 3.5, 5.8); c.stroke();
  c.strokeStyle = 'rgba(30,14,4,0.6)'; c.lineWidth = 0.6; c.beginPath(); c.arc(0, 0, r * 0.73, 0, 7); c.stroke();
  // jant üstü demir kuşak + perçin
  c.strokeStyle = '#5a626c'; c.lineWidth = r * 0.06; c.beginPath(); c.arc(0, 0, r * 0.84, 0, 7); c.stroke();
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; percin(c, Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84, Math.max(0.7, r * 0.05)); }
  // kollar: kalınca, gölgeli
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    c.save(); c.rotate(a);
    c.fillStyle = dogrusal(c, 0, -r * 0.07, 0, r * 0.07, [[0, '#c89058'], [0.5, '#8a5a2c'], [1, '#4a2c12']]);
    c.beginPath(); c.moveTo(r * 0.15, -r * 0.07); c.lineTo(r * 0.75, -r * 0.05); c.lineTo(r * 0.75, r * 0.05); c.lineTo(r * 0.15, r * 0.07); c.closePath(); c.fill();
    c.restore();
  }
  // dişler: her biri kendi ışık yüzüyle
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    c.save(); c.rotate(a);
    c.fillStyle = dogrusal(c, r * 0.9, 0, r * 1.03, 0, [[0, '#4a2e14'], [0.5, '#8a5a2c'], [1, '#5a3a1a']]);
    c.beginPath(); c.moveTo(r * 0.92, -r * 0.09); c.lineTo(r * 1.03, -r * 0.06); c.lineTo(r * 1.03, r * 0.06); c.lineTo(r * 0.92, r * 0.09); c.closePath(); c.fill();
    c.restore();
  }
  // göbek
  c.fillStyle = radyal(c, -1.2, -1.2, 0.5, 0, 0, r * 0.26, [[0, '#ffffff'], [0.4, '#b0b8c2'], [1, '#3a4048']]);
  c.beginPath(); c.arc(0, 0, r * 0.24, 0, 7); c.fill();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; percin(c, Math.cos(a) * r * 0.14, Math.sin(a) * r * 0.14, 0.55); }
  if (kol) {
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(r * 0.6, -1.4, r * 0.45, 4);
    c.fillStyle = dogrusal(c, 0, -2, 0, 2, [[0, '#f0d080'], [0.5, '#c09040'], [1, '#6a4a14']]); c.fillRect(r * 0.6, -2, r * 0.45, 4);
    c.fillStyle = radyal(c, r * 1.0 - 1, -1, 0.3, r * 1.02, 0, 3.2, [[0, '#ffffff'], [0.4, '#ffd890'], [1, '#8a5a18']]); c.beginPath(); c.arc(r * 1.02, 0, 3, 0, 7); c.fill();
  }
  c.restore();
}

function gecitDoku(c: C): void {
  // parmaklık: dikey demir çubuklar, iki yatay kuşak; döşenir (32×32)
  const r = tohum(37);
  c.clearRect(0, 0, 32, 32);
  for (let x = 3; x < 32; x += 9) {
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x - 1, 0, 4, 32);
    c.fillStyle = dogrusal(c, x - 2, 0, x + 2, 0, [[0, '#2a2e36'], [0.3, '#8a929e'], [0.45, '#dce2ea'], [0.7, '#6a727e'], [1, '#22262e']]);
    c.fillRect(x - 2, 0, 4, 32);
    // pas akıntısı
    const py = r() * 20; c.fillStyle = dogrusal(c, 0, py, 0, py + 10, [[0, 'rgba(150,80,30,0.5)'], [1, 'rgba(150,80,30,0)']]); c.fillRect(x - 1.6, py, 3.2, 10);
    for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x - 2, r() * 32, 4, 0.4); }
  }
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 14, 32, 5.5);
  c.fillStyle = dogrusal(c, 0, 13, 0, 18, [[0, '#c0c8d2'], [0.3, '#8a929e'], [1, '#2e323a']]); c.fillRect(0, 13, 32, 5);
  c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(0, 13.2, 32, 0.6);
  for (let x = 3; x < 32; x += 9) percin(c, x, 15.5, 1.2);
}

function kopruDoku(c: C): void {
  const r = tohum(3);
  tahtaDoku(c, 32, 10, '#c89260', '#6a3e1c', r);
  asinma(c, r, 0, 1.5, 31, 7, 10);
  c.fillStyle = 'rgba(25,10,2,0.8)'; c.fillRect(31.2, 0, 0.8, 10);
  c.fillStyle = 'rgba(255,220,170,0.25)'; c.fillRect(0, 0, 0.6, 10);
  // demir kenar şeritleri
  for (const y of [0, 8.4]) {
    c.fillStyle = dogrusal(c, 0, y, 0, y + 1.6, [[0, '#d0d6dc'], [0.5, '#8a929c'], [1, '#3a4048']]); c.fillRect(0, y, 32, 1.6);
  }
  for (const x of [4, 28]) percin(c, x, 5, 1.1);
}

function halatDoku(c: C): void {
  c.clearRect(0, 0, 6, 12);
  c.fillStyle = dogrusal(c, 0, 0, 6, 0, [[0, '#4a3014'], [0.25, '#9a7440'], [0.5, '#ecd098'], [0.75, '#a07a44'], [1, '#3a2410']]);
  c.fillRect(1, 0, 4, 12);
  // burgu: her lif kendi gölgesiyle
  for (let y = -3; y < 15; y += 4) {
    c.strokeStyle = 'rgba(50,28,8,0.8)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(1, y); c.lineTo(5, y + 3); c.stroke();
    c.strokeStyle = 'rgba(255,240,200,0.55)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(1.3, y + 1.2); c.lineTo(4.4, y + 3.5); c.stroke();
  }
  c.fillStyle = 'rgba(255,240,200,0.4)';
  for (const [x, y] of [[1.2, 2], [4.8, 7], [1.3, 10]] as const) c.fillRect(x, y, 0.4, 0.8);
}

function zincirDoku(c: C): void {
  c.clearRect(0, 0, 8, 16);
  // yüz halkası
  c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1.9; c.beginPath(); c.ellipse(4.4, 4.5, 2.4, 3.6, 0, 0, 7); c.stroke();
  c.strokeStyle = dogrusal(c, 1, 0, 7, 8, [[0, '#e8eef4'], [0.4, '#9aa4b0'], [1, '#3a424c']]); c.lineWidth = 1.7;
  c.beginPath(); c.ellipse(4, 4, 2.4, 3.6, 0, 0, 7); c.stroke();
  // yan halka (kenardan görülen)
  c.fillStyle = dogrusal(c, 3, 0, 5, 0, [[0, '#3a424c'], [0.5, '#a8b2bc'], [1, '#3a424c']]); c.fillRect(3.2, 8.6, 1.6, 6.8);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(3.2, 8.6, 1.6, 0.6); c.fillRect(3.2, 14.8, 1.6, 0.6);
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 0.5; c.beginPath(); c.arc(3, 3, 1.6, 3.4, 4.8); c.stroke();
  c.fillStyle = 'rgba(150,80,30,0.35)'; c.beginPath(); c.arc(5.8, 6, 0.7, 0, 7); c.fill();
}

function baca(c: C): void {
  const r = tohum(59);
  // içten kor ışığı
  c.fillStyle = radyal(c, 16, 7, 1, 16, 7, 13, [[0, 'rgba(255,150,60,0.75)'], [0.5, 'rgba(255,110,40,0.25)'], [1, 'rgba(255,110,40,0)']]); c.fillRect(2, 0, 28, 12);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.roundRect(1.6, 5, 30, 11, 2); c.fill();
  c.fillStyle = dogrusal(c, 0, 4, 0, 16, [[0, '#b0aaa4'], [0.25, '#8a8480'], [0.6, '#5a5450'], [1, '#262220']]);
  c.beginPath(); c.roundRect(1, 4, 30, 12, 2); c.fill();
  asinma(c, r, 1, 4, 30, 12, 20);
  // ızgara ağzı
  c.fillStyle = radyal(c, 16, 7.5, 0.5, 16, 7.5, 12, [[0, '#ff8a30'], [0.3, '#7a2a08'], [1, '#100806']]); c.fillRect(4, 6, 24, 3.4);
  for (let x = 6; x < 28; x += 4) { c.fillStyle = dogrusal(c, x - 0.6, 0, x + 0.6, 0, [[0, '#6a625c'], [0.5, '#e0d8d0'], [1, '#4a4440']]); c.fillRect(x - 0.6, 6, 1.2, 3.4); }
  c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(2, 4.4, 28, 0.6);
  // is lekesi ve perçinler
  c.fillStyle = radyal(c, 16, 9, 0, 16, 9, 8, [[0, 'rgba(10,6,4,0.4)'], [1, 'rgba(10,6,4,0)']]); c.fillRect(6, 9, 20, 7);
  percin(c, 3.4, 12.6, 0.9); percin(c, 28.6, 12.6, 0.9); percin(c, 16, 13, 0.9);
}

function obsidyen(c: C): void {
  const r = tohum(19);
  c.fillStyle = dogrusal(c, 0, 0, 32, 32, [[0, '#4a4060'], [0.3, '#2a2238'], [0.65, '#18121f'], [1, '#08060c']]); c.fillRect(0, 0, 32, 32);
  // cam fasetleri: aydınlık ve gölgeli yüzler
  for (let i = 0; i < 9; i++) {
    const x = r() * 32, y = r() * 32, s = 4 + r() * 7;
    c.fillStyle = r() < 0.5 ? `rgba(200,190,255,${0.08 + r() * 0.14})` : `rgba(0,0,0,${0.2 + r() * 0.2})`;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y + (r() - 0.5) * s); c.lineTo(x + (r() - 0.5) * s, y + s); c.closePath(); c.fill();
  }
  // soğuyan çatlaklarda kor: geniş hale + ince parlak çekirdek
  for (let i = 0; i < 4; i++) {
    let x = r() * 32, y = r() * 10; const yol: [number, number][] = [[x, y]];
    for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 12; y += 3 + r() * 6; yol.push([x, y]); }
    for (const [renk, gen] of [['rgba(255,90,20,0.25)', 2.4], ['rgba(255,120,40,0.75)', 0.9], ['rgba(255,230,160,0.8)', 0.35]] as const) {
      c.strokeStyle = renk; c.lineWidth = gen; c.beginPath(); yol.forEach(([px, py], k) => k ? c.lineTo(px, py) : c.moveTo(px, py)); c.stroke();
    }
  }
  // camsı parlama
  c.fillStyle = dogrusal(c, 0, 0, 32, 32, [[0.15, 'rgba(255,255,255,0)'], [0.3, 'rgba(220,210,255,0.22)'], [0.36, 'rgba(255,255,255,0)']]); c.fillRect(0, 0, 32, 32);
  for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(r() * 32, r() * 32, 0.4, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(0, SIVI_UST, 32, 1);
}

function atesTopu(c: C): void {
  c.save();
  c.shadowColor = '#ff8020'; c.shadowBlur = 6;
  c.fillStyle = radyal(c, 9, 9, 0.5, 9, 9, 8, [[0, '#fffbe0'], [0.3, '#ffe060'], [0.55, '#ffa020'], [0.8, '#ff5a10'], [1, 'rgba(200,40,0,0)']]);
  c.beginPath(); c.arc(9, 9, 8, 0, 7); c.fill();
  c.restore();
  // iç girdap dilleri
  c.strokeStyle = 'rgba(255,255,220,0.55)'; c.lineWidth = 0.7; c.lineCap = 'round';
  for (let k = 0; k < 3; k++) { const a = k * 2.1; c.beginPath(); c.arc(9, 9, 3.6 + k * 0.6, a, a + 1.4); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(7, 6.8, 1.8, 1.2, -0.6, 0, 7); c.fill();
}

function suBalonu(c: C): void {
  c.fillStyle = radyal(c, 7, 7, 0.5, 9, 9.5, 8, [[0, '#f4fdff'], [0.3, '#a8e8ff'], [0.6, '#4ab0f4'], [0.85, '#2a7ae0'], [1, '#0e4498']]);
  c.beginPath(); c.arc(9, 9.5, 7.5, 0, 7); c.fill();
  // iç kırılma ve kenar ışığı
  c.strokeStyle = 'rgba(200,245,255,0.6)'; c.lineWidth = 0.6; c.beginPath(); c.arc(9, 9.5, 6.4, 0.3, 1.9); c.stroke();
  c.strokeStyle = 'rgba(10,40,100,0.5)'; c.lineWidth = 0.6; c.beginPath(); c.arc(9, 9.5, 7.4, 0, 7); c.stroke();
  // düğüm
  c.fillStyle = dogrusal(c, 8, 0, 10, 0, [[0, '#1a5ab0'], [0.5, '#6ac0ff'], [1, '#1a5ab0']]); c.beginPath(); c.moveTo(8, 2.3); c.lineTo(10, 2.3); c.lineTo(9.6, 0.4); c.lineTo(8.4, 0.4); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(6.4, 6.4, 1.6, 2.6, 0.6, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(11.8, 13, 0.7, 0, 7); c.fill();
}

function buharPuf(c: C): void {
  const puf = [[16, 16, 16], [10, 18, 10], [22, 13, 10], [14, 11, 7]] as const;
  for (const [x, y, rr] of puf) {
    c.fillStyle = radyal(c, x - rr * 0.2, y - rr * 0.25, 0.5, x, y, rr, [[0, 'rgba(255,255,255,0.75)'], [0.45, 'rgba(240,246,255,0.38)'], [1, 'rgba(230,240,255,0)']]);
    c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill();
  }
  c.fillStyle = radyal(c, 18, 21, 0, 18, 21, 9, [[0, 'rgba(120,130,150,0.18)'], [1, 'rgba(120,130,150,0)']]); c.beginPath(); c.arc(18, 21, 9, 0, 7); c.fill();
}

/** ateş perdesinde hücre başına yükselen alev dili sayısı */
const ALEV_DIL = 9;

function atesTaban(c: C): void {
  const r = tohum(88);
  c.fillStyle = radyal(c, 16, 3, 1, 16, 3, 16, [[0, 'rgba(255,200,80,0.5)'], [1, 'rgba(255,120,40,0)']]); c.fillRect(0, 0, 32, 6);
  c.fillStyle = dogrusal(c, 0, 2, 0, 10, [[0, '#ffd060'], [0.3, '#ff8a20'], [0.7, '#a02a08'], [1, '#3a0c04']]);
  c.beginPath(); c.roundRect(0.5, 2, 31, 8, 3); c.fill();
  // kor parçaları: her biri ışıklı üst, karanlık alt
  for (let i = 0; i < 9; i++) {
    const x = 2 + r() * 28, y = 4 + r() * 4, rr = 1 + r() * 1.6;
    c.fillStyle = radyal(c, x - rr * 0.3, y - rr * 0.4, 0.2, x, y, rr, [[0, '#fff4c0'], [0.4, '#ffb040'], [1, '#5a1404']]);
    c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill();
  }
  c.fillStyle = 'rgba(30,8,2,0.45)'; c.fillRect(1, 8.4, 30, 1.6);
  c.fillStyle = 'rgba(255,240,160,0.9)';
  for (let x = 3; x < 30; x += 5) { c.beginPath(); c.arc(x + r(), 3.4, 0.7, 0, 7); c.fill(); }
}

function kalp(c: C): void {
  c.fillStyle = dogrusal(c, 0, 1, 0, 9, [[0, '#ffc0d8'], [0.5, '#ff7aa8'], [1, '#c02a64']]);
  c.beginPath(); c.moveTo(5, 9); c.bezierCurveTo(0, 5, 1, 0.5, 5, 3); c.bezierCurveTo(9, 0.5, 10, 5, 5, 9); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.ellipse(3.2, 3.6, 1.1, 0.7, -0.6, 0, 7); c.fill();
}

function mentese(c: C): void {
  altGolge(c, 7.5, 8, 6.5, 6.5, 0.45);
  c.fillStyle = radyal(c, 5.5, 5.2, 0.5, 7, 7, 6.5, [[0, '#ffffff'], [0.3, '#c8d0d8'], [0.7, '#6a727c'], [1, '#2a3038']]);
  c.beginPath(); c.arc(7, 7, 6, 0, 7); c.fill();
  c.strokeStyle = 'rgba(20,24,30,0.6)'; c.lineWidth = 0.6; c.beginPath(); c.arc(7, 7, 5.8, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 0.8; c.beginPath(); c.arc(7, 7, 3.8, 0, 7); c.stroke();
  percin(c, 7, 7, 1.6);
}

/** düzenek dokuları (bölümün platform boyutlarına göre) */
export function duzenekDokulariEkle(b: TextureBaker, w: World): void {
  b.ekle('tas_blok', 30, 30, tasBlok);
  b.ekle('buz_blok', 30, 30, buzBlok);
  b.ekle('kutuk', 44, 22, kutuk);
  b.ekle('teker', 40, 40, (c, w) => teker(c, w, 18, false));
  b.ekle('cark', 48, 48, (c, w) => teker(c, w, 16, true));
  b.ekle('baca', 32, 16, baca);
  b.ekle('obsidyen', 32, 32, obsidyen);
  b.ekle('ates_topu', 18, 18, atesTopu);
  b.ekle('su_balonu', 18, 18, suBalonu);
  b.ekle('buhar', 32, 32, buharPuf);
  b.ekle('ates_taban', 32, 10, atesTaban);
  b.ekle('kalp', 10, 10, kalp);
  mekanikDokulariEkle(b);
  b.ekle('dalga_tepe', 10, 6, (c) => { const g = c.createLinearGradient(0, 0, 0, 6); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(5, 3, 5, 2.6, 0, 0, 7); c.fill(); });
  b.ekle('menteşe', 14, 14, mentese);
  b.tekil('kabuk_t', 30, 22, kutukKabuk, true);
  b.tekil('gecit_t', 32, 32, gecitDoku, true);
  b.tekil('kopru_t', 32, 10, kopruDoku, true);
  b.tekil('halat_t', 6, 12, halatDoku, true);
  b.tekil('zincir_t', 8, 16, zincirDoku, true);
  const sallar = new Set<number>(), kefeler = new Set<number>();
  // mekanizmaların eklediği platformlar (vagon, kemik köprü, kırılgan bulut, sarmaşık) için de doku üret
  for (const p of w.platformlar) {
    if (p.tur === PlatTur.Asili) sallar.add(p.iw);
    else if (p.tur === PlatTur.Makara) kefeler.add(p.iw);
    else if (p.tur === PlatTur.Tas || p.tur === PlatTur.Asansor) b.ekle(`plat_${p.iw}x${p.ih}`, p.iw, p.ih, (c, pw, ph) => platform(c, pw, ph));
  }
  for (const s of sallar) b.ekle(`sal_${s}`, s, 12, (c) => sal(c, s, 12));
  for (const k of kefeler) b.ekle(`kefe_${k}`, k, 12, (c) => kefe(c, k));
}

const IZ_NOKTA = 14;

/** iki nokta arasına uzatılan döşemeli ip/zincir */
function uzat(s: TilingSprite, ax: number, ay: number, bx: number, by: number): void {
  const dx = bx - ax, dy = by - ay;
  s.position.set(ax, ay);
  s.height = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  s.rotation = Math.atan2(dy, dx) - Math.PI / 2;
}

export interface DuzenekKatman {
  /** dünyanın arkası (ipler, zincirler) */ arka: Container;
  /** düzenek gövdeleri */ govde: Container;
  /** varlıklar (cisimler, canavarlar, mermiler) */ varlik: Container;
  /** toplamalı ışık/alev */ isik: Container;
  /** sıvı yüzeyi */ sivi: Container;
}

export class DuzenekGorunum {
  private readonly platS: (Sprite | TilingSprite | null)[] = [];
  private readonly ipler: TilingSprite[] = [];
  /** ip uçları: her ip için platform indeksi ve türü */
  private readonly ipBag: number[] = [];
  private readonly zincirler: TilingSprite[] = [];
  private readonly zincirPlat: number[] = [];
  private readonly kopruS: TilingSprite[] = [];
  private readonly makaraTeker: Sprite[] = [];
  private readonly makaraIp: TilingSprite[] = [];
  private readonly carkS: Sprite[] = [];
  private readonly cisimS: Sprite[] = [];
  private readonly kabukS: (TilingSprite | null)[] = [];
  private readonly cisimAlev: Sprite[] = [];
  private readonly sandikS: Sprite[] = [];
  private readonly canavarS: Sprite[] = [];
  private readonly canavarIsik: Sprite[] = [];
  private readonly mermiS: Sprite[] = [];
  private readonly mermiIsik: Sprite[] = [];
  private readonly izS: Sprite[] = [];
  private readonly atesHucre: number[] = [];
  private readonly atesS: Sprite[] = [];
  private readonly obsS: Sprite[] = [];
  private readonly obsHucre: number[] = [];
  private readonly tepeS: Sprite[] = [];
  private readonly tepeVeri: number[] = [];
  private readonly bacaS: Sprite[] = [];
  private readonly izTmp = new Float32Array(2);
  private canKare: string[][] = [];

  constructor(private readonly w: World, private readonly b: TextureBaker, k: DuzenekKatman,
    private readonly p: Parcaciklar, private readonly duman: Parcaciklar) {
    const doku = (ad: string) => b.al(ad);
    // platformlar
    for (let i = 0; i < w.platformlar.length; i++) {
      const p = w.platformlar[i];
      let s: Sprite | TilingSprite | null = null;
      switch (p.tur) {
        case PlatTur.Gecit: s = new TilingSprite({ texture: doku('gecit_t'), width: p.iw, height: p.ih }); break;
        case PlatTur.Kopru: s = null; break;
        case PlatTur.Mekanik: s = null; break; // görünümü mekanizma katmanı çizer
        case PlatTur.Asili: s = new Sprite(doku(`sal_${p.iw}`)); break;
        case PlatTur.Makara: s = new Sprite(doku(`kefe_${p.iw}`)); break;
        default: s = new Sprite(doku(`plat_${p.iw}x${p.ih}`));
      }
      if (s) k.govde.addChild(s);
      this.platS.push(s);
      if (p.tur === PlatTur.Asansor) {
        // asansör zincirleri: tavana kadar
        for (const ox of [6, p.iw - 6]) { const z = new TilingSprite({ texture: doku('zincir_t'), width: 8, height: 10 }); z.anchor.set(0.5, 0); z.x = ox; k.arka.addChild(z); this.zincirler.push(z); this.zincirPlat.push(i, ox); }
      }
    }
    for (const h of w.halatlar) {
      for (let j = 0; j < 2; j++) { const s = new TilingSprite({ texture: doku('halat_t'), width: 6, height: 10 }); s.anchor.set(0.5, 0); k.arka.addChild(s); this.ipler.push(s); this.ipBag.push(h.plat, j); }
    }
    for (const kp of w.kopruler) {
      const s = new TilingSprite({ texture: doku('kopru_t'), width: kp.uz, height: 10 });
      s.anchor.set(kp.yon > 0 ? 0 : 1, 0); s.position.set(kp.hx, kp.hy);
      k.govde.addChild(s); this.kopruS.push(s);
      const m = new Sprite(doku('menteşe')); m.anchor.set(0.5); m.position.set(kp.hx, kp.hy + 5); k.govde.addChild(m);
    }
    for (const m of w.makaralar) {
      for (const pi of [m.a, m.b]) {
        const p = w.platformlar[pi];
        const ip = new TilingSprite({ texture: doku('halat_t'), width: 6, height: 10 }); ip.anchor.set(0.5, 0); k.arka.addChild(ip); this.makaraIp.push(ip);
        const t = new Sprite(doku('teker')); t.anchor.set(0.5); t.position.set(p.ax + p.iw / 2, m.ustY); k.govde.addChild(t); this.makaraTeker.push(t);
      }
      const ust = new TilingSprite({ texture: doku('halat_t'), width: 6, height: 10 }); ust.anchor.set(0.5, 0); k.arka.addChild(ust);
      const a = w.platformlar[m.a], bb = w.platformlar[m.b];
      uzat(ust, a.ax + a.iw / 2, m.ustY - 16, bb.ax + bb.iw / 2, m.ustY - 16);
    }
    for (const c of w.carklar) { const s = new Sprite(doku('cark')); s.anchor.set(0.5); s.position.set(c.x + 16, c.y + 14); k.govde.addChild(s); this.carkS.push(s); }
    for (const bc of w.bacalar) { const s = new Sprite(doku('baca')); s.anchor.set(0.5, 1); s.position.set(bc.x + 16, bc.y + TILE); k.govde.addChild(s); this.bacaS.push(s); }
    // katı cisimler
    for (const c of w.cisimler) {
      const ad = c.tur === Cisim.Tas ? 'tas_blok' : c.tur === Cisim.Kutuk ? 'kutuk' : c.tur === Cisim.Buz ? 'buz_blok' : 'kutu';
      const s = new Sprite(doku(ad)); k.varlik.addChild(s); this.cisimS.push(s);
      if (c.tur === Cisim.Kutuk) { const kb = new TilingSprite({ texture: doku('kabuk_t'), width: 30, height: 20 }); kb.alpha = 0.9; k.varlik.addChild(kb); this.kabukS.push(kb); } else this.kabukS.push(null);
      const a = new Sprite(doku('alev')); a.anchor.set(0.5, 1); a.blendMode = 'add'; a.tint = 0xff8a30; a.visible = false; k.isik.addChild(a); this.cisimAlev.push(a);
    }
    for (const sd of w.sandiklar) { const s = new Sprite(doku('e_sandik_0')); s.anchor.set(0.5, 45 / 48); s.position.set(sd.x + 16, sd.y + TILE + 1); k.govde.addChild(s); this.sandikS.push(s); }
    this.canKare = [0, 1].map((tip) => Array.from({ length: CANAVAR_KARE }, (_, i) => `e_can${tip}_${i}`));
    for (const m of w.canavarlar) {
      const is = new Sprite(doku('isik')); is.anchor.set(0.5); is.tint = m.tip === 0 ? 0xff9040 : 0xc070ff; is.width = is.height = 90; is.alpha = 0.35; k.isik.addChild(is); this.canavarIsik.push(is);
      const s = new Sprite(doku(this.canKare[m.tip][0])); s.anchor.set(0.5, 57 / 60); k.varlik.addChild(s); this.canavarS.push(s);
    }
    for (let i = 0; i < w.mermiler.length; i++) {
      const is = new Sprite(doku('isik')); is.anchor.set(0.5); is.width = is.height = 54; is.visible = false; k.isik.addChild(is); this.mermiIsik.push(is);
      const s = new Sprite(doku('ates_topu')); s.anchor.set(0.5); s.visible = false; k.varlik.addChild(s); this.mermiS.push(s);
    }
    for (let i = 0; i < IZ_NOKTA * 2; i++) { const s = new Sprite(doku('nokta')); s.anchor.set(0.5); s.visible = false; s.blendMode = 'add'; k.isik.addChild(s); this.izS.push(s); }
    // ateş perdesi ve lav hücreleri
    for (let y = 0; y < w.yuk; y++) for (let x = 0; x < w.gen; x++) {
      const h = w.hucre(x, y);
      if (h === Hucre.Ates) {
        // perde sütunu: yalnız en alttaki hücrede kor yatağı; her hücrede sürekli yükselen alev dilleri (komşu hücrelere taşar → tek sütun)
        const taban = new Sprite(doku('ates_taban')); taban.position.set(x * TILE, y * TILE + 22); taban.alpha = w.hucre(x, y + 1) === Hucre.Ates ? 0 : 0.9; k.govde.addChild(taban);
        const is = new Sprite(doku('isik')); is.anchor.set(0.5); is.tint = 0xff7020; is.width = 80; is.height = 70; is.alpha = 0.5; is.position.set(x * TILE + 16, y * TILE + 16); k.isik.addChild(is);
        this.atesS.push(taban, is);
        for (let j = 0; j < ALEV_DIL; j++) { const a = new Sprite(doku('alev')); a.anchor.set(0.5, 0.85); a.blendMode = 'add'; k.isik.addChild(a); this.atesS.push(a); }
        this.atesHucre.push(y * w.gen + x);
      } else if (h === Hucre.Lav) {
        const s = new Sprite(doku('obsidyen')); s.position.set(x * TILE, y * TILE); s.visible = false; k.sivi.addChild(s); this.obsS.push(s); this.obsHucre.push(y * w.gen + x);
      }
    }
    // sıvı yüzeyi dalga tepeleri (her havuz sütunu bir parıltı)
    for (let hi = 0; hi < w.havuzlar.length; hi++) {
      const hv = w.havuzlar[hi];
      const renk = hv.tur === Hucre.Lav ? 0xffe080 : hv.tur === Hucre.Su ? 0xd8f6ff : 0xdcff9a;
      for (let j = 0; j < hv.n; j++) {
        const s = new Sprite(doku('dalga_tepe')); s.anchor.set(0.5); s.tint = renk; s.alpha = 0.6; k.sivi.addChild(s);
        this.tepeS.push(s); this.tepeVeri.push(hi, j);
      }
    }
  }

  guncelle(alfa: number, t: number, dt: number, kam: Camera): void {
    const w = this.w;
    // platformlar
    for (let i = 0; i < w.platformlar.length; i++) {
      const p = w.platformlar[i], s = this.platS[i];
      if (!s) continue;
      const x = p.px + (p.x - p.px) * alfa, y = p.py + (p.y - p.py) * alfa;
      s.position.set(x, y);
      s.visible = kam.gorunur(x - 4, y - 4, p.iw + 8, p.ih + 8);
    }
    for (let i = 0; i < this.zincirler.length; i++) {
      const z = this.zincirler[i], p = w.platformlar[this.zincirPlat[i * 2]];
      const x = p.px + (p.x - p.px) * alfa + this.zincirPlat[i * 2 + 1], y = p.py + (p.y - p.py) * alfa;
      // tavan: platformun üstündeki ilk kaya
      let ty = Math.floor(y / TILE) - 1;
      while (ty > 0 && !w.kati(Math.floor(x / TILE), ty)) ty--;
      const ust = (ty + 1) * TILE;
      z.position.set(x, ust); z.height = Math.max(1, y - ust);
      z.visible = kam.gorunur(x - 6, ust, 12, y - ust);
    }
    // halatlar: sal iki ucundan tavandaki kancaya
    for (let i = 0; i < this.ipler.length; i++) {
      const ip = this.ipler[i], pi = this.ipBag[i * 2], j = this.ipBag[i * 2 + 1];
      const h = w.halatlar[(i / 2) | 0], p = w.platformlar[pi];
      if (h.kopuk) {
        // kopan halat: kancadan sarkan kısa, kömürleşmiş parça
        ip.tint = 0x3a2a20;
        ip.position.set(h.ax + (j ? 3 : -3), h.ay); ip.rotation = Math.sin(t * 2 + j) * 0.15; ip.height = 26 + j * 8;
        continue;
      }
      const x = p.px + (p.x - p.px) * alfa, y = p.py + (p.y - p.py) * alfa;
      uzat(ip, h.ax, h.ay, j ? x + p.iw - 8 : x + 8, y);
      if (h.yanma > 0) {
        const k = Math.min(1, h.yanma / 0.9);
        ip.tint = ((255 - k * 160) << 16) | ((200 - k * 160) << 8) | (150 - k * 130);
        if (rastgele() < dt * 30) {
          const f = rastgele();
          const px = h.ax + ((j ? x + p.iw - 8 : x + 8) - h.ax) * f, py = h.ay + (y - h.ay) * f;
          this.p.yay(px, py, (rastgele() - 0.5) * 20, -30 - rastgele() * 40, 0.5, 0.45, 0xff8a30, -40);
          if (rastgele() < 0.3) this.duman.yay(px, py, (rastgele() - 0.5) * 10, -20, 1.2, 0.35, 0x40342c, -6);
        }
      } else ip.tint = 0xffffff;
    }
    // kalkan köprüler
    for (let i = 0; i < w.kopruler.length; i++) {
      const kp = w.kopruler[i], s = this.kopruS[i];
      s.rotation = -kp.yon * kp.kalkik * Math.PI / 2;
    }
    // makaralar
    for (let i = 0; i < w.makaralar.length; i++) {
      const m = w.makaralar[i];
      for (let j = 0; j < 2; j++) {
        const p = w.platformlar[j ? m.b : m.a];
        const y = p.py + (p.y - p.py) * alfa, cx = p.ax + p.iw / 2;
        uzat(this.makaraIp[i * 2 + j], cx, m.ustY, cx, y);
        this.makaraTeker[i * 2 + j].rotation = (j ? -1 : 1) * m.s / 18;
      }
    }
    for (let i = 0; i < w.carklar.length; i++) this.carkS[i].rotation = w.carklar[i].aci;
    // buhar bacaları: sürekli yükselen buhar sütunu
    for (let i = 0; i < w.bacalar.length; i++) {
      const bc = w.bacalar[i];
      if (!kam.gorunur(bc.x - 20, bc.y - bc.yukseklik * TILE, TILE + 40, bc.yukseklik * TILE + TILE)) continue;
      if (rastgele() < dt * 18) this.duman.yay(bc.x + 8 + rastgele() * 16, bc.y + TILE - 8, (rastgele() - 0.5) * 16, -140 - rastgele() * 90, 1.1 + rastgele() * 0.5, 0.55 + rastgele() * 0.3, 0xe8eef4, 40);
      if (rastgele() < dt * 6) this.p.yay(bc.x + 16 + (rastgele() - 0.5) * 12, bc.y + TILE - 6, 0, -200, 0.5, 0.3, 0xffa060, 0);
    }
    // katı cisimler
    for (let i = 0; i < w.cisimler.length; i++) {
      const c = w.cisimler[i], s = this.cisimS[i], a = this.cisimAlev[i], kb = this.kabukS[i];
      if (!c.aktif) { s.visible = false; a.visible = false; if (kb) kb.visible = false; continue; }
      const x = c.px + (c.x - c.px) * alfa, y = c.py + (c.y - c.py) * alfa;
      const gor = kam.gorunur(x - 10, y - 30, c.w + 20, c.h + 30);
      s.visible = gor; s.position.set(x, y);
      // sıvıda yüzen cisim hafifçe sallanır
      s.rotation = c.batma > 0.05 ? Math.sin(t * 2.2 + i) * 0.05 : 0;
      if (kb) { kb.visible = gor; kb.position.set(x + 6, y + 1); kb.tilePosition.y = c.aci * 11; }
      if (c.yanma > 0) {
        const k = Math.min(1, c.yanma / YANMA_SURE);
        const g = (255 - k * 190) | 0;
        s.tint = (g << 16) | (((g * 0.8) | 0) << 8) | ((g * 0.6) | 0);
        a.visible = gor; a.position.set(x + c.w / 2, y + 4);
        const f = Math.sin(t * 19 + i) * 0.15;
        a.scale.set((c.w / 14) * (0.9 + f), 1.4 + k * 0.6 + f);
        if (gor && rastgele() < dt * 24) this.p.yay(x + rastgele() * c.w, y + rastgele() * 6, (rastgele() - 0.5) * 30, -50 - rastgele() * 50, 0.6, 0.4, 0xffa040, -60);
        if (gor && rastgele() < dt * 6) this.duman.yay(x + c.w / 2, y - 6, (rastgele() - 0.5) * 12, -30, 1.4, 0.45, 0x302820, -10);
      } else { a.visible = false; s.tint = 0xffffff; }
      if (c.tur === Cisim.Buz) {
        const er = Math.min(1, c.erime / 1.4);
        s.alpha = 0.94 - er * 0.4;
        if (gor && er > 0.04 && rastgele() < dt * 10) this.p.yay(x + rastgele() * c.w, y + rastgele() * c.h, (rastgele() - 0.5) * 20, 30 + rastgele() * 30, 0.6, 0.4, 0x9fe8ff, 40);
      } else s.alpha = 1;
    }
    // sandıklar
    for (let i = 0; i < w.sandiklar.length; i++) {
      const sd = w.sandiklar[i], s = this.sandikS[i];
      s.texture = this.b.al(`e_sandik_${Math.round(sd.acilma * (SANDIK_KARE - 1))}`);
      s.visible = kam.gorunur(sd.x - 10, sd.y - 20, 52, 52);
      if (!sd.acik && s.visible && rastgele() < dt * 1.5) this.p.yay(sd.x + 6 + rastgele() * 20, sd.y + 10 + rastgele() * 16, 0, -12, 0.6, 0.35, 0xffe080, 0);
    }
    // canavarlar
    const kare = ((t / CANAVAR_DONGU) * CANAVAR_KARE) | 0;
    for (let i = 0; i < w.canavarlar.length; i++) {
      const m = w.canavarlar[i], s = this.canavarS[i], is = this.canavarIsik[i];
      if (!m.aktif) { s.visible = false; is.visible = false; continue; }
      const x = m.px + (m.x - m.px) * alfa + m.w / 2, y = m.py + (m.y - m.py) * alfa + m.h;
      const gor = kam.gorunur(x - 40, y - 60, 80, 70);
      s.visible = gor; is.visible = gor;
      s.texture = this.b.al(m.aritildi ? `e_cand${m.tip}_${(kare + i * 3) % CANAVAR_KARE}` : this.canKare[m.tip][(kare + i * 3) % CANAVAR_KARE]);
      s.position.set(x, y + 1); s.scale.set(m.yon, 1);
      is.position.set(x, y - 16); is.tint = m.aritildi ? 0xffc0e0 : m.tip === 0 ? 0xff9040 : 0xc070ff;
      if (m.aritildi && gor && rastgele() < dt * 1.2) this.p.yay(x + (rastgele() - 0.5) * 14, y - 34, (rastgele() - 0.5) * 10, -30, 1.1, 0.5, 0xff8ab8, -8);
    }
    // mermiler
    for (let i = 0; i < w.mermiler.length; i++) {
      const m = w.mermiler[i], s = this.mermiS[i], is = this.mermiIsik[i];
      if (!m.aktif) { s.visible = false; is.visible = false; continue; }
      const x = m.px + (m.x - m.px) * alfa, y = m.py + (m.y - m.py) * alfa;
      s.visible = is.visible = true;
      const kor = m.tur === Tur.Kor;
      s.texture = this.b.al(kor ? 'ates_topu' : 'su_balonu');
      s.position.set(x, y); s.rotation = m.aci;
      if (kor) { const f = 1 + Math.sin(t * 40 + i) * 0.1; s.scale.set(f); }
      else { const v = Math.sqrt(m.vx * m.vx + m.vy * m.vy) * 0.0004; s.scale.set(1 + v + Math.sin(t * 25) * 0.06, 1 - v - Math.sin(t * 25) * 0.06); s.rotation = Math.atan2(m.vy, m.vx); }
      is.position.set(x, y); is.tint = kor ? 0xff8030 : 0x50b8ff; is.alpha = kor ? 0.75 : 0.4;
      // iz
      if (kor) { this.p.yay(x + (rastgele() - 0.5) * 4, y + (rastgele() - 0.5) * 4, -m.vx * 0.08, -m.vy * 0.08 - 20, 0.35, 0.55, rastgele() < 0.5 ? 0xffb040 : 0xff5a10, -60); if (rastgele() < dt * 20) this.duman.yay(x, y, 0, -10, 0.8, 0.25, 0x3a3028, -10); }
      else if (rastgele() < dt * 30) this.p.yay(x, y, -m.vx * 0.1, -m.vy * 0.1, 0.4, 0.3, 0x9ae0ff, 300);
    }
    // atış yörüngesi önizlemesi
    for (let k = 0; k < 2; k++) this.yorunge(w.karakterler[k], k, alfa, t);
    // ateş perdesi
    for (let i = 0; i < this.atesHucre.length; i++) {
      const h = this.atesHucre[i], yanar = w.izgara[h] === Hucre.Ates;
      const x = (h % w.gen) * TILE, y = ((h / w.gen) | 0) * TILE;
      const gor = yanar && kam.gorunur(x - 20, y - 20, TILE + 40, TILE + 40);
      const n = ALEV_DIL + 2, o = i * n;
      for (let j = 0; j < n; j++) this.atesS[o + j].visible = gor;
      if (!gor) continue;
      for (let j = 0; j < ALEV_DIL; j++) {
        // her dil kendi evresinde doğar, yükselir, incelir, sararıp kızarır ve söner
        const tohum = ((j * 0.618 + i * 0.37) % 1);
        const L = (t * (1.3 + tohum * 0.6) + tohum * 7.3) % 1;
        const b = Math.sin(L * Math.PI);
        const a = this.atesS[o + 2 + j];
        a.x = x + 5 + ((j * 0.414 + tohum) % 1) * 22 + Math.sin(t * 6 + j * 2.1 + i) * 2.5 * L;
        a.y = y + TILE + 4 - L * 46;
        a.scale.set(0.9 + b * 1.7 * (1 - L * 0.4), 0.8 + b * 1.6);
        a.tint = L < 0.25 ? 0xffc850 : L < 0.6 ? 0xff7a20 : 0xc02808;
        a.alpha = b * (0.72 - L * 0.3);
      }
      if (rastgele() < dt * 10) this.p.yay(x + 4 + rastgele() * 24, y + 10, (rastgele() - 0.5) * 18, -70 - rastgele() * 60, 0.6, 0.4, 0xffb040, -60);
    }
    // obsidyen (soğumuş lav): soğukluk bitince yeniden lava döner
    for (let i = 0; i < this.obsHucre.length; i++) {
      const s = this.obsS[i], k = w.soguk[this.obsHucre[i]];
      s.visible = k > 0;
      if (k > 0) { s.alpha = Math.min(1, k * 1.5); if (k < 1.5) s.tint = 0xffa080; else s.tint = 0xffffff; }
    }
    // dalga tepeleri
    for (let i = 0; i < this.tepeS.length; i++) {
      const s = this.tepeS[i], hv = w.havuzlar[this.tepeVeri[i * 2]], j = this.tepeVeri[i * 2 + 1];
      const x = Math.min(hv.x1 - 3, hv.x0 + j * 8 + 3), y = hv.yuzey + hv.h[j] + Math.sin(t * 3 + x * 0.09) * 0.8;
      s.visible = kam.gorunur(x - 6, y - 6, 12, 12) && !(hv.tur === Hucre.Lav && w.soguk[Math.floor(hv.yuzey / TILE) * w.gen + Math.floor(x / TILE)] > 0);
      if (!s.visible) continue;
      s.position.set(x, y);
      const e = Math.abs(hv.v[j]) * 0.02;
      s.alpha = Math.min(1, 0.35 + e + Math.sin(t * 2 + j) * 0.1);
      s.scale.set(1, 1 + e);
    }
  }

  /** atış dolarken yörünge noktaları (mermiyle aynı fizik: yerçekimi + karesel sürtünme), engelde biter */
  private yorunge(c: Karakter, k: number, alfa: number, t: number): void {
    const w = this.w;
    const goster = c.canli && c.doluyor;
    if (!goster) { for (let i = 0; i < IZ_NOKTA; i++) this.izS[k * IZ_NOKTA + i].visible = false; return; }
    w.atisHizi(c, this.izTmp);
    let vx = this.izTmp[0], vy = this.izTmp[1];
    let x = c.px + (c.x - c.px) * alfa + c.w / 2 + c.yon * 8, y = c.py + (c.y - c.py) * alfa + 6;
    const h = 1 / 60;
    let bitti = false;
    const renk = c.tur === Tur.Kor ? 0xffb050 : 0x7fd8ff;
    for (let i = 0; i < IZ_NOKTA; i++) {
      const s = this.izS[k * IZ_NOKTA + i];
      for (let a = 0; a < 3 && !bitti; a++) {
        const v = Math.sqrt(vx * vx + vy * vy);
        vx -= MERMI_SURTUNME * v * vx * h;
        vy += (MERMI_G - MERMI_SURTUNME * v * vy) * h;
        x += vx * h; y += vy * h;
        if (w.kati(Math.floor(x / TILE), Math.floor(y / TILE)) || w.siviNokta(x, y)) bitti = true;
      }
      s.visible = !bitti || i === 0;
      if (!s.visible) continue;
      s.position.set(x, y);
      s.tint = renk;
      const n = 1 - i / IZ_NOKTA;
      s.alpha = 0.25 + n * 0.6 + Math.sin(t * 10 - i * 0.8) * 0.1;
      s.scale.set(0.55 + n * 0.5 + c.dolum * 0.2);
    }
  }
}
