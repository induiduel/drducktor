/**
 * Donan akıntı — Buz Kuyusu (Diyar IV): kuyunun suyu soğukla donar, sonra çözülür.
 * Periyodun ilk yarısında `x`…`x+w` sütunlarındaki su buzdur: Kor üstünden geçebilir (su onu söndürmez).
 * Buz çözülürken üstünde kalan Kor söner. Damla'ya etkisi yok. Yalnız zamana bağlı (belirlenimci).
 */
import { TILE } from '../entities/Varliklar';
import type { World } from '../entities/World';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { BuzTanim } from './tanim';

export interface BuzDurum { x: number; w: number; periyot: number; faz: number; /** 0..1 donma oranı (çizim) */ donma: number; /** çözülme uyarısı (çizim) */ catlak: number; /** üst yüzey y'si (dünya birimi) */ yuzey: number }

/** buzun bulunduğu sütundaki ilk sıvı hücresinin üst yüzeyi */
function yuzeyBul(w: World, xDunya: number): number {
  const tx = Math.floor(xDunya / TILE);
  for (let y = 0; y < w.yuk; y++) {
    const h = w.hucre(tx, y);
    if (h === 2 || h === 3 || h === 4) return y * TILE + 7;
  }
  return w.yuk * TILE;
}

mekanikKaydet<BuzDurum[], BuzTanim[]>({
  ad: 'buz',
  alan: 'buzlar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v, b: MekanikBaglam) => v.map((z) => ({ x: z.x * TILE, w: z.w * TILE, periyot: z.periyot, faz: z.faz ?? 0, donma: 1, catlak: 0, yuzey: yuzeyBul(b.world, z.x * TILE + 4) })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].donma = 1; s[i].catlak = 0; } },
  adim(s, b: MekanikBaglam) {
    const w = b.world;
    const t = w.sure;
    for (let i = 0; i < s.length; i++) {
      const z = s[i];
      const evre = ((t / z.periyot + z.faz) % 1 + 1) % 1;
      // uzun donma, kısa çözülme: oyuncuya geçiş için geniş pencere
      const donmus = evre < 0.78;
      z.donma = donmus ? 1 : 0;
      z.catlak = evre > 0.68 && evre < 0.78 ? (evre - 0.68) / 0.1 : 0;
      for (let k = 0; k < 2; k++) {
        const c = w.karakterler[k];
        if (!c.canli) continue;
        if (c.x + c.w <= z.x || c.x >= z.x + z.w) continue;
        if (donmus) {
          // buzda: Kor yüzeyde durur (su onu söndürmez)
          if (c.tur === 0 && c.y + c.h > z.yuzey - 2 && c.y < z.yuzey + 18) {
            c.y = Math.min(c.y, z.yuzey - c.h);
            if (c.vy > 0) c.vy = 0;
            c.yerde = true;
            c.batma = 0; c.sivi = 0;
          }
        } else if (c.tur === 0 && c.batma > 0.05) {
          w.oldur(c, 1); // buz çözüldü: içindeki Kor söner
        }
      }
    }
  },
});
