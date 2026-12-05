// Dikey macera yolu yerleşimi: her durak bir kez, hikâye sırasıyla aşağıdan yukarı, sütun içinde; bantlar boşluksuz
import assert from 'node:assert/strict';
import { BOLGELER, DURAKLAR } from './atesSuHarita';
import { ADIM, YOL_W, yolDilimi, yolDuzeni, yolParcalari } from './atesSuYol';

const dene = (ad: string, f: () => void) => { f(); console.log(`ok ${ad}`); };

dene('her durak yerleşir, yalnız bir bantta', () => {
  const y = yolDuzeni(BOLGELER, (_b, i) => (i === 0 ? { ad: 'Diyar I', alt: 'x' } : null));
  const hepsi = y.bantlar.flatMap((b) => b.duraklar.map((d) => d.d.id));
  assert.equal(hepsi.length, DURAKLAR.length);
  assert.equal(new Set(hepsi).size, DURAKLAR.length);
  for (const d of DURAKLAR) assert.ok(y.dizin.has(d.id), d.id);
});

dene('ana yol aşağıdan yukarı, sabit adımla; x sütun içinde', () => {
  const y = yolDuzeni();
  for (let i = 1; i < y.ana.length; i++) {
    assert.ok(y.ana[i].y < y.ana[i - 1].y, `${y.ana[i].d.id} bir öncekinden yukarıda`);
    assert.ok(y.ana[i - 1].y - y.ana[i].y >= ADIM, 'adım');
  }
  for (const d of y.dizin.values()) { assert.ok(d.x >= 0 && d.x <= YOL_W); assert.ok(d.y > 0 && d.y < y.H); }
  assert.deepEqual(y.ana.map((a) => a.d.id), DURAKLAR.filter((d) => d.tur !== 'yan').map((d) => d.id), 'hikâye sırası');
});

dene('bantlar boşluksuz ve yolu baştan sona kaplar', () => {
  const y = yolDuzeni(BOLGELER, (_b, i) => (i % 5 === 0 ? { ad: 'D', alt: '' } : null));
  const s = [...y.bantlar].sort((a, b) => a.ust - b.ust);
  assert.equal(s[0].ust, 0);
  for (let i = 1; i < s.length; i++) assert.equal(s[i].ust, s[i - 1].ust + s[i - 1].h);
  assert.equal(s.at(-1)!.ust + s.at(-1)!.h, y.H);
});

dene('yol parçaları bant dilimleriyle aynı geometri', () => {
  const y = yolDuzeni();
  const p = yolParcalari(y.ana);
  assert.equal(p.length, y.ana.length - 1);
  assert.match(yolDilimi(y.ana, p, 0, 2), /^M[\d.]+,[\d.]+ C.* C/);
  assert.equal(yolDilimi(y.ana, p, 3, 3), '');
});

dene('500 duraklı uydurma yol da yerleşir (ölçek)', () => {
  const b0 = BOLGELER[0];
  const sahte = Array.from({ length: 50 }, (_, k) => ({ ...b0, id: `s${k}`, duraklar: Array.from({ length: 10 }, (__, j) => ({ ...b0.duraklar[4], id: `s${k}-${j}`, onceki: [] })) }));
  const t = performance.now();
  const y = yolDuzeni(sahte);
  assert.equal(y.ana.length, 500);
  assert.ok(performance.now() - t < 50, 'hızlı');
});
