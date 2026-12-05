/** Soğuyan lav çizimi: soğuyan alan koyu obsidyen taş olur, erimeye yakın kızıl çatlaklar parlar. */
import { OBSIDYEN_AD, obsidyenler, type ObsidyenDurum } from '../../../../services/masa/motor/eklentiler/obsidyen';
import { cizimKaydet } from '../atesSuCizimEklenti';

cizimKaydet({
  ad: OBSIDYEN_AD,
  katman: 'on',
  ciz: (x, h, _d, _renk, zaman, durum) => {
    const s = durum as ObsidyenDurum | undefined;
    obsidyenler(h).forEach((o, i) => {
      const kalan = s?.kalan[i] ?? 0;
      if (kalan <= 0) { // soğutulabilir alan: lavın üstünde soluk buhar işareti
        x.fillStyle = 'rgba(180,220,255,0.25)';
        for (let k = 0; k < o.w; k++) x.fillRect(o.x + k + 0.35, o.y - 0.15 - ((zaman + k * 0.3) % 1) * 0.4, 0.3, 0.08);
        return;
      }
      x.fillStyle = '#231a26'; x.fillRect(o.x, o.y, o.w, 1);
      x.fillStyle = 'rgba(120,100,160,0.6)'; x.fillRect(o.x, o.y, o.w, 0.12);
      const sicak = kalan < 60 ? 0.9 : 0.35;
      x.strokeStyle = `rgba(255,110,40,${sicak})`; x.lineWidth = 0.05;
      for (let k = 0; k < o.w; k++) { x.beginPath(); x.moveTo(o.x + k + 0.2, o.y + 0.3); x.lineTo(o.x + k + 0.5, o.y + 0.6); x.lineTo(o.x + k + 0.8, o.y + 0.4); x.stroke(); }
    });
  },
});
