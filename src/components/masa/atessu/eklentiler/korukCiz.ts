/** Körük çizimi: üflerken yöne giden rüzgâr çizgileri, dolarken soluk. */
import { KORUK_AD, koruklar, korukUfler, type KorukDurum } from '../../../../services/masa/motor/eklentiler/koruk';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: KORUK_AD,
  katman: 'arka',
  ciz: (x, h, d, _renk, zaman, durum) => {
    const s = durum as KorukDurum | undefined;
    koruklar(h).forEach((k, i) => {
      const ufler = s?.ufluyor[i] ?? korukUfler(k, d.t), yon = Math.sign(k.dx) || 1;
      x.strokeStyle = ufler ? 'rgba(255,240,220,0.55)' : 'rgba(255,240,220,0.12)'; x.lineWidth = 0.05;
      for (let j = 0; j < k.h * 2; j++) {
        const kay = ((zaman * (ufler ? 2.5 : 0.3) + j * 0.41) % 1) * k.w;
        const sx = yon > 0 ? k.x + kay : k.x + k.w - kay, sy = k.y + 0.25 + j * 0.5;
        x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + yon * 0.8, sy); x.stroke();
      }
    });
  },
});
