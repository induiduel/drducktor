/**
 * Kırılgan bulut — Bulut Bahçesi (Diyar II): üstünde durulunca dağılan yumuşak bulut.
 * Üstünde `sure` saniye (vars. 1,4) durulursa dağılır; `yenilen` saniye (vars. 3) sonra geri gelir.
 * İki karakterin aynı anda beklemesi gerekmez: bulut ayrı ayrı yıpranır ve ikisi de düşebilir.
 */
import { PlatTur, TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { BulutKirilganTanim } from './tanim';

export interface KirilganDurum { x: number; y: number; w: number; plat: number; sure: number; yenilen: number; yipranma: number; kirik: boolean; bekle: number }

mekanikKaydet<KirilganDurum[], BulutKirilganTanim[]>({
  ad: 'kirilganBulut',
  alan: 'kirilganBulutlar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v, b: MekanikBaglam) => v.map((k) => {
    const plat = b.world.mekanikPlatformEkle(k.x * TILE, k.y * TILE, k.w * TILE, 12, PlatTur.Mekanik);
    return { x: k.x * TILE, y: k.y * TILE, w: k.w * TILE, plat, sure: k.sure ?? 1.4, yenilen: k.yenilen ?? 3, yipranma: 0, kirik: false, bekle: 0 };
  }),
  sifirla: (s, b?: MekanikBaglam) => {
    const b2 = b;
    for (let i = 0; i < s.length; i++) {
      const k = s[i]; k.yipranma = 0; k.kirik = false; k.bekle = 0;
      if (b2) b2.world.mekanikPlatformDurum(k.plat, false, k.w, 12);
    }
  },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const k = s[i];
      if (k.kirik) {
        k.bekle += dt;
        if (k.bekle >= k.yenilen) { k.kirik = false; k.bekle = 0; k.yipranma = 0; w.mekanikPlatformDurum(k.plat, false, k.w, 12); }
        continue;
      }
      let ustunde = false;
      for (let c = 0; c < 2; c++) {
        const ch = w.karakterler[c];
        if (!ch.canli || !ch.yerde || ch.zeminPlat !== k.plat) continue;
        ustunde = true;
      }
      k.yipranma = ustunde ? k.yipranma + dt : Math.max(0, k.yipranma - dt * 0.8);
      if (k.yipranma >= k.sure) {
        k.kirik = true; k.bekle = 0; k.yipranma = 0;
        w.mekanikPlatformDurum(k.plat, true);
        w.etkiYay('buhar', k.x + k.w / 2, k.y);
      }
    }
  },
});
