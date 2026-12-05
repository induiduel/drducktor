/** Akıntı çizimi: şeridin içinde akış yönünde kayan oklar ve kabarcık çizgileri. */
import { AKINTI_AD, akintilar } from '../../../../services/masa/motor/eklentiler/akinti';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: AKINTI_AD,
  katman: 'arka',
  ciz: (x, h, _d, _renk, zaman) => {
    for (const a of akintilar(h)) {
      const yon = Math.sign(a.dx) || 1;
      x.fillStyle = 'rgba(120,200,255,0.12)'; x.fillRect(a.x, a.y, a.w, a.h);
      x.fillStyle = 'rgba(200,240,255,0.5)';
      const kay = (zaman * Math.abs(a.dx) * 0.5) % 2;
      for (let j = 0.5; j < a.h; j += 1) for (let i = 0; i < a.w + 2; i += 2) {
        const ax = yon > 0 ? a.x + ((i + kay) % (a.w + 0.01)) : a.x + a.w - ((i + kay) % (a.w + 0.01)), ay = a.y + j;
        x.beginPath(); x.moveTo(ax + yon * 0.25, ay); x.lineTo(ax - yon * 0.15, ay - 0.15); x.lineTo(ax - yon * 0.15, ay + 0.15); x.fill();
      }
    }
  },
});
