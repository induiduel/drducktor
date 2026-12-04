/** Kelime Bağla sınamaları: npx tsx src/bulmaca/motor/kelimebagla.sinama.ts */
import assert from 'node:assert/strict';
import { kelimebaglaMotor as M, type KelimeBaglaD } from './kelimebagla';
import { baglam } from '../tipler';
import { genelKelimeler } from './kelimeler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
// Kelime oyunları: kademe başına 200 seviye (1–200 ilkokul, 201–400 ortaokul, 401–600 lise)
const seviyeler = [0, 200, 400].flatMap((k) => Array.from({ length: 12 }, (_, i) => k + 1 + Math.round((i * 199) / 11)));
const sozluk = new Set(genelKelimeler());
const sirala = (s: string) => [...s].sort().join('');

/** Izgarayı çizip kesişim / bitişiklik kurallarını denetle */
function denetle(d: KelimeBaglaD) {
  const g = new Map<string, string>();
  for (const w of d.kelimeler) for (let i = 0; i < w.k.length; i++) {
    const r = w.r + (w.yon === 'd' ? i : 0), c = w.c + (w.yon === 'y' ? i : 0);
    assert.ok(r >= 0 && c >= 0 && r < d.boy && c < d.en);
    const k = `${r},${c}`; if (g.has(k)) assert.equal(g.get(k), w.k[i], 'kesişim harfi'); g.set(k, w.k[i]);
  }
  // her yatay/dikey harf dizisi (2+) bir bulmaca kelimesi olmalı (bitişik paralel yok)
  const kel = new Set(d.kelimeler.map((w) => w.k));
  for (const [dr, dc] of [[0, 1], [1, 0]]) for (let r = 0; r < d.boy; r++) for (let c = 0; c < d.en; c++) {
    if (!g.has(`${r},${c}`) || g.has(`${r - dr},${c - dc}`)) continue;
    let s = ''; let rr = r, cc = c; while (g.has(`${rr},${cc}`)) { s += g.get(`${rr},${cc}`); rr += dr; cc += dc; }
    if (s.length > 1) assert.ok(kel.has(s), `beklenmeyen dizi ${s}`);
  }
}

t('aynı bağlam aynı bulmaca; kurallı ızgara; kademe uzunlukları; her seviye < 1 sn', () => {
  for (const s of seviyeler) {
    const t0 = performance.now();
    const d = M.uret(baglam('kelimebagla', s));
    assert.ok(performance.now() - t0 < 1000, `seviye ${s} yavaş`);
    assert.deepEqual(d, M.uret(baglam('kelimebagla', s)));
    const [l0, l1] = s <= 200 ? [4, 5] : s <= 400 ? [5, 6] : [6, 7];
    assert.ok(d.harfler.length >= l0 && d.harfler.length <= l1);
    assert.ok(d.kelimeler.length >= 3 && d.kelimeler.length <= 8, `seviye ${s}: ${d.kelimeler.length}`);
    assert.ok(d.kelimeler.some((w) => sirala(w.k) === sirala(d.harfler.join(''))), 'ana kelime bulmacada');
    for (const w of [...d.kelimeler.map((x) => x.k), ...d.bonus]) assert.ok(sozluk.has(w) && w.length >= 3);
    denetle(d);
  }
});
t('ipucu art arda uygulanınca bitiyor; bonus ve karıştır', () => {
  for (const s of seviyeler) {
    let d = M.uret(baglam('kelimebagla', s));
    if (d.bonus.length) { const b = M.hamle(d, { t: 'yaz', kelime: d.bonus[0] })!; assert.equal(b.bulunanBonus.length, 1); assert.equal(M.hamle(b, { t: 'yaz', kelime: d.bonus[0] }), null); }
    const k = M.hamle(d, { t: 'karistir' })!;
    assert.equal(sirala(k.harfler.join('')), sirala(d.harfler.join(''))); assert.notDeepEqual(k.harfler, d.harfler);
    let adim = 0;
    while (!M.bitti(d)) { const y = M.hamle(d, M.ipucu!(d)!); assert.ok(y); d = y!; assert.ok(++adim < 20); }
    assert.equal(M.ipucu!(d), null);
  }
});
t('geçersiz hamle null; küçük harf kabul; girdi değişmez', () => {
  const d = M.uret(baglam('kelimebagla', 470));
  const kopya = JSON.parse(JSON.stringify(d));
  assert.equal(M.hamle(d, { t: 'yaz', kelime: 'QWX' }), null);
  assert.equal(M.hamle(d, { t: 'yaz', kelime: '' }), null);
  const w = d.kelimeler[0].k;
  const d2 = M.hamle(d, { t: 'yaz', kelime: w.toLocaleLowerCase('tr-TR') })!;
  assert.ok(d2.kelimeler[0].acik);
  assert.equal(M.hamle(d2, { t: 'yaz', kelime: w }), null);
  assert.deepEqual(d, kopya);
});
console.log(`${n} sınama geçti`);
