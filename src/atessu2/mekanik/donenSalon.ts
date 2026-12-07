/**
 * Dönen salon — İnci Sarayı (Diyar IV): salonlar kendi kendine döner, kapılar sırayla açılıp kapanır.
 * Her salon bir `hedef`i periyodun ilk yarısında etkin yapar (düğme gibi): o hedefe bağlı geçitler açılır.
 * `ters` verilmişse ikinci yarıda etkin olur; iki kapı dönüşümlü açılır (zamanlama bulmacası).
 * Yalnız zamana bağlı (belirlenimci).
 */
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { SalonTanim } from './tanim';

export interface SalonDurum { hedef: string; periyot: number; faz: number; ters: boolean; /** 0..1 dönme oranı (çizim) */ donme: number; etkin: boolean }

mekanikKaydet<SalonDurum[], SalonTanim[]>({
  ad: 'donenSalon',
  alan: 'salonlar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((s) => ({ hedef: s.hedef, periyot: s.periyot, faz: s.faz ?? 0, ters: !!s.ters, donme: 0, etkin: true })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].donme = 0; s[i].etkin = true; } },
  adim(s, b: MekanikBaglam) {
    const t = b.world.sure;
    for (let i = 0; i < s.length; i++) {
      const k = s[i];
      const evre = (t / k.periyot + k.faz) % 1;
      k.donme = evre;
      const ilkYari = evre < 0.5;
      k.etkin = k.ters ? !ilkYari : ilkYari;
    }
  },
  hedefler(s, _b, hedef) {
    for (let i = 0; i < s.length; i++) if (s[i].etkin) hedef.add(s[i].hedef);
  },
});
