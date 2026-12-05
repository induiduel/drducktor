/** Gelgit çizimi: havzadaki su yüzeyi dalgalanır; yalnız boş karelere boyanır (duvarların önüne taşmaz). */
import { GELGIT_AD, gelgitler, gelgitYuzey, type GelgitDurum } from '../../../../services/masa/motor/eklentiler/gelgit';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: GELGIT_AD,
  katman: 'on',
  ciz: (x, h, d, renk, zaman, durum) => {
    const s = durum as GelgitDurum | undefined;
    gelgitler(h).forEach((g, n) => {
      const yuzey = s?.yuzey[n] ?? gelgitYuzey(g, d.t);
      for (let i = g.x; i < g.x + g.w; i++) {
        const dalga = Math.sin(zaman * 2.4 + i * 0.9) * 0.05;
        const ust = yuzey + dalga;
        for (let j = Math.max(0, Math.floor(ust)); j < h.y; j++) {
          if (h.hucre[j]?.[i] === '#') break;
          const y0 = Math.max(ust, j);
          x.globalAlpha = 0.55; x.fillStyle = renk('--a-su');
          x.fillRect(i, y0, 1.002, j + 1 - y0);
        }
        // köpüklü yüzey çizgisi
        if (h.hucre[Math.floor(ust)]?.[i] !== '#') {
          x.globalAlpha = 0.85; x.fillStyle = 'rgba(255,255,255,0.75)';
          x.fillRect(i, ust - 0.03, 1.002, 0.06);
        }
      }
    });
    x.globalAlpha = 1;
  },
});
