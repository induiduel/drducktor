/** Sayı Yolu motor sınamaları: npx tsx src/bulmaca/motor/sayiyolu.sinama.ts */
import assert from 'node:assert/strict';
import { sayiyoluMotor as m, sayiyoluSay, sayiyoluBitti, type SayiyoluD } from './sayiyolu';
import { baglam } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
const seviyeler = [...Array(10).keys()].flatMap((k) => [1 + k * 3, 31 + k * 3, 61 + k * 3]);

t('aynı bağlam aynı bulmaca', () => {
  assert.deepEqual(m.uret(baglam('sayiyolu', 77)), m.uret(baglam('sayiyolu', 77)));
});
t('her kademeden 10 seviye: çözüm geçerli ve tek, ipucuyla biter, < 1 sn', () => {
  let enUzun = 0;
  for (const s of seviyeler) {
    const t0 = performance.now();
    let d: SayiyoluD = m.uret(baglam('sayiyolu', s));
    const sure = performance.now() - t0;
    enUzun = Math.max(enUzun, sure);
    assert.ok(sure < 1000, `seviye ${s}: ${sure} ms`);
    assert.ok(sayiyoluBitti(d.n, d.cozum));
    assert.ok(!m.bitti(d));
    const say = sayiyoluSay(d.n, d.v, d.cozum);
    assert.ok(say.sayi === 1 && !say.sinir, `seviye ${s} tek değil`);
    let adim = 0;
    const hedef = m.hedefHamle!(d)!;
    while (!m.bitti(d)) { const h = m.ipucu!(d); assert.ok(h); d = m.hamle(d, h)!; assert.ok(d); assert.ok(++adim <= hedef); }
  }
  console.log(`    en uzun üretim ${enUzun.toFixed(0)} ms`);
});
t('yanlış yazılan hücre ipucuyla düzelir; sayı taşınır', () => {
  let d = m.uret(baglam('sayiyolu', 10));
  const bos = d.v.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
  const yanlis = d.cozum[bos[1]];
  d = m.hamle(d, { t: 'yaz', i: bos[0], v: yanlis })!;
  assert.equal(d.v[bos[0]], yanlis);
  const d2 = m.hamle(d, { t: 'yaz', i: bos[1], v: yanlis })!;
  assert.equal(d2.v[bos[0]], 0);
  assert.equal(d2.v[bos[1]], yanlis);
  let adim = 0;
  while (!m.bitti(d)) { d = m.hamle(d, m.ipucu!(d)!)!; assert.ok(++adim < 100); }
});
t('geçersiz hamle null, girdi değişmez', () => {
  const d = m.uret(baglam('sayiyolu', 40));
  const kopya = JSON.parse(JSON.stringify(d));
  const ver = d.verili.indexOf(true), bos = d.verili.indexOf(false);
  assert.equal(m.hamle(d, { t: 'yaz', i: ver, v: 0 }), null);
  assert.equal(m.hamle(d, { t: 'yaz', i: bos, v: d.v[ver] }), null);
  assert.equal(m.hamle(d, { t: 'yaz', i: bos, v: 999 }), null);
  assert.equal(m.hamle(d, { t: 'yaz', i: -1, v: 1 }), null);
  assert.equal(m.hamle(d, { t: 'yaz', i: bos, v: 0 }), null);
  m.hamle(d, { t: 'yaz', i: bos, v: d.cozum[bos] });
  assert.deepEqual(d, kopya);
});
console.log(`${n} sınama geçti`);
