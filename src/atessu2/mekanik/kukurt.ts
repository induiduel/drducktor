/**
 * Patlayan kükürt kabarcığı — Kükürt Gölleri (Diyar V).
 * Periyodun başında patlar: üstündeki karakteri (ikisini de) `guc` hızıyla havaya fırlatır.
 * Arada şişer, zararsızdır. Patlama anını beklemek ya da kaçırmak bulmacanın kendisidir.
 * Yalnız zamana bağlı (belirlenimci).
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { KukurtTanim } from './tanim';

export const PATLAMA_ORANI = 0.12;

export interface KukurtDurum { x: number; y: number; periyot: number; faz: number; guc: number; /** 0..1 şişme (çizim) */ sis: number; /** patlama anı (çizim) */ pat: number }

mekanikKaydet<KukurtDurum[], KukurtTanim[]>({
  ad: 'kukurt',
  alan: 'kukurtler',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((k) => ({ x: k.x * TILE, y: k.y * TILE, periyot: k.periyot, faz: k.faz ?? 0, guc: k.guc ?? 620, sis: 0, pat: 0 })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].sis = 0; s[i].pat = 0; } },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world, t = w.sure;
    for (let i = 0; i < s.length; i++) {
      const k = s[i];
      const evre = (t / k.periyot + k.faz) % 1;
      k.sis = Math.min(1, evre / 0.9);
      const onceki = k.pat;
      k.pat = evre < PATLAMA_ORANI ? 1 - evre / PATLAMA_ORANI : 0;
      if (k.pat > 0.5 && onceki === 0) w.etkiYay('buhar', k.x + TILE / 2, k.y + TILE);
      // patlama anına yakın: üstünde duranı fırlat
      if (evre < PATLAMA_ORANI) {
        for (let c = 0; c < 2; c++) {
          const ch = w.karakterler[c];
          if (!ch.canli) continue;
          if (ch.x + ch.w > k.x && ch.x < k.x + TILE && ch.y + ch.h > k.y - TILE && ch.y < k.y + TILE) {
            ch.vy = -k.guc; ch.yerde = false; ch.zeminPlat = -1;
            if (ch.vx === 0) ch.vx = (c === 0 ? 1 : -1) * 60;
          }
        }
      }
    }
  },
});
