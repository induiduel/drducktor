/**
 * Büyüyen sarmaşık — Orman Tapınağı (Diyar I): tohumdan filizlenip yukarı uzanan sarmaşık.
 * `sure` saniyede `boy` kare yükselir. Büyürken tırmanılabilir: alanın içinde zıplama basılırsa
 * karakter yukarı tırmanır. Olgunlaşınca tepesinde durulabilen bir çıkıntı olur.
 * Yalnız zamana bağlı (belirlenimci).
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { SarmasikTanim } from './tanim';

export interface SarmasikDurum { x: number; y: number; boy: number; sure: number; faz: number; /** büyüme 0..1 */ buyume: number }

const TIRMANMA = 130;

mekanikKaydet<SarmasikDurum[], SarmasikTanim[]>({
  ad: 'sarmasik',
  alan: 'sarmasiklar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((s) => ({ x: s.x * TILE, y: s.y * TILE, boy: s.boy * TILE, sure: s.sure, faz: s.faz ?? 0, buyume: 0 })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) s[i].buyume = 0; },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world, t = w.sure;
    for (let i = 0; i < s.length; i++) {
      const f = s[i];
      f.buyume = Math.min(1, Math.max(0, (t - f.faz) / f.sure));
      if (f.buyume <= 0) continue;
      const h = f.boy * f.buyume;
      const ust = f.y + f.boy - h; // tepe y (aşağıdan yukarı büyür)
      // tırmanma: alanın içinde zıplama basılıysa yukarı
      for (let k = 0; k < 2; k++) {
        const c = w.karakterler[k];
        if (!c.canli) continue;
        if (c.x + c.w <= f.x + 2 || c.x >= f.x + TILE - 2) continue;
        if (c.y + c.h <= ust || c.y > f.y + f.boy + 4) continue;
        if (w.girdiler[k].zipla && c.vy > -TIRMANMA) {
          c.vy = -TIRMANMA;
          c.yerde = false;
          c.zeminPlat = -1;
        }
      }
    }
  },
});
