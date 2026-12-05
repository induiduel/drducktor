/** Kaydırmalı Sayılar motor sınamaları: npx tsx src/bulmaca/motor/kaydir.sinama.ts */
import assert from 'node:assert/strict';
import { kaydirMotor as m, kaydirCoz, kaydirEnKisa, kaydirSezgi, type KaydirD } from './kaydir';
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
    if (d.n === 3) assert.equal(adim, hedef);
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
t('yıldız hedefi karıştırma uzunluğu değil: bulunabildiyse en kısa çözüm', () => {
  for (const s of [31, 40, 50, 55, 61, 70]) {
    const d = m.uret(baglam('kaydir', s));
    const tam = kaydirCoz(d.n, d.t, 3_000_000)!;
    // Bütçede bulunduysa tam en kısa; bulunamadıysa (ağırlıklı arama) en kısadan az olamaz
    if (s <= 61) assert.equal(m.hedefHamle!(d), tam.length, `seviye ${s}`);
    else assert.ok(m.hedefHamle!(d)! >= tam.length);
    assert.ok(m.hedefHamle!(d)! >= kaydirSezgi(d.n, d.t));
  }
  // Örnek: seviye 60 (4×4, 60 karıştırma) gerçek en kısa yoldan çok daha az
  assert.ok(m.uret(baglam('kaydir', 60)).en < 60);
});
t('4×4 / 5×5 ipucu en kısa yolu izler: her adımda kalan en kısa uzunluk 1 azalır', () => {
  for (const s of [45, 75]) {
    let d = m.uret(baglam('kaydir', s));
    let kalan = kaydirCoz(d.n, d.t, 3_000_000)!.length;
    // oyuncu yoldan sapsa bile ipucu yeni durumdan en kısa yola döner
    const e = d.t.indexOf(0);
    const sapma = [e - 1, e + 1, e - d.n, e + d.n].find((k) => k >= 0 && k < d.n * d.n && (Math.floor(k / d.n) === Math.floor(e / d.n) || k % d.n === e % d.n) && k !== m.ipucu!(d)!.i)!;
    d = m.hamle(d, { t: 'tas', i: sapma })!;
    kalan = kaydirCoz(d.n, d.t, 3_000_000)!.length;
    for (let i = 0; i < 6 && !m.bitti(d); i++) {
      d = m.hamle(d, m.ipucu!(d)!)!;
      const yeni = kaydirCoz(d.n, d.t, 3_000_000)!.length;
      assert.equal(yeni, kalan - 1, `seviye ${s} adım ${i}`);
      kalan = yeni;
    }
  }
});
t('sezgi kabul edilebilir: 3×3 tahtalarda en kısa çözümden büyük değil', () => {
  for (let s = 1; s <= 30; s++) {
    const d = m.uret(baglam('kaydir', s));
    assert.ok(kaydirSezgi(3, d.t) <= kaydirEnKisa(3, d.t)!.length);
  }
  assert.equal(kaydirSezgi(3, [1, 2, 3, 4, 5, 6, 7, 8, 0]), 0);
  // 2 1 satır içi çatışma: Manhattan 2 + çatışma 2
  assert.equal(kaydirSezgi(3, [2, 1, 3, 4, 5, 6, 7, 8, 0]), 4);
  assert.equal(kaydirCoz(3, [2, 1, 3, 4, 5, 6, 7, 8, 0]), null, 'çözülemez tahta');
});
console.log(`${n} sınama geçti`);
