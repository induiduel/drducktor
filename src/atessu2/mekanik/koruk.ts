/**
 * Körük — Demirci Köyü (Diyar V): aralıklı rüzgâr.
 * Periyodun ilk yarısında alandaki karakterler (yerde ya da havada) `dx` kare/sn ile itilir;
 * ikinci yarıda körük dolar, rüzgâr durur. Rüzgâra karşı yürümek güçtür; zamanlamayla geçilir
 * ya da rüzgâr geniş bir atlayışı uzatır. Kayma katılara çarpar.
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { KorukTanim } from './tanim';

export interface KorukDurum { x: number; y: number; w: number; h: number; dx: number; periyot: number; faz: number; guc: number }

mekanikKaydet<KorukDurum[], KorukTanim[]>({
  ad: 'koruk',
  alan: 'korukler',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((k) => ({ x: k.x * TILE, y: k.y * TILE, w: k.w * TILE, h: k.h * TILE, dx: k.dx, periyot: k.periyot, faz: k.faz ?? 0, guc: 0 })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) s[i].guc = 0; },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world, t = w.sure;
    for (let i = 0; i < s.length; i++) {
      const k = s[i];
      const evre = (t / k.periyot + k.faz) % 1;
      // 0..1..0: ilk yarıda üfler, ikinci yarıda dolar (yumuşak geçiş)
      k.guc = evre < 0.5 ? Math.sin((evre / 0.5) * Math.PI) : 0;
      if (k.guc < 0.05) continue;
      for (let c = 0; c < 2; c++) {
        const ch = w.karakterler[c];
        if (!ch.canli) continue;
        if (ch.x + ch.w <= k.x || ch.x >= k.x + k.w || ch.y + ch.h <= k.y || ch.y >= k.y + k.h) continue;
        const m = w.hareketX(ch, k.dx * k.guc * dt, false);
        ch.vx += (k.dx * k.guc * 6 - ch.vx) * Math.min(1, dt * 5);
        if (Math.abs(m) > 0.01) ch.akintida = 1;
      }
    }
  },
});
