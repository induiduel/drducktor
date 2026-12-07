/**
 * Hareketli vagon — Maden Ocağı (Diyar V): raylar üstünde iki durak arasında gidip gelen vagon.
 * `x,y` ile `bx,by` arasında `periyot` saniyede salınır; üstündeki karakteri ve cisimleri taşır.
 * Binmek için zamanlamak gerekir; vagona binen kutu da taşınır.
 */
import { PlatTur, TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { VagonTanim } from './tanim';

export interface VagonDurum { x: number; y: number; w: number; bx: number; by: number; periyot: number; faz: number; plat: number; salinim: number }

mekanikKaydet<VagonDurum[], VagonTanim[]>({
  ad: 'vagon',
  alan: 'vagonlar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v, b: MekanikBaglam) => v.map((g) => {
    const plat = b.world.mekanikPlatformEkle(g.x * TILE, g.y * TILE, g.w * TILE, 14, PlatTur.Mekanik);
    return { x: g.x * TILE, y: g.y * TILE, w: g.w * TILE, bx: g.bx * TILE, by: g.by * TILE, periyot: g.periyot, faz: g.faz ?? 0, plat, salinim: 0 };
  }),
  // platformlar World tarafından önce sıfırlanır (ax/ay'e döner); burada yalnız salınım sıfırlanır
  sifirla: (s) => { for (let i = 0; i < s.length; i++) s[i].salinim = 0; },
  adim(s, b: MekanikBaglam) {
    const t = b.world.sure;
    for (let i = 0; i < s.length; i++) {
      const g = s[i];
      const evre = (t / g.periyot + g.faz) % 1;
      // uçlarda uzun bekleme (dwell): trene binmek/iniş için zaman tanır
      let o: number;
      if (evre < 0.3) o = 0;
      else if (evre < 0.5) o = (evre - 0.3) / 0.2;
      else if (evre < 0.8) o = 1;
      else o = 1 - (evre - 0.8) / 0.2;
      o = Math.max(0, Math.min(1, o));
      g.salinim = o * o * (3 - 2 * o);
      const nx = g.x + (g.bx - g.x) * g.salinim;
      const ny = g.y + (g.by - g.y) * g.salinim;
      b.world.mekanikPlatformTasi(g.plat, nx, ny);
    }
  },
});
