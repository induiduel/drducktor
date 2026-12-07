/**
 * Taşıma bandı — katı bir platform. Üstünde duran karakter ve cisimleri `dx` kare/sn ile kaydırır.
 * `grup` verilirse yalnız o grup etkinken çalışır; boşsa sürekli döner. Ters yön için dx negatif.
 */
import { PlatTur, TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { BantTanim } from './tanim';

export interface BantDurum { plat: number; dx: number; grup: number }

mekanikKaydet<BantDurum[], BantTanim[]>({
  ad: 'bant',
  alan: 'bantlar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v, b: MekanikBaglam) => v.map((d) => {
    const w = Math.max(1, d.genislik ?? 3) * TILE;
    const plat = b.world.mekanikPlatformEkle(d.x * TILE, d.y * TILE, w, 10, PlatTur.Mekanik);
    return { plat, dx: d.dx ?? 2, grup: d.grup ?? 0 };
  }),
  sifirla: () => { /* platform World tarafından başlangıç konumuna alınır */ },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const bant = s[i];
      if (bant.grup !== 0 && w.grupEtkin[bant.grup] !== 1) continue;
      const adim = bant.dx * TILE * dt;
      if (adim === 0) continue;
      const p = w.platformlar[bant.plat];
      if (!p) continue;
      for (let k = 0; k < 2; k++) {
        const c = w.karakterler[k];
        if (c.zeminPlat !== bant.plat || !c.yerde) continue;
        w.hareketX(c, adim, false);
        c.akintida = 1;
      }
      for (let k = 0; k < w.cisimler.length; k++) {
        const c = w.cisimler[k];
        if (!c.aktif || c.zeminPlat !== bant.plat || !c.yerde) continue;
        w.hareketX(c, adim, false);
      }
    }
  },
});
