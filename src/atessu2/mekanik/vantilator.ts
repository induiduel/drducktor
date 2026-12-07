/**
 * Vantilatör — sürekli hava akımı. Alanındaki karakterleri ve cisimleri `yon` yönüne iter.
 * `grup` verilirse yalnız o grup etkinken çalışır; boşsa sürekli üfler.
 * Dikey akım (yukari) buhar bacası gibi kaldırır; yatay akım atlayışı uzatır.
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { VantilatorTanim } from './tanim';

export interface VantilatorDurum {
  x: number; y: number; w: number; h: number;
  yonX: number; yonY: number;
  guc: number; grup: number; acik: boolean;
}

const YON: Record<string, [number, number]> = {
  yukari: [0, -1], asagi: [0, 1], sol: [-1, 0], sag: [1, 0],
};

mekanikKaydet<VantilatorDurum[], VantilatorTanim[]>({
  ad: 'vantilator',
  alan: 'vantilatorler',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((d) => {
    const [yonX, yonY] = YON[d.yon ?? 'yukari'] ?? YON.yukari;
    return {
      x: d.x * TILE, y: d.y * TILE,
      w: Math.max(1, d.genislik ?? 2) * TILE, h: Math.max(1, d.yukseklik ?? 4) * TILE,
      yonX, yonY, guc: Math.max(100, d.guc ?? 2600), grup: d.grup ?? 0, acik: (d.grup ?? 0) === 0,
    };
  }),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) s[i].acik = s[i].grup === 0; },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const v = s[i];
      v.acik = v.grup === 0 || w.grupEtkin[v.grup] === 1;
      if (!v.acik) continue;
      const icinde = (g: { x: number; y: number; w: number; h: number }) =>
        g.x + g.w > v.x && g.x < v.x + v.w && g.y + g.h > v.y && g.y < v.y + v.h;
      for (let k = 0; k < 2; k++) {
        const g = w.karakterler[k];
        if (!icinde(g)) continue;
        g.vx += v.yonX * v.guc * dt;
        g.vy += v.yonY * v.guc * dt;
        if (v.yonX !== 0) {
          // yerdeki sürtünmeyi yenmek için doğrudan kaydır; hava akımı gibi hissettirir
          w.hareketX(g, v.yonX * v.guc * 0.06 * dt, false);
          const sinir = 280;
          if (g.vx > sinir) g.vx = sinir; else if (g.vx < -sinir) g.vx = -sinir;
        }
        if (v.yonY < 0) { if (g.vy < -430) g.vy = -430; }
        else if (v.yonY > 0) { if (g.vy > 520) g.vy = 520; }
        g.akintida = 1;
      }
      for (let k = 0; k < w.cisimler.length; k++) {
        const g = w.cisimler[k];
        if (!g.aktif || !icinde(g)) continue;
        g.vx += v.yonX * v.guc * dt;
        g.vy += v.yonY * v.guc * dt;
        if (v.yonX !== 0) {
          const sinir = 280;
          if (g.vx > sinir) g.vx = sinir; else if (g.vx < -sinir) g.vx = -sinir;
        }
        if (v.yonY < 0) { if (g.vy < -430) g.vy = -430; }
        else if (v.yonY > 0) { if (g.vy > 520) g.vy = 520; }
      }
    }
  },
});
