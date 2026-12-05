/** Yosun çizimi: dalgalanan uzun yosun şeritleri; yanan küme kararır ve yavaşça yeniden büyür. */
import { YOSUN_AD, YOSUN_BEKLE, yosunlar, type YosunDurum } from '../../../../services/masa/motor/eklentiler/yosun';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: YOSUN_AD,
  katman: 'on',
  ciz: (x, h, _d, _renk, zaman, durum) => {
    const s = durum as YosunDurum | undefined;
    yosunlar(h).forEach((y, n) => {
      const yanik = s?.yanik[n] ?? 0, boy = yanik ? 1 - yanik / YOSUN_BEKLE : 1;
      x.strokeStyle = yanik ? 'rgba(60,50,30,0.6)' : 'rgba(60,160,80,0.75)'; x.lineWidth = 0.09; x.lineCap = 'round';
      for (let i = 0.25; i < y.w; i += 0.4) {
        const tx = y.x + i, alt = y.y + y.h, ust = alt - y.h * boy * (0.7 + 0.3 * Math.sin(i * 7));
        x.beginPath(); x.moveTo(tx, alt);
        x.quadraticCurveTo(tx + Math.sin(zaman * 1.6 + i * 2) * 0.3, (alt + ust) / 2, tx + Math.sin(zaman * 1.6 + i * 2 + 1) * 0.2, ust); x.stroke();
      }
    });
  },
});
