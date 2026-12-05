/** Ejder kalbi çizimi: kızgın kalp atar; her serinlikle maviye döner, kurtulunca yumuşak turuncu ışır. */
import { KALP_AD, kalpler, type KalpDurum } from '../../../../services/masa/motor/eklentiler/sogutma';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: KALP_AD,
  katman: 'on',
  ciz: (x, h, _d, _renk, zaman, durum) => {
    const s = durum as KalpDurum | undefined;
    kalpler(h).forEach((k, i) => {
      const oran = s ? Math.min(1, s.serin[i] / (k.gerek ?? 3)) : 0, kurtuldu = !!s?.kurtuldu[i];
      const atis = 1 + Math.sin(zaman * (kurtuldu ? 3 : 8)) * 0.06, cx = k.x + 0.5, cy = k.y + 0.5, r = 0.42 * atis;
      x.fillStyle = kurtuldu ? '#ffb057' : `rgb(${Math.round(255 - 150 * oran)},${Math.round(60 + 80 * oran)},${Math.round(40 + 200 * oran)})`;
      x.beginPath();
      x.moveTo(cx, cy + r); x.bezierCurveTo(cx - r * 1.6, cy - r * 0.2, cx - r * 0.6, cy - r * 1.3, cx, cy - r * 0.4);
      x.bezierCurveTo(cx + r * 0.6, cy - r * 1.3, cx + r * 1.6, cy - r * 0.2, cx, cy + r); x.fill();
      if (!kurtuldu) for (let n = 0; n < (k.gerek ?? 3); n++) { x.fillStyle = n < (s?.serin[i] ?? 0) ? '#7fd3ff' : 'rgba(255,255,255,0.25)'; x.fillRect(k.x + 0.1 + n * 0.3, k.y - 0.25, 0.2, 0.12); }
    });
  },
});
