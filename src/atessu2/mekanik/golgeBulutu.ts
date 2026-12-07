/**
 * Gölge bulutu — Kor Bahçeleri (Diyar V): Damla'yı saran serin bulut (hava kabarcığının aynası).
 * Damla buluta değince bulut onu sarar: `BULUT_SURE` saniye lav onu buharlaştırmaz.
 * Bulut alınınca kaynağında `BULUT_BEKLE` saniye sonra yenisi belirir. Kor bulutu dağıtmaz, içinden geçer.
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { BulutTanim } from './tanim';

export const BULUT_SURE = 8;
export const BULUT_BEKLE = 6;

export interface BulutDurum { x: number; y: number; alindi: boolean; bekle: number }

mekanikKaydet<BulutDurum[], BulutTanim[]>({
  ad: 'golgeBulutu',
  alan: 'bulutlar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((k) => ({ x: k.x * TILE + TILE / 2, y: k.y * TILE + TILE / 2, alindi: false, bekle: 0 })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].alindi = false; s[i].bekle = 0; } },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world, damla = w.damla;
    for (let i = 0; i < s.length; i++) {
      const k = s[i];
      if (k.alindi) {
        k.bekle += dt;
        if (k.bekle >= BULUT_BEKLE) { k.alindi = false; k.bekle = 0; }
        continue;
      }
      if (!damla.canli) continue;
      const dx = damla.x + damla.w / 2 - k.x, dy = damla.y + damla.h / 2 - k.y;
      if (dx * dx + dy * dy < 44 * 44) {
        k.alindi = true;
        damla.koruma = BULUT_SURE;
        damla.korumaSivi = 2; // Hucre.Lav
        b.world.etkiYay('bulut');
      }
    }
  },
});
