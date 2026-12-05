/** Düşen kaya çizimi: tepede sallanan kaya ve yerdeki uyarı gölgesi; düşerken iri kızıl kaya. */
import { KAYA_AD, KAYA_BOY, kayaEvre, kayalar, kayaY, type KayaDurum } from '../../../../services/masa/motor/eklentiler/dusenKaya';
import { cizimKaydet } from '../atesSuCizimEklenti';

const kaya = (x: CanvasRenderingContext2D, kx: number, ky: number) => {
  x.fillStyle = '#9a4a32'; x.beginPath();
  x.moveTo(kx + 0.1, ky + KAYA_BOY * 0.6); x.lineTo(kx + 0.25, ky + 0.05); x.lineTo(kx + 0.7, ky); x.lineTo(kx + 0.9, ky + 0.45); x.lineTo(kx + 0.7, ky + KAYA_BOY); x.lineTo(kx + 0.25, ky + KAYA_BOY); x.closePath(); x.fill();
  x.fillStyle = 'rgba(255,200,160,0.35)'; x.fillRect(kx + 0.3, ky + 0.12, 0.25, 0.1);
};

cizimKaydet({
  ad: KAYA_AD,
  katman: 'on',
  ciz: (x, h, d, _renk, zaman, durum) => {
    const s = durum as KayaDurum | undefined;
    kayalar(h).forEach((k, i) => {
      const e = kayaEvre(k, d.t), y = s?.y[i] ?? kayaY(k, d.t);
      if (y !== null) { kaya(x, k.x, y); return; }
      if (e < 0.5) {
        kaya(x, k.x + Math.sin(zaman * 20) * (e > 0.35 ? 0.06 : 0.01), k.ust);
        x.fillStyle = `rgba(0,0,0,${0.15 + e * 0.5})`; x.beginPath(); x.ellipse(k.x + 0.5, k.alt + 0.95, 0.4, 0.08, 0, 0, Math.PI * 2); x.fill();
      } else { // dağılan parçalar
        const p = (e - 0.7) / 0.3;
        x.fillStyle = `rgba(154,74,50,${1 - p})`;
        for (let n = 0; n < 4; n++) x.fillRect(k.x + 0.4 + (n - 1.5) * p * 0.8, k.alt + 0.8 - Math.sin(p * Math.PI) * 0.4, 0.15, 0.15);
      }
    });
  },
});
