/**
 * Testere — döner bıçak. Merkezi `yon` doğrultusunda ±menzil kare arasında sinüsle gider gelir.
 * Değen karakteri öldürür. Tamamen zamana bağlıdır (belirlenimci).
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { TestereTanim } from './tanim';

export interface TestereDurum {
  x: number; y: number;
  yatay: boolean;
  menzil: number;
  periyot: number; faz: number;
  yaricap: number;
  merkezX: number; merkezY: number;
  aci: number;
}

mekanikKaydet<TestereDurum[], TestereTanim[]>({
  ad: 'testere',
  alan: 'testereler',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((d) => ({
    x: d.x * TILE + TILE / 2, y: d.y * TILE + TILE / 2,
    yatay: d.yon !== 'dikey', menzil: Math.max(0, d.menzil ?? 3) * TILE,
    periyot: Math.max(0.2, d.periyot ?? 4), faz: d.faz ?? 0,
    yaricap: Math.max(6, d.yaricap ?? 15),
    merkezX: d.x * TILE + TILE / 2, merkezY: d.y * TILE + TILE / 2, aci: 0,
  })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].merkezX = s[i].x; s[i].merkezY = s[i].y; s[i].aci = 0; } },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const z = s[i];
      const salinim = Math.sin(((w.sure / z.periyot) + z.faz) * Math.PI * 2) * z.menzil;
      z.merkezX = z.x + (z.yatay ? salinim : 0);
      z.merkezY = z.y + (z.yatay ? 0 : salinim);
      z.aci += dt * 9;
      const r2 = z.yaricap * z.yaricap;
      for (let k = 0; k < 2; k++) {
        const c = w.karakterler[k];
        if (!c.canli) continue;
        // merkeze en yakın nokta
        const nx = Math.max(c.x, Math.min(z.merkezX, c.x + c.w));
        const ny = Math.max(c.y, Math.min(z.merkezY, c.y + c.h));
        const dx = z.merkezX - nx, dy = z.merkezY - ny;
        if (dx * dx + dy * dy < r2) w.oldur(c, 7);
      }
    }
  },
});
