/**
 * Kesintisiz arazi: kaya hücreleri tek tek karo sprite olarak değil, bütün bir kütle olarak büyük parçalara (CHUNK)
 * pişirilir. Böylece ızgara dikişi görünmez:
 *  - kütlenin dış çizgisi tek yol: dış köşeler yuvarlanır, iç köşelere yumuşak dolgu eklenir
 *  - taş örgüsü dünya koordinatına bağlı (bir parçadan ötekine kesintisiz), her taş kendi tonunda, kenarları kabartmalı
 *  - derinlik gölgesi: açık havaya uzaklık (BFS) üst üste binen yumuşak radyal lekelerle koyulaşır
 *  - üst yüzeylerde toprak/ışık bandı, altlarda koyu kenar; hepsi komşu hücrelerle aynı hizada, sürekli
 * Canvas2D yalnız kurulumda kullanılır; oyunda her parça tek bir Sprite'tır (ekran dışında gizlenir).
 */
import { CanvasSource, Container, Sprite, Texture } from 'pixi.js';
import { Hucre, TILE } from '../entities/Varliklar';
import type { World } from '../entities/World';
import type { Camera } from './Camera';

const PARCA = 512; // dünya birimi
const R = 9; // köşe yarıçapı

/** tam sayı karması (belirlenimci) */
function kar(x: number, y: number, s = 0): number {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export class Arazi {
  readonly kap = new Container();
  private readonly parcalar: Sprite[] = [];
  private readonly kaynaklar: CanvasSource[] = [];

  constructor(private readonly w: World, cozunurluk: number) {
    const gen = w.gen * TILE, yuk = w.yuk * TILE;
    const kaya = (x: number, y: number) => x < 0 || y < 0 || x >= w.gen || y >= w.yuk || w.hucre(x, y) === Hucre.Kaya;
    const sivi = (x: number, y: number) => { const h = x < 0 || y < 0 || x >= w.gen || y >= w.yuk ? 0 : w.hucre(x, y); return h === Hucre.Lav || h === Hucre.Su || h === Hucre.Zehir; };
    // açık havaya uzaklık (hücre), en çok 6
    const uz = new Uint8Array(w.gen * w.yuk).fill(255);
    const kuyruk: number[] = [];
    for (let y = 0; y < w.yuk; y++) for (let x = 0; x < w.gen; x++) {
      if (!kaya(x, y)) continue;
      // derinlik kaynağı yalnız açık hava (sıvı da örtü sayılır: havuz altında açık sütun kalmaz)
      const acik = (a: number, b: number) => !kaya(a, b) && !sivi(a, b);
      if (acik(x - 1, y) || acik(x + 1, y) || acik(x, y - 1) || acik(x, y + 1)) { uz[y * w.gen + x] = 0; kuyruk.push(x, y); }
    }
    for (let i = 0; i < kuyruk.length; i += 2) {
      const x = kuyruk[i], y = kuyruk[i + 1], d = uz[y * w.gen + x];
      if (d >= 6) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w.gen || ny >= w.yuk || !kaya(nx, ny)) continue;
        const j = ny * w.gen + nx;
        if (uz[j] > d + 1) { uz[j] = d + 1; kuyruk.push(nx, ny); }
      }
    }

    for (let py = 0; py < yuk; py += PARCA) for (let px = 0; px < gen; px += PARCA) {
      const pw = Math.min(PARCA, gen - px), ph = Math.min(PARCA, yuk - py);
      const x0 = Math.floor(px / TILE) - 1, x1 = Math.ceil((px + pw) / TILE) + 1;
      const y0 = Math.floor(py / TILE) - 1, y1 = Math.ceil((py + ph) / TILE) + 1;
      let var_ = false;
      for (let y = Math.max(0, y0 + 1); y < Math.min(w.yuk, y1 - 1) && !var_; y++) for (let x = Math.max(0, x0 + 1); x < Math.min(w.gen, x1 - 1); x++) if (kaya(x, y)) { var_ = true; break; }
      if (!var_) continue;
      const tuval = document.createElement('canvas');
      tuval.width = Math.ceil(pw * cozunurluk); tuval.height = Math.ceil(ph * cozunurluk);
      const c = tuval.getContext('2d')!;
      c.setTransform(cozunurluk, 0, 0, cozunurluk, -px * cozunurluk, -py * cozunurluk);
      this.ciz(c, x0, y0, x1, y1, kaya, sivi, uz);
      const kaynak = new CanvasSource({ resource: tuval, resolution: cozunurluk, autoGenerateMipmaps: true, scaleMode: 'linear' });
      this.kaynaklar.push(kaynak);
      const s = new Sprite(new Texture({ source: kaynak }));
      s.position.set(px, py);
      this.kap.addChild(s); this.parcalar.push(s);
    }
  }

  private ciz(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, kaya: (x: number, y: number) => boolean, sivi: (x: number, y: number) => boolean, uz: Uint8Array): void {
    const T = TILE, w = this.w;
    // 1) kütlenin dış çizgisi: her hücre, yalnız dış (dışbükey) köşeleri yuvarlatılmış dikdörtgen; iç köşelere dolgu
    const yol = new Path2D();
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (!kaya(x, y)) continue;
      const u = kaya(x, y - 1), a = kaya(x, y + 1), l = kaya(x - 1, y), r = kaya(x + 1, y);
      const X = x * T, Y = y * T;
      const tl = !u && !l ? R : 0, tr = !u && !r ? R : 0, br = !a && !r ? R : 0, bl = !a && !l ? R : 0;
      yol.moveTo(X + tl, Y); yol.lineTo(X + T - tr, Y);
      if (tr) yol.arcTo(X + T, Y, X + T, Y + tr, tr);
      yol.lineTo(X + T, Y + T - br);
      if (br) yol.arcTo(X + T, Y + T, X + T - br, Y + T, br);
      yol.lineTo(X + bl, Y + T);
      if (bl) yol.arcTo(X, Y + T, X, Y + T - bl, bl);
      yol.lineTo(X, Y + tl);
      if (tl) yol.arcTo(X, Y, X + tl, Y, tl);
      yol.closePath();
    }
    // iç köşe dolguları: iki komşu kaya, çapraz boş → küçük içbükey kavis
    const ic = new Path2D();
    const r2 = R * 0.7;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (kaya(x, y)) continue;
      const X = x * T, Y = y * T;
      const kose = (cx: number, cy: number, sx: number, sy: number) => { ic.moveTo(cx, cy); ic.lineTo(cx + sx * r2, cy); ic.quadraticCurveTo(cx, cy, cx, cy + sy * r2); ic.closePath(); };
      if (kaya(x - 1, y) && kaya(x, y + 1)) kose(X, Y + T, 1, -1);
      if (kaya(x + 1, y) && kaya(x, y + 1)) kose(X + T, Y + T, -1, -1);
      if (kaya(x - 1, y) && kaya(x, y - 1)) kose(X, Y, 1, 1);
      if (kaya(x + 1, y) && kaya(x, y - 1)) kose(X + T, Y, -1, 1);
    }

    yol.addPath(ic);
    c.save();
    // dış gölge (kütleyi duvardan ayırır)
    c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 10; c.shadowOffsetY = 3;
    c.fillStyle = '#4a3428'; c.fill(yol);
    c.restore();

    c.save();
    c.clip(yol);
    const X0 = x0 * T, Y0 = y0 * T, X1 = x1 * T, Y1 = y1 * T;
    // 2) taş örgüsü: dünya koordinatında sürekli; her sıra 16 birim, taşlar 26–40 birim, sıralar kaydırmalı
    for (let sy = Math.floor(Y0 / 16); sy * 16 < Y1; sy++) {
      let x = Math.floor(X0 / 64) * 64 - 40 - kar(0, sy, 3) * 30;
      let k = 0;
      while (x < X1) {
        const bw = 26 + kar(k, sy, 1) * 14;
        const h = kar(k, sy, 2);
        const t = 0.82 + h * 0.3;
        const g = c.createLinearGradient(0, sy * 16, 0, sy * 16 + 16);
        g.addColorStop(0, `rgb(${(108 * t) | 0},${(80 * t) | 0},${(62 * t) | 0})`);
        g.addColorStop(1, `rgb(${(74 * t) | 0},${(53 * t) | 0},${(42 * t) | 0})`);
        c.fillStyle = g;
        c.beginPath(); c.roundRect(x + 0.6, sy * 16 + 0.6, bw - 1.2, 14.8, 2.5); c.fill();
        // kabartma: üst-sol ışık, alt-sağ gölge
        c.fillStyle = 'rgba(255,220,180,0.10)'; c.fillRect(x + 1.5, sy * 16 + 1.2, bw - 3, 1.2);
        c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(x + 1.5, sy * 16 + 13.6, bw - 3, 1.2);
        // doku lekeleri ve çatlak
        for (let i = 0; i < 3; i++) { c.fillStyle = kar(k, sy, 10 + i) < 0.5 ? 'rgba(255,230,200,0.07)' : 'rgba(0,0,0,0.14)'; c.fillRect(x + 2 + kar(k, sy, 20 + i) * (bw - 5), sy * 16 + 2 + kar(k, sy, 30 + i) * 11, 1.4, 1.4); }
        if (h < 0.12) { c.strokeStyle = 'rgba(20,10,6,0.5)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x + bw * 0.3, sy * 16 + 2); c.lineTo(x + bw * 0.45, sy * 16 + 8); c.lineTo(x + bw * 0.38, sy * 16 + 14); c.stroke(); }
        if (h > 0.93) { c.strokeStyle = 'rgba(255,120,40,0.4)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x + 2, sy * 16 + 9); c.quadraticCurveTo(x + bw / 2, sy * 16 + 5, x + bw - 2, sy * 16 + 10); c.stroke(); }
        x += bw; k++;
      }
    }
    // 3) derinlik: açık havadan uzaklaştıkça koyulaşır (üst üste binen yumuşak lekeler → kesintisiz)
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (x < 0 || y < 0 || x >= w.gen || y >= w.yuk) continue;
      const d = uz[y * w.gen + x];
      if (d === 255 || d === 0) continue;
      const a = Math.min(0.62, d * 0.13);
      const cx = x * T + 16, cy = y * T + 16;
      const g = c.createRadialGradient(cx, cy, 2, cx, cy, 30);
      g.addColorStop(0, `rgba(12,6,4,${a})`); g.addColorStop(1, 'rgba(12,6,4,0)');
      c.fillStyle = g; c.fillRect(cx - 30, cy - 30, 60, 60);
    }
    // 4) kenarlar: üst yüzeyde toprak ve ışık bandı, altta koyu kenar, yanlarda yumuşak gölge
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (!kaya(x, y)) continue;
      const X = x * T, Y = y * T;
      if (!kaya(x, y - 1) && !sivi(x, y - 1)) {
        const g = c.createLinearGradient(0, Y, 0, Y + 12);
        g.addColorStop(0, 'rgba(196,140,90,0.95)'); g.addColorStop(0.3, 'rgba(120,84,58,0.55)'); g.addColorStop(1, 'rgba(90,62,44,0)');
        c.fillStyle = g; c.fillRect(X - 1, Y, T + 2, 12);
        c.fillStyle = 'rgba(255,216,165,0.85)'; c.fillRect(X - 1, Y, T + 2, 1.3);
        for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(255,200,150,0.22)'; c.beginPath(); c.arc(X + kar(x, y, 40 + i) * T, Y + 2.5 + kar(x, y, 50 + i) * 3, 0.7 + kar(x, y, 60 + i), 0, 7); c.fill(); }
      }
      if (!kaya(x, y + 1)) { const g = c.createLinearGradient(0, Y + T - 10, 0, Y + T); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)'); c.fillStyle = g; c.fillRect(X - 1, Y + T - 10, T + 2, 10); }
      if (!kaya(x - 1, y)) { const g = c.createLinearGradient(X, 0, X + 7, 0); g.addColorStop(0, 'rgba(190,135,95,0.35)'); g.addColorStop(1, 'rgba(190,135,95,0)'); c.fillStyle = g; c.fillRect(X, Y - 1, 7, T + 2); }
      if (!kaya(x + 1, y)) { const g = c.createLinearGradient(X + T - 7, 0, X + T, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.4)'); c.fillStyle = g; c.fillRect(X + T - 7, Y - 1, 7, T + 2); }
      // sıvıya değen taş: temas noktasından yayılan yumuşak ıslaklık / kızgınlık (dikdörtgen leke bırakmaz)
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0]]) {
        if (!sivi(x + dx, y + dy)) continue;
        const lav = w.hucre(x + dx, y + dy) === Hucre.Lav;
        const cx = X + 16 + dx * 16, cy = Y + 16 + dy * 16;
        const g = c.createRadialGradient(cx, cy, 1, cx, cy, 26);
        g.addColorStop(0, lav ? 'rgba(255,110,40,0.28)' : 'rgba(120,200,255,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(cx - 26, cy - 26, 52, 52);
      }
    }
    c.restore();
  }

  guncelle(kam: Camera): void {
    for (let i = 0; i < this.parcalar.length; i++) {
      const s = this.parcalar[i];
      s.visible = kam.gorunur(s.x - 16, s.y - 16, PARCA + 32, PARCA + 32);
    }
  }

  yokEt(): void {
    this.kap.destroy({ children: true });
    for (const k of this.kaynaklar) k.destroy();
  }
}
