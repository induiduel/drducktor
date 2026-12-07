/**
 * Hava kabarcığı — Mercan Bahçesi (Diyar IV): Kor'u saran hava küresi.
 * Kor kabarcığa değince onu sarar: `HAVA_SURE` saniye su onu söndürmez. Kabarcık alınınca kaynağında
 * `HAVA_BEKLE` saniye sonra yenisine dönüşür. Damla kabarcığa değmez, içinden geçer.
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { KabarcikTanim } from './tanim';

export const HAVA_SURE = 8;
export const HAVA_BEKLE = 6;

export interface KabarcikDurum { x: number; y: number; alindi: boolean; bekle: number }

mekanikKaydet<KabarcikDurum[], KabarcikTanim[]>({
  ad: 'havaKabarcigi',
  alan: 'kabarciklar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((k) => ({ x: k.x * TILE + TILE / 2, y: k.y * TILE + TILE / 2, alindi: false, bekle: 0 })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].alindi = false; s[i].bekle = 0; } },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world, kor = w.kor;
    for (let i = 0; i < s.length; i++) {
      const k = s[i];
      if (k.alindi) {
        k.bekle += dt;
        if (k.bekle >= HAVA_BEKLE) { k.alindi = false; k.bekle = 0; }
        continue;
      }
      if (!kor.canli) continue;
      const dx = kor.x + kor.w / 2 - k.x, dy = kor.y + kor.h / 2 - k.y;
      if (dx * dx + dy * dy < 44 * 44) {
        k.alindi = true;
        kor.koruma = HAVA_SURE;
        kor.korumaSivi = 3; // Hucre.Su
        b.world.etkiYay('hava');
      }
    }
  },
});
