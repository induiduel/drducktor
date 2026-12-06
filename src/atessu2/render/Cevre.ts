/**
 * Çevre: oyuna derinlik ve çeşitlilik katan katmanlar.
 *  - arka (ekran uzayı): gökyüzü, güneş/ay parıltısı, 3 paralaks silüet katmanı (dağ/ağaç/harabe ya da sarkıt/dikit)
 *  - dunyaArka (dünya): kayaların arkasında büyük gövdeler, kemerler, asma perdeleri, ışık hüzmeleri ('add')
 *  - dunyaOn (dünya): zemin üstü bitki örtüsü ve tavandan sarkan süsler (rüzgârda sallanır, ışıyanlar nabız atar)
 *  - on (ekran uzayı): ön plan silüetleri (paralaks > 1), iki sis bandı, ortam parçacıkları (sabit havuz)
 * Bütün dokular cevreDokulariEkle'de Canvas2D ile pişirilir; guncelle bellek ayırmaz.
 */
import { Container, Sprite, Texture, TilingSprite } from 'pixi.js';
import type { Camera } from './Camera';
import type { TextureBaker } from './TextureBaker';

export type Tema = 'orman' | 'magara' | 'kuru' | 'tapinak' | 'karanlik';
export interface CevreBilgi {
  tema: Tema;
  /** hücre sayısı */ gen: number; yuk: number;
  /** hücre (x,y) katı kaya mı (sınır dışı = true) */ kati: (x: number, y: number) => boolean;
  /** hücre (x,y) süs koymaya uygun boş hücre mi (elmas/kapı/düzenek yok) */ bos: (x: number, y: number) => boolean;
}
export const CEVRE_TILE = 32;
const T = CEVRE_TILE;

type Rng = () => number;
function tohum(n: number): Rng {
  let s = n >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const TAU = Math.PI * 2;

// ───────────────────────────── palet ─────────────────────────────
interface Palet {
  dis: boolean; // açık hava mı (değilse mağara benzeri)
  gok: [string, string, string];
  kat: [string, string, string];
  pus: string; // 'r,g,b' ufuk pusu
  isik: string; // 'r,g,b' hüzme
  sis: string; // 'r,g,b'
  vurgu: string; vurgu2: string;
  bitki: [string, string, string]; // koyu, orta, açık
  on: string; // ön plan silüet
  yaprak: number[];
  yildiz: boolean;
}
const PALET: Record<Tema, Palet> = {
  orman: {
    dis: true, gok: ['#0d2630', '#3f6c52', '#f2c272'], kat: ['#3c6a50', '#234a33', '#13301f'],
    pus: '245,205,130', isik: '255,232,165', sis: '205,235,195', vurgu: '#ff6a8a', vurgu2: '#ffd34a',
    bitki: ['#1f4a22', '#4f9a34', '#a8e060'], on: '#07130b', yaprak: [0x8cc43a, 0xd8a030, 0x6fb040, 0xe07a30], yildiz: false,
  },
  kuru: {
    dis: true, gok: ['#180e26', '#5a2a3c', '#ea7e3a'], kat: ['#6a3a32', '#45251f', '#261411'],
    pus: '240,130,70', isik: '255,175,105', sis: '235,170,130', vurgu: '#d84a30', vurgu2: '#ecdcc0',
    bitki: ['#4a2a14', '#9a6a30', '#d8b060'], on: '#110706', yaprak: [0xa06030, 0xc88a40, 0x7a4420], yildiz: true,
  },
  magara: {
    dis: false, gok: ['#04070b', '#0d1820', '#17303a'], kat: ['#22363e', '#16242c', '#0b1519'],
    pus: '80,180,210', isik: '120,220,255', sis: '120,185,205', vurgu: '#4ae0ff', vurgu2: '#7dffb0',
    bitki: ['#12382c', '#2f7a5a', '#6ad8a0'], on: '#04080a', yaprak: [0x9fdfff], yildiz: false,
  },
  tapinak: {
    dis: true, gok: ['#1c0e08', '#6e3c1c', '#f4b452'], kat: ['#7a5636', '#523822', '#2e1e12'],
    pus: '255,195,115', isik: '255,214,135', sis: '245,205,155', vurgu: '#c4302a', vurgu2: '#ffd34a',
    bitki: ['#24461e', '#5a8a30', '#b0d860'], on: '#130a04', yaprak: [0xffd890], yildiz: false,
  },
  karanlik: {
    dis: false, gok: ['#030207', '#0d0717', '#1e1034'], kat: ['#271a40', '#180f2a', '#0b0715'],
    pus: '150,85,225', isik: '200,140,255', sis: '125,95,175', vurgu: '#c07cff', vurgu2: '#4ae0d0',
    bitki: ['#1a1030', '#4a2a7a', '#a070e0'], on: '#040208', yaprak: [0xc07cff, 0x4ae0d0], yildiz: true,
  },
};

const KW = 512; // paralaks doku genişliği
const KH_DIS = 240, KH_IC = 480;
const ORAN = [0.12, 0.3, 0.55];
const TABAN = [0.36, 0.48, 0.6]; // açık havada katmanın ekran yüksekliğine göre üst kenarı

// ───────────────────────────── çizim yardımcıları ─────────────────────────────
type C = CanvasRenderingContext2D;
/** periyodik çizim: x, x-w, x+w (döşenebilir doku) */
function sar(w: number, x: number, f: (x: number) => void): void { f(x); f(x - w); f(x + w); }

function sirt(c: C, w: number, h: number, taban: number, genlik: number, r: Rng, renk: string, sivri = false): void {
  const a: number[] = [], f: number[] = [];
  for (let k = 0; k < 5; k++) { a.push(genlik * (0.6 / (k + 1)) * (0.5 + r())); f.push(r() * TAU); }
  c.fillStyle = renk; c.beginPath(); c.moveTo(0, h);
  for (let x = 0; x <= w; x += 4) {
    let y = taban;
    for (let k = 0; k < 5; k++) {
      const s = Math.sin((x / w) * TAU * (k + 1) * (sivri ? 2 : 1) + f[k]);
      y -= a[k] * (sivri ? 1 - Math.abs(s) * 2 + 1 : s);
    }
    c.lineTo(x, y);
  }
  c.lineTo(w, h); c.closePath(); c.fill();
}

function yuvarlakAgac(c: C, x: number, y: number, boy: number, r: Rng, renk: string): void {
  c.fillStyle = renk;
  c.fillRect(x - boy * 0.04, y - boy * 0.55, boy * 0.08, boy * 0.55);
  for (let i = 0; i < 7; i++) {
    c.beginPath();
    c.arc(x + (r() - 0.5) * boy * 0.4, y - boy * (0.62 + r() * 0.3), boy * (0.14 + r() * 0.12), 0, TAU); c.fill();
  }
}
function camAgac(c: C, x: number, y: number, boy: number, renk: string): void {
  c.fillStyle = renk;
  c.fillRect(x - boy * 0.03, y - boy * 0.2, boy * 0.06, boy * 0.2);
  for (let i = 0; i < 4; i++) {
    const yt = y - boy * (0.15 + i * 0.2), g = boy * (0.3 - i * 0.06);
    c.beginPath(); c.moveTo(x - g, yt); c.lineTo(x, yt - boy * 0.34); c.lineTo(x + g, yt); c.closePath(); c.fill();
  }
}
function dal(c: C, x: number, y: number, aci: number, uz: number, kal: number, d: number, r: Rng): void {
  const x2 = x + Math.cos(aci) * uz, y2 = y + Math.sin(aci) * uz;
  c.lineWidth = kal; c.beginPath(); c.moveTo(x, y);
  c.quadraticCurveTo((x + x2) / 2 + (r() - 0.5) * uz * 0.3, (y + y2) / 2, x2, y2); c.stroke();
  if (d <= 0) return;
  const n = 2 + (r() < 0.4 ? 1 : 0);
  for (let i = 0; i < n; i++) dal(c, x2, y2, aci + (r() - 0.5) * 1.3, uz * (0.6 + r() * 0.2), kal * 0.65, d - 1, r);
}
function ciplakAgac(c: C, x: number, y: number, boy: number, r: Rng, renk: string): void {
  c.strokeStyle = renk; c.lineCap = 'round';
  dal(c, x, y, -Math.PI / 2 + (r() - 0.5) * 0.2, boy * 0.38, boy * 0.07, 4, r);
}
function sutun(c: C, x: number, y: number, boy: number, gen: number, r: Rng, renk: string, kirik: boolean): void {
  c.fillStyle = renk;
  const ust = y - boy;
  c.fillRect(x - gen / 2, ust + gen * 0.3, gen, boy - gen * 0.3);
  c.fillRect(x - gen * 0.7, y - gen * 0.25, gen * 1.4, gen * 0.25);
  if (kirik) {
    c.beginPath(); c.moveTo(x - gen / 2, ust + gen * 0.3);
    for (let i = 0; i <= 4; i++) c.lineTo(x - gen / 2 + (gen * i) / 4, ust + gen * 0.3 - r() * gen * 0.6);
    c.lineTo(x + gen / 2, ust + gen * 0.3); c.fill();
  } else c.fillRect(x - gen * 0.7, ust, gen * 1.4, gen * 0.3);
}
function sarkitSil(c: C, x: number, y: number, gen: number, boy: number, renk: string, asagi: boolean): void {
  c.fillStyle = renk; c.beginPath();
  const yon = asagi ? 1 : -1;
  c.moveTo(x - gen / 2, y);
  c.quadraticCurveTo(x - gen * 0.15, y + yon * boy * 0.6, x, y + yon * boy);
  c.quadraticCurveTo(x + gen * 0.15, y + yon * boy * 0.6, x + gen / 2, y);
  c.closePath(); c.fill();
}
/** silüetin üstüne atmosfer: üst kenar pusla aydınlanır, alt koyulaşır */
function pusla(c: C, w: number, h: number, ust: number, pus: string, guc: number): void {
  c.save(); c.globalCompositeOperation = 'source-atop';
  const g = c.createLinearGradient(0, ust, 0, h);
  g.addColorStop(0, `rgba(${pus},${guc})`); g.addColorStop(0.45, `rgba(${pus},${guc * 0.25})`); g.addColorStop(1, 'rgba(0,0,0,0.25)');
  c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore();
}
function parilti(c: C, x: number, y: number, rad: number, rgb: string, a: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill();
}
function hex2rgb(h: string): string {
  const n = parseInt(h.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

// ───────────────────────────── arka plan katmanları ─────────────────────────────
function gokCiz(P: Palet, tema: Tema): (c: C, w: number, h: number) => void {
  return (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, P.gok[0]); g.addColorStop(0.55, P.gok[1]); g.addColorStop(1, P.gok[2]);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (P.yildiz) {
      const r = tohum(tema.length * 97 + 5);
      for (let i = 0; i < 40; i++) {
        c.fillStyle = `rgba(255,240,220,${0.25 + r() * 0.6})`;
        c.fillRect(r() * w, r() * h * 0.5, 0.6 + r() * 0.6, 0.4 + r() * 0.4);
      }
    }
  };
}
function gunesCiz(P: Palet, tema: Tema): (c: C, w: number, h: number) => void {
  return (c, w, h) => {
    const x = w / 2, y = h / 2;
    parilti(c, x, y, w / 2, P.isik, P.dis ? 0.55 : 0.22);
    if (tema === 'kuru' || tema === 'karanlik') {
      // ay
      const g = c.createRadialGradient(x - 6, y - 6, 2, x, y, 22);
      g.addColorStop(0, tema === 'kuru' ? '#fff2d8' : '#efe0ff'); g.addColorStop(1, tema === 'kuru' ? '#e8a070' : '#9a70d0');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, 22, 0, TAU); c.fill();
      c.fillStyle = 'rgba(120,60,40,0.18)';
      c.beginPath(); c.arc(x + 6, y - 4, 5, 0, TAU); c.fill(); c.beginPath(); c.arc(x - 7, y + 7, 3.5, 0, TAU); c.fill();
    } else if (P.dis) {
      parilti(c, x, y, 34, '255,250,225', 0.95);
    }
  };
}
function katCiz(P: Palet, tema: Tema, i: number): (c: C, w: number, h: number) => void {
  return (c, w, h) => {
    const r = tohum(1000 + i * 131 + tema.length * 17);
    const renk = P.kat[i];
    if (P.dis) {
      if (i === 0) {
        sirt(c, w, h, h * 0.55, h * 0.28, r, renk, tema !== 'orman');
        if (tema === 'tapinak') { // uzakta basamaklı tapınak
          sar(w, w * 0.3, (x) => { c.fillStyle = renk; for (let k = 0; k < 5; k++) c.fillRect(x - 60 + k * 11, h * 0.5 - k * 18 - 14, 120 - k * 22, 20); });
        }
        if (tema === 'kuru') sar(w, w * 0.7, (x) => { c.fillStyle = renk; c.fillRect(x - 50, h * 0.3, 100, h); });
      } else {
        sirt(c, w, h, h * (i === 1 ? 0.75 : 0.85), h * 0.06, r, renk);
        const n = i === 1 ? 14 : 7;
        for (let k = 0; k < n; k++) {
          const x0 = ((k + r() * 0.7) * w) / n, boy = (i === 1 ? 70 : 130) * (0.7 + r() * 0.5), y0 = h * (i === 1 ? 0.78 : 0.9);
          sar(w, x0, (x) => {
            if (tema === 'orman') { if (r() < 0.45) camAgac(c, x, y0, boy * 1.1, renk); else yuvarlakAgac(c, x, y0, boy, r, renk); }
            else if (tema === 'kuru') { if (r() < 0.7) ciplakAgac(c, x, y0, boy, r, renk); else { c.fillStyle = renk; c.beginPath(); c.ellipse(x, y0, boy * 0.3, boy * 0.15, 0, 0, TAU); c.fill(); } }
            else { if (r() < 0.6) sutun(c, x, y0, boy * 0.8, boy * 0.12, r, renk, r() < 0.6); else yuvarlakAgac(c, x, y0, boy, r, renk); }
          });
        }
        if (tema === 'tapinak' && i === 2) sar(w, w * 0.55, (x) => { // kemer
          c.fillStyle = renk; c.fillRect(x - 50, h * 0.9 - 110, 18, 110); c.fillRect(x + 32, h * 0.9 - 110, 18, 110);
          c.beginPath(); c.arc(x, h * 0.9 - 110, 50, Math.PI, 0); c.arc(x, h * 0.9 - 110, 32, 0, Math.PI, true); c.fill();
        });
        c.fillStyle = renk; c.fillRect(0, h * 0.9, w, h);
      }
      pusla(c, w, h, h * (0.2 + i * 0.25), P.pus, 0.55 - i * 0.18);
    } else {
      const seyrek = tema === 'karanlik' ? 0.65 : 1;
      const n = Math.round((10 + i * 4) * seyrek);
      for (let k = 0; k < n; k++) {
        const x0 = ((k + r()) * w) / n, g = (18 + i * 14) * (0.6 + r() * 0.8), b = (60 + i * 50) * (0.5 + r() * 0.8);
        sar(w, x0, (x) => sarkitSil(c, x, -2, g, b, renk, true));
        const x1 = ((k + r()) * w) / n, g2 = (20 + i * 16) * (0.6 + r() * 0.8), b2 = (50 + i * 40) * (0.5 + r() * 0.8);
        sar(w, x1, (x) => sarkitSil(c, x, h + 2, g2, b2, renk, false));
      }
      c.fillStyle = renk; c.fillRect(0, 0, w, 6 + i * 4); c.fillRect(0, h - 6 - i * 4, w, 6 + i * 4);
      if (i === 2) sar(w, w * (0.2 + r() * 0.5), (x) => { c.fillStyle = renk; c.beginPath(); c.moveTo(x - 30, 0); c.quadraticCurveTo(x - 8, h / 2, x - 34, h); c.lineTo(x + 34, h); c.quadraticCurveTo(x + 8, h / 2, x + 30, 0); c.fill(); });
      pusla(c, w, h, 0, P.pus, 0.18 - i * 0.04);
      if (i === 1) { // uzak kristal pırıltıları
        const rgb = hex2rgb(P.vurgu);
        for (let k = 0; k < 10; k++) { const x0 = r() * w, y0 = r() < 0.5 ? r() * 70 : h - r() * 70; sar(w, x0, (x) => parilti(c, x, y0, 8 + r() * 8, rgb, 0.5)); }
      }
    }
  };
}
function sisCiz(P: Palet): (c: C, w: number, h: number) => void {
  return (c, w, h) => {
    const r = tohum(77);
    for (let k = 0; k < 26; k++) {
      const x0 = r() * w, y = h * (0.35 + r() * 0.3), rx = 40 + r() * 90, ry = 14 + r() * 22;
      sar(w, x0, (x) => {
        const g = c.createRadialGradient(x, y, 0, x, y, rx);
        g.addColorStop(0, `rgba(${P.sis},0.5)`); g.addColorStop(1, `rgba(${P.sis},0)`);
        c.save(); c.translate(x, y); c.scale(1, ry / rx); c.translate(-x, -y);
        c.fillStyle = g; c.beginPath(); c.arc(x, y, rx, 0, TAU); c.fill(); c.restore();
      });
    }
  };
}
function huzmeCiz(P: Palet): (c: C, w: number, h: number) => void {
  return (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, `rgba(${P.isik},0)`); g.addColorStop(0.5, `rgba(${P.isik},0.55)`); g.addColorStop(1, `rgba(${P.isik},0)`);
    c.fillStyle = g; c.beginPath(); c.moveTo(w * 0.35, 0); c.lineTo(w * 0.65, 0); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fill();
    c.save(); c.globalCompositeOperation = 'destination-in';
    const v = c.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, 'rgba(0,0,0,0.2)'); v.addColorStop(0.15, 'rgba(0,0,0,1)'); v.addColorStop(0.6, 'rgba(0,0,0,0.6)'); v.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = v; c.fillRect(0, 0, w, h); c.restore();
  };
}
/** ön plan silüeti (160×190): ekranın alt/üst kenarında büyük, koyu */
function onCiz(P: Palet, tema: Tema, v: number): (c: C, w: number, h: number) => void {
  return (c, w, h) => {
    const r = tohum(500 + v * 41);
    const renk = P.on, x = w / 2;
    c.fillStyle = renk; c.strokeStyle = renk; c.lineCap = 'round';
    if (tema === 'orman') {
      if (v === 0) { c.fillRect(x - 18, 0, 36, h); for (let k = 0; k < 4; k++) { c.lineWidth = 7 - k; dal(c, x, h - 4, Math.PI + 0.3 + k * 0.7, 40, 8, 0, r); } }
      for (let k = 0; k < 9; k++) { // eğrelti yaprakları
        const a = -Math.PI / 2 + (k - 4) * 0.28, uz = 80 + r() * 70;
        c.lineWidth = 3; c.beginPath(); c.moveTo(x, h); const ux = x + Math.cos(a) * uz, uy = h + Math.sin(a) * uz;
        c.quadraticCurveTo(x + Math.cos(a) * uz * 0.5, h + Math.sin(a) * uz * 0.7, ux, uy); c.stroke();
        for (let j = 1; j < 9; j++) { const t = j / 9, px = x + (ux - x) * t, py = h + (uy - h) * t; c.beginPath(); c.ellipse(px, py, 10 * (1 - t) + 3, 3, a + 1.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(px, py, 10 * (1 - t) + 3, 3, a - 1.2, 0, TAU); c.fill(); }
      }
    } else if (tema === 'kuru') {
      c.lineWidth = 6; for (let k = 0; k < 3; k++) dal(c, x + (k - 1) * 30, h, -Math.PI / 2 + (k - 1) * 0.4, 60 + r() * 30, 7, 3, r);
      c.beginPath(); c.ellipse(x, h, 70, 26, 0, 0, TAU); c.fill();
    } else if (tema === 'tapinak') {
      if (v === 1) sutun(c, x, h, 170, 40, r, renk, true);
      else { c.beginPath(); c.moveTo(10, h); c.lineTo(30, h - 60); c.lineTo(90, h - 75); c.lineTo(150, h - 40); c.lineTo(155, h); c.fill(); }
      c.lineWidth = 3; for (let k = 0; k < 6; k++) { c.beginPath(); const sx = 20 + r() * 120; c.moveTo(sx, h); c.bezierCurveTo(sx - 20, h - 50, sx + 20, h - 80, sx + (r() - 0.5) * 40, h - 110 - r() * 50); c.stroke(); }
    } else {
      const n = 3 + v;
      for (let k = 0; k < n; k++) sarkitSil(c, 20 + r() * 120, h + 2, 26 + r() * 30, 70 + r() * 110, renk, false);
      const rgb = hex2rgb(P.vurgu);
      if (v !== 0) for (let k = 0; k < 3; k++) parilti(c, 30 + r() * 100, h - 20 - r() * 60, 6 + r() * 5, rgb, 0.35);
    }
    // ince kenar ışığı
    c.save(); c.globalCompositeOperation = 'source-atop';
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, `rgba(${P.pus},0.14)`); g.addColorStop(0.3, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore();
  };
}

// ───────────────────────────── süsler ─────────────────────────────
type SusCiz = (c: C, w: number, h: number, r: Rng, P: Palet, v: number) => void;
interface Sus { ad: string; w: number; h: number; yer: 'zemin' | 'tavan'; kat: 'on' | 'arka'; agirlik: number; salla: number; isik: boolean; ciz: SusCiz }

function otlar(c: C, w: number, h: number, r: Rng, n: number, renkler: string[], kalin: number): void {
  for (let i = 0; i < n; i++) {
    const x = 2 + r() * (w - 4), boy = h * (0.45 + r() * 0.55), egim = (r() - 0.5) * w * 0.4;
    const g = c.createLinearGradient(0, h, 0, h - boy);
    g.addColorStop(0, renkler[0]); g.addColorStop(1, renkler[1 + (i % (renkler.length - 1))]);
    c.fillStyle = g; c.beginPath(); c.moveTo(x - kalin, h);
    c.quadraticCurveTo(x + egim * 0.3, h - boy * 0.6, x + egim, h - boy);
    c.quadraticCurveTo(x + egim * 0.3 + kalin * 0.4, h - boy * 0.55, x + kalin, h); c.fill();
  }
}
const cimen: SusCiz = (c, w, h, r, P, v) => otlar(c, w, h, r, 10 + v * 3, [P.bitki[0], P.bitki[1], P.bitki[2]], 1.3);
const kuruOt: SusCiz = (c, w, h, r, _P, v) => otlar(c, w, h, r, 8 + v * 3, ['#5a3a1a', '#c89a50', '#e8c878', '#a07030'], 0.8);
const egrelti: SusCiz = (c, w, h, r, P) => {
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k - 2) * 0.45 + (r() - 0.5) * 0.2, uz = h * (0.7 + r() * 0.3);
    const ux = w / 2 + Math.cos(a) * uz * 0.9, uy = h + Math.sin(a) * uz;
    c.strokeStyle = P.bitki[0]; c.lineWidth = 1; c.beginPath(); c.moveTo(w / 2, h); c.quadraticCurveTo(w / 2 + Math.cos(a) * uz * 0.3, h - uz * 0.8, ux, uy); c.stroke();
    for (let j = 1; j < 8; j++) {
      const t = j / 8, px = w / 2 + (ux - w / 2) * t, py = h + (uy - h) * t * (2 - t) * 0.9 + (uy - h) * 0.1 * t, l = 5 * (1 - t) + 1.5;
      c.fillStyle = j % 2 ? P.bitki[1] : P.bitki[2];
      c.beginPath(); c.ellipse(px, py, l, 1.4, a + 1.1, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(px, py, l, 1.4, a - 1.1, 0, TAU); c.fill();
    }
  }
};
const cicek: SusCiz = (c, w, h, r, P, v) => {
  const renkler = ['#ff6a8a', '#ffd34a', '#8ad0ff', '#ff9a4a', '#d890ff'];
  otlar(c, w, h * 0.6, r, 5, [P.bitki[0], P.bitki[1]], 0.8);
  const n = 3 + v;
  for (let i = 0; i < n; i++) {
    const x = 3 + r() * (w - 6), y = 3 + r() * h * 0.45;
    c.strokeStyle = P.bitki[0]; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x + (r() - 0.5) * 3, h); c.lineTo(x, y); c.stroke();
    const rk = renkler[(v + i) % renkler.length];
    c.save(); c.shadowColor = rk; c.shadowBlur = 4; c.fillStyle = rk;
    for (let p = 0; p < 5; p++) { const a = (p / 5) * TAU; c.beginPath(); c.ellipse(x + Math.cos(a) * 2, y + Math.sin(a) * 2, 1.8, 1.1, a, 0, TAU); c.fill(); }
    c.restore(); c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(x, y, 1, 0, TAU); c.fill();
  }
};
const cali: SusCiz = (c, w, h, r, P, v) => {
  // zemine oturan yarım kubbe: önce dallar, sonra arkadan öne yaprak katmanları (arkadakiler koyu), altta temas gölgesi
  const cx = w / 2, rx = w * 0.46, ry = h * 0.82;
  const gol = c.createRadialGradient(cx, h, 1, cx, h, rx);
  gol.addColorStop(0, 'rgba(0,0,0,0.45)'); gol.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = gol; c.beginPath(); c.ellipse(cx, h - 1, rx, 3, 0, 0, TAU); c.fill();
  c.strokeStyle = '#4a3020'; c.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.38; c.beginPath(); c.moveTo(cx + (i - 2) * 2, h); c.quadraticCurveTo(cx + Math.cos(a) * rx * 0.3, h - ry * 0.4, cx + Math.cos(a) * rx * 0.6, h + Math.sin(a) * ry * 0.65); c.stroke(); }
  const katlar = [P.bitki[0], P.bitki[1], P.bitki[2]];
  for (let k = 0; k < 3; k++) {
    const n = 26 - k * 6;
    for (let i = 0; i < n; i++) {
      // kubbe içinde nokta: üst yarım elips, öne doğru küçülen kabuk
      const a = Math.PI + r() * Math.PI, d = Math.sqrt(r()) * (1 - k * 0.18);
      const x = cx + Math.cos(a) * rx * d, y = h - 2 + Math.sin(a) * ry * d + k * 2;
      const l = 2.6 + r() * 2.2, ac = a + Math.PI / 2 + (r() - 0.5) * 0.8;
      c.fillStyle = katlar[k];
      c.beginPath(); c.ellipse(x, y, l, l * 0.48, ac, 0, TAU); c.fill();
      if (k === 2 && r() < 0.5) { c.fillStyle = 'rgba(255,255,220,0.22)'; c.beginPath(); c.ellipse(x - 0.6, y - 0.6, l * 0.5, l * 0.18, ac, 0, TAU); c.fill(); }
    }
  }
  // tabanı toprağa bağlayan koyu dolgu
  const t = c.createLinearGradient(0, h - 6, 0, h); t.addColorStop(0, 'rgba(10,20,8,0)'); t.addColorStop(1, 'rgba(10,20,8,0.55)');
  c.fillStyle = t; c.fillRect(cx - rx, h - 6, rx * 2, 6);
  if (v > 0) { c.fillStyle = v === 1 ? '#e03a4a' : '#5a7aee'; for (let i = 0; i < 7; i++) { const a = Math.PI + 0.3 + r() * (Math.PI - 0.6), d = 0.4 + r() * 0.5; c.beginPath(); c.arc(cx + Math.cos(a) * rx * d, h - 2 + Math.sin(a) * ry * d, 1.3, 0, TAU); c.fill(); } }
};
function mantarCiz(isik: boolean): SusCiz {
  return (c, w, h, r, P, v) => {
    const n = 1 + v;
    for (let i = 0; i < n; i++) {
      const x = w * (0.25 + r() * 0.5), boy = h * (0.45 + r() * 0.5), sap = 1.5 + r() * 1.2, sapka = 4 + r() * 4;
      c.fillStyle = '#e8dcc4'; c.fillRect(x - sap / 2, h - boy, sap, boy);
      const renk = isik ? (i % 2 ? P.vurgu2 : P.vurgu) : (v === 1 ? '#d8a050' : '#d8402a');
      c.save(); if (isik) { c.shadowColor = renk; c.shadowBlur = 7; }
      const g = c.createLinearGradient(0, h - boy - sapka, 0, h - boy);
      g.addColorStop(0, isik ? '#ffffff' : renk); g.addColorStop(1, renk);
      c.fillStyle = g; c.beginPath(); c.ellipse(x, h - boy, sapka, sapka * 0.7, 0, Math.PI, 0); c.fill(); c.restore();
      if (!isik) { c.fillStyle = '#fff4e0'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x + (r() - 0.5) * sapka, h - boy - r() * sapka * 0.5, 0.7, 0, TAU); c.fill(); } }
    }
  };
}
const kokZemin: SusCiz = (c, w, h, r) => {
  c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    c.strokeStyle = i ? '#4a3020' : '#6a4630'; c.lineWidth = 4 - i;
    c.beginPath(); c.moveTo(0, h); c.bezierCurveTo(w * 0.25, h - h * (0.6 + r() * 0.4), w * 0.6, h - h * r(), w, h); c.stroke();
  }
  c.fillStyle = 'rgba(255,220,160,0.15)'; c.fillRect(w * 0.3, h * 0.35, w * 0.3, 1);
};
const diken: SusCiz = (c, w, h, r) => {
  c.strokeStyle = '#4a1e14'; c.fillStyle = '#4a1e14'; c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    let x = w * (0.3 + r() * 0.4), y = h; const a = -Math.PI / 2 + (r() - 0.5) * 1.4; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += Math.cos(a + (r() - 0.5)) * h * 0.22; y += Math.sin(a) * h * 0.22; c.lineTo(x, y); }
    c.stroke();
    for (let k = 0; k < 5; k++) { const px = w * 0.5 + (x - w * 0.5) * (k / 5), py = h + (y - h) * (k / 5); c.beginPath(); c.moveTo(px, py); c.lineTo(px + (k % 2 ? 3 : -3), py - 2); c.lineTo(px, py - 1); c.fill(); }
  }
  c.fillStyle = '#d84a30'; c.beginPath(); c.arc(w * 0.6, h * 0.3, 1.3, 0, TAU); c.fill();
};
const kemikDal: SusCiz = (c, w, h, r, P) => {
  c.strokeStyle = P.vurgu2; c.lineCap = 'round'; c.save(); c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 2;
  dal(c, w / 2, h, -Math.PI / 2 + (r() - 0.5) * 0.6, h * 0.42, 2.4, 2, r); c.restore();
};
const kayaParca: SusCiz = (c, w, h, r) => {
  for (let i = 0; i < 3; i++) {
    const x = w * (0.2 + r() * 0.6), rx = 3 + r() * 5, ry = 2 + r() * 3;
    const g = c.createLinearGradient(0, h - ry * 2, 0, h); g.addColorStop(0, '#8a6a52'); g.addColorStop(1, '#3e2c24');
    c.fillStyle = g; c.beginPath(); c.ellipse(x, h - ry, rx, ry, 0, 0, TAU); c.fill();
  }
};
function dikitCiz(tavan: boolean): SusCiz {
  return (c, w, h, r, P, v) => {
    const n = 1 + (v % 2);
    for (let i = 0; i < n; i++) {
      const gen = w * (i ? 0.45 : 0.8) * (0.7 + r() * 0.3), boy = h * (i ? 0.6 : 1), x = w * (i ? 0.25 + r() * 0.5 : 0.5);
      const g = c.createLinearGradient(x - gen / 2, 0, x + gen / 2, 0);
      g.addColorStop(0, '#3a4a52'); g.addColorStop(0.4, '#7a8c92'); g.addColorStop(1, '#1e282e');
      c.save(); if (tavan) { c.translate(0, h); c.scale(1, -1); }
      c.fillStyle = g; c.beginPath(); c.moveTo(x - gen / 2, h);
      c.quadraticCurveTo(x - gen * 0.12, h - boy * 0.5, x, h - boy); c.quadraticCurveTo(x + gen * 0.12, h - boy * 0.5, x + gen / 2, h); c.fill();
      c.fillStyle = `rgba(${P.isik},0.25)`; c.fillRect(x - gen * 0.15, h - boy * 0.7, 0.8, boy * 0.6);
      c.restore();
    }
    if (tavan) parilti(c, w / 2, h - 1, 2.2, P.isik, 0.9); // ucunda damla
  };
}
const kristal: SusCiz = (c, w, h, r, P, v) => {
  const rk = v === 1 ? P.vurgu2 : P.vurgu, rgb = hex2rgb(rk);
  parilti(c, w / 2, h * 0.65, w * 0.55, rgb, 0.35);
  const n = 3 + v;
  for (let i = 0; i < n; i++) {
    const x = w * (0.3 + r() * 0.4), boy = h * (0.4 + r() * 0.55), gen = 3 + r() * 3, a = (r() - 0.5) * 0.9;
    c.save(); c.translate(x, h); c.rotate(a);
    const g = c.createLinearGradient(-gen, 0, gen, 0);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, rk); g.addColorStop(1, 'rgba(10,20,40,0.9)');
    c.shadowColor = rk; c.shadowBlur = 6; c.fillStyle = g;
    c.beginPath(); c.moveTo(-gen, 0); c.lineTo(-gen, -boy * 0.75); c.lineTo(0, -boy); c.lineTo(gen, -boy * 0.75); c.lineTo(gen, 0); c.closePath(); c.fill();
    c.restore();
  }
};
const yosun: SusCiz = (c, w, h, r, P) => {
  for (let i = 0; i < 12; i++) {
    const x = r() * w, boy = h * (0.3 + r() * 0.7);
    const g = c.createLinearGradient(0, 0, 0, boy); g.addColorStop(0, P.bitki[0]); g.addColorStop(1, P.bitki[1 + (i % 2)]);
    c.strokeStyle = g; c.lineWidth = 1 + r(); c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + (r() - 0.5) * 6, boy * 0.5, x + (r() - 0.5) * 4, boy); c.stroke();
  }
};
function asmaCiz(yaprakRenk: string | null): SusCiz {
  return (c, w, h, r, P, v) => {
    const n = 1 + (v % 3);
    for (let i = 0; i < n; i++) {
      const x0 = w * (0.2 + r() * 0.6), boy = h * (0.5 + r() * 0.5);
      c.strokeStyle = P.bitki[0]; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0, 0);
      for (let y = 0; y <= boy; y += 4) c.lineTo(x0 + Math.sin(y * 0.15 + i) * 3, y); c.stroke();
      for (let y = 4; y < boy; y += 5) {
        const x = x0 + Math.sin(y * 0.15 + i) * 3, s = y % 10 < 5 ? 1 : -1;
        c.fillStyle = yaprakRenk ?? (y % 15 < 5 ? P.bitki[2] : P.bitki[1]);
        c.beginPath(); c.ellipse(x + s * 3, y, 3, 1.6, s * 0.6, 0, TAU); c.fill();
      }
      if (v === 2) { c.fillStyle = P.vurgu; c.beginPath(); c.arc(x0, boy, 1.8, 0, TAU); c.fill(); }
    }
  };
}
const kokSarkan: SusCiz = (c, w, h, r) => {
  c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    let x = w * (0.2 + r() * 0.6), y = 0; c.strokeStyle = i % 2 ? '#3e2618' : '#5e3e28'; c.lineWidth = 3 - i * 0.4;
    c.beginPath(); c.moveTo(x, y);
    const boy = h * (0.4 + r() * 0.6);
    while (y < boy) { x += (r() - 0.5) * 6; y += 4 + r() * 4; c.lineTo(x, y); }
    c.stroke();
  }
};
const sutunKirik: SusCiz = (c, w, h, r, P, v) => {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#6a5038'); g.addColorStop(0.4, '#b89a70'); g.addColorStop(1, '#4a3422');
  c.fillStyle = g;
  if (v === 2) { c.save(); c.translate(w / 2, h - 5); c.rotate(-0.08); c.fillRect(-w / 2, -8, w, 8); c.restore(); }
  else { sutun(c, w / 2, h, h * (v ? 0.65 : 0.95), w * 0.5, r, '#000', true); c.globalCompositeOperation = 'source-in'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
  c.strokeStyle = 'rgba(40,24,12,0.5)'; c.lineWidth = 0.6;
  for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(w / 2 + k * w * 0.12, h - 4); c.lineTo(w / 2 + k * w * 0.12, h * 0.35); c.stroke(); }
  asmaCiz(null)(c, w, h * 0.6, r, P, 0);
};
const vazo: SusCiz = (c, w, h, _r, P, v) => {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#6a2a14'); g.addColorStop(0.4, '#d87a40'); g.addColorStop(1, '#4a1a0a');
  c.fillStyle = g; c.beginPath();
  c.moveTo(w * 0.38, 0); c.lineTo(w * 0.62, 0); c.quadraticCurveTo(w * 0.55, h * 0.2, w * (v ? 0.95 : 0.85), h * 0.5);
  c.quadraticCurveTo(w * 0.8, h, w * 0.6, h); c.lineTo(w * 0.4, h); c.quadraticCurveTo(w * 0.2, h, w * (v ? 0.05 : 0.15), h * 0.5);
  c.quadraticCurveTo(w * 0.45, h * 0.2, w * 0.38, 0); c.fill();
  c.fillStyle = P.vurgu2; c.fillRect(w * 0.15, h * 0.45, w * 0.7, 1.5);
  if (v === 2) { c.fillStyle = '#1a0a04'; c.beginPath(); c.moveTo(w * 0.6, h * 0.2); c.lineTo(w * 0.9, h * 0.35); c.lineTo(w * 0.7, h * 0.5); c.fill(); }
};
const sancak: SusCiz = (c, w, h, r, P, v) => {
  c.fillStyle = '#3a2410'; c.fillRect(0, 0, w, 2.5);
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#6a1410'); g.addColorStop(0.5, v === 1 ? '#2a5aa0' : P.vurgu); g.addColorStop(1, '#5a1010');
  c.fillStyle = g; c.beginPath(); c.moveTo(2, 2); c.lineTo(w - 2, 2); c.lineTo(w - 2, h * 0.85);
  for (let k = 4; k >= 0; k--) c.lineTo(2 + ((w - 4) * k) / 4, h * (k % 2 ? 0.75 : 0.9 + r() * 0.1));
  c.closePath(); c.fill();
  c.save(); c.shadowColor = P.vurgu2; c.shadowBlur = 4; c.strokeStyle = P.vurgu2; c.lineWidth = 1.2;
  c.beginPath(); c.arc(w / 2, h * 0.35, w * 0.2, 0, TAU); c.moveTo(w / 2, h * 0.15); c.lineTo(w / 2, h * 0.55); c.stroke(); c.restore();
  c.fillStyle = P.vurgu2; c.fillRect(2, 2.5, w - 4, 1.2);
};
const zincir: SusCiz = (c, w, h, _r, _P, v) => {
  c.strokeStyle = '#7a7068'; c.lineWidth = 1.2;
  for (let y = 2; y < h - 4; y += 5) { c.beginPath(); if ((y / 5) % 2 < 1) c.ellipse(w / 2, y, 1.8, 3, 0, 0, TAU); else c.ellipse(w / 2, y, 0.6, 3, 0, 0, TAU); c.stroke(); }
  if (v === 1) { c.fillStyle = '#5a5048'; c.beginPath(); c.moveTo(w / 2 - 3, h - 6); c.lineTo(w / 2 + 3, h - 6); c.lineTo(w / 2, h); c.fill(); }
};
// arka (büyük) süsler
const govde: SusCiz = (c, w, h, r, P) => {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#1a120c'); g.addColorStop(0.35, '#3e2c1e'); g.addColorStop(1, '#120c08');
  c.fillStyle = g; c.beginPath(); c.moveTo(w * 0.35, 0); c.lineTo(w * 0.65, 0); c.quadraticCurveTo(w * 0.6, h * 0.7, w, h); c.lineTo(0, h); c.quadraticCurveTo(w * 0.4, h * 0.7, w * 0.35, 0); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1;
  for (let k = 0; k < 5; k++) { const x = w * (0.4 + r() * 0.2); c.beginPath(); c.moveTo(x, r() * h * 0.3); c.lineTo(x + (r() - 0.5) * 4, h * (0.5 + r() * 0.4)); c.stroke(); }
  yosun(c, w, h * 0.25, r, P, 0);
};
const ciplakArka: SusCiz = (c, w, h, r) => { ciplakAgac(c, w / 2, h, h, r, '#2a1612'); };
const buyukDikit: SusCiz = (c, w, h, _r, P) => {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#141c22'); g.addColorStop(0.4, '#2e3e46'); g.addColorStop(1, '#0c1216');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, h); c.quadraticCurveTo(w * 0.35, h * 0.4, w * 0.5, 0); c.quadraticCurveTo(w * 0.65, h * 0.4, w, h); c.fill();
  c.fillStyle = `rgba(${P.isik},0.12)`; c.fillRect(w * 0.42, h * 0.2, 1, h * 0.7);
};
const kristalDamar: SusCiz = (c, w, h, r, P, v) => {
  const rgb = hex2rgb(v === 1 ? P.vurgu2 : P.vurgu);
  parilti(c, w / 2, h * 0.6, w * 0.5, rgb, 0.3);
  c.strokeStyle = `rgba(${rgb},0.8)`; c.lineWidth = 1.2; c.save(); c.shadowColor = `rgb(${rgb})`; c.shadowBlur = 5;
  for (let k = 0; k < 4; k++) { let x = w / 2, y = h; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 14; y -= h * 0.12; c.lineTo(x, y); } c.stroke(); }
  c.restore(); kristal(c, w, h, r, P, v);
};
const kemer: SusCiz = (c, w, h, r) => {
  c.fillStyle = '#3a2818';
  c.fillRect(0, h * 0.25, w * 0.2, h * 0.75); c.fillRect(w * 0.8, h * 0.25, w * 0.2, h * 0.75);
  c.beginPath(); c.arc(w / 2, h * 0.3, w / 2, Math.PI, 0); c.arc(w / 2, h * 0.3, w * 0.3, 0, Math.PI, true); c.fill();
  c.fillStyle = 'rgba(255,200,120,0.12)'; c.fillRect(w * 0.02, h * 0.3, 2, h * 0.7);
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.8;
  for (let y = h * 0.35; y < h; y += 10) { c.beginPath(); c.moveTo(0, y); c.lineTo(w * 0.2, y); c.moveTo(w * 0.8, y + 5); c.lineTo(w, y + 5); c.stroke(); }
  if (r() < 2) { c.fillStyle = 'rgba(70,110,40,0.7)'; for (let k = 0; k < 10; k++) { c.beginPath(); c.arc(w * (0.1 + r() * 0.8), h * (0.05 + r() * 0.3), 3, 0, TAU); c.fill(); } }
};
const runTas: SusCiz = (c, w, h, r, P) => {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#120c1c'); g.addColorStop(0.4, '#2a2038'); g.addColorStop(1, '#0a0610');
  c.fillStyle = g; c.beginPath(); c.moveTo(w * 0.15, h); c.lineTo(w * 0.2, h * 0.1); c.quadraticCurveTo(w / 2, -h * 0.05, w * 0.8, h * 0.1); c.lineTo(w * 0.85, h); c.fill();
  c.save(); c.shadowColor = P.vurgu; c.shadowBlur = 6; c.strokeStyle = P.vurgu; c.lineWidth = 1.3; c.beginPath();
  for (let k = 0; k < 3; k++) { const y = h * (0.25 + k * 0.22); c.moveTo(w * 0.35, y); c.lineTo(w * (0.5 + (r() - 0.5) * 0.2), y + 6); c.lineTo(w * 0.65, y); }
  c.stroke(); c.restore();
};

function susListesi(tema: Tema): Sus[] {
  const z = (ad: string, w: number, h: number, ag: number, salla: number, isik: boolean, ciz: SusCiz): Sus => ({ ad, w, h, yer: 'zemin', kat: 'on', agirlik: ag, salla, isik, ciz });
  const t = (ad: string, w: number, h: number, ag: number, salla: number, isik: boolean, ciz: SusCiz): Sus => ({ ad, w, h, yer: 'tavan', kat: 'on', agirlik: ag, salla, isik, ciz });
  const az = (ad: string, w: number, h: number, ag: number, ciz: SusCiz): Sus => ({ ad, w, h, yer: 'zemin', kat: 'arka', agirlik: ag, salla: 0, isik: false, ciz });
  const at = (ad: string, w: number, h: number, ag: number, salla: number, ciz: SusCiz): Sus => ({ ad, w, h, yer: 'tavan', kat: 'arka', agirlik: ag, salla, isik: false, ciz });
  switch (tema) {
    case 'orman': return [
      z('cimen', 32, 16, 5, 0.12, false, cimen), z('egrelti', 36, 28, 2, 0.08, false, egrelti), z('cicek', 22, 22, 2, 0.1, false, cicek),
      z('cali', 44, 30, 1.5, 0.04, false, cali), z('mantar', 18, 14, 1, 0, false, mantarCiz(false)), z('kok', 48, 12, 0.7, 0, false, kokZemin),
      t('asma', 24, 60, 3, 0.07, false, asmaCiz(null)), t('yosun', 30, 22, 2, 0.05, false, yosun),
      az('govde', 64, 150, 1, govde), at('perde', 40, 96, 1, 0.03, asmaCiz(null)),
    ];
    case 'kuru': return [
      z('kuruOt', 30, 18, 5, 0.1, false, kuruOt), z('diken', 30, 26, 2, 0.03, false, diken), z('kemik', 30, 26, 1.2, 0, false, kemikDal),
      z('kok', 48, 12, 1.2, 0, false, kokZemin), z('tas', 26, 10, 1.5, 0, false, kayaParca),
      t('kokS', 30, 44, 3, 0.03, false, kokSarkan), t('ip', 20, 50, 1, 0.06, false, asmaCiz('#8a5a2a')),
      az('ciplak', 100, 140, 1, ciplakArka), at('kokPerde', 50, 84, 1, 0.02, kokSarkan),
    ];
    case 'magara': return [
      z('dikit', 18, 34, 3, 0, false, dikitCiz(false)), z('kristal', 26, 28, 2, 0, true, kristal), z('mantar', 20, 18, 2.5, 0, true, mantarCiz(true)),
      z('tas', 26, 10, 2, 0, false, kayaParca), z('yosunZ', 30, 10, 1.5, 0.05, false, cimen),
      t('sarkit', 16, 34, 4, 0, false, dikitCiz(true)), t('yosun', 30, 22, 2, 0.04, false, yosun), t('asma', 22, 50, 1, 0.05, false, asmaCiz(null)),
      az('dikitB', 44, 96, 1, buyukDikit), az('damar', 50, 60, 0.8, kristalDamar),
    ];
    case 'tapinak': return [
      z('sutun', 26, 40, 1.5, 0, false, sutunKirik), z('vazo', 16, 20, 2, 0, false, vazo), z('cimen', 32, 14, 3, 0.1, false, cimen),
      z('cicek', 22, 20, 1, 0.1, false, cicek), z('tas', 26, 10, 2, 0, false, kayaParca),
      t('sancak', 20, 48, 2, 0.04, false, sancak), t('zincir', 10, 50, 2, 0.05, false, zincir), t('sarmasik', 24, 56, 2.5, 0.06, false, asmaCiz(null)),
      az('kemer', 90, 120, 1, kemer), at('sancakB', 30, 90, 0.8, 0.02, sancak),
    ];
    case 'karanlik': return [
      z('mantar', 20, 18, 3, 0, true, mantarCiz(true)), z('kristal', 26, 28, 3, 0, true, kristal), z('dikit', 18, 34, 1.5, 0, false, dikitCiz(false)),
      z('tas', 26, 10, 1, 0, false, kayaParca),
      t('sarkit', 16, 34, 3, 0, false, dikitCiz(true)), t('yosun', 30, 22, 1, 0.04, false, yosun),
      az('run', 34, 62, 1, runTas), az('damar', 50, 60, 1, kristalDamar),
    ];
  }
}
const YOGUNLUK: Record<Tema, { zemin: number; tavan: number; arka: number; huzme: boolean }> = {
  orman: { zemin: 0.75, tavan: 0.4, arka: 0.07, huzme: true },
  kuru: { zemin: 0.45, tavan: 0.25, arka: 0.05, huzme: true },
  magara: { zemin: 0.5, tavan: 0.45, arka: 0.06, huzme: false },
  tapinak: { zemin: 0.45, tavan: 0.3, arka: 0.05, huzme: true },
  karanlik: { zemin: 0.3, tavan: 0.25, arka: 0.04, huzme: false },
};

// ───────────────────────────── parçacıklar ─────────────────────────────
const P_YAPRAK = 0, P_ISIK = 1, P_DAMLA = 2, P_TOZ = 3, P_KUL = 4;
const P_DOKU = ['cv_p_yaprak', 'cv_p_isik', 'cv_p_damla', 'cv_p_toz', 'cv_p_kul'];
const PARCA: Record<Tema, [number, number][]> = {
  orman: [[P_YAPRAK, 18], [P_ISIK, 22]],
  magara: [[P_DAMLA, 12], [P_TOZ, 28]],
  kuru: [[P_KUL, 30], [P_YAPRAK, 12]],
  tapinak: [[P_TOZ, 40], [P_YAPRAK, 6]],
  karanlik: [[P_ISIK, 34], [P_TOZ, 10]],
};
const PS = 8; // durum adımı: x, y, vx, vy, faz, tip, boy, don

// ───────────────────────────── dokular ─────────────────────────────
export function cevreDokulariEkle(b: TextureBaker, tema: Tema): void {
  const P = PALET[tema];
  b.tekil('cv_gok', 16, 256, gokCiz(P, tema));
  const kh = P.dis ? KH_DIS : KH_IC;
  for (let i = 0; i < 3; i++) b.tekil('cv_kat' + i, KW, kh, katCiz(P, tema, i), true);
  b.tekil('cv_sis', KW, 160, sisCiz(P), true);
  b.ekle('cv_gunes', 200, 200, gunesCiz(P, tema));
  b.ekle('cv_hz', 90, 420, huzmeCiz(P));
  for (let v = 0; v < 3; v++) b.ekle('cv_on' + v, 160, 190, onCiz(P, tema, v));
  for (const s of susListesi(tema)) {
    for (let v = 0; v < 3; v++) {
      const sus = s, vv = v;
      b.ekle(`cv_${s.ad}${v}`, s.w, s.h, (c, w, h) => sus.ciz(c, w, h, tohum(sus.ad.length * 7919 + vv * 131 + sus.w), P, vv));
    }
  }
  b.ekle('cv_p_yaprak', 10, 6, (c, w, h) => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(w / 2, h / 2, w / 2 - 0.5, h / 2 - 0.5, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(1, h / 2); c.lineTo(w - 1, h / 2); c.stroke(); });
  b.ekle('cv_p_isik', 16, 16, (c, w) => { parilti(c, w / 2, w / 2, w / 2, '255,255,255', 0.9); parilti(c, w / 2, w / 2, 2.2, '255,255,255', 1); });
  b.ekle('cv_p_damla', 4, 10, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(180,230,255,0)'); g.addColorStop(1, 'rgba(200,240,255,0.95)'); c.fillStyle = g; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w, h - 2); c.arc(w / 2, h - 2, w / 2, 0, Math.PI); c.fill(); });
  b.ekle('cv_p_toz', 6, 6, (c, w) => parilti(c, w / 2, w / 2, w / 2, '255,255,255', 0.8));
  b.ekle('cv_p_kul', 5, 5, (c, w) => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0.5, 1); c.lineTo(w - 0.5, 0.5); c.lineTo(w - 1, w - 0.5); c.lineTo(1, w - 1); c.fill(); });
}

// ───────────────────────────── Cevre ─────────────────────────────
export class Cevre {
  readonly arka = new Container();
  readonly dunyaArka = new Container();
  readonly dunyaOn = new Container();
  readonly on = new Container();

  private readonly P: Palet;
  private readonly dGen: number; private readonly dYuk: number;
  private gen = 1; private yuk = 1;

  private readonly gok: Sprite;
  private readonly gunes: Sprite;
  private readonly katlar: TilingSprite[] = [];
  private readonly dolgular: Sprite[] = [];
  private readonly kh: number;
  private readonly sisler: TilingSprite[] = [];
  private readonly onSil: Sprite[] = [];
  private readonly onTaban = new Float32Array(6);

  /** dünya süsleri: sprite + kutu (x,y,w,h) + salınım (faz, genlik) + ışıma bayrağı */
  private readonly susler: Sprite[] = [];
  private kutu = new Float32Array(0);
  private salinim = new Float32Array(0);

  private readonly parcalar: Sprite[] = [];
  private readonly pd: Float32Array;
  private pHazir = false;

  constructor(b: TextureBaker, private readonly bilgi: CevreBilgi) {
    const tema = bilgi.tema, P = PALET[tema];
    this.P = P;
    this.dGen = bilgi.gen * T; this.dYuk = bilgi.yuk * T;
    this.kh = P.dis ? KH_DIS : KH_IC;

    // ── arka (ekran) ──
    this.gok = new Sprite(b.al('cv_gok'));
    this.arka.addChild(this.gok);
    this.gunes = new Sprite(b.al('cv_gunes'));
    this.gunes.anchor.set(0.5); this.gunes.blendMode = P.dis ? 'normal' : 'add';
    this.arka.addChild(this.gunes);
    for (let i = 0; i < 3; i++) {
      const ts = new TilingSprite({ texture: b.al('cv_kat' + i), width: 1, height: 1 });
      this.katlar.push(ts); this.arka.addChild(ts);
      if (P.dis) {
        const d = new Sprite(Texture.WHITE);
        d.tint = parseInt(P.kat[i].slice(1), 16);
        // pusla koyulaşan alt kenarla aynı ton
        d.tint = karart(d.tint as number, 0.78);
        this.dolgular.push(d); this.arka.addChild(d);
      }
    }

    // ── dünya süsleri ──
    const r = tohum(bilgi.gen * 7919 + bilgi.yuk * 31 + tema.length * 3);
    const liste = susListesi(tema), Y = YOGUNLUK[tema];
    const kutu: number[] = [], sal: number[] = [];
    const sec = (yer: 'zemin' | 'tavan', kat: 'on' | 'arka'): Sus | null => {
      let top = 0; for (const s of liste) if (s.yer === yer && s.kat === kat) top += s.agirlik;
      if (top <= 0) return null;
      let k = r() * top;
      for (const s of liste) if (s.yer === yer && s.kat === kat) { k -= s.agirlik; if (k <= 0) return s; }
      return null;
    };
    const koy = (s: Sus, cx: number, cy: number, yer: 'zemin' | 'tavan'): void => {
      const sp = new Sprite(b.al(`cv_${s.ad}${Math.floor(r() * 3)}`));
      sp.anchor.set(0.5, yer === 'zemin' ? 1 : 0);
      const ayna = r() < 0.5 ? -1 : 1, olc = 0.85 + r() * 0.3;
      sp.scale.set(ayna * olc, olc);
      const pay = Math.max(0, (T - s.w * olc) / 2);
      const x = cx * T + T / 2 + (r() - 0.5) * 2 * pay;
      const y = yer === 'zemin' ? (cy + 1) * T + 2 : cy * T - 1;
      sp.position.set(x, y);
      if (s.kat === 'arka') { sp.alpha = 0.8; sp.tint = 0xc8c0c0; this.dunyaArka.addChild(sp); }
      else this.dunyaOn.addChild(sp);
      const w = s.w * olc, h = s.h * olc;
      kutu.push(x - w / 2, yer === 'zemin' ? y - h : y, w, h);
      sal.push(r() * TAU, (yer === 'zemin' ? 1 : -1) * s.salla, s.isik ? 1 : 0, 1.2 + r() * 0.8);
      this.susler.push(sp);
    };
    // arka büyükler önce (aralıklı)
    let sonArka = -99;
    for (let y = 0; y < bilgi.yuk; y++) for (let x = 0; x < bilgi.gen; x++) {
      if (!bilgi.bos(x, y) || bilgi.kati(x, y)) continue;
      const zemin = bilgi.kati(x, y + 1), tavan = bilgi.kati(x, y - 1);
      if ((zemin || tavan) && x - sonArka > 3 && r() < Y.arka) {
        const s = sec(zemin ? 'zemin' : 'tavan', 'arka');
        if (s) { koy(s, x, y, zemin ? 'zemin' : 'tavan'); sonArka = x; }
      }
    }
    // ışık hüzmeleri: açık sütunlarda tepeden
    if (Y.huzme) {
      for (let x = 2 + Math.floor(r() * 6); x < bilgi.gen - 1 && this.susler.length < 400; x += 7 + Math.floor(r() * 8)) {
        let y0 = 0; while (y0 < bilgi.yuk && bilgi.kati(x, y0)) y0++;
        let acik = 0; while (y0 + acik < bilgi.yuk && !bilgi.kati(x, y0 + acik)) acik++;
        if (acik < 4) continue;
        const sp = new Sprite(b.al('cv_hz'));
        sp.anchor.set(0.5, 0); sp.blendMode = 'add'; sp.rotation = -0.22 + (r() - 0.5) * 0.15;
        const olc = Math.min(1.3, (acik * T) / 420 + 0.3);
        sp.scale.set(0.8 + r() * 0.6, olc);
        sp.position.set(x * T + T / 2, y0 * T - 8);
        this.dunyaArka.addChild(sp); this.susler.push(sp);
        const w = 90 * sp.scale.x + 420 * olc * 0.25, h = 420 * olc;
        kutu.push(sp.x - w, sp.y, w * 2, h);
        sal.push(r() * TAU, 0, 2, 0.25 + r() * 0.2);
      }
    }
    // önde bitki örtüsü
    for (let y = 0; y < bilgi.yuk; y++) for (let x = 0; x < bilgi.gen; x++) {
      if (!bilgi.bos(x, y) || bilgi.kati(x, y)) continue;
      if (bilgi.kati(x, y + 1) && r() < Y.zemin && kutu.length < 4 * 360) { const s = sec('zemin', 'on'); if (s) koy(s, x, y, 'zemin'); }
      if (bilgi.kati(x, y - 1) && r() < Y.tavan && kutu.length < 4 * 420) { const s = sec('tavan', 'on'); if (s) koy(s, x, y, 'tavan'); }
    }
    this.kutu = Float32Array.from(kutu);
    this.salinim = Float32Array.from(sal);

    // ── ön (ekran) ──
    for (let i = 0; i < 2; i++) {
      const s = new TilingSprite({ texture: b.al('cv_sis'), width: 1, height: 1 });
      s.alpha = i ? 0.07 : 0.1;
      this.sisler.push(s); this.on.addChild(s);
    }
    // ön plan silüeti yok: ağaçlar/bitkiler görüş alanını kısıtlamamalı (yalnız arka katmanlarda)
    const nOn = 0;
    for (let i = 0; i < nOn; i++) {
      const sp = new Sprite(b.al('cv_on' + (i % 3)));
      sp.anchor.set(0.5, 1); sp.alpha = 0.62;
      this.onTaban[i] = (i + r() * 0.5) / nOn;
      this.onSil.push(sp); this.on.addChild(sp);
    }
    let n = 0; for (const [, k] of PARCA[tema]) n += k;
    this.pd = new Float32Array(n * PS);
    let i = 0;
    for (const [tip, k] of PARCA[tema]) for (let j = 0; j < k; j++, i++) {
      const sp = new Sprite(b.al(P_DOKU[tip]));
      sp.anchor.set(0.5);
      if (tip === P_ISIK || tip === P_TOZ) sp.blendMode = 'add';
      const renkler = P.yaprak;
      sp.tint = tip === P_ISIK ? (tema === 'orman' ? 0xd8ff6a : renkler[j % renkler.length])
        : tip === P_TOZ ? (tema === 'tapinak' ? 0xffd890 : 0xbfe8ff)
        : tip === P_KUL ? (j % 3 ? 0x8a8078 : 0xff8a3a)
        : tip === P_DAMLA ? 0xffffff : renkler[j % renkler.length];
      this.pd[i * PS + 5] = tip;
      this.pd[i * PS + 4] = r() * TAU;
      this.pd[i * PS + 6] = tip === P_ISIK ? 0.5 + r() * 0.5 : 0.7 + r() * 0.6;
      this.parcalar.push(sp); this.on.addChild(sp);
    }
  }

  boyut(gen: number, yuk: number): void {
    this.gen = gen; this.yuk = yuk;
    this.gok.width = gen; this.gok.height = yuk;
    for (const k of this.katlar) { k.width = gen; if (!this.P.dis) k.height = yuk; }
    for (const s of this.sisler) s.width = gen;
  }

  private dogur(i: number, kam: Camera, rastgeleY: boolean): void {
    const o = i * PS, tip = this.pd[o + 5];
    const sol = kam.sol - 40, gw = kam.sag - kam.sol + 80, gy = kam.alt - kam.ust;
    this.pd[o] = sol + Math.random() * gw;
    const duser = tip === P_YAPRAK || tip === P_DAMLA || tip === P_KUL;
    this.pd[o + 1] = rastgeleY || !duser ? kam.ust + Math.random() * gy : kam.ust - 10 - Math.random() * 60;
    if (tip === P_YAPRAK) { this.pd[o + 2] = -6 + Math.random() * 14; this.pd[o + 3] = 18 + Math.random() * 22; this.pd[o + 7] = (Math.random() - 0.5) * 4; }
    else if (tip === P_DAMLA) { this.pd[o + 2] = 0; this.pd[o + 3] = 170 + Math.random() * 80; this.pd[o + 7] = 0; }
    else if (tip === P_KUL) { this.pd[o + 2] = 4 + Math.random() * 8; this.pd[o + 3] = 10 + Math.random() * 16; this.pd[o + 7] = (Math.random() - 0.5) * 3; }
    else { this.pd[o + 2] = (Math.random() - 0.5) * 10; this.pd[o + 3] = tip === P_ISIK ? -3 - Math.random() * 5 : -1 - Math.random() * 3; this.pd[o + 7] = 0; }
  }

  guncelle(t: number, dt: number, kam: Camera): void {
    const s0 = kam.olcek, gen = this.gen, yuk = this.yuk;
    const dy = kam.y - this.dYuk / 2, dx = kam.x - this.dGen / 2;

    // ── arka ──
    this.gunes.position.set(gen * 0.72 - dx * s0 * 0.04, yuk * (this.P.dis ? 0.24 : 0.4) - dy * s0 * 0.04);
    this.gunes.scale.set(s0 * 1.4);
    for (let i = 0; i < 3; i++) {
      const k = this.katlar[i], oran = ORAN[i], s = s0 * (0.6 + 0.5 * oran);
      k.tileScale.set(s, s);
      k.tilePosition.x = -((kam.x * oran * s0) % (KW * s));
      if (this.P.dis) {
        const y = yuk * TABAN[i] - dy * oran * s0 * 0.6, h = this.kh * s;
        k.y = y; k.height = h;
        const d = this.dolgular[i];
        d.position.set(0, y + h - 1); d.width = gen; d.height = Math.max(0, yuk - y - h + 2);
      } else {
        k.y = 0;
        k.tilePosition.y = -((kam.y * oran * s0) % (this.kh * s));
      }
    }

    // ── dünya süsleri ──
    const ks = this.kutu, sl = this.salinim, su = this.susler;
    for (let i = 0; i < su.length; i++) {
      const o = i * 4, sp = su[i];
      const g = kam.gorunur(ks[o], ks[o + 1], ks[o + 2], ks[o + 3]);
      sp.visible = g;
      if (!g) continue;
      const faz = sl[o], amp = sl[o + 1], isik = sl[o + 2], f = sl[o + 3];
      if (amp !== 0) sp.skew.x = Math.sin(t * f + faz + ks[o] * 0.01) * amp;
      if (isik === 1) sp.alpha = 0.78 + 0.22 * Math.sin(t * f * 1.5 + faz);
      else if (isik === 2) sp.alpha = f + 0.12 * Math.sin(t * 0.5 + faz) + 0.06 * Math.sin(t * 1.3 + faz * 2);
    }

    // ── ön: sis ──
    for (let i = 0; i < 2; i++) {
      const sis = this.sisler[i], s = s0 * (i ? 1.6 : 1.1), oran = i ? 1.25 : 0.8;
      sis.tileScale.set(s, s);
      sis.height = 160 * s;
      sis.y = yuk * (i ? 0.62 : 0.45) - dy * s0 * oran * 0.3;
      sis.tilePosition.x = -((kam.x * s0 * oran + t * (i ? 14 : 7) * s) % (KW * s));
    }
    // ── ön: silüetler ──
    const n = this.onSil.length, marj = 140 * s0, L = gen + 2 * marj;
    for (let i = 0; i < n; i++) {
      const sp = this.onSil[i], ols = s0 * 0.72;
      let px = (this.onTaban[i] * L - kam.x * s0 * 1.4) % L;
      if (px < 0) px += L;
      sp.x = px - marj;
      const ust = !this.P.dis && (i & 1) === 1;
      sp.scale.set((i & 2 ? -1 : 1) * ols, ust ? -ols : ols);
      sp.y = ust ? -14 * s0 - dy * s0 * 0.1 : yuk + 22 * s0 - dy * s0 * 0.1;
      sp.skew.x = this.P.dis ? Math.sin(t * 0.8 + i) * 0.03 : 0;
    }

    // ── ön: parçacıklar ──
    const pd = this.pd, ps = this.parcalar;
    if (!this.pHazir) { for (let i = 0; i < ps.length; i++) this.dogur(i, kam, true); this.pHazir = true; }
    const genD = kam.sag - kam.sol, yukD = kam.alt - kam.ust;
    for (let i = 0; i < ps.length; i++) {
      const o = i * PS, tip = pd[o + 5], faz = pd[o + 4];
      let x = pd[o], y = pd[o + 1];
      const sallan = tip === P_YAPRAK ? 22 : tip === P_KUL ? 10 : tip === P_DAMLA ? 0 : 8;
      x += (pd[o + 2] + Math.sin(t * 1.3 + faz) * sallan) * dt;
      y += (pd[o + 3] + (tip === P_ISIK || tip === P_TOZ ? Math.cos(t * 0.9 + faz * 1.7) * 6 : 0)) * dt;
      const duser = tip === P_YAPRAK || tip === P_DAMLA || tip === P_KUL;
      if (duser) {
        if (y > kam.alt + 20 || x < kam.sol - 80 || x > kam.sag + 80) { this.dogur(i, kam, false); x = pd[o]; y = pd[o + 1]; }
      } else {
        if (x < kam.sol - 40) x += genD + 80; else if (x > kam.sag + 40) x -= genD + 80;
        if (y < kam.ust - 40) y += yukD + 80; else if (y > kam.alt + 40) y -= yukD + 80;
      }
      pd[o] = x; pd[o + 1] = y;
      const sp = ps[i], boy = pd[o + 6];
      sp.x = kam.ekranX(x); sp.y = kam.ekranY(y);
      sp.scale.set(s0 * boy);
      if (tip === P_YAPRAK || tip === P_KUL) sp.rotation = t * pd[o + 7] + faz;
      if (tip === P_ISIK) sp.alpha = 0.25 + 0.75 * Math.max(0, Math.sin(t * 1.7 + faz));
      else if (tip === P_TOZ) sp.alpha = 0.25 + 0.35 * Math.sin(t * 0.8 + faz) * Math.sin(t * 0.8 + faz);
      else if (tip === P_DAMLA) sp.alpha = 0.8;
      else sp.alpha = 0.9;
    }
  }

  yokEt(): void {
    this.arka.destroy({ children: true });
    this.dunyaArka.destroy({ children: true });
    this.dunyaOn.destroy({ children: true });
    this.on.destroy({ children: true });
    this.susler.length = 0; this.parcalar.length = 0;
  }
}

function karart(renk: number, k: number): number {
  const r = ((renk >> 16) & 255) * k, g = ((renk >> 8) & 255) * k, b = (renk & 255) * k;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
}
