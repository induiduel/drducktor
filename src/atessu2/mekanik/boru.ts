/**
 * Boru — namlu: üstüne basan karakteri `yon` yönüne `guc` ile fırlatır (yatay itiş + küçük zıplama).
 * Diyar III mağara boruları uyarlaması. Basılınca kısa süre dolar; kullanınca soğur.
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { BoruTanim } from './tanim';

const SOGUMA = 0.5;

export interface BoruDurum { x: number; y: number; yon: 1 | -1; guc: number; soguma: number; ates: number }

mekanikKaydet<BoruDurum[], BoruTanim[]>({
  ad: 'boru',
  alan: 'borular',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((b) => ({ x: b.x * TILE, y: b.y * TILE, yon: b.yon, guc: b.guc ?? 480, soguma: 0, ates: 0 })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].soguma = 0; s[i].ates = 0; } },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const p = s[i];
      p.ates = Math.max(0, p.ates - dt);
      if (p.soguma > 0) { p.soguma -= dt; continue; }
      for (let k = 0; k < 2; k++) {
        const c = w.karakterler[k];
        if (!c.canli) continue;
        // borunun ağzına basan (yerde, borunun hücresinde) fırlar
        const mx = c.x + c.w / 2;
        if (mx > p.x + 4 && mx < p.x + TILE - 4 && c.y + c.h > p.y + 3 && c.y + c.h < p.y + TILE + 4) {
          c.vx = p.yon * p.guc;
          c.vy = -260;
          c.yerde = false; c.zeminPlat = -1;
          p.soguma = SOGUMA; p.ates = 1;
        }
      }
    }
  },
});
