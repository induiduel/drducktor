/** Resimli Bulmaca sınamaları: npx tsx src/bulmaca/motor/resim.sinama.ts */
import assert from 'node:assert/strict';
import { resimMotor as M, mantikCoz, satirCoz, ipucuCikar, type ResimD } from './resim';
import { baglam } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
const SEV = [1, 4, 7, 10, 13, 16, 19, 22, 25, 30];
const seviyeler = [0, 30, 60].flatMap((k) => SEV.map((s) => s + k));

t('satır çözücü', () => {
  assert.deepEqual(satirCoz([-1, -1, -1, -1, -1], [5]), [1, 1, 1, 1, 1]);
  assert.deepEqual(satirCoz([-1, -1, -1, -1, -1], [3]), [-1, -1, 1, -1, -1]);
  assert.deepEqual(satirCoz([-1, -1, -1, -1, -1], [2, 2]), [1, 1, 0, 1, 1]);
  assert.deepEqual(satirCoz([-1, -1, -1], []), [0, 0, 0]);
  assert.equal(satirCoz([1, -1, -1], []), null);
  assert.deepEqual(satirCoz([-1, 1, -1, -1, -1, -1], [1, 1]), [0, 1, 0, -1, -1, -1]);
});
t('boyutlar, mantıkla tek çözüm, 1 sn altında', () => {
  for (const s of seviyeler) {
    const t0 = performance.now();
    const d = M.uret(baglam('resim', s));
    const ms = performance.now() - t0;
    assert.ok(ms < 1000, `seviye ${s}: ${ms.toFixed(0)} ms`);
    const [a, b] = s <= 30 ? [5, 5] : s <= 60 ? [8, 10] : [12, 15];
    assert.ok(d.w >= a && d.w <= b && d.h === d.w, `seviye ${s}: ${d.w}`);
    assert.ok(d.cozum.some((v) => v === 0), `seviye ${s}: son çare tablosu`);
    assert.deepEqual(mantikCoz(d.w, d.h, d.satir, d.sutun), d.cozum);
    for (let r = 0; r < d.h; r++) assert.deepEqual(ipucuCikar(d.cozum.slice(r * d.w, r * d.w + d.w)), d.satir[r]);
  }
});
t('aynı bağlam aynı bulmaca', () => assert.deepEqual(M.uret(baglam('resim', 88)), M.uret(baglam('resim', 88))));
t('ipucu tekrar tekrar uygulanınca biter; çarpılar önemsiz', () => {
  for (const s of seviyeler) {
    let d = M.uret(baglam('resim', s)) as ResimD;
    const bos = d.cozum.indexOf(0);
    d = M.hamle(d, { t: 'boya', i: bos, k: 'dolu' })!;
    let k = 0;
    while (!M.bitti(d)) { const h = M.ipucu!(d); assert.ok(h); d = M.hamle(d, h!)!; assert.ok(d); assert.ok(++k < 400); }
    assert.equal(M.ipucu!(d), null);
    const d2 = M.hamle(d, { t: 'boya', i: bos, k: 'carpi' })!;
    assert.ok(M.bitti(d2));
  }
});
t('geçersiz hamleler null, girdi değişmez', () => {
  const d = M.uret(baglam('resim', 5));
  const kopya = JSON.parse(JSON.stringify(d));
  assert.equal(M.hamle(d, { t: 'boya', i: 0, k: 'bos' }), null);
  assert.equal(M.hamle(d, { t: 'boya', i: 999, k: 'dolu' }), null);
  assert.equal(M.hamle(d, { t: 'boya', i: 0, k: 'mor' as 'dolu' }), null);
  assert.ok(M.hamle(d, { t: 'boya', i: 0, k: 'carpi' }));
  assert.deepEqual(d, kopya);
});
console.log(`${n} sınama geçti`);
