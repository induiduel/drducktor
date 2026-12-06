/**
 * Ateş ve Su — efekt parçacıklarının çizimi (fizik: services/masa/motor/atesSuEfekt.ts).
 * Konumlar kare biriminde; `olcek` kare başına piksel. Renk anahtarı jeton ('--a-kor') ya da doğrudan renk.
 */

import { type Efekt, efektR, efektSaydam } from '../../../services/masa/motor/atesSuEfekt';

type X = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function yildizYolu(x: X, r1: number, r2: number, n: number) {
  x.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i / (n * 2)) * TAU, r = i % 2 ? r2 : r1;
    x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  x.closePath();
}

/** Yumuşak nokta: renk+iç oran başına bir kez 64×64 hazır görsele çizilir, sonra yalnız drawImage
 * (300 parçacıkta kare başına 300+ radial gradient yerine). */
const yumusakBellek = new Map<string, HTMLCanvasElement | OffscreenCanvas>();
function yumusakGorsel(renk: string, ic: number) {
  const k = renk + '|' + ic;
  let g = yumusakBellek.get(k);
  if (!g) {
    const B = 64;
    g = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(B, B) : Object.assign(document.createElement('canvas'), { width: B, height: B });
    const y = g.getContext('2d') as CanvasRenderingContext2D | null;
    if (y) {
      const gr = y.createRadialGradient(B / 2, B / 2, 0, B / 2, B / 2, B / 2);
      gr.addColorStop(0, renk); gr.addColorStop(ic * 0.6, renk); gr.addColorStop(1, 'rgba(0,0,0,0)');
      y.fillStyle = gr; y.fillRect(0, 0, B, B);
    }
    if (yumusakBellek.size > 200) yumusakBellek.clear();
    yumusakBellek.set(k, g);
  }
  return g;
}
function yumusak(x: X, r: number, renk: string, ic = 0.9) {
  x.drawImage(yumusakGorsel(renk, ic), -r, -r, r * 2, r * 2);
}

/** Tek sözde rastgele (parçacık başına sabit desen) */
const sr = (i: number) => { const v = Math.sin(i * 91.7 + 47.3) * 43758.5453; return v - Math.floor(v); };

export function efektCiz(x: X, liste: readonly Efekt[], olcek: number, renk: (j: string) => string) {
  const coz = (c: string) => (c.startsWith('--') ? renk(c) : c);
  x.save();
  for (const e of liste) {
    const a = efektSaydam(e);
    if (a <= 0.01) continue;
    const r = Math.max(0.5, efektR(e) * olcek), c = coz(e.renk);
    x.save();
    x.translate(e.x * olcek, e.y * olcek);
    x.globalAlpha = a;
    switch (e.tur) {
      case 'kivilcim': {
        x.globalCompositeOperation = 'lighter';
        yumusak(x, r * 3, c, 0.5);
        x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, r * 0.7, 0, TAU); x.fill();
        // kısa iz
        x.strokeStyle = c; x.lineWidth = r; x.lineCap = 'round';
        x.beginPath(); x.moveTo(0, 0); x.lineTo(-e.vx * olcek * 0.03, -e.vy * olcek * 0.03); x.stroke();
        break;
      }
      case 'buhar':
      case 'duman': {
        x.globalAlpha = a * (e.tur === 'buhar' ? 0.6 : 0.45);
        const tom = e.tur === 'buhar' ? 3 : 2;
        for (let i = 0; i < tom; i++) {
          x.save(); x.translate(Math.cos(e.faz + i * 2.1) * r * 0.35, Math.sin(e.faz * 0.8 + i * 2.1) * r * 0.25);
          yumusak(x, r * (0.8 + i * 0.15), c, 0.7);
          x.restore();
        }
        break;
      }
      case 'damlacik': {
        const v = Math.hypot(e.vx, e.vy), uz = 1 + Math.min(2, v * 0.25);
        x.rotate(Math.atan2(e.vy, e.vx) - Math.PI / 2);
        x.fillStyle = c;
        x.beginPath();
        x.moveTo(0, -r * uz * 1.6);
        x.bezierCurveTo(r * 0.5, -r * uz, r, -r * 0.2, r, 0);
        x.arc(0, 0, r, 0, Math.PI);
        x.bezierCurveTo(-r, -r * 0.2, -r * 0.5, -r * uz, 0, -r * uz * 1.6);
        x.fill();
        x.fillStyle = 'rgba(255,255,255,0.7)'; x.beginPath(); x.arc(-r * 0.35, -r * 0.1, r * 0.3, 0, TAU); x.fill();
        break;
      }
      case 'toz': {
        x.globalAlpha = a * 0.7;
        yumusak(x, r, c, 0.8);
        break;
      }
      case 'kopuk': {
        x.fillStyle = c; x.globalAlpha = a * 0.25; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill();
        x.globalAlpha = a; x.strokeStyle = c; x.lineWidth = Math.max(1, r * 0.22); x.stroke();
        x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.arc(-r * 0.35, -r * 0.35, r * 0.25, 0, TAU); x.fill();
        break;
      }
      case 'halka': {
        x.strokeStyle = c; x.lineWidth = Math.max(1.5, olcek * 0.08 * (1 - (1 - e.om / e.omMax)) + 1);
        x.shadowColor = c; x.shadowBlur = olcek * 0.2;
        x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke();
        x.globalAlpha = a * 0.15; x.fillStyle = c; x.fill();
        break;
      }
      case 'yaprak': {
        x.rotate(e.aci); x.scale(1, 0.6 + 0.4 * Math.abs(Math.cos(e.faz * 3)));
        x.fillStyle = c; x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = Math.max(0.8, r * 0.12);
        x.beginPath(); x.moveTo(-r * 1.3, 0); x.quadraticCurveTo(0, -r * 1.1, r * 1.3, 0); x.quadraticCurveTo(0, r * 1.1, -r * 1.3, 0);
        x.fill(); x.stroke();
        x.beginPath(); x.moveTo(-r, 0); x.lineTo(r, 0); x.stroke();
        break;
      }
      case 'kar': {
        x.rotate(e.faz * 0.8);
        yumusak(x, r * 1.8, 'rgba(255,255,255,0.5)', 0.4);
        x.strokeStyle = c; x.lineWidth = Math.max(0.8, r * 0.3); x.lineCap = 'round';
        x.beginPath();
        for (let i = 0; i < 3; i++) { const q = (i / 3) * Math.PI; x.moveTo(Math.cos(q) * r * 1.3, Math.sin(q) * r * 1.3); x.lineTo(-Math.cos(q) * r * 1.3, -Math.sin(q) * r * 1.3); }
        x.stroke();
        break;
      }
      case 'yildiz': {
        x.rotate(e.aci);
        const n = sr(e.omMax * 100) > 0.5 ? 5 : 4;
        x.globalCompositeOperation = 'lighter';
        yumusak(x, r * 2.4, c, 0.3);
        x.globalCompositeOperation = 'source-over';
        yildizYolu(x, r * 1.4, r * (n === 4 ? 0.45 : 0.6), n);
        x.fillStyle = c; x.fill();
        x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = Math.max(0.6, r * 0.15); x.stroke();
        break;
      }
      case 'murekkep': {
        x.fillStyle = c;
        x.beginPath();
        for (let i = 0; i <= 8; i++) {
          const q = (i / 8) * TAU, rr = r * (0.8 + 0.3 * Math.sin(q * 3 + e.faz * 2 + e.r * 40));
          if (i === 0) x.moveTo(Math.cos(q) * rr, Math.sin(q) * rr); else x.lineTo(Math.cos(q) * rr, Math.sin(q) * rr);
        }
        x.closePath(); x.fill();
        x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.arc(-r * 0.3, -r * 0.3, r * 0.2, 0, TAU); x.fill();
        break;
      }
      case 'simsek': {
        x.rotate(Math.atan2(e.vy, e.vx));
        x.globalCompositeOperation = 'lighter';
        const L = r * 2.4, tohum = Math.floor(e.faz * 30) + e.omMax * 100;
        x.beginPath(); x.moveTo(-L / 2, 0);
        for (let i = 1; i < 5; i++) x.lineTo(-L / 2 + (L * i) / 5, (sr(tohum + i) - 0.5) * r * 0.9);
        x.lineTo(L / 2, 0);
        x.lineCap = 'round'; x.lineJoin = 'round';
        x.strokeStyle = c; x.lineWidth = Math.max(2, r * 0.35); x.shadowColor = c; x.shadowBlur = r; x.stroke();
        x.strokeStyle = '#fff'; x.lineWidth = Math.max(1, r * 0.12); x.shadowBlur = 0; x.stroke();
        break;
      }
      case 'kul': {
        x.rotate(e.faz * 2 + e.r * 50);
        x.fillStyle = c; x.fillRect(-r, -r * 0.6, r * 2, r * 1.2);
        const n = 0.5 + 0.5 * Math.sin(e.faz * 6 + e.r * 80);
        x.globalCompositeOperation = 'lighter';
        x.strokeStyle = `rgba(255,${130 + 80 * n | 0},40,${0.4 + 0.6 * n})`; x.lineWidth = Math.max(0.6, r * 0.3);
        x.strokeRect(-r, -r * 0.6, r * 2, r * 1.2);
        break;
      }
    }
    x.restore();
  }
  x.restore();
}
