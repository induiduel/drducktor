/** Buz Kaydırma motor sınamaları: npx tsx src/bulmaca/motor/buz.sinama.ts */
import assert from 'node:assert/strict';
import { buzMotor as m, buzCoz, type BuzD } from './buz';
import { baglam } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
const seviyeler = [...Array(10).keys()].flatMap((k) => [1 + k * 3, 31 + k * 3, 61 + k * 3]);

t('aynı bağlam aynı bulmaca', () => {
  assert.deepEqual(m.uret(baglam('buz', 64)), m.uret(baglam('buz', 64)));
});
t('her kademeden 10 seviye: çözülebilir, ipucuyla en kısa sürede biter, < 1 sn', () => {
  let enUzun = 0;
  const uzunluk: number[] = [];
  for (const s of seviyeler) {
    const t0 = performance.now();
    let d: BuzD = m.uret(baglam('buz', s));
    const sure = performance.now() - t0;
    enUzun = Math.max(enUzun, sure);
    assert.ok(sure < 1000, `seviye ${s}: ${sure} ms`);
    assert.equal(d.n, s <= 30 ? 5 : s <= 60 ? 6 : 7);
    assert.ok(!m.bitti(d));
    const hedef = m.hedefHamle!(d)!;
    uzunluk.push(hedef);
    assert.equal(buzCoz(d)!.length, hedef);
    let adim = 0;
    while (!m.bitti(d)) { const h = m.ipucu!(d); assert.ok(h, `seviye ${s} ipucu yok`); d = m.hamle(d, h)!; assert.ok(d); assert.ok(++adim <= hedef); }
    assert.equal(adim, hedef);
  }
  console.log(`    en uzun üretim ${enUzun.toFixed(0)} ms; çözüm uzunlukları ${uzunluk.join(' ')}`);
});
t('kademe mekanikleri: ortaokulda kilit, lisede boya ve ok', () => {
  const o = m.uret(baglam('buz', 45));
  assert.ok(o.kilit.some((x) => x >= 0));
  const l = m.uret(baglam('buz', 80));
  assert.ok(l.boya.some((x) => x >= 0) && l.ok.some(Boolean));
});
t('geçersiz hamle null, girdi değişmez', () => {
  const d = m.uret(baglam('buz', 3));
  const kopya = JSON.parse(JSON.stringify(d));
  assert.equal(m.hamle(d, { t: 'it', blok: 9, yon: 'y' }), null);
  assert.equal(m.hamle(d, { t: 'it', blok: 0, yon: 'x' as never }), null);
  // kımıldamayan yön
  const n = d.n, b = d.bloklar[0];
  const dar: Record<string, boolean> = { y: b.i < n, a: b.i >= n * (n - 1), s: b.i % n === 0, g: b.i % n === n - 1 };
  for (const y of ['y', 'a', 's', 'g'] as const) {
    const r = m.hamle(d, { t: 'it', blok: 0, yon: y });
    if (dar[y]) assert.equal(r, null);
  }
  assert.deepEqual(d, kopya);
});
console.log(`${n} sınama geçti`);
