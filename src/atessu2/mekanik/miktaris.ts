/**
 * Mıknatıs — Fabrika (Diyar VI) uyarlaması: çevresindeki tahta kutuları `guc` ile kendine çeker.
 * Ağır taş ve kütük etkilenmez (kutuya özgü). Kutu çekilirken diğer cisimlere çarparsa durur.
 */
import { Cisim } from '../entities/Varliklar';
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { MiktarisTanim } from './tanim';

export interface MiktarisDurum { x: number; y: number; yaricap: number; guc: number; etkin: number }

mekanikKaydet<MiktarisDurum[], MiktarisTanim[]>({
  ad: 'miktaris',
  alan: 'miktaraslar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((m) => ({ x: m.x * TILE + TILE / 2, y: m.y * TILE + TILE / 2, yaricap: m.yaricap * TILE, guc: m.guc ?? 220, etkin: 0 })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) s[i].etkin = 0; },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const m = s[i];
      m.etkin = 0;
      for (let k = 0; k < w.cisimler.length; k++) {
        const c = w.cisimler[k];
        if (!c.aktif || c.tur !== Cisim.Kutu) continue;
        const dx = m.x - (c.x + c.w / 2), dy = m.y - (c.y + c.h / 2);
        const uz = Math.hypot(dx, dy);
        if (uz > m.yaricap || uz < 1) continue;
        // mesafe arttıkça zayıflayan çekim
        const kuvvet = m.guc * (1 - uz / m.yaricap);
        c.vx += (dx / uz) * kuvvet * dt;
        c.vy += (dy / uz) * kuvvet * 0.9 * dt;
        c.yerde = false; c.zeminCisim = -1;
        m.etkin = 1;
      }
    }
  },
});
