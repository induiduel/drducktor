/** Ara sahne nesneleri: `npx tsx src/services/masa/motor/atesSuSahneNesne.sinama.ts` */
import assert from 'node:assert/strict';
import { SAHNELER } from './atesSuSahneler';
import { SAHNE_NESNELERI } from './atesSuSahneNesne';

for (const [id, liste] of Object.entries(SAHNE_NESNELERI)) {
  const s = SAHNELER[id];
  assert.ok(s, `${id}: böyle bir sahne yok`);
  for (const n of liste) {
    assert.ok(n.x >= 0 && n.x <= 1, `${id} ${n.tur}: x 0–1 olmalı`);
    if (n.adim !== undefined) assert.ok(n.adim < s.adimlar.length, `${id} ${n.tur}: adım ${n.adim} sahnede yok`);
  }
}
console.log(`✓ ara sahne nesneleri: ${Object.keys(SAHNE_NESNELERI).length} sahne, kimlikler ve adımlar geçerli`);
