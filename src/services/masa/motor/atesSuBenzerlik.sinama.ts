/**
 * Kopya düzen kapısı: iki hikâye bölümü `BENZERLIK_ESIK` ve üstünde benzeşiyorsa ikisi de `KOPYA_BEKLEYEN`de olmalı.
 * Liste yalnız KÜÇÜLÜR: listedeki bir bölüm artık hiçbir bölüme eşik üstünde benzemiyorsa sınama düşer (listeden çıkarın).
 */
import assert from 'node:assert/strict';
import { BOLUMLER } from './atesSuBolumler';
import { BENZERLIK_ESIK, benzerlik } from './atesSuBenzerlik';

export const KOPYA_BEKLEYEN: readonly string[] = [
  'ates-kelebegi', 'demirci-golem', 'kaya-kartali', 'kaya-yagmuru', 'kemik-ejdercik', 'kukurt-kurbagasi', 'kul-yagmuru',
  'magma-baligi', 'obsidyen-ocagi', 'ors-ezici', 'tek-tek', 'ters-akinti-lav',
];

const yuksek = new Set<string>();
for (let i = 0; i < BOLUMLER.length; i++) for (let j = i + 1; j < BOLUMLER.length; j++) {
  const a = BOLUMLER[i], b = BOLUMLER[j], o = benzerlik(a, b);
  if (o < BENZERLIK_ESIK) continue;
  yuksek.add(a.id); yuksek.add(b.id);
  assert.ok(KOPYA_BEKLEYEN.includes(a.id) && KOPYA_BEKLEYEN.includes(b.id), `${a.id} ile ${b.id} çok benziyor (${o.toFixed(2)}): düzeni çeşitlendirin`);
}
for (const id of KOPYA_BEKLEYEN) assert.ok(yuksek.has(id), `${id} artık kopya değil: KOPYA_BEKLEYEN'den çıkarın`);
assert.equal(new Set(KOPYA_BEKLEYEN).size, KOPYA_BEKLEYEN.length);
console.log(`✓ benzerlik: ${KOPYA_BEKLEYEN.length} bölüm kopya listesinde (eşik ${BENZERLIK_ESIK})`);
