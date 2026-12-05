/** Ejder kemiği köprüsü çizimi: kemik boğumları; ikisi birden üstündeyken çatırdar, kırılınca parçalar. */
import { KEMIK_AD, kemikler, kopruUstunde, type KemikDurum } from '../../../../services/masa/motor/eklentiler/kemikKopru';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: KEMIK_AD,
  katman: 'on',
  ciz: (x, h, d, _renk, zaman, durum) => {
    const s = durum as KemikDurum | undefined;
    kemikler(h).forEach((o, i) => {
      if (s?.kirik[i]) { // kırık uçlar
        x.fillStyle = 'rgba(235,225,200,0.6)'; x.fillRect(o.x - 0.3, o.y + 0.2, 0.4, 0.2); x.fillRect(o.x + o.w - 0.1, o.y + 0.2, 0.4, 0.2);
        return;
      }
      const titre = kopruUstunde(d.ates, o) || kopruUstunde(d.su, o) ? Math.sin(zaman * 40) * 0.02 : 0;
      x.fillStyle = '#efe6cf';
      x.fillRect(o.x, o.y + 0.15 + titre, o.w, 0.3);
      for (let k = 0; k <= o.w; k++) { x.beginPath(); x.arc(o.x + k, o.y + 0.3 + titre, 0.2, 0, Math.PI * 2); x.fill(); }
      x.strokeStyle = 'rgba(120,100,70,0.5)'; x.lineWidth = 0.04;
      for (let k = 0.5; k < o.w; k += 1) { x.beginPath(); x.moveTo(o.x + k, o.y + 0.18); x.lineTo(o.x + k, o.y + 0.42); x.stroke(); }
    });
  },
});
