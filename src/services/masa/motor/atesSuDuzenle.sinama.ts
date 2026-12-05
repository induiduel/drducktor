/** Ateş ve Su düzenleyicisi: saf işlevler, kayıtlı girdi → betik çevirisi ve bölüm dosyalarındaki kayıtlı çözümler. */
import assert from 'node:assert/strict';
import './eklentiler';
import { BOLUMLER } from './atesSuBolumler';
import { bolumDogrula, bolumJson, bolumOku, bosBolum, kareBoya, nesneBul, nesneEkle, nesneSil, boyutla } from './atesSuDuzenle';
import { adim, hazirla, ikisiKapida, SAG, YUKARI, yeniDunya } from './atesSuFizik';
import { girdiBetik, oynat } from './atesSuOyna';

let n = 0;
const dene = (ad: string, f: () => void) => { try { f(); n++; } catch (e) { console.error('✗', ad); throw e; } };

dene('boş bölüm geçerli; tekil harf taşınır', () => {
  const b = bosBolum();
  assert.deepEqual(bolumDogrula(b), []);
  const c = kareBoya(b, 5, 5, 'a');
  assert.equal(c.harita.join('').split('a').length - 1, 1);
  assert.equal(c.harita[5][5], 'a');
  assert.equal(b.harita[5][5], ' ', 'girdi değişmez');
  assert.equal(boyutla(b, 30, 10).harita[9].length, 30);
});

dene('nesne ekle, bul, sil', () => {
  const { b, secim } = nesneEkle(bosBolum(), 'gecitler', { id: 'k', x: 7, y: 2, w: 1, h: 3 });
  assert.deepEqual(nesneBul(b, 7.5, 3.5), secim);
  assert.equal(nesneSil(b, secim).gecitler.length, 0);
  const y = nesneEkle(b, 'yonca', { x: 3, y: 3 });
  assert.deepEqual(y.b.yonca, { x: 3, y: 3 });
  assert.equal('yonca' in nesneSil(y.b, y.secim), false);
});

dene('JSON gidiş-dönüş bütün bölümlerde aynı', () => {
  for (const b of BOLUMLER) assert.deepEqual(bolumOku(bolumJson(b)), b, b.id);
});

dene('kaydedilmiş girdiler betiğe çevrilince aynı oyun oynanır', () => {
  const b = BOLUMLER[0], h = hazirla(b), d = yeniDunya(h);
  const kayit: [number, number][] = [];
  for (let i = 0; i < 200; i++) kayit.push([i < 40 ? SAG : i === 50 ? SAG | YUKARI : 0, i > 100 && i < 120 ? SAG : 0]);
  for (const [a, s] of kayit) adim(h, d, { ates: a, su: s });
  for (let i = 0; i < 5; i++) adim(h, d, { ates: 0, su: 0 });
  const betik = girdiBetik(kayit);
  assert.ok(betik.length < 12);
  const r = oynat(b, betik);
  assert.deepEqual(r.d, d);
  assert.equal(r.bitti, ikisiKapida(d));
});

for (const b of BOLUMLER.filter((x) => x.cozum)) dene(`${b.id}: kayıtlı çözüm bitiyor`, () => {
  const r = oynat(b, b.cozum!);
  assert.equal(r.d.olum, null, JSON.stringify(r.d.olum));
  assert.ok(r.bitti, `${b.id}: kayıtlı çözüm iki kapıya ulaşmıyor`);
});

console.log(`${n} sınama geçti`);
