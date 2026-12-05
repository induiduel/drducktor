// Yan bölüm üreteci sınaması: npx tsx src/services/masa/motor/atesSuUretec.sinama.ts
import assert from 'node:assert/strict';
import { adayUret, yanBolumUret } from './atesSuUretec';
import { oynat } from './atesSuOyna';
import { YAN_BOLUMLER } from './atesSuBolumler';

let n = 0;
const dene = (ad: string, f: () => void) => { f(); n++; console.log('✓', ad); };

dene('aday belirlenimci ve biçimi doğru (24×14, iki başlangıç, iki kapı)', () => {
  const a = adayUret(42), b = adayUret(42);
  assert.deepEqual(a, b);
  assert.equal(a.harita.length, 14);
  assert.ok(a.harita.every((s) => s.length === 24));
  const t = a.harita.join('');
  for (const c of 'asAS') assert.equal(t.split(c).length - 1, 1, c);
});

dene('üretilen yan bölüm kayıtlı çözümüyle baştan sona oynanıyor', () => {
  for (const tohum of [1, 2]) {
    const u = yanBolumUret(tohum);
    assert.ok(u, `tohum ${tohum}`);
    const r = oynat(u!.bolum, u!.bolum.cozum!);
    assert.ok(r.bitti && !r.d.olum, `tohum ${tohum} bitmeli`);
    assert.ok(u!.zorluk >= 1 && u!.zorluk <= 10);
  }
});

dene(`kayıtlı ${YAN_BOLUMLER.length} yan bölümün hepsi kayıtlı çözümüyle bitiyor`, () => {
  assert.ok(YAN_BOLUMLER.length >= 140);
  for (const b of YAN_BOLUMLER) {
    const r = oynat(b, b.cozum!);
    assert.ok(r.bitti && !r.d.olum, b.id);
  }
});

console.log(`${n} sınama geçti`);
