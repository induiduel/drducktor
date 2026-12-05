/** Gölge bulutu çizimi: süzülen gri-mavi bulutçuklar; Damla'nın çevresinde, süre bitmeye yakın yanıp sönen serin bulut. */
import { BULUT_AD, BULUT_BEKLE, BULUT_R, bulutlar, type BulutDurum } from '../../../../services/masa/motor/eklentiler/golgeBulutu';
import { KAR_G } from '../../../../services/masa/motor/atesSuFizik';
import { cizimKaydet } from '../atesSuCizimEklenti';

function bulut(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, a: number) {
  x.fillStyle = `rgba(150,170,200,${0.55 * a})`;
  for (const [ox, oy, rr] of [[-0.45, 0.1, 0.6], [0, -0.15, 0.75], [0.45, 0.1, 0.6]]) { x.beginPath(); x.arc(cx + ox * r, cy + oy * r, rr * r, 0, Math.PI * 2); x.fill(); }
}

cizimKaydet({
  ad: BULUT_AD,
  katman: 'on',
  ciz: (x, h, d, _renk, zaman, durum) => {
    const s = durum as BulutDurum | undefined;
    bulutlar(h).forEach((o, i) => {
      const bekle = s?.bekle[i] ?? 0, cx = o.x + 0.5, cy = o.y + 0.5 + Math.sin(zaman * 1.5 + i) * 0.08;
      bulut(x, cx, cy, bekle > 0 ? BULUT_R * (1 - bekle / BULUT_BEKLE) * 0.8 + 0.05 : BULUT_R, bekle > 0 ? 0.5 : 1);
    });
    if (s && s.golge > 0 && !d.su.olu && !(s.golge < 60 && Math.floor(zaman * 8) % 2 === 0)) bulut(x, d.su.x + KAR_G / 2, d.su.y - 0.1, 0.55, 0.8);
  },
});
