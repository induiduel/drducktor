/** Buhar sütunu çizimi: iki ağız (kızıl ve mavi), çalışırken yükselen beyaz buhar. */
import { BUHAR_AD, buharlar, type BuharDurum } from '../../../../services/masa/motor/eklentiler/buhar';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: BUHAR_AD,
  katman: 'arka',
  ciz: (x, h, _d, _renk, zaman, durum) => {
    const s = durum as BuharDurum | undefined;
    buharlar(h).forEach((b, i) => {
      x.fillStyle = '#c8442a'; x.fillRect(b.ates.x + 0.15, b.ates.y + 0.8, 0.7, 0.2);
      x.fillStyle = '#2a7fc8'; x.fillRect(b.su.x + 0.15, b.su.y + 0.8, 0.7, 0.2);
      const acik = (s?.kalan[i] ?? 0) > 0;
      x.fillStyle = acik ? 'rgba(240,245,255,0.35)' : 'rgba(240,245,255,0.06)'; x.fillRect(b.x, b.y, b.w, b.h);
      if (!acik) return;
      x.fillStyle = 'rgba(255,255,255,0.55)';
      for (let n = 0; n < b.w * 3; n++) {
        const ky = b.y + b.h - ((zaman * 2 + n * 0.29) % 1) * b.h;
        x.beginPath(); x.arc(b.x + ((n * 0.37) % 1) * b.w, ky, 0.18, 0, Math.PI * 2); x.fill();
      }
    });
  },
});
