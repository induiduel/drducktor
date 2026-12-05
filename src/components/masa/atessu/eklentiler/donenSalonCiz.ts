/** Dönen salon çizimi: bölümün tepesinde her salon için dönen bir inci çark ve açık/kapalı göstergesi. */
import { SALON_AD, salonlar, type SalonDurum } from '../../../../services/masa/motor/eklentiler/donenSalon';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: SALON_AD,
  katman: 'on',
  ciz: (x, h, d, _renk, _zaman, durum) => {
    const s = durum as SalonDurum | undefined;
    salonlar(h).forEach((sl, i) => {
      const cx = 1.6 + i * 1.4, cy = 1.5, a = ((d.t / 60) / sl.periyot + (sl.faz ?? 0)) * Math.PI * 2;
      x.strokeStyle = '#f3e9ff'; x.lineWidth = 0.06; x.beginPath(); x.arc(cx, cy, 0.45, 0, 7); x.stroke();
      for (let k = 0; k < 4; k++) { const b = a + (k * Math.PI) / 2; x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(cx + Math.cos(b) * 0.45, cy + Math.sin(b) * 0.45, 0.09, 0, 7); x.fill(); }
      x.fillStyle = s?.acik[i] ? '#7dffb0' : '#ff7d8a'; x.beginPath(); x.arc(cx, cy, 0.16, 0, 7); x.fill();
    });
  },
});
