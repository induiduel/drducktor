/**
 * Mekanizma motoru — Ateş ve Su 2'nin ek düzenekleri (eski oyundaki 19 eklenti mekanizmasının PixiJS uyarlaması).
 *
 * Tasarım:
 *  - Her mekanizma `Mekanik` arayüzünü uygular ve `mekanikKaydet` ile kendini kaydeder (import sırası = çalışma sırası).
 *  - Durum **düz veri**dir (sayı dizi/nesne): bölüm yeniden başlatılırken `sifirla` ile yerinde sıfırlanır, bellek ayrılmaz.
 *  - Rastgelelik yalnız `rng` ile; aynı girdi aynı sonucu vermeli (sınama bunu doğrular).
 *  - `adim` her fizik adımının SONUNDA, karakter hareketinden sonra çalışır: konum düzeltmesi güvenlidir.
 *  - `koru` ölümden önce çağrılır: hava kabarcığı/gölge bulutu gibi korumalar buradan döner.
 *  - `hedefler` her adımda etkin hedef kümesini doldurur (dönen salon, gelgit, kaya gibi zamanlı düzenekler).
 *
 * Yeni mekanizma eklemek: `mekanik/<ad>.ts` dosyası yaz, `mekanik/index.ts`'e içe aktarım ekle, bölüm verisine alanını koy,
 * `parcalar.ts`'te bir parça tanımla (çözüm betiğiyle) — denetleyici gerisini doğrular.
 */
import type { BolumTanim } from '../levels';
import type { Karakter, Govde } from '../entities/Varliklar';
import type { World } from '../entities/World';

/** Mekanizmanın bölüm verisindeki alan adı (MekanikVeri anahtarı). */
export type MekanikAlan = keyof import('./tanim').MekanikVeri;

export interface MekanikBaglam {
  world: World;
  /** bölüm verisi */
  tanim: BolumTanim;
  /** kare → dünya birimi */
  kare: (v: number) => number;
}

export interface Mekanik<S = unknown, V = unknown> {
  /** tekil ad; durumu `world.mekanikDurum[ad]` altında tutulur */
  ad: string;
  /** bölüm verisindeki hangi alan bu mekanizmayı besler */
  alan: MekanikAlan;
  /** bölüm verisinde bu alan varsa true */
  varMi: (v: V) => boolean;
  /** yükleme: veri → düz durum. Bellek ayırabilir (bölüm başına bir kez). */
  kur: (v: V, b: MekanikBaglam) => S;
  /** yeniden başlatma: durumu yerinde sıfırla (bellek ayırma); bağlam verilirse platform/kaynak da düzeltilir */
  sifirla: (s: S, b?: MekanikBaglam) => void;
  /** her adımın sonunda; `dt` saniye */
  adim?: (s: S, b: MekanikBaglam, dt: number) => void;
  /** ölümden koruma: true dönerse karakter ölmez */
  koru?: (s: S, b: MekanikBaglam, c: Karakter, neden: number) => boolean;
  /** etkin hedefler (düğme/geçit grubu gibi); her adımda sıfırdan doldurulur */
  hedefler?: (s: S, b: MekanikBaglam, hedef: Set<string>) => void;
  /** çizim: mekanizmanın kendi görsel durumunu döndür (görünüm katmanı için) */
  cizimVerisi?: (s: S) => unknown;
}

/** çalışma anında kurulmuş bir mekanizma (durumuyla) */
export interface KuruluMekanik { m: Mekanik<unknown, unknown>; durum: unknown }

const kayit = new Map<string, Mekanik<unknown, unknown>>();

export function mekanikKaydet<S, V>(m: Mekanik<S, V>): void {
  if (kayit.has(m.ad)) throw new Error(`mekanik iki kez kaydedildi: ${m.ad}`);
  kayit.set(m.ad, m as unknown as Mekanik<unknown, unknown>);
}
export const mekanikler = (): Mekanik<unknown, unknown>[] => [...kayit.values()];
export const mekanikBul = (ad: string) => kayit.get(ad);

/** bölüm verisinden kurulu mekanik listesi üretir */
export function mekanikleriKur(tanim: BolumTanim, b: MekanikBaglam): KuruluMekanik[] {
  const sonuc: KuruluMekanik[] = [];
  const veri = (tanim.mekanik ?? {}) as Record<string, unknown>;
  for (const m of kayit.values()) {
    const v = veri[m.alan];
    if (v === undefined) continue;
    if (!m.varMi(v)) continue;
    sonuc.push({ m, durum: m.kur(v, b) });
  }
  return sonuc;
}

/** hedef kümesi: düğme grupları + mekanizma hedefleri. `grup` yalnız sayısal gruplara yazılır. */
export function mekanikHedefleri(kurulu: KuruluMekanik[], b: MekanikBaglam, gruplar: Uint8Array): Set<string> {
  const s = new Set<string>();
  for (const k of kurulu) if (k.m.hedefler) k.m.hedefler(k.durum, b, s);
  // "grup:N" biçimindeki hedefler sayısal düğme gruplarını da açar
  for (const h of s) if (h.startsWith('grup:')) gruplar[Number(h.slice(5))] = 1;
  return s;
}

/** yardımcılar: gövde kare aralığı */
export const kareMin = (v: number) => Math.floor(v / 32);
export const kareMax = (v: number) => Math.floor((v - 0.01) / 32);
export type { Karakter, Govde };
