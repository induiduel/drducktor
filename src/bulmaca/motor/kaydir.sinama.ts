/** Kaydırmalı Sayılar motor sınamaları: npx tsx src/bulmaca/motor/kaydir.sinama.ts */
import assert from 'node:assert/strict';
import { kaydirMotor as m, kaydirEnKisa, type KaydirD } from './kaydir';
import { baglam } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
const seviyeler = [...Array(10).keys()].flatMap((k) => [1 + k * 3, 31 + k * 3, 61 + k * 3]);

t('aynı bağlam aynı bulmaca', () => {
  assert.deepEqual(m.uret(baglam('kaydir', 70)), m.uret(baglam('kaydir', 70)));
});
t('her kademeden 10 seviye: çözülebilir, ipucuyla hedef sayıda biter, < 1 sn', () => {
  for (const s of seviyeler) {
    const t0 = performance.now();
    let d: KaydirD = m.uret(baglam('kaydir', s));
    const sure = performance.now() - t0;
    assert.ok(sure < 1000, `seviye ${s}: ${sure} ms`);
    assert.ok(!m.bitti(d));
    assert.equal(d.n, s <= 30 ? 3 : s <= 60 ? 4 : 5);
    const hedef = m.hedefHamle!(d)!;
    if (d.n === 3) assert.equal(kaydirEnKisa(3, d.t)!.length, hedef);
    let adim = 0;
    while (!m.bitti(d)) { const h = m.ipucu!(d); assert.ok(h, `seviye ${s} ipucu yok`); d = m.hamle(d, h)!; assert.ok(d); assert.ok(++adim <= hedef); }
    if (d.n > 3) assert.equal(d.geri.length, 0);
  }
});
t('oyuncu dolaşsa da ipucu bitirir; çoklu kaydırma', () => {
  let d = m.uret(baglam('kaydir', 50));
  const e = d.t.indexOf(0), r = Math.floor(e / 4);
  const uzak = r * 4 + ((e % 4) < 2 ? 3 : 0);
  const d2 = m.hamle(d, { t: 'tas', i: uzak })!;
  assert.equal(d2.t[uzak], 0);
  assert.equal(d2.t.filter((v) => v === 0).length, 1);
  d = d2;
  let adim = 0;
  while (!m.bitti(d)) { d = m.hamle(d, m.ipucu!(d)!)!; assert.ok(++adim < 500); }
});
t('geçersiz hamle null, girdi değişmez', () => {
  const d = m.uret(baglam('kaydir', 5));
  const kopya = JSON.parse(JSON.stringify(d));
  const e = d.t.indexOf(0);
  assert.equal(m.hamle(d, { t: 'tas', i: e }), null);
  const capraz = [...Array(9).keys()].find((i) => Math.floor(i / 3) !== Math.floor(e / 3) && i % 3 !== e % 3)!;
  assert.equal(m.hamle(d, { t: 'tas', i: capraz }), null);
  assert.equal(m.hamle(d, { t: 'tas', i: 99 }), null);
  m.hamle(d, { t: 'tas', i: e % 3 === 0 ? e + 1 : e - 1 });
  assert.deepEqual(d, kopya);
});
console.log(`${n} sınama geçti`);
