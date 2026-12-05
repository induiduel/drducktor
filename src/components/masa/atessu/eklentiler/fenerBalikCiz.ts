/** Fener balığı çizimi: yüzen balık ve alnındaki parlayan fener; ışığı karanlığa oyulur (isiklar). Fosforlu karakter hafif parlar. */
import { balikX, FENER_AD, FENER_R, fenerBaliklari, type FenerDurum } from '../../../../services/masa/motor/eklentiler/fenerBalik';
import { KAR_G, KAR_Y } from '../../../../services/masa/motor/atesSuFizik';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: FENER_AD,
  katman: 'on',
  ciz: (x, h, d, _renk, zaman, durum) => {
    const s = durum as FenerDurum | undefined;
    fenerBaliklari(h).forEach((b, i) => {
      const bx = s?.x[i] ?? balikX(b, d.t), by = b.y + 0.5 + Math.sin(zaman * 2 + i) * 0.1;
      const yon = Math.sin(((d.t / 60) / b.periyot + (b.faz ?? 0)) * Math.PI * 2) >= 0 ? 1 : -1;
      x.fillStyle = '#3a4a6a'; x.beginPath(); x.ellipse(bx, by, 0.42, 0.26, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(bx - yon * 0.35, by); x.lineTo(bx - yon * 0.7, by - 0.22); x.lineTo(bx - yon * 0.7, by + 0.22); x.fill();
      x.strokeStyle = '#3a4a6a'; x.lineWidth = 0.05; x.beginPath(); x.moveTo(bx + yon * 0.2, by - 0.2); x.quadraticCurveTo(bx + yon * 0.5, by - 0.7, bx + yon * 0.6, by - 0.45); x.stroke();
      x.fillStyle = '#d8ffb0'; x.beginPath(); x.arc(bx + yon * 0.6, by - 0.45, 0.11 + Math.sin(zaman * 6) * 0.02, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(bx + yon * 0.2, by - 0.06, 0.06, 0, 7); x.fill();
    });
    if (s) [d.ates, d.su].forEach((k, n) => {
      if (!s.fosfor[n] || k.olu) return;
      x.globalAlpha = 0.35; x.fillStyle = '#c8ff9a'; x.beginPath(); x.arc(k.x + KAR_G / 2, k.y + KAR_Y / 2, 0.6, 0, 7); x.fill(); x.globalAlpha = 1;
    });
  },
  isiklar: (h, d, durum) => {
    const s = durum as FenerDurum | undefined;
    const l = fenerBaliklari(h).map((b, i) => ({ x: s?.x[i] ?? balikX(b, d.t), y: b.y + 0.1, r: FENER_R }));
    if (s) [d.ates, d.su].forEach((k, n) => { if (s.fosfor[n] && !k.olu) l.push({ x: k.x + KAR_G / 2, y: k.y + KAR_Y / 2, r: 2.4 }); });
    return l;
  },
});
