/** Eğik güverte çizimi: yatık tahta çizgileri ve kayma yönünü gösteren soluk oklar. */
import { GUVERTE_AD, guverteler } from '../../../../services/masa/motor/eklentiler/egikGuverte';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: GUVERTE_AD,
  katman: 'arka',
  ciz: (x, h, _d, _renk, zaman) => {
    for (const g of guverteler(h)) {
      const egim = g.yon * 0.18;
      x.strokeStyle = 'rgba(120,80,40,0.55)'; x.lineWidth = 0.06;
      for (let i = 0; i < g.w; i += 0.5) { x.beginPath(); x.moveTo(g.x + i, g.y + g.h - egim); x.lineTo(g.x + i + 0.5, g.y + g.h + egim); x.stroke(); }
      x.fillStyle = 'rgba(255,230,180,0.35)';
      const kay = ((zaman * 1.2) % 1) * g.yon;
      for (let i = 0.5; i < g.w; i += 2) {
        const ax = g.x + i + kay, ay = g.y + g.h - 0.45;
        x.beginPath(); x.moveTo(ax + g.yon * 0.3, ay); x.lineTo(ax - g.yon * 0.1, ay - 0.18); x.lineTo(ax - g.yon * 0.1, ay + 0.18); x.fill();
      }
    }
  },
});
