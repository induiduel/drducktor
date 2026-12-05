/**
 * Ateş ve Su — mekanik eklentileri. Yeni bir düzenek fizik çekirdeğine dokunmadan kendi dosyasında yazılır:
 *
 *   eklentiKaydet({
 *     ad: 'buzZemin',
 *     etkin: (h) => !!(h.bolum as { buz?: unknown }).buz,  // yalnız bu bölümlerde çalışır
 *     kur: (h, d) => ({ kayma: 0 }),                       // durum: d.ek.buzZemin (düz JSON: eşitlenir, kopyalanır)
 *     adim: (h, d, giris, durum) => { ... },               // her fizik adımının sonunda (1/60 sn), ölüm yokken
 *   });
 *
 * Kurallar (motor gibi): rastgelelik yok, `Math.random` yok; durum düz JSON; aynı girdi → aynı sonuç (iki cihaz aynı dünyayı görür).
 * Eklenti modülü bir kez içe aktarılınca kendini kaydeder; kayıt sırası çalışma sırasıdır.
 */
import type { Dunya, Hazir, Kim } from './atesSuFizik';

export interface Eklenti<S = unknown> {
  /** tekil ad; durumu `d.ek[ad]` altında tutulur */
  ad: string;
  /** bölümde çalışsın mı (yoksa her bölümde) */
  etkin?: (h: Hazir) => boolean;
  /** dünya kurulurken ilk durum */
  kur?: (h: Hazir, d: Dunya) => S;
  /** her fizik adımının sonunda */
  adim?: (h: Hazir, d: Dunya, giris: Record<Kim, number>, durum: S, yerel: Kim[]) => void;
}

const kayit: Eklenti[] = [];

export function eklentiKaydet<S>(e: Eklenti<S>) {
  const i = kayit.findIndex((x) => x.ad === e.ad);
  if (i >= 0) kayit[i] = e as Eklenti; else kayit.push(e as Eklenti); // aynı ad yeniden kaydedilirse yenisi geçer (sıcak yükleme)
}
export function eklentiSil(ad: string) { const i = kayit.findIndex((x) => x.ad === ad); if (i >= 0) kayit.splice(i, 1); }
export const eklentiler = (): readonly Eklenti[] => kayit;

/** yeniDunya çağırır: bölümde etkin eklentilerin ilk durumu */
export function eklentiKur(h: Hazir, d: Dunya) {
  for (const e of kayit) if (e.kur && (!e.etkin || e.etkin(h))) (d.ek ||= {})[e.ad] = e.kur(h, d);
}
/** adim çağırır: etkin eklentileri sırayla yürütür */
export function eklentiYurut(h: Hazir, d: Dunya, giris: Record<Kim, number>, yerel: Kim[]) {
  for (const e of kayit) {
    if (!e.adim || (e.etkin && !e.etkin(h))) continue;
    if (e.kur && !(d.ek && e.ad in d.ek)) (d.ek ||= {})[e.ad] = e.kur(h, d); // sonradan kaydedilen eklenti
    e.adim(h, d, giris, d.ek?.[e.ad], yerel);
    if (d.olum) return;
  }
}
