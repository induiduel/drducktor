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
import { tuvalBirak } from './TextureBaker';

const PARCA = 512; // dünya birimi
const R = 9; // köşe yarıçapı

/** tam sayı karması (belirlenimci) */
/** tema paleti: taş üst/alt rengi, harç, yüzey bandı, kenar ışığı ve tema ayrıntısı */
interface Palet { ust: [number, number, number]; alt: [number, number, number]; harc: string; bant: [number, number, number]; isik: string; ayrinti: 'yosun' | 'oyma' | 'catlak' | 'sarkit' | 'kristal' }
const PALET: Record<string, Palet> = {
  orman: { ust: [104, 86, 64], alt: [70, 56, 42], harc: '#3c2e22', bant: [118, 150, 70], isik: 'rgba(220,255,170,0.85)', ayrinti: 'yosun' },
  tapinak: { ust: [150, 124, 84], alt: [108, 86, 58], harc: '#4e3e28', bant: [214, 178, 118], isik: 'rgba(255,236,190,0.9)', ayrinti: 'oyma' },
  kuru: { ust: [140, 82, 56], alt: [96, 54, 38], harc: '#45261a', bant: [214, 150, 96], isik: 'rgba(255,214,160,0.85)', ayrinti: 'catlak' },
  magara: { ust: [86, 92, 108], alt: [56, 60, 74], harc: '#2a2c36', bant: [140, 150, 170], isik: 'rgba(210,225,255,0.8)', ayrinti: 'sarkit' },
  karanlik: { ust: [74, 62, 92], alt: [46, 38, 60], harc: '#221a2e', bant: [120, 100, 150], isik: 'rgba(200,170,255,0.75)', ayrinti: 'kristal' },
};
const rgba = (c: [number, number, number], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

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
    const kaya = (x: number, y: number) => x < 0 || y < 0 || x >= w.gen || y >= w.yuk || (w.hucre(x, y) === Hucre.Kaya && !w.dis(x, y));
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
    c.shadowColor = 'rgba(0,0,0,0.4)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
    const P = PALET[w.tanim?.tema ?? 'magara'] ?? PALET.magara;
    c.fillStyle = P.harc; c.fill(yol);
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
        g.addColorStop(0, `rgb(${(P.ust[0] * t) | 0},${(P.ust[1] * t) | 0},${(P.ust[2] * t) | 0})`);
        g.addColorStop(1, `rgb(${(P.alt[0] * t) | 0},${(P.alt[1] * t) | 0},${(P.alt[2] * t) | 0})`);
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
        g.addColorStop(0, rgba(P.bant, 0.95)); g.addColorStop(0.3, rgba(P.bant, 0.45)); g.addColorStop(1, rgba(P.bant, 0));
        c.fillStyle = g; c.fillRect(X - 1, Y, T + 2, 12);
        c.fillStyle = P.isik; c.fillRect(X - 1, Y, T + 2, 1.3);
        this.ustAyrinti(c, P, x, y, X, Y);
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
    // kütlenin dışına taşan ayrıntılar (kırpma dışında): mağara sarkıtları, karanlık kristalleri
    if (P.ayrinti === 'sarkit' || P.ayrinti === 'kristal') for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (!kaya(x, y)) continue;
      const X = x * T, Y = y * T;
      if (P.ayrinti === 'sarkit' && !kaya(x, y + 1) && !sivi(x, y + 1) && y + 1 < w.yuk && kar(x, y, 70) < 0.45) this.sarkit(c, x, y, X, Y);
      if (P.ayrinti === 'kristal' && !kaya(x, y - 1) && !sivi(x, y - 1) && y > 0 && kar(x, y, 150) < 0.22) {
        const px = X + 6 + kar(x, y, 151) * 20;
        c.fillStyle = 'rgba(170,130,255,0.75)'; c.beginPath(); c.moveTo(px - 2.5, Y + 1); c.lineTo(px, Y - 7); c.lineTo(px + 2.5, Y + 1); c.fill();
        c.fillStyle = 'rgba(235,220,255,0.7)'; c.fillRect(px - 0.5, Y - 5, 1, 4);
      }
    }
  }

  /** üst yüzeyin tema ayrıntısı: yosun sarkıntısı, oyma şerit, kuru çatlak ya da kristal; hücre başına karma ile */
  private ustAyrinti(c: CanvasRenderingContext2D, P: Palet, x: number, y: number, X: number, Y: number): void {
    const T = TILE;
    if (P.ayrinti === 'yosun') {
      for (let i = 0; i < 5; i++) {
        const px = X + kar(x, y, 80 + i) * T, uz = 2 + kar(x, y, 90 + i) * 6;
        c.fillStyle = kar(x, y, 100 + i) < 0.5 ? 'rgba(96,140,52,0.9)' : 'rgba(130,170,70,0.85)';
        c.beginPath(); c.ellipse(px, Y + 1.5, 3 + kar(x, y, 110 + i) * 3, uz * 0.5 + 1, 0, 0, Math.PI); c.fill();
      }
    } else if (P.ayrinti === 'oyma') {
      c.fillStyle = 'rgba(70,50,28,0.35)'; c.fillRect(X - 1, Y + 6, T + 2, 1);
      c.fillStyle = 'rgba(255,230,180,0.18)'; c.fillRect(X - 1, Y + 7, T + 2, 1);
      if ((x & 1) === 0) { c.fillStyle = 'rgba(70,50,28,0.3)'; c.beginPath(); c.arc(X + 16, Y + 6.5, 1.6, 0, 7); c.fill(); }
    } else if (P.ayrinti === 'catlak') {
      if (kar(x, y, 120) < 0.5) {
        c.strokeStyle = 'rgba(50,24,14,0.45)'; c.lineWidth = 0.8; c.beginPath();
        const a = X + 4 + kar(x, y, 121) * 22; c.moveTo(a, Y + 1); c.lineTo(a + 3, Y + 5); c.lineTo(a + 1, Y + 9); c.moveTo(a + 3, Y + 5); c.lineTo(a + 7, Y + 7); c.stroke();
      }
      for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(240,190,130,0.35)'; c.fillRect(X + kar(x, y, 130 + i) * T, Y + 1 + kar(x, y, 140 + i) * 4, 1, 1); }
    } else {
      // mağara ve karanlık: ince parıltı benekleri
      for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(200,215,240,0.25)'; c.beginPath(); c.arc(X + kar(x, y, 160 + i) * T, Y + 3 + kar(x, y, 170 + i) * 4, 1 + kar(x, y, 180 + i), 0, 7); c.fill(); }
    }
  }

  /** mağara tavanından sarkan küçük sarkıt (kütleye kaynaşık, kesintisiz) */
  private sarkit(c: CanvasRenderingContext2D, x: number, y: number, X: number, Y: number): void {
    const px = X + 6 + kar(x, y, 71) * 20, uz = 6 + kar(x, y, 72) * 9, en = 3 + kar(x, y, 73) * 3;
    const g = c.createLinearGradient(0, Y + TILE, 0, Y + TILE + uz);
    g.addColorStop(0, 'rgb(60,64,78)'); g.addColorStop(1, 'rgba(120,130,150,0.9)');
    c.fillStyle = g; c.beginPath(); c.moveTo(px - en, Y + TILE - 1); c.quadraticCurveTo(px - en * 0.3, Y + TILE + uz * 0.6, px, Y + TILE + uz); c.quadraticCurveTo(px + en * 0.3, Y + TILE + uz * 0.6, px + en, Y + TILE - 1); c.fill();
  }

  guncelle(kam: Camera): void {
    for (let i = 0; i < this.parcalar.length; i++) {
      const s = this.parcalar[i];
      s.visible = kam.gorunur(s.x - 16, s.y - 16, PARCA + 32, PARCA + 32);
    }
  }

  yokEt(): void {
    this.kap.destroy({ children: true });
    for (const k of this.kaynaklar) tuvalBirak(k);
  }
}
