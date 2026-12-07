/**
 * Lav sörfü — Lav Akıntıları (Diyar V): akan lavın üstünde obsidyen tahtaya binmek.
 * Şeritteki karakterler `dx` kare/sn ile sürüklenir. Şeritteyken Damla lavda buharlaşmaz (tahtanın üstündedir);
 * şeritten çıkan Damla lava düşerse buharlaşır. Kor lavdan zaten korkmaz.
 */
import { Hucre, TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { SurfTanim } from './tanim';

export interface SurfDurum { x: number; y: number; w: number; h: number; dx: number }

mekanikKaydet<SurfDurum[], SurfTanim[]>({
  ad: 'lavSurfu',
  alan: 'surfler',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((s) => ({ x: s.x * TILE, y: s.y * TILE, w: s.w * TILE, h: s.h * TILE, dx: s.dx })),
  sifirla: () => { /* konum sabit */ },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const f = s[i];
      for (let k = 0; k < 2; k++) {
        const c = w.karakterler[k];
        if (!c.canli) continue;
        const icinde = c.x + c.w > f.x && c.x < f.x + f.w && c.y + c.h > f.y && c.y < f.y + f.h;
        if (!icinde) continue;
        const m = w.hareketX(c, f.dx * dt, false);
        c.vx += (f.dx * 8 - c.vx) * Math.min(1, dt * 4);
        if (Math.abs(m) > 0.01) c.akintida = 1;
        // tahtanın üstünde: lavdan korunur (Kor zaten bağışık; Damla için kritik)
        if (c.batma > 0.05 && c.sivi === Hucre.Lav) {
          c.batma = 0; c.sivi = 0;
          c.y = Math.min(c.y, f.y - c.h + 2);
          if (c.vy > 0) c.vy = 0;
          c.yerde = true;
        }
      }
    }
  },
});
