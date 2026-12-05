// Yan bölüm üreteci sınaması: npx tsx src/services/masa/motor/atesSuUretec.sinama.ts
import assert from 'node:assert/strict';
import { adayUret, doluluk, kademeOf, odulHepsiAlinir, yanBolumUret, zorlukKademe } from './atesSuUretec';
import { DOLULUK_ALT } from './atesSuUretecKalip';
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

dene('kademe dağılımı tohumdan: her 10 tohumda 3 kolay, 4 orta, 2 zor, 1 çok zor', () => {
  const say = [0, 0, 0, 0];
  for (let t = 1; t <= 140; t++) say[kademeOf(t)]++;
  assert.deepEqual(say, [42, 56, 28, 14]);
});

dene('aynı tohum aynı bölümü veriyor; üretilen bölüm çözümüyle bitiyor, ödülleri alınıyor', () => {
  const tohum = 3; // kolay kademe: sınama kısa sürsün
  const a = yanBolumUret(tohum, 'orman'), b = yanBolumUret(tohum, 'orman');
  assert.ok(a && b);
  assert.deepEqual(a, b);
  assert.equal(a!.kademe, 0);
  assert.ok(odulHepsiAlinir(a!.bolum));
  assert.ok(doluluk(a!.bolum) >= DOLULUK_ALT);
});

dene(`kayıtlı ${YAN_BOLUMLER.length} yan bölüm: çözümle bitiyor, bütün elmas/yonca erişilebilir, doluluk yeterli`, () => {
  assert.equal(YAN_BOLUMLER.length, 140);
  for (const b of YAN_BOLUMLER) {
    const r = oynat(b, b.cozum!);
    assert.ok(r.bitti && !r.d.olum, b.id);
    assert.ok(odulHepsiAlinir(b), `${b.id}: her ödül çözüm yolunda alınmalı`);
    assert.ok(r.d.elmas.length >= 2, `${b.id}: elmas`);
    assert.ok(doluluk(b) >= DOLULUK_ALT, `${b.id}: doluluk ${doluluk(b)}`);
  }
});

dene('zorluk dağılımı hedefin ±%5 içinde (%30 kolay, %40 orta, %20 zor, %10 çok zor) ve kimliğin tohumuyla uyumlu', () => {
  const say = [0, 0, 0, 0];
  for (const b of YAN_BOLUMLER) {
    assert.ok(b.zorluk != null && b.zorluk >= 1 && b.zorluk <= 10, b.id);
    const k = zorlukKademe(b.zorluk!);
    say[k]++;
    assert.equal(k, kademeOf(Number(b.id.split('-').pop())), b.id);
  }
  const hedef = [0.3, 0.4, 0.2, 0.1];
  say.forEach((s, i) => assert.ok(Math.abs(s / YAN_BOLUMLER.length - hedef[i]) <= 0.05, `kademe ${i}: ${s}`));
});

console.log(`${n} sınama geçti`);
