/** Sıçrama Özü çizimi: yanıkken nabız atan ışık küresi, sönükken soluk halka ve dolan yay. */
import { OZ_AD, OZ_BEKLE, OZ_R, type OzBolum, type OzDurum } from '../../../../services/masa/motor/eklentiler/sicramaOzu';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: OZ_AD,
  katman: 'arka',
  ciz: (x, h, _d, renk, zaman, durum) => {
    const s = durum as OzDurum | undefined, liste = (h.bolum as OzBolum).ozler ?? [];
    liste.forEach((o, i) => {
      const cx = o.x + 0.5, cy = o.y + 0.5 + Math.sin(zaman * 2 + i) * 0.06, bekle = s?.bekle[i] ?? 0;
      if (bekle > 0) {
        x.globalAlpha = 0.35; x.strokeStyle = renk('--a-isik'); x.lineWidth = 0.05;
        x.beginPath(); x.arc(cx, cy, OZ_R, -Math.PI / 2, -Math.PI / 2 + (1 - bekle / OZ_BEKLE) * Math.PI * 2); x.stroke();
        x.globalAlpha = 1; return;
      }
      const nabiz = 1 + Math.sin(zaman * 5 + i) * 0.08, r = OZ_R * nabiz;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r * 1.8);
      g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, renk('--a-isik')); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r * 1.8, 0, Math.PI * 2); x.fill();
      x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 0.04;
      x.beginPath(); x.moveTo(cx, cy - r * 0.45); x.lineTo(cx, cy + r * 0.35); x.moveTo(cx - r * 0.3, cy - r * 0.15); x.lineTo(cx, cy - r * 0.45); x.lineTo(cx + r * 0.3, cy - r * 0.15); x.stroke();
    });
  },
});
