/** Lambalar motor sınamaları: npx tsx src/bulmaca/motor/lamba.sinama.ts */
import assert from 'node:assert/strict';
import { lambaMotor as m, lambaCoz, type LambaD } from './lamba';
import { baglam } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
const seviyeler = [...Array(10).keys()].flatMap((k) => [1 + k * 3, 31 + k * 3, 61 + k * 3]);

t('aynı bağlam aynı bulmaca', () => {
  assert.deepEqual(m.uret(baglam('lamba', 40)), m.uret(baglam('lamba', 40)));
});
t('her kademeden 10 seviye: çözülebilir, ipucuyla biter, en az basış doğru, < 1 sn', () => {
  for (const s of seviyeler) {
    const t0 = performance.now();
    let d: LambaD = m.uret(baglam('lamba', s));
    const sure = performance.now() - t0;
    assert.ok(sure < 1000, `seviye ${s}: ${sure} ms`);
    assert.ok(!m.bitti(d));
    const hedef = m.hedefHamle!(d)!;
    assert.equal(lambaCoz(d.n, d.capraz, d.l)!.length, hedef);
    let adim = 0;
    while (!m.bitti(d)) { const h = m.ipucu!(d); assert.ok(h); d = m.hamle(d, h)!; assert.ok(++adim <= hedef); }
    assert.equal(adim, hedef);
  }
});
t('geçersiz hamle null, girdi değişmez', () => {
  const d = m.uret(baglam('lamba', 5));
  const kopya = JSON.parse(JSON.stringify(d));
  assert.equal(m.hamle(d, { t: 'bas', i: -1 }), null);
  assert.equal(m.hamle(d, { t: 'bas', i: d.n * d.n }), null);
  assert.equal(m.hamle(d, { t: 'yok' } as never), null);
  m.hamle(d, { t: 'bas', i: 0 });
  assert.deepEqual(d, kopya);
});
t('kademeler: boyut ve çapraz kip', () => {
  assert.equal(m.uret(baglam('lamba', 1)).n, 3);
  assert.equal(m.uret(baglam('lamba', 45)).n, 5);
  const l = m.uret(baglam('lamba', 90));
  assert.ok(l.capraz && l.n === 6);
});
console.log(`${n} sınama geçti`);
