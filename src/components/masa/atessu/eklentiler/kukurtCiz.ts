/** Kükürt kabarcığı çizimi: sarı kabarcık şişer, patlama anında halka ve damlacıklar. */
import { KUKURT_AD, KUKURT_PATLAMA, kukurtEvre, kukurtler, type KukurtDurum } from '../../../../services/masa/motor/eklentiler/kukurt';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: KUKURT_AD,
  katman: 'arka',
  ciz: (x, h, d, _renk, _zaman, durum) => {
    const s = durum as KukurtDurum | undefined;
    kukurtler(h).forEach((k, i) => {
      const e = s?.evre[i] ?? kukurtEvre(k, d.t), cx = k.x + 0.5, ty = k.y + 1;
      if (e < KUKURT_PATLAMA) {
        const p = e / KUKURT_PATLAMA;
        x.strokeStyle = `rgba(230,220,60,${1 - p})`; x.lineWidth = 0.08;
        x.beginPath(); x.arc(cx, ty - 0.3, 0.3 + p * 0.9, 0, Math.PI * 2); x.stroke();
        x.fillStyle = 'rgba(240,230,90,0.8)';
        for (let n = 0; n < 5; n++) x.fillRect(cx + Math.cos(n * 1.3) * p * 1.1, ty - 0.4 - p * 1.4 - n * 0.1, 0.1, 0.1);
        return;
      }
      const r = 0.12 + 0.38 * ((e - KUKURT_PATLAMA) / (1 - KUKURT_PATLAMA));
      x.fillStyle = 'rgba(214,200,40,0.75)'; x.beginPath(); x.arc(cx, ty - r, r, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(255,255,200,0.7)'; x.beginPath(); x.arc(cx - r * 0.35, ty - r * 1.35, r * 0.2, 0, Math.PI * 2); x.fill();
    });
  },
});
