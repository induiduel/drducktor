/**
 * Fener balığı — Karanlık Mağara (Diyar III): karanlıkta dolaşan ışıklı balık.
 * `min`…`max` sütunları arasında gidip gelir. Yakınındaki karakterlere kısa süreli fosfor
 * bulaştırır (çizim katmanı karakterin çevresini aydınlatır). Karanlık bölümlerde yol gösterir.
 * Yalnız görsel/yardımcı bir mekanizmadır; kimseyi öldürmez.
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { FenerTanim } from './tanim';

export interface FenerDurum { x: number; y: number; min: number; max: number; periyot: number; faz: number; /** 0..1 salınım */ salinim: number; /** yön (çizim) */ yon: 1 | -1 }

mekanikKaydet<FenerDurum[], FenerTanim[]>({
  ad: 'fenerBaligi',
  alan: 'fenerler',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((f) => ({ x: f.min * TILE, y: f.y * TILE, min: f.min * TILE, max: f.max * TILE, periyot: f.periyot, faz: f.faz ?? 0, salinim: 0, yon: 1 })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) s[i].salinim = 0; },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world, t = w.sure;
    for (let i = 0; i < s.length; i++) {
      const f = s[i];
      const evre = (t / f.periyot + f.faz) % 1;
      f.salinim = (1 - Math.cos(evre * Math.PI * 2)) / 2;
      f.x = f.min + (f.max - f.min) * f.salinim;
      f.yon = evre < 0.5 ? 1 : -1;
      // yakınlık: fosfor bulaşır
      const bx = f.x + TILE / 2, by = f.y + TILE / 2;
      for (let k = 0; k < 2; k++) {
        const c = w.karakterler[k];
        if (!c.canli) continue;
        const dx = c.x + c.w / 2 - bx, dy = c.y + c.h / 2 - by;
        if (dx * dx + dy * dy < 90 * 90) c.fosfor = Math.max(c.fosfor, 1.4);
      }
      void dt;
    }
  },
});
