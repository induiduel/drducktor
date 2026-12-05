/** Donan akıntı çizimi: donuk sütunlarda suyun üstüne buz kabuğu; çözülmeye yakın çatlar ve yanıp söner. */
import { BUZ_AD, BUZ_UYARI, buzEvre, buzlar } from '../../../../services/masa/motor/eklentiler/donanAkinti';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: BUZ_AD,
  katman: 'on',
  ciz: (x, h, d, _renk, zaman) => {
    for (const b of buzlar(h)) {
      const e = buzEvre(b, d.t);
      if (e >= 0.5) continue;
      const uyari = e > 0.5 - BUZ_UYARI && Math.floor(zaman * 8) % 2 === 0;
      for (let i = b.x; i < b.x + b.w; i++) for (let j = 0; j < h.y; j++) {
        if (h.hucre[j]?.[i] !== 'W' || h.hucre[j - 1]?.[i] === 'W') continue;
        x.globalAlpha = uyari ? 0.45 : 0.85; x.fillStyle = '#dff4ff'; x.fillRect(i, j + 0.22, 1.002, 0.2);
        x.strokeStyle = '#9fd0ee'; x.lineWidth = 0.04; x.beginPath(); x.moveTo(i + 0.2, j + 0.25); x.lineTo(i + 0.5, j + 0.38); x.lineTo(i + 0.8, j + 0.27); x.stroke();
      }
    }
    x.globalAlpha = 1;
  },
});
