/**
 * Eğik güverte — Devrilmiş Kule (Diyar III): eğimli tahta, üstünde duranı aşağı kaydırır.
 * Yerde duran ve alanın içindeki karakterler `yon` yönüne sürekli itilir; zıplayarak ya da
 * duvara tutunarak çıkılır. Kutu/taş da kayar (kütlesi büyükse yavaş).
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { GuverteTanim } from './tanim';

export interface GuverteDurum { x: number; y: number; w: number; h: number; yon: 1 | -1 }

const HIZ = 95;

mekanikKaydet<GuverteDurum[], GuverteTanim[]>({
  ad: 'egikGuverte',
  alan: 'guverteler',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((g) => ({ x: g.x * TILE, y: g.y * TILE, w: g.w * TILE, h: g.h * TILE, yon: g.yon })),
  sifirla: () => { /* konum sabit */ },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const g = s[i];
      for (let k = 0; k < 2; k++) {
        const c = w.karakterler[k];
        if (!c.canli || !c.yerde) continue;
        if (c.x + c.w <= g.x || c.x >= g.x + g.w || c.y + c.h <= g.y - 6 || c.y >= g.y + g.h) continue;
        const m = w.hareketX(c, g.yon * HIZ * dt, false);
        if (Math.abs(m) > 0.01) c.akintida = Math.max(c.akintida, 0.3);
      }
      for (let k = 0; k < w.cisimler.length; k++) {
        const c = w.cisimler[k];
        if (!c.aktif || !c.yerde) continue;
        if (c.x + c.w <= g.x || c.x >= g.x + g.w || c.y + c.h <= g.y - 6 || c.y >= g.y + g.h) continue;
        w.hareketX(c, g.yon * HIZ * 0.8 * dt, false);
      }
    }
  },
});
