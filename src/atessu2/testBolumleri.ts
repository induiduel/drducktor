/**
 * 20 senaryo test bölümü — serbest erişim (menüde "Test" sekmesi).
 *
 * Haritalar `tasarim/senaryolar.ts` içindeki senaryolardan derlenir; her bölümün
 * çözüm betiği de burada hazır tutulur (ölçüm ve otomatik sınama için).
 */
import { senaryoDerle } from './tasarim/senaryoDerle';
import { TEST_SENARYOLARI } from './tasarim/senaryolar';
import type { BolumTanim } from './levels';
import type { Adim } from './senaryo';

const derlenmis = TEST_SENARYOLARI.map((s) => senaryoDerle(s));

export const TEST_BOLUMLERI: BolumTanim[] = derlenmis.map((d) => d.bolum);

/** menü kartları için senaryo üst verisi */
export const TEST_BILGI = TEST_SENARYOLARI.map((s) => ({ ad: s.ad, tema: s.tema, zorluk: s.zorluk, ipucu: s.ipucu ?? '' }));

export const TEST_COZUMLERI: Record<string, Adim[]> = Object.fromEntries(
  TEST_SENARYOLARI.map((s, i) => [derlenmis[i].bolum.id, s.cozum]),
);

/** test bölümü sırası → id */
export const testId = (i: number): string | undefined => TEST_BOLUMLERI[i]?.id;
