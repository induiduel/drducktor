/**
 * Sıçrama Özü — havada asılı ışık küresi (ilk eklenti düzeneği, ADR-0001).
 *   - Karakter küreye değince küre söner ve karakter bir "hava zıplaması" kazanır.
 *   - Havadayken yukarıya yeniden basınca (basılı tutmak sayılmaz) tam boy zıplar; hak harcanır.
 *   - Yere basınca kullanılmamış hak düşer; küre ~2 sn sonra yeniden yanar.
 * Bölümde: `ozler: [{ x, y }]` (kare köşesi; küre karenin ortasında).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { KAR_G, KAR_Y, YUKARI, ZIPLA, type Hazir, type Kim } from '../atesSuFizik';

export const OZ_AD = 'sicramaOzu';
/** küre yarıçapı (kare) ve yeniden yanma süresi (adım) */
export const OZ_R = 0.32, OZ_BEKLE = 120;

export interface OzBolum { ozler?: { x: number; y: number }[] }
export interface OzDurum {
  /** kürenin yeniden yanmasına kalan adım (0 = yanık, alınabilir) */
  bekle: number[];
  /** hava zıplama hakkı */
  hak: Record<Kim, boolean>;
  /** önceki adımda yukarı basılı mıydı (yeni basışı ayırmak için) */
  onceki: Record<Kim, boolean>;
}

const ozler = (h: Hazir) => (h.bolum as OzBolum).ozler ?? [];

eklentiKaydet<OzDurum>({
  ad: OZ_AD,
  etkin: (h) => ozler(h).length > 0,
  kur: (h) => ({ bekle: ozler(h).map(() => 0), hak: { ates: false, su: false }, onceki: { ates: false, su: false } }),
  adim: (h, d, giris, s) => {
    const liste = ozler(h);
    s.bekle = s.bekle.map((b) => Math.max(0, b - 1));
    for (const kim of ['ates', 'su'] as Kim[]) {
      const k = d[kim], yukari = !!(giris[kim] & YUKARI), yeni = yukari && !s.onceki[kim];
      s.onceki[kim] = yukari;
      if (k.olu) { s.hak[kim] = false; continue; }
      if (k.yerde > 0 && k.vy === 0) s.hak[kim] = false;
      // küreye değme: karakter kutusu ile kürenin en yakın noktası
      const cx = k.x + KAR_G / 2, cy = k.y + KAR_Y / 2;
      liste.forEach((o, i) => {
        if (s.bekle[i] > 0) return;
        const ox = o.x + 0.5, oy = o.y + 0.5;
        const dx = Math.max(0, Math.abs(ox - cx) - KAR_G / 2), dy = Math.max(0, Math.abs(oy - cy) - KAR_Y / 2);
        if (dx * dx + dy * dy <= OZ_R * OZ_R) { s.bekle[i] = OZ_BEKLE; s.hak[kim] = true; }
      });
      if (yeni && s.hak[kim] && !k.tirman && !(k.yerde > 0)) { k.vy = -ZIPLA; k.zipliyor = true; s.hak[kim] = false; }
    }
  },
});
