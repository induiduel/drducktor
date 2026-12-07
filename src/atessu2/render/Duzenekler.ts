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

function tohum(n: number): () => number {
  let s = n >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
type C = CanvasRenderingContext2D;

function tahtaDoku(c: C, w: number, h: number, ac: string, koyu: string, r: () => number): void {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, ac); g.addColorStop(1, koyu);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(40,18,6,0.35)'; c.lineWidth = 0.6;
  for (let i = 0; i < Math.max(3, h / 3); i++) { const y = r() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 2, w * 0.7, y + (r() - 0.5) * 2, w, y + (r() - 0.5) * 1.5); c.stroke(); }
}

function buzBlok(c: C): void {
  const r = tohum(73);
  const g = c.createLinearGradient(0, 0, 30, 30);
  g.addColorStop(0, '#e8fcff'); g.addColorStop(0.45, '#a8e4f4'); g.addColorStop(1, '#5aa8c8');
  c.fillStyle = g; c.beginPath(); c.roundRect(1, 1, 28, 28, 4); c.fill();
  c.strokeStyle = 'rgba(30,90,120,0.65)'; c.lineWidth = 1.2; c.stroke();
  // iç çatlaklar ve parlak yüz
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    let x = 4 + r() * 22, y = 4 + r() * 22;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 3; k++) { x += (r() - 0.5) * 10; y += (r() - 0.5) * 10; c.lineTo(x, y); }
    c.stroke();
  }
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.moveTo(4, 5); c.lineTo(13, 5); c.lineTo(6, 14); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(20,70,100,0.45)'; c.lineWidth = 0.8; c.strokeRect(2.5, 2.5, 25, 25);
}

function tasBlok(c: C): void {
  const r = tohum(41);
  const g = c.createLinearGradient(0, 0, 30, 30); g.addColorStop(0, '#a7a3a0'); g.addColorStop(0.5, '#7b7672'); g.addColorStop(1, '#4b4542');
  c.fillStyle = g; c.beginPath(); c.roundRect(0.5, 0.5, 29, 29, 3); c.fill();
  c.strokeStyle = 'rgba(20,14,12,0.7)'; c.lineWidth = 1; c.stroke();
  for (let i = 0; i < 26; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.2)'; c.fillRect(r() * 28 + 1, r() * 28 + 1, 1 + r() * 1.5, 1 + r() * 1.5); }
  c.strokeStyle = 'rgba(25,18,16,0.6)'; c.lineWidth = 0.8;
  c.beginPath(); c.moveTo(7, 3); c.lineTo(11, 11); c.lineTo(9, 18); c.lineTo(14, 26); c.stroke();
  c.beginPath(); c.moveTo(22, 4); c.lineTo(19, 12); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(2, 1.5, 26, 1.4);
  // yosun
  c.fillStyle = 'rgba(70,130,60,0.75)';
  for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(2 + i * 3.3, 1.5 + r() * 1.5, 1.4 + r(), 0, 7); c.fill(); }
  c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(1, 26, 28, 3);
}

function kutuk(c: C): void {
  const w = 44, h = 22;
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9a6a3c'); g.addColorStop(0.45, '#6e4422'); g.addColorStop(1, '#3a2010');
  c.fillStyle = g; c.beginPath(); c.roundRect(3, 0.5, w - 9, h - 1, 9); c.fill();
  // kesik uç: yıllık halkalar
  const cx = w - 8, cy = h / 2;
  const u = c.createRadialGradient(cx, cy, 1, cx, cy, 10); u.addColorStop(0, '#f0c890'); u.addColorStop(0.7, '#c89660'); u.addColorStop(1, '#7a4a24');
  c.fillStyle = u; c.beginPath(); c.ellipse(cx, cy, 6, 10.5, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(110,60,25,0.6)'; c.lineWidth = 0.6;
  for (let k = 1; k < 4; k++) { c.beginPath(); c.ellipse(cx, cy, k * 1.5, k * 2.6, 0, 0, 7); c.stroke(); }
  c.strokeStyle = '#3a1e0c'; c.lineWidth = 1; c.beginPath(); c.ellipse(cx, cy, 6, 10.5, 0, 0, 7); c.stroke();
  // sol uç
  c.fillStyle = '#4a2a14'; c.beginPath(); c.ellipse(5, cy, 4, 10, 0, 0, 7); c.fill();
}

function kutukKabuk(c: C): void {
  // döşenen kabuk çizgileri (dikey tekrar): yuvarlanırken kayar
  const r = tohum(7);
  c.clearRect(0, 0, 30, 22);
  c.strokeStyle = 'rgba(30,14,4,0.55)'; c.lineWidth = 1;
  for (let i = 0; i < 6; i++) { const y = i * 3.7 + r(); c.beginPath(); c.moveTo(0, y); c.lineTo(30, y + (r() - 0.5) * 2); c.stroke(); }
  c.fillStyle = 'rgba(40,20,8,0.7)'; c.beginPath(); c.ellipse(14, 9, 2.5, 1.6, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(230,180,120,0.25)'; c.lineWidth = 0.6;
  for (let i = 0; i < 4; i++) { const y = i * 5.5 + 2; c.beginPath(); c.moveTo(2, y); c.lineTo(26, y + 0.5); c.stroke(); }
}

function sal(c: C, w: number, h: number): void {
  const r = tohum(w);
  const n = Math.max(3, Math.round(w / 15));
  const pw = w / n;
  for (let i = 0; i < n; i++) {
    c.save(); c.translate(i * pw, 0);
    tahtaDoku(c, pw - 1, h, '#b88452', '#6a4020', r);
    c.strokeStyle = 'rgba(30,14,4,0.7)'; c.lineWidth = 0.8; c.strokeRect(0.4, 0.4, pw - 1.8, h - 0.8);
    c.restore();
  }
  // bağ ipleri
  c.strokeStyle = '#e0c48a'; c.lineWidth = 1.4;
  for (const x of [8, w - 8]) { c.beginPath(); c.moveTo(x - 3, 0); c.lineTo(x + 3, h); c.moveTo(x + 3, 0); c.lineTo(x - 3, h); c.stroke(); }
  c.fillStyle = 'rgba(255,230,180,0.25)'; c.fillRect(0, 0.5, w, 1.2);
}

function kefe(c: C, w: number): void {
  const g = c.createLinearGradient(0, 0, 0, 12); g.addColorStop(0, '#c4ccd4'); g.addColorStop(1, '#5a6470');
  c.fillStyle = g; c.beginPath(); c.roundRect(0.5, 1, w - 1, 10, 3); c.fill();
  c.strokeStyle = '#2a3038'; c.lineWidth = 1; c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(3, 2, w - 6, 1.2);
  for (let x = 6; x < w - 3; x += 10) { c.fillStyle = '#3a424c'; c.beginPath(); c.arc(x, 7, 1.3, 0, 7); c.fill(); }
}

function teker(c: C, r: number, kol: boolean): void {
  const m = r + 2;
  c.save(); c.translate(m, m);
  c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 3;
  const g = c.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r); g.addColorStop(0, '#e0b070'); g.addColorStop(0.7, '#9a6a34'); g.addColorStop(1, '#4a2e14');
  c.strokeStyle = g; c.lineWidth = r * 0.22; c.beginPath(); c.arc(0, 0, r * 0.86, 0, 7); c.stroke();
  c.shadowBlur = 0;
  c.strokeStyle = '#7a5228'; c.lineWidth = r * 0.12;
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); c.stroke(); }
  // dişler
  c.fillStyle = '#5a3a1a';
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.save(); c.rotate(a); c.fillRect(r * 0.9, -r * 0.07, r * 0.12, r * 0.14); c.restore(); }
  const p = c.createRadialGradient(-1, -1, 0.5, 0, 0, r * 0.22); p.addColorStop(0, '#f4f0e8'); p.addColorStop(1, '#6a7078');
  c.fillStyle = p; c.beginPath(); c.arc(0, 0, r * 0.2, 0, 7); c.fill();
  if (kol) { c.fillStyle = '#d0a050'; c.fillRect(r * 0.6, -2, r * 0.45, 4); c.fillStyle = '#ffe0a0'; c.beginPath(); c.arc(r * 1.02, 0, 3, 0, 7); c.fill(); }
  c.restore();
}

function gecitDoku(c: C): void {
  // parmaklık: dikey demir çubuklar, iki yatay kuşak, uçları sivri
  c.clearRect(0, 0, 32, 32);
  for (let x = 3; x < 32; x += 9) {
    const g = c.createLinearGradient(x - 2, 0, x + 2, 0); g.addColorStop(0, '#3a3e46'); g.addColorStop(0.5, '#b4bcc8'); g.addColorStop(1, '#2a2e36');
    c.fillStyle = g; c.fillRect(x - 2, 0, 4, 32);
  }
  const k = c.createLinearGradient(0, 12, 0, 18); k.addColorStop(0, '#8a929e'); k.addColorStop(1, '#3a3e46');
  c.fillStyle = k; c.fillRect(0, 13, 32, 5);
  c.fillStyle = '#d4dae2'; for (let x = 3; x < 32; x += 9) { c.beginPath(); c.arc(x, 15.5, 1.3, 0, 7); c.fill(); }
}

function kopruDoku(c: C): void {
  const r = tohum(3);
  tahtaDoku(c, 32, 10, '#c08a56', '#6a3e1c', r);
  c.strokeStyle = 'rgba(25,10,2,0.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(31.5, 0); c.lineTo(31.5, 10); c.stroke();
  c.fillStyle = '#9aa2ac'; c.fillRect(0, 0, 32, 1.5); c.fillRect(0, 8.5, 32, 1.5);
  c.fillStyle = '#e8ecf0'; for (const x of [4, 28]) { c.beginPath(); c.arc(x, 5, 1.1, 0, 7); c.fill(); }
}

function halatDoku(c: C): void {
  c.clearRect(0, 0, 6, 12);
  const g = c.createLinearGradient(0, 0, 6, 0); g.addColorStop(0, '#6a4a24'); g.addColorStop(0.5, '#e8c890'); g.addColorStop(1, '#5a3c1c');
  c.fillStyle = g; c.fillRect(1, 0, 4, 12);
  c.strokeStyle = 'rgba(60,34,12,0.8)'; c.lineWidth = 0.8;
  for (let y = -3; y < 15; y += 4) { c.beginPath(); c.moveTo(1, y); c.lineTo(5, y + 3); c.stroke(); }
}

function zincirDoku(c: C): void {
  c.clearRect(0, 0, 8, 16);
  c.strokeStyle = '#9aa4b0'; c.lineWidth = 1.6;
  c.beginPath(); c.ellipse(4, 4, 2.4, 3.6, 0, 0, 7); c.stroke();
  c.strokeStyle = '#6a7480'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(4, 9); c.lineTo(4, 15); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.6; c.beginPath(); c.arc(3, 3, 1.6, 3.4, 4.8); c.stroke();
}

function baca(c: C): void {
  const g = c.createLinearGradient(0, 0, 0, 14); g.addColorStop(0, '#8a8480'); g.addColorStop(1, '#3a3430');
  c.fillStyle = g; c.beginPath(); c.roundRect(1, 4, 30, 12, 2); c.fill();
  c.fillStyle = '#1a1412'; c.fillRect(4, 6, 24, 3);
  c.strokeStyle = '#c0b8b0'; c.lineWidth = 1; for (let x = 6; x < 28; x += 4) { c.beginPath(); c.moveTo(x, 6); c.lineTo(x, 9); c.stroke(); }
  const k = c.createRadialGradient(16, 7, 1, 16, 7, 12); k.addColorStop(0, 'rgba(255,140,60,0.7)'); k.addColorStop(1, 'rgba(255,140,60,0)');
  c.fillStyle = k; c.fillRect(2, 0, 28, 12);
}

function obsidyen(c: C): void {
  const r = tohum(19);
  const g = c.createLinearGradient(0, 0, 32, 32); g.addColorStop(0, '#3a3248'); g.addColorStop(0.6, '#1c1626'); g.addColorStop(1, '#0c0a12');
  c.fillStyle = g; c.fillRect(0, 0, 32, 32);
  c.strokeStyle = 'rgba(255,110,40,0.75)'; c.lineWidth = 0.9;
  for (let i = 0; i < 4; i++) { let x = r() * 32, y = r() * 10; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 12; y += 3 + r() * 6; c.lineTo(x, y); } c.stroke(); }
  c.fillStyle = 'rgba(200,190,255,0.35)';
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(r() * 32, r() * 32); c.lineTo(r() * 32, r() * 32); c.lineTo(r() * 32, r() * 32); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(0, SIVI_UST, 32, 1);
}

function atesTopu(c: C): void {
  c.save();
  c.shadowColor = '#ff8020'; c.shadowBlur = 6;
  const g = c.createRadialGradient(9, 9, 0.5, 9, 9, 8); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.35, '#ffd040'); g.addColorStop(0.7, '#ff6a14'); g.addColorStop(1, 'rgba(200,40,0,0)');
  c.fillStyle = g; c.beginPath(); c.arc(9, 9, 8, 0, 7); c.fill();
  c.restore();
  c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(7, 7, 1.6, 0, 7); c.fill();
}

function suBalonu(c: C): void {
  const g = c.createRadialGradient(7, 7, 0.5, 9, 9, 8); g.addColorStop(0, '#f0fcff'); g.addColorStop(0.4, '#7fd8ff'); g.addColorStop(0.85, '#2a8ae6'); g.addColorStop(1, '#1050a8');
  c.fillStyle = g; c.beginPath(); c.arc(9, 9.5, 7.5, 0, 7); c.fill();
  c.strokeStyle = 'rgba(10,40,100,0.7)'; c.lineWidth = 0.8; c.stroke();
  c.fillStyle = '#2a8ae6'; c.beginPath(); c.moveTo(8, 2); c.lineTo(10, 2); c.lineTo(9.5, 0.5); c.lineTo(8.5, 0.5); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(6.5, 6.5, 1.6, 2.6, 0.6, 0, 7); c.fill();
}

function buharPuf(c: C): void {
  const g = c.createRadialGradient(16, 16, 1, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.45, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  for (const [x, y, r] of [[16, 16, 16], [10, 18, 10], [22, 13, 10]] as const) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
}

/** ateş perdesinde hücre başına yükselen alev dili sayısı */
const ALEV_DIL = 9;

function atesTaban(c: C): void {
  const g = c.createLinearGradient(0, 0, 0, 10); g.addColorStop(0, '#ffb040'); g.addColorStop(1, '#601808');
  c.fillStyle = g; c.beginPath(); c.roundRect(0.5, 2, 31, 8, 3); c.fill();
  c.fillStyle = 'rgba(255,240,160,0.8)';
  for (let x = 3; x < 30; x += 5) { c.beginPath(); c.arc(x, 4, 1.1, 0, 7); c.fill(); }
}

function kalp(c: C): void {
  c.fillStyle = '#ff7aa8'; c.beginPath(); c.moveTo(5, 9); c.bezierCurveTo(0, 5, 1, 0.5, 5, 3); c.bezierCurveTo(9, 0.5, 10, 5, 5, 9); c.fill();
}

/** düzenek dokuları (bölümün platform boyutlarına göre) */
export function duzenekDokulariEkle(b: TextureBaker, w: World): void {
  b.ekle('tas_blok', 30, 30, tasBlok);
  b.ekle('buz_blok', 30, 30, buzBlok);
  b.ekle('kutuk', 44, 22, kutuk);
  b.ekle('teker', 40, 40, (c) => teker(c, 18, false));
  b.ekle('cark', 48, 48, (c) => teker(c, 16, true));
  b.ekle('baca', 32, 16, baca);
  b.ekle('obsidyen', 32, 32, obsidyen);
  b.ekle('ates_topu', 18, 18, atesTopu);
  b.ekle('su_balonu', 18, 18, suBalonu);
  b.ekle('buhar', 32, 32, buharPuf);
  b.ekle('ates_taban', 32, 10, atesTaban);
  b.ekle('kalp', 10, 10, kalp);
  b.ekle('dalga_tepe', 10, 6, (c) => { const g = c.createLinearGradient(0, 0, 0, 6); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(5, 3, 5, 2.6, 0, 0, 7); c.fill(); });
  b.ekle('menteşe', 14, 14, (c) => { const g = c.createRadialGradient(6, 6, 0.5, 7, 7, 7); g.addColorStop(0, '#f0f4f8'); g.addColorStop(1, '#4a525c'); c.fillStyle = g; c.beginPath(); c.arc(7, 7, 6, 0, 7); c.fill(); c.strokeStyle = '#1a1e24'; c.lineWidth = 1; c.stroke(); });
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
