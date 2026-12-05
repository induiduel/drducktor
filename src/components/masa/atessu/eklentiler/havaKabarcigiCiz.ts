/** Hava kabarcığı çizimi: süzülen saydam küreler; Kor'un çevresinde, süre bitmeye yakın yanıp sönen hava küresi. */
import { HAVA_AD, HAVA_BEKLE, HAVA_R, type HavaBolum, type HavaDurum } from '../../../../services/masa/motor/eklentiler/havaKabarcigi';
import { KAR_G, KAR_Y } from '../../../../services/masa/motor/atesSuFizik';
import { cizimKaydet } from '../atesSuCizimEklenti';

function kure(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, saydam: number) {
  const g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, `rgba(255,255,255,${0.55 * saydam})`); g.addColorStop(0.7, `rgba(170,225,255,${0.18 * saydam})`); g.addColorStop(1, `rgba(200,240,255,${0.6 * saydam})`);
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  x.strokeStyle = `rgba(255,255,255,${0.8 * saydam})`; x.lineWidth = 0.04; x.stroke();
  x.fillStyle = `rgba(255,255,255,${0.9 * saydam})`; x.beginPath(); x.arc(cx - r * 0.35, cy - r * 0.4, r * 0.14, 0, Math.PI * 2); x.fill();
}

cizimKaydet({
  ad: HAVA_AD,
  katman: 'on',
  ciz: (x, h, d, _renk, zaman, durum) => {
    const s = durum as HavaDurum | undefined, liste = (h.bolum as HavaBolum).kabarciklar ?? [];
    liste.forEach((o, i) => {
      const bekle = s?.bekle[i] ?? 0, cx = o.x + 0.5, cy = o.y + 0.5 + Math.sin(zaman * 1.8 + i) * 0.08;
      if (bekle > 0) { // kaynak: yeniden şişen küçük kabarcık
        kure(x, cx, cy, HAVA_R * (1 - bekle / HAVA_BEKLE) * 0.8 + 0.05, 0.5);
        return;
      }
      kure(x, cx, cy, HAVA_R * (1 + Math.sin(zaman * 4 + i) * 0.05), 1);
    });
    if (s && s.hava > 0 && !d.ates.olu) {
      const son = s.hava < 60 && Math.floor(zaman * 8) % 2 === 0;
      if (!son) kure(x, d.ates.x + KAR_G / 2, d.ates.y + KAR_Y / 2, 0.62, 0.8);
    }
  },
});
