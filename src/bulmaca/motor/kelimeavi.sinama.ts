/** Kelime Avı sınamaları: npx tsx src/bulmaca/motor/kelimeavi.sinama.ts */
import assert from 'node:assert/strict';
import { kelimeaviMotor as M, cizgi } from './kelimeavi';
import { baglam } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
const seviyeler = [...Array.from({ length: 10 }, (_, i) => 1 + i * 3), ...Array.from({ length: 10 }, (_, i) => 31 + i * 3), ...Array.from({ length: 10 }, (_, i) => 61 + i * 3)];
const oku = (g: string[][], bas: [number, number], son: [number, number]) => cizgi(bas, son)!.map(([r, c]) => g[r][c]).join('');

t('aynı bağlam aynı bulmaca; boyutlar ve kelime sayıları kademeye uygun; her seviye < 1 sn', () => {
  for (const s of seviyeler) {
    const t0 = performance.now();
    const d = M.uret(baglam('kelimeavi', s));
    assert.ok(performance.now() - t0 < 1000, `seviye ${s} yavaş`);
    assert.deepEqual(d, M.uret(baglam('kelimeavi', s)));
    const [a, b, k0, k1] = s <= 30 ? [6, 7, 4, 6] : s <= 60 ? [8, 9, 6, 8] : [10, 12, 8, 12];
    assert.ok(d.n >= a && d.n <= b, `seviye ${s} boyut ${d.n}`);
    assert.ok(d.kelimeler.length >= Math.min(k0, 4) && d.kelimeler.length <= k1, `seviye ${s}: ${d.kelimeler.length} kelime`);
    assert.ok(d.izgara.every((r) => r.length === d.n && r.every((h) => /^[A-ZÇĞİÖŞÜ]$/.test(h))));
    for (const w of d.kelimeler) assert.equal(oku(d.izgara, w.bas, w.son), w.k);
    if (s <= 30) for (const w of d.kelimeler) assert.ok(w.son[0] >= w.bas[0] && w.son[1] >= w.bas[1] && (w.son[0] === w.bas[0] || w.son[1] === w.bas[1]), 'ilkokul: yalnız sağa/aşağı');
  }
});
t('ipucu art arda uygulanınca bitiyor; ters seçim de geçerli', () => {
  for (const s of seviyeler) {
    let d = M.uret(baglam('kelimeavi', s));
    let adim = 0;
    while (!M.bitti(d)) {
      const h = M.ipucu!(d)!;
      const ters = adim % 2 ? { t: 'sec' as const, bas: h.son, son: h.bas } : h;
      const y = M.hamle(d, ters); assert.ok(y, `seviye ${s} ipucu geçersiz`); d = y!; adim++;
      assert.ok(adim < 50);
    }
    assert.equal(M.ipucu!(d), null);
  }
});
t('geçersiz hamle null; girdi değişmez', () => {
  const d = M.uret(baglam('kelimeavi', 40));
  const kopya = JSON.parse(JSON.stringify(d));
  assert.equal(M.hamle(d, { t: 'sec', bas: [0, 0], son: [1, 2] }), null, 'düz değil');
  assert.equal(M.hamle(d, { t: 'sec', bas: [0, 0], son: [0, 0] }), null, 'tek hücre');
  assert.equal(M.hamle(d, { t: 'sec', bas: [0, 0], son: [0, 99] }), null, 'dışarı');
  const w = d.kelimeler[0];
  const d2 = M.hamle(d, { t: 'sec', bas: w.bas, son: w.son })!;
  assert.ok(d2.kelimeler[0].bulundu);
  assert.equal(M.hamle(d2, { t: 'sec', bas: w.bas, son: w.son }), null, 'ikinci kez');
  assert.deepEqual(d, kopya);
});
console.log(`${n} sınama geçti`);
