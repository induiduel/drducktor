/**
 * Ateş ve Su fizik hissi sınaması: `npx tsx src/services/masa/motor/atesSuFizik.sinama.ts`
 * Değişken zıplama ve eklenti (mekanik) kaydı.
 */
import assert from 'node:assert/strict';
import { BOLUMLER } from './atesSuBolumler';
import { adim, hazirla, YERCEKIMI, YUKARI, ZIPLA, yeniDunya } from './atesSuFizik';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };

dene('değişken zıplama: erken bırakınca alçak, basılı tutunca tam boy (en yüksek nokta değişmez)', () => {
  const h = hazirla(BOLUMLER[0]);
  const tepe = (tut: number) => {
    const d = yeniDunya(h);
    for (let i = 0; i < 10; i++) adim(h, d, { ates: 0, su: 0 });
    const y0 = d.ates.y; let en = y0;
    for (let i = 0; i < 60; i++) { adim(h, d, { ates: i < tut ? YUKARI : 0, su: 0 }); en = Math.min(en, d.ates.y); }
    return y0 - en;
  };
  const kisa = tepe(3), uzun = tepe(30);
  assert.ok(uzun > kisa * 1.5, `uzun ${uzun} / kısa ${kisa}`);
  assert.ok(Math.abs(uzun - (ZIPLA * ZIPLA) / (2 * YERCEKIMI)) < 0.3, `tam boy ${uzun}`);
});

console.log(`${say} sınama geçti`);
