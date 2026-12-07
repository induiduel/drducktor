/**
 * Yay — sıçrama tahtası. Üstüne basan karakteri `guc` (px/sn) ile yukarı fırlatır.
 * Karakter zaten yukarı hareket ediyorsa yeniden tetiklenmez; kısa bekleme titremeyi önler.
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { YayTanim } from './tanim';

export interface YayDurum { x: number; y: number; guc: number; sikisma: number; bekle: number }

mekanikKaydet<YayDurum[], YayTanim[]>({
  ad: 'yay',
  alan: 'yaylar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((d) => ({ x: d.x * TILE, y: d.y * TILE, guc: Math.max(200, d.guc ?? 760), sikisma: 0, bekle: 0 })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].sikisma = 0; s[i].bekle = 0; } },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const y = s[i];
      if (y.bekle > 0) y.bekle -= dt;
      y.sikisma = Math.max(0, y.sikisma - dt * 5);
      for (let k = 0; k < 2; k++) {
        const c = w.karakterler[k];
        if (!c.canli || c.vy < -80 || y.bekle > 0) continue;
        const mx = c.x + c.w / 2;
        if (mx < y.x + 4 || mx > y.x + TILE - 4) continue;
        const ayak = c.y + c.h;
        if (ayak < y.y - 6 || ayak > y.y + 14) continue;
        c.y = Math.min(c.y, y.y - c.h);
        c.vy = -y.guc; c.yerde = false; c.zeminPlat = -1; c.zeminCisim = -1;
        y.sikisma = 1; y.bekle = 0.18;
      }
    }
  },
});
