/**
 * Ejder kemiği köprüsü — Ejder Mezarlığı (Diyar V): eski kemikler yalnız birini taşır.
 * Köprünün üstünde ikisi birden durursa kemik kırılır (kalıcı) ve `hedef` etkinleşir.
 * Köprü kendi platformunu ekler (kırılınca çarpışması kapanır, görünümü solar).
 * Tek tek geçmek gerekir; birlikte binmek köprüyü feda edip başka bir yolu açar.
 */
import { PlatTur, TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { KemikTanim } from './tanim';

export interface KemikDurum { x: number; y: number; w: number; hedef: string; kirik: boolean; sarsinti: number; plat: number }

mekanikKaydet<KemikDurum[], KemikTanim[]>({
  ad: 'kemikKopru',
  alan: 'kemikler',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v, b: MekanikBaglam) => v.map((k) => ({
    x: k.x * TILE, y: k.y * TILE, w: k.w * TILE, hedef: k.hedef, kirik: false, sarsinti: 0,
    plat: b.world.mekanikPlatformEkle(k.x * TILE, k.y * TILE, k.w * TILE, 10, PlatTur.Kopru),
  })),
  sifirla: (s, b?: MekanikBaglam) => {
    for (let i = 0; i < s.length; i++) { s[i].kirik = false; s[i].sarsinti = 0; if (b) b.world.mekanikPlatformDurum(s[i].plat, false, s[i].w, 10); }
  },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const k = s[i];
      if (k.kirik) { k.sarsinti = Math.max(0, k.sarsinti - dt); continue; }
      let ustunde = 0;
      for (let c = 0; c < 2; c++) {
        const ch = w.karakterler[c];
        if (!ch.canli || !ch.yerde || ch.zeminPlat !== k.plat) continue;
        ustunde++;
      }
      if (ustunde >= 2) {
        k.kirik = true; k.sarsinti = 0.6;
        w.mekanikPlatformDurum(k.plat, true);
        w.etkiYay('buhar', k.x + k.w / 2, k.y);
      }
    }
  },
  hedefler(s, _b, hedef) {
    for (let i = 0; i < s.length; i++) if (s[i].kirik && s[i].hedef) hedef.add(s[i].hedef);
  },
});
