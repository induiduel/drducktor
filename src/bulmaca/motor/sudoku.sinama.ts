/** Sudoku sınamaları: npx tsx src/bulmaca/motor/sudoku.sinama.ts */
import assert from 'node:assert/strict';
import { sudokuMotor as M, cozumSay, type SudokuD } from './sudoku';
import { baglam } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
const SEV = [1, 4, 7, 10, 13, 16, 19, 22, 25, 30];
const seviyeler = [0, 30, 60].flatMap((k) => SEV.map((s) => s + k));

t('boyutlar ve tek çözüm (her kademeden 10 seviye), 1 sn altında', () => {
  for (const s of seviyeler) {
    const t0 = performance.now();
    const d = M.uret(baglam('sudoku', s));
    const ms = performance.now() - t0;
    assert.ok(ms < 1000, `seviye ${s}: ${ms.toFixed(0)} ms`);
    assert.equal(d.n, s <= 30 ? 4 : s <= 60 ? 6 : 9);
    const c = cozumSay(d.verili, d.n, d.kr, d.kc, 2);
    assert.equal(c.sayi, 1, `seviye ${s} tek çözümlü değil`);
    assert.deepEqual(c.ilk, d.cozum);
    assert.ok(!M.bitti(d));
  }
});
t('aynı bağlam aynı bulmaca; JSON gidiş-dönüş', () => {
  const a = M.uret(baglam('sudoku', 75)), b = M.uret(baglam('sudoku', 75));
  assert.deepEqual(a, b);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
});
t('ipucu tekrar tekrar uygulanınca biter (yanlış hücre de düzelir)', () => {
  for (const s of seviyeler) {
    let d = M.uret(baglam('sudoku', s)) as SudokuD;
    const bos = d.tablo.findIndex((v) => !v);
    d = M.hamle(d, { t: 'yaz', i: bos, v: (d.cozum[bos] % d.n) + 1 })!;
    let k = 0;
    while (!M.bitti(d)) { const h = M.ipucu!(d); assert.ok(h); d = M.hamle(d, h!)!; assert.ok(d); assert.ok(++k < 200); }
    assert.equal(M.ipucu!(d), null);
  }
});
t('geçersiz hamleler null, girdi değişmez', () => {
  const d = M.uret(baglam('sudoku', 40));
  const kopya = JSON.parse(JSON.stringify(d));
  const verili = d.verili.findIndex(Boolean), bos = d.verili.findIndex((v) => !v);
  assert.equal(M.hamle(d, { t: 'yaz', i: verili, v: 1 }), null);
  assert.equal(M.hamle(d, { t: 'yaz', i: -1, v: 1 }), null);
  assert.equal(M.hamle(d, { t: 'yaz', i: bos, v: d.n + 1 }), null);
  assert.equal(M.hamle(d, { t: 'yaz', i: bos, v: 0 }), null);
  const y = M.hamle(d, { t: 'yaz', i: bos, v: 1 })!;
  assert.equal(y.tablo[bos], 1);
  assert.deepEqual(d, kopya);
  assert.equal(M.hedefHamle, undefined);
  assert.match(M.ozet!(d), /^6×6 · \d+ verili$/);
});
console.log(`${n} sınama geçti`);
