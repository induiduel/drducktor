/**
 * Bölüm süsleri (`suslar`): yalnız görünüm, fiziğe girmez. Tema içi küçük ögeler (ot, mantar, kristal, zincir, fener, çiçek,
 * sarkıt, kemik) haritaya canlılık katar. Arka katmanda (karakterlerin ardında) çizilir; hafifçe kıpırdar.
 */
import type { AtesSuBolum, SusTur } from '../../../../services/masa/motor/atesSuBolumler';
import { cizimKaydet } from '../atesSuCizimEklenti';

type Ciz = (x: CanvasRenderingContext2D, cx: number, taban: number, t: number, tohum: number) => void;

const yaprak = (x: CanvasRenderingContext2D, cx: number, taban: number, egim: number, boy: number) => {
  x.beginPath(); x.moveTo(cx, taban); x.quadraticCurveTo(cx + egim * 0.5, taban - boy * 0.6, cx + egim, taban - boy); x.stroke();
};

const CIZ: Record<SusTur, Ciz> = {
  ot: (x, cx, taban, t, k) => {
    x.strokeStyle = '#5fa648'; x.lineWidth = 0.06; x.lineCap = 'round';
    const s = Math.sin(t * 1.6 + k) * 0.06;
    for (const [d, b] of [[-0.22, 0.32], [-0.05, 0.45], [0.12, 0.38], [0.26, 0.26]]) yaprak(x, cx + d, taban, d * 0.6 + s, b);
  },
  cicek: (x, cx, taban, t, k) => {
    x.strokeStyle = '#4f9a3c'; x.lineWidth = 0.05; yaprak(x, cx, taban, Math.sin(t * 1.3 + k) * 0.05, 0.42);
    x.fillStyle = k % 2 ? '#f3c34a' : '#e86a8e';
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; x.beginPath(); x.arc(cx + Math.cos(a) * 0.08, taban - 0.44 + Math.sin(a) * 0.08, 0.06, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#fff3c0'; x.beginPath(); x.arc(cx, taban - 0.44, 0.045, 0, Math.PI * 2); x.fill();
  },
  mantar: (x, cx, taban, _t, k) => {
    x.fillStyle = '#efe3c8'; x.fillRect(cx - 0.05, taban - 0.22, 0.1, 0.22);
    x.fillStyle = k % 2 ? '#c8453a' : '#b0703a';
    x.beginPath(); x.ellipse(cx, taban - 0.22, 0.2, 0.13, 0, Math.PI, 0); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.8)';
    for (const d of [-0.09, 0.05]) { x.beginPath(); x.arc(cx + d, taban - 0.28, 0.025, 0, Math.PI * 2); x.fill(); }
  },
  kristal: (x, cx, taban, t, k) => {
    const p = 0.55 + Math.sin(t * 2 + k) * 0.2;
    x.fillStyle = k % 2 ? `rgba(140,200,255,${p})` : `rgba(200,140,255,${p})`;
    for (const [d, b, w] of [[-0.14, 0.32, 0.1], [0, 0.5, 0.13], [0.15, 0.36, 0.1]]) {
      x.beginPath(); x.moveTo(cx + d - w, taban); x.lineTo(cx + d, taban - b); x.lineTo(cx + d + w, taban); x.closePath(); x.fill();
    }
    x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 0.02; x.beginPath(); x.moveTo(cx, taban); x.lineTo(cx, taban - 0.5); x.stroke();
  },
  fener: (x, cx, taban, t, k) => {
    const isik = 0.25 + Math.sin(t * 3 + k) * 0.08;
    const g = x.createRadialGradient(cx, taban - 0.55, 0, cx, taban - 0.55, 0.9);
    g.addColorStop(0, `rgba(255,200,90,${isik})`); g.addColorStop(1, 'rgba(255,200,90,0)');
    x.fillStyle = g; x.fillRect(cx - 0.9, taban - 1.45, 1.8, 1.8);
    x.fillStyle = '#4a3a2a'; x.fillRect(cx - 0.03, taban - 0.4, 0.06, 0.4);
    x.fillStyle = '#ffd27a'; x.fillRect(cx - 0.12, taban - 0.68, 0.24, 0.28);
    x.strokeStyle = '#4a3a2a'; x.lineWidth = 0.04; x.strokeRect(cx - 0.12, taban - 0.68, 0.24, 0.28);
  },
  zincir: (x, cx, tavan, t, k) => {
    const s = Math.sin(t * 1.2 + k) * 0.05;
    x.strokeStyle = '#8a8f99'; x.lineWidth = 0.035;
    for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(cx + s * i, tavan + 0.12 + i * 0.16, i % 2 ? 0.035 : 0.06, 0.09, 0, 0, Math.PI * 2); x.stroke(); }
  },
  sarkit: (x, cx, tavan, _t, k) => {
    x.fillStyle = k % 2 ? '#7d6f62' : '#6a5e54';
    for (const [d, b] of [[-0.18, 0.3], [0.02, 0.5], [0.2, 0.25]]) { x.beginPath(); x.moveTo(cx + d - 0.09, tavan); x.lineTo(cx + d, tavan + b); x.lineTo(cx + d + 0.09, tavan); x.fill(); }
  },
  kemik: (x, cx, taban) => {
    x.strokeStyle = '#e8dfc8'; x.lineWidth = 0.07; x.lineCap = 'round';
    x.beginPath(); x.moveTo(cx - 0.22, taban - 0.06); x.lineTo(cx + 0.22, taban - 0.12); x.stroke();
    x.fillStyle = '#e8dfc8';
    for (const [a, b] of [[-0.24, -0.06], [0.24, -0.12]]) { x.beginPath(); x.arc(cx + a, taban + b, 0.06, 0, Math.PI * 2); x.fill(); }
  },
};
/** tavana asılanlar: karenin üstünden aşağı sarkar */
const ASILI: SusTur[] = ['zincir', 'sarkit'];

cizimKaydet({
  ad: 'suslar',
  katman: 'arka',
  ciz: (x, h, _d, _renk, zaman) => {
    const suslar = (h.bolum as AtesSuBolum).suslar;
    if (!suslar?.length) return;
    suslar.forEach((s, i) => {
      const f = CIZ[s.tur];
      if (f) f(x, s.x + 0.5, ASILI.includes(s.tur) ? s.y : s.y + 1, zaman, i);
    });
  },
});
