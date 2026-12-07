/**
 * Gelgit — Kıyı Mağaraları (Diyar IV): bir havzada su yavaşça yükselir ve iner.
 * Su yüzeyi `alt` (en düşük) ile `ust` (en yüksek) arasında kosinüsle gidip gelir.
 * Kor'un ayakları yüzeyin altına inerse söner; hava kabarcığı ya da buz korur.
 * `hedef` verilirse su yarıdan yüksekken o hedef etkindir (yüksek su kapak açar).
 * Yalnız zamana bağlı (belirlenimci).
 */
import { Hucre, TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { GelgitTanim } from './tanim';

export interface GelgitDurum { x: number; w: number; ust: number; alt: number; periyot: number; faz: number; hedef: string; yuzey: number; oran: number }

mekanikKaydet<GelgitDurum[], GelgitTanim[]>({
  ad: 'gelgit',
  alan: 'gelgitler',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((g) => ({ x: g.x * TILE, w: g.w * TILE, ust: g.ust * TILE, alt: g.alt * TILE, periyot: g.periyot, faz: g.faz ?? 0, hedef: g.hedef ?? '', yuzey: g.alt * TILE, oran: 0 })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].yuzey = s[i].alt; s[i].oran = 0; } },
  adim(s, b: MekanikBaglam) {
    const w = b.world, t = w.sure;
    for (let i = 0; i < s.length; i++) {
      const g = s[i];
      const evre = (t / g.periyot + g.faz) % 1;
      // su bir süre yüksekte kalır, sonra iner ve bir süre alçakta durur (bekleme payı verir)
      let o: number;
      if (evre < 0.45) o = 1; else if (evre < 0.55) o = 1 - (evre - 0.45) / 0.1;
      else if (evre < 0.9) o = 0; else o = (evre - 0.9) / 0.1;
      g.oran = o * o * (3 - 2 * o); // yumuşak geçiş
      g.yuzey = g.alt + (g.ust - g.alt) * g.oran;
      for (let k = 0; k < 2; k++) {
        const c = w.karakterler[k];
        if (!c.canli) continue;
        if (c.x + c.w <= g.x || c.x >= g.x + g.w) continue;
        // Damla'ya dokunmaz (su zaten onun); Kor'un ayakları yüzeyin altındaysa söner
        if (c.tur === 0 && c.y + c.h > g.yuzey + TILE) {
          if (c.koruma > 0 && c.korumaSivi === Hucre.Su) continue;
          w.oldur(c, 1);
        }
      }
    }
  },
  hedefler(s, _b, hedef) {
    for (let i = 0; i < s.length; i++) if (s[i].hedef && s[i].oran > 0.5) hedef.add(s[i].hedef);
  },
});
