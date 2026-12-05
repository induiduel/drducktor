/** Lav sörfü çizimi: akış yönünde kayan parlak çizgiler ve şeritte binilen obsidyen tahtalar. */
import { SORF_AD, sorflar, type SorfDurum } from '../../../../services/masa/motor/eklentiler/lavSorfu';
import { KAR_G, KAR_Y } from '../../../../services/masa/motor/atesSuFizik';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: SORF_AD,
  katman: 'on',
  ciz: (x, h, d, _renk, zaman, durum) => {
    const s = durum as SorfDurum | undefined;
    for (const a of sorflar(h)) {
      const yon = Math.sign(a.dx) || 1;
      x.strokeStyle = 'rgba(255,230,140,0.5)'; x.lineWidth = 0.05;
      for (let i = 0; i < a.w; i += 1.5) {
        const kay = ((zaman * Math.abs(a.dx) * 0.4 + i / a.w) % 1) * a.w;
        const sx = yon > 0 ? a.x + kay : a.x + a.w - kay;
        x.beginPath(); x.moveTo(sx, a.y + a.h - 0.25); x.lineTo(sx + yon * 0.6, a.y + a.h - 0.25); x.stroke();
      }
    }
    [d.ates, d.su].forEach((k, n) => {
      if (!s || s.icinde[n] < 0 || k.olu) return;
      x.fillStyle = '#2a2030'; x.fillRect(k.x - 0.15, k.y + KAR_Y - 0.02, KAR_G + 0.3, 0.14);
      x.fillStyle = 'rgba(255,120,60,0.8)'; x.fillRect(k.x - 0.15, k.y + KAR_Y + 0.1, KAR_G + 0.3, 0.03);
    });
  },
});
