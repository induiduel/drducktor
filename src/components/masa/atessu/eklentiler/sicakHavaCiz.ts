/** Sıcak hava akımı çizimi: yükselen soluk turuncu dalgacıklar ve ısı titreşimi. */
import { SICAK_AD, sicakSutunlar } from '../../../../services/masa/motor/eklentiler/sicakHava';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: SICAK_AD,
  katman: 'arka',
  ciz: (x, h, _d, _renk, zaman) => {
    for (const a of sicakSutunlar(h)) {
      const g = x.createLinearGradient(0, a.y + a.h, 0, a.y);
      g.addColorStop(0, 'rgba(255,140,60,0.28)'); g.addColorStop(1, 'rgba(255,200,120,0)');
      x.fillStyle = g; x.fillRect(a.x, a.y, a.w, a.h);
      x.strokeStyle = 'rgba(255,190,120,0.45)'; x.lineWidth = 0.05;
      for (let i = 0; i < a.w * 2; i++) {
        const sx = a.x + 0.25 + i * 0.5, kay = ((zaman * 1.6 + i * 0.37) % 1) * a.h;
        x.beginPath(); x.moveTo(sx, a.y + a.h - kay);
        x.quadraticCurveTo(sx + 0.15, a.y + a.h - kay - 0.35, sx, a.y + a.h - kay - 0.7); x.stroke();
      }
    }
  },
});
