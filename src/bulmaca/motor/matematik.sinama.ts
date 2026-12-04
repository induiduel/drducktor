/** Matematik Bilmecesi sınamaları: npx tsx src/bulmaca/motor/matematik.sinama.ts */
import assert from 'node:assert/strict';
import { matematikMotor as M } from './matematik';
import { baglam } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
const seviyeler = Array.from({ length: 90 }, (_, i) => i + 1);

t('her seviye: tam sayı cevap, soru içeriği var, deterministik', () => {
  const turler = new Set<string>();
  for (const s of seviyeler) {
    const d = M.uret(baglam('matematik', s));
    turler.add(d.tur);
    assert.ok(Number.isInteger(d.cevap), `seviye ${s}: ${d.cevap}`);
    assert.ok(d.satirlar.length || d.sekil, `seviye ${s}: boş soru`);
    assert.ok(d.kural && d.baslik);
    if (d.sekil) {
      const son = d.sekil.ornekler[3];
      assert.equal(son[son.length - 1], null);
      assert.equal(d.sekil.ornekler.length, 4);
    }
    assert.deepEqual(d, M.uret(baglam('matematik', s)));
    assert.ok(!M.bitti(d));
  }
  assert.equal(turler.size, 4);
});
t('ipucu cevabı verir ve bulmaca biter', () => {
  for (const s of seviyeler) {
    let d = M.uret(baglam('matematik', s));
    d = M.hamle(d, { t: 'cevap', deger: String(d.cevap + 1) })!;
    assert.equal(d.yanlis, 1); assert.ok(!M.bitti(d));
    d = M.hamle(d, M.ipucu!(d)!)!;
    assert.ok(M.bitti(d));
    assert.equal(M.ipucu!(d), null);
    assert.equal(M.hedefHamle!(d), 1);
  }
});
t('geçersiz hamle null, girdi değişmez; eksi işareti kabul', () => {
  const d = M.uret(baglam('matematik', 70));
  const kopya = JSON.parse(JSON.stringify(d));
  assert.equal(M.hamle(d, { t: 'cevap', deger: '' }), null);
  assert.equal(M.hamle(d, { t: 'cevap', deger: '1.5' }), null);
  assert.equal(M.hamle(d, { t: 'cevap', deger: 'abc' }), null);
  assert.deepEqual(d, kopya);
  const neg = { ...d, cevap: -12 };
  assert.ok(M.bitti(M.hamle(neg, { t: 'cevap', deger: '−12' })!));
  const bitmis = M.hamle(d, { t: 'cevap', deger: String(d.cevap) })!;
  assert.equal(M.hamle(bitmis, { t: 'cevap', deger: '1' }), null);
});
console.log(`${n} sınama geçti`);
