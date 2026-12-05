/**
 * Ara sahne dekor nesneleri: her çizici (0,0) = nesnenin zemindeki orta noktası, yukarı negatif, piksel birimi (~sahne 960×420).
 * Veri: services/masa/motor/atesSuSahneNesne.ts. Oynatıcı: AtesSuSahne.tsx (arka plandan sonra, karakterlerden önce).
 */
import { elips, golge, hale, yol } from './atesSuCizOrtak';
import { sahneNesneleri, type SahneNesneTur } from '../../../services/masa/motor/atesSuSahneNesne';

type NesneCiz = (x: CanvasRenderingContext2D, t: number) => void;

const AHSAP = '#8a5a32', AHSAP_KOYU = '#4e3019', TAS = '#8c8f99', TAS_KOYU = '#4a4d57', MADEN = '#b9c2cc', ALTIN = '#f4c542';

const havuz = (dolgu: string, parilti: string): NesneCiz => (x, t) => {
  elips(x, 0, 4, 70, 12, dolgu, 'rgba(0,0,0,.35)', 2);
  for (let i = 0; i < 3; i++) elips(x, -40 + i * 40 + Math.sin(t * 2 + i) * 6, 2, 10, 2.5, parilti);
};

const sandikCiz = (kenar: string, govde: string): NesneCiz => (x, t) => {
  golge(x, 46);
  yol(x, 'M -40 0 L -40 -42 L 40 -42 L 40 0 Z', govde, AHSAP_KOYU, 3);
  yol(x, 'M -42 -42 Q 0 -70 42 -42 Z', govde, AHSAP_KOYU, 3);
  for (const k of [-40, 40]) yol(x, `M ${k} 0 L ${k} -42`, undefined, kenar, 6);
  yol(x, 'M -42 -42 L 42 -42', undefined, kenar, 5);
  yol(x, 'M -7 -48 h 14 v 14 h -14 Z', kenar, AHSAP_KOYU, 2);
  hale(x, 0, -44, 60, kenar, 0.18 + Math.sin(t * 3) * 0.08);
};

const CIZ: Record<SahneNesneTur, NesneCiz> = {
  yay: (x, t) => {
    x.scale(1.6, 1.6);
    const s = Math.max(0, Math.sin(t * 3)), h = 18 + s * 16;
    golge(x, 34);
    yol(x, 'M -30 0 L 30 0 L 26 -8 L -26 -8 Z', TAS_KOYU);
    let d = 'M -18 -8';
    for (let i = 1; i <= 6; i++) d += ` L ${i % 2 ? 18 : -18} ${-8 - (h * i) / 6}`;
    yol(x, d, undefined, '#e0e6ee', 4);
    yol(x, `M -30 ${-12 - h} L 30 ${-12 - h} L 30 ${-4 - h} L -30 ${-4 - h} Z`, '#ff7a3d', '#7a2a10', 2);
  },
  makara: (x, t) => {
    yol(x, 'M -50 0 L -50 -190 L 50 -190 L 50 0', undefined, AHSAP, 8);
    elips(x, 0, -178, 18, 18, MADEN, TAS_KOYU, 3);
    yol(x, `M 0 -178 L ${-18 * Math.cos(t * 2)} ${-178 - 18 * Math.sin(t * 2)}`, undefined, TAS_KOYU, 3);
    const k = Math.sin(t * 1.2) * 18;
    yol(x, `M -18 -178 L -18 ${-90 + k} M 18 -178 L 18 ${-60 - k}`, undefined, '#d8c08a', 2.5);
    yol(x, `M -36 ${-90 + k} h 36 v 6 h -36 Z`, AHSAP, AHSAP_KOYU, 2);
    yol(x, `M -2 ${-60 - k} h 40 v 6 h -40 Z`, AHSAP, AHSAP_KOYU, 2);
    elips(x, 18, -76 - k, 16, 13, TAS, TAS_KOYU, 2);
  },
  parca: (x, t) => {
    const y = Math.sin(t * 2) * 6, a = Math.sin(t * 1.3) * 0.08;
    x.save(); x.translate(0, y); x.rotate(a);
    hale(x, 0, -10, 80, '#ffe9a8', 0.45);
    yol(x, 'M -42 -40 L 30 -44 L 40 -30 L 36 22 L 10 18 L -4 28 L -40 24 L -44 -6 Z', '#f1dfb0', '#8a6a3a', 2.5);
    yol(x, 'M -30 14 Q -14 -6 0 4 T 26 -24', undefined, '#b5483a', 2.5);
    yol(x, 'M 20 -32 l 10 10 m 0 -10 l -10 10', undefined, '#b5483a', 3);
    yol(x, 'M -26 -22 l 8 -12 l 8 12 Z', '#8a6a3a');
    x.restore();
  },
  afis: (x) => {
    yol(x, 'M 0 0 L 0 -150', undefined, AHSAP_KOYU, 8);
    yol(x, 'M -48 -210 L 48 -210 L 46 -110 L -46 -108 Z', '#f3e2b8', '#8a6a3a', 3);
    yol(x, 'M -34 -196 h 68', undefined, '#b5483a', 6);
    elips(x, -14, -158, 14, 18, '#ff8a3d', '#7a2a10', 2);
    elips(x, 16, -154, 12, 16, '#4fb3ff', '#174e7a', 2);
    yol(x, 'M -34 -124 h 68 M -24 -116 h 48', undefined, '#8a6a3a', 2);
    for (const [cx, cy] of [[-42, -204], [42, -204]]) elips(x, cx, cy, 3, 3, '#c33');
  },
  kutu: (x) => {
    golge(x, 40);
    yol(x, 'M -36 0 L -36 -72 L 36 -72 L 36 0 Z', '#b07a45', AHSAP_KOYU, 3);
    yol(x, 'M -36 0 L 36 -72 M -36 -72 L 36 0', undefined, AHSAP_KOYU, 3);
  },
  dugme: (x, t) => {
    const b = Math.max(0, Math.sin(t * 2.5)) * 4;
    yol(x, 'M -30 0 L -24 -8 L 24 -8 L 30 0 Z', TAS_KOYU);
    yol(x, `M -16 -8 L -16 ${-16 + b} L 16 ${-16 + b} L 16 -8 Z`, '#e04848', '#7a1a1a', 2);
  },
  kol: (x, t) => {
    const a = -0.5 + Math.sin(t * 1.5) * 0.4;
    yol(x, 'M -22 0 Q 0 -26 22 0 Z', TAS_KOYU);
    yol(x, `M 0 -10 L ${Math.sin(a) * 50} ${-10 - Math.cos(a) * 50}`, undefined, MADEN, 6);
    elips(x, Math.sin(a) * 52, -10 - Math.cos(a) * 52, 8, 8, '#e04848', '#7a1a1a', 2);
  },
  asansor: (x, t) => {
    const y = -40 - (Math.sin(t) * 0.5 + 0.5) * 70;
    yol(x, `M -40 -230 L -40 ${y} M 40 -230 L 40 ${y}`, undefined, '#9aa3ad', 2);
    yol(x, `M -52 ${y} h 104 v 12 h -104 Z`, '#c7a25a', '#5a4520', 2);
  },
  merdiven: (x) => {
    yol(x, 'M -18 0 L -18 -200 M 18 0 L 18 -200', undefined, AHSAP, 6);
    for (let y = -20; y > -200; y -= 26) yol(x, `M -18 ${y} L 18 ${y}`, undefined, AHSAP, 5);
  },
  testi: (x) => {
    golge(x, 24);
    yol(x, 'M -12 -60 L -12 -52 Q -28 -44 -26 -22 Q -24 0 0 0 Q 24 0 26 -22 Q 28 -44 12 -52 L 12 -60 Z', '#c06a3a', '#5a2a12', 2.5);
    yol(x, 'M 22 -44 Q 40 -36 22 -18', undefined, '#5a2a12', 4);
    yol(x, 'M -20 -26 Q 0 -20 20 -26', undefined, '#4fb3ff', 4);
  },
  sandik: sandikCiz(MADEN, '#9a6234'),
  altinSandik: sandikCiz(ALTIN, '#7a3a1a'),
  yonca: (x, t) => {
    const y = Math.sin(t * 2) * 5;
    hale(x, 0, -30 + y, 70, '#7dff8a', 0.4);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + t * 0.4; elips(x, Math.cos(a) * 13, -30 + y + Math.sin(a) * 13, 12, 9, '#3bb34a', '#1d5e24', 2, a); }
    yol(x, `M 0 ${-30 + y} Q 6 ${-10 + y} 2 ${8 + y}`, undefined, '#1d5e24', 3);
  },
  mektup: (x, t) => {
    x.save(); x.translate(0, Math.sin(t * 2) * 3); x.rotate(-0.12);
    yol(x, 'M -36 -48 h 72 v 46 h -72 Z', '#f3ecd8', '#8a7a5a', 2);
    yol(x, 'M -36 -48 L 0 -22 L 36 -48', undefined, '#8a7a5a', 2);
    elips(x, 0, -24, 7, 7, '#b5483a');
    x.restore();
  },
  kopru: (x, t) => {
    for (let i = 0; i < 6; i++) {
      if (i === 3) continue;
      const d = i === 4 ? Math.sin(t * 9) * 3 : 0;
      yol(x, `M ${-120 + i * 42} ${-4 + d} h 38 v 10 h -38 Z`, AHSAP, AHSAP_KOYU, 2);
    }
    yol(x, 'M -122 -40 Q -60 -10 -4 -36 M 40 -36 Q 90 -12 132 -40', undefined, '#c9b07a', 2);
  },
  ruzgar: (x, t) => {
    yol(x, 'M -36 0 L -30 -14 L 30 -14 L 36 0 Z', TAS_KOYU);
    for (let i = 0; i < 3; i++) {
      const s = (t * 60 + i * 50) % 150;
      x.save(); x.globalAlpha = 1 - s / 150;
      yol(x, `M ${-20 + i * 20} ${-20 - s} q 10 -10 0 -20 q -10 -10 0 -20`, undefined, '#ffffff', 3);
      x.restore();
    }
  },
  bocek: (x, t) => {
    const y = Math.sin(t * 4) * 8, k = Math.abs(Math.sin(t * 18));
    hale(x, 0, -12 + y, 40, '#ffe27a', 0.55);
    elips(x, -10, -22 + y, 12, 6 * k + 2, 'rgba(255,255,255,.6)');
    elips(x, 10, -22 + y, 12, 6 * k + 2, 'rgba(255,255,255,.6)');
    elips(x, 0, -12 + y, 12, 9, '#3a2a1a');
    elips(x, 9, -10 + y, 6, 6, '#ffe27a');
  },
  halka: (x, t) => {
    hale(x, 0, -70, 90, '#ffe14d', 0.3 + Math.sin(t * 3) * 0.1);
    elips(x, 0, -70, 34, 64, undefined, '#ffd21a', 7);
    elips(x, 0, -70, 26, 56, undefined, 'rgba(255,240,160,.6)', 2, t);
  },
  tas: (x) => {
    golge(x, 46);
    yol(x, 'M -44 0 Q -50 -40 -20 -58 Q 14 -70 40 -44 Q 52 -20 44 0 Z', TAS, TAS_KOYU, 3);
    yol(x, 'M -16 -40 Q -4 -46 8 -38', undefined, TAS_KOYU, 2);
  },
  ezici: (x, t) => {
    const y = -150 + Math.max(0, Math.sin(t * 2)) * 90;
    yol(x, `M 0 -260 L 0 ${y - 40}`, undefined, '#7a7f88', 4);
    yol(x, `M -40 ${y - 40} h 80 v 40 h -80 Z`, TAS, TAS_KOYU, 3);
    for (let i = -32; i <= 32; i += 16) yol(x, `M ${i - 6} ${y} l 6 12 l 6 -12`, '#d8dde4');
  },
  zehir: havuz('#5fbf3a', '#c8ff7a'),
  lav: havuz('#ff6a2b', '#ffd27a'),
  su: havuz('#2f8ee8', '#bfe9ff'),
  sal: (x, t) => {
    const y = Math.sin(t * 1.6) * 3;
    elips(x, 0, 6, 80, 12, '#2f8ee8');
    for (let i = -3; i <= 3; i++) elips(x, i * 18, -4 + y, 9, 9, '#a8743f', AHSAP_KOYU, 2);
    yol(x, `M -62 ${-6 + y} L 62 ${-6 + y}`, undefined, '#d8c08a', 2);
  },
  tahterevalli: (x, t) => {
    const a = Math.sin(t * 1.4) * 0.18;
    yol(x, 'M -16 0 L 0 -30 L 16 0 Z', TAS_KOYU);
    x.save(); x.translate(0, -32); x.rotate(a);
    yol(x, 'M -80 -4 h 160 v 8 h -160 Z', AHSAP, AHSAP_KOYU, 2);
    x.restore();
  },
  kapilar: (x, t) => {
    for (const [dx, renk, kenar] of [[-34, '#ff7a3d', '#7a2a10'], [34, '#4fb3ff', '#174e7a']] as const) {
      yol(x, `M ${dx - 24} 0 L ${dx - 24} -70 Q ${dx} -96 ${dx + 24} -70 L ${dx + 24} 0 Z`, '#2a1e2e', kenar, 4);
      hale(x, dx, -44, 34, renk, 0.4 + Math.sin(t * 3 + dx) * 0.1);
      elips(x, dx, -44, 8, 10, renk);
    }
  },
  radyo: (x, t) => {
    yol(x, 'M -26 0 L -26 -36 L 26 -36 L 26 0 Z', '#6b4a8a', '#2e1a40', 2);
    yol(x, 'M 14 -36 L 26 -66', undefined, MADEN, 2);
    elips(x, -8, -18, 10, 10, '#2e1a40'); elips(x, 15, -14, 4, 4, ALTIN);
    for (let i = 1; i <= 2; i++) { x.save(); x.globalAlpha = 0.5 + 0.5 * Math.sin(t * 6 - i); yol(x, `M ${26 + i * 10} -60 a ${i * 8} ${i * 8} 0 0 1 0 16`, undefined, '#c9a6ff', 2); x.restore(); }
  },
  megafon: (x, t) => {
    yol(x, 'M 0 0 L 0 -90', undefined, AHSAP_KOYU, 5);
    yol(x, 'M -6 -100 L 30 -118 L 30 -78 L -6 -92 Z', '#e0e6ee', TAS_KOYU, 2);
    for (let i = 1; i <= 2; i++) { x.save(); x.globalAlpha = 0.5 + 0.5 * Math.sin(t * 6 - i); yol(x, `M ${34 + i * 10} -108 q ${6 + i * 3} 10 0 20`, undefined, '#ffe27a', 2); x.restore(); }
  },
  tuy: (x, t) => {
    x.save(); x.translate(Math.sin(t) * 10, Math.sin(t * 1.7) * 6); x.rotate(0.6 + Math.sin(t) * 0.2);
    yol(x, 'M 0 -40 Q 16 -14 0 20 Q -16 -14 0 -40 Z', '#8a4fd1', '#3e1a6e', 2);
    yol(x, 'M 0 -36 L 0 26', undefined, '#3e1a6e', 2);
    x.restore();
  },
  kazan: (x, t) => {
    elips(x, 0, -30, 54, 36, '#2a2a36', '#111', 3);
    elips(x, 0, -58, 48, 9, '#9cff7a');
    for (let b = 0; b < 4; b++) elips(x, -30 + b * 20, -64 - ((t * 40 + b * 13) % 40), 6, 6, '#9cff7a');
    hale(x, 0, -60, 70, '#9cff7a', 0.25);
  },
  yarik: (x) => {
    yol(x, 'M -26 6 L -10 -2 L -18 -4 L 0 -12 L -4 -4 L 14 -2 L 26 6 Z', '#120a06');
    yol(x, 'M -30 6 L 30 6 L 18 70 L -14 70 Z', '#120a06');
  },
  diken: (x) => {
    for (let i = -3; i <= 3; i++) yol(x, `M ${i * 14 - 7} 0 L ${i * 14} -26 L ${i * 14 + 7} 0 Z`, '#cfd5dc', TAS_KOYU, 1.5);
  },
  ray: (x) => {
    yol(x, 'M -160 -6 L 160 -6', undefined, MADEN, 4);
    for (let i = -150; i <= 150; i += 30) yol(x, `M ${i} -2 L ${i} -10`, undefined, AHSAP_KOYU, 8);
  },
  kulube: (x) => {
    golge(x, 80);
    yol(x, 'M -70 0 L -70 -90 L 70 -90 L 70 0 Z', '#8a5a32', AHSAP_KOYU, 3);
    yol(x, 'M -84 -88 L 0 -150 L 84 -88 Z', '#5a3a22', AHSAP_KOYU, 3);
    yol(x, 'M -18 0 L -18 -54 L 18 -54 L 18 0 Z', '#2a1a10');
    yol(x, 'M 34 -66 h 24 v 22 h -24 Z', '#ffd27a', AHSAP_KOYU, 2);
  },
};

/** Sahnenin dekor nesnelerini çizer. `adim`: şu anki konuşma adımı (nesne `adim`ından önce gizli). */
export function sahneNesneCiz(x: CanvasRenderingContext2D, sahneId: string, adim: number, t: number, en: number, zemin: number) {
  for (const n of sahneNesneleri(sahneId)) {
    if (n.adim !== undefined && adim < n.adim) continue;
    x.save();
    x.translate(n.x * en, zemin - (n.y ?? 0));
    const s = n.boy ?? 1;
    x.scale(s, s);
    CIZ[n.tur](x, t);
    x.restore();
  }
}
