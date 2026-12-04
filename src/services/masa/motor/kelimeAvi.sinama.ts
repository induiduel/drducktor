/** Kelime Bulmaca sınamaları: npx tsx src/services/masa/motor/kelimeAvi.sinama.ts */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avPuan, izBul, izgaraCoz, izgaraUret, kelimeAviMotor, turPuanla, type AvDurum, type AvGorunum } from './kelimeAvi';
import { kokSozlukte, onekVar, sozlukKur } from './kelimeSozluk';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 17;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const yeni = (ayar = {}, ids = ['a', 'b'], botlar: string[] = []) => kelimeAviMotor.elBaslat({ oyuncular: ids.map((id) => ({ id, bot: botlar.includes(id) })), elNo: 1, baslayan: 0, rng, ayar }) as AvDurum;
const uy = (d: AvDurum, o: string, h: object, z: number) => { const r = kelimeAviMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as AvDurum; };
const gor = (d: AvDurum, b: string | null) => kelimeAviMotor.gorunum(d, b) as AvGorunum;
/** Elle ızgara: K A L E / M İ T A / Ş O Y U / N R B E */
const IZGARA = [...'kalemitaşoyunrbe'];

t('ızgara üretimi: boyut, sesli oranı, ğ en çok bir', () => {
  for (const b of [4, 5]) for (let i = 0; i < 30; i++) {
    const g = izgaraUret(b, rng);
    assert.equal(g.length, b * b);
    const sesli = g.filter((h) => 'aeıioöuü'.includes(h)).length;
    assert.ok(sesli >= Math.ceil(b * b * 0.3) && sesli <= Math.floor(b * b * 0.5), g.join(''));
    assert.ok(g.filter((h) => h === 'ğ').length <= 1);
  }
});
t('iz: komşu kareler (çapraz dahil), kare tekrar edilmez', () => {
  assert.deepEqual(izBul(IZGARA, 4, 'kale'), [0, 1, 2, 3]);
  assert.ok(izBul(IZGARA, 4, 'kim')); // k(0) → i(5) çapraz → m(4)
  assert.equal(izBul(IZGARA, 4, 'kalk'), null); // k bir kez
  assert.equal(izBul(IZGARA, 4, 'kel'), null); // k ile e komşu değil
});
t('puan tablosu ve klasik kural: ortak kelime 0', () => {
  assert.deepEqual(['ata', 'kale', 'kalem', 'kalemi', 'kalemin', 'kalemler'].map(avPuan), [1, 1, 2, 3, 5, 11]);
  const p = turPuanla({ a: ['kale', 'kalem'], b: ['kale', 'tam'] }, true);
  assert.equal(p.kazanc.a, 2); assert.equal(p.kazanc.b, 1);
  assert.ok(p.liste.a.find((k) => k.w === 'kale')!.ortak);
  assert.equal(turPuanla({ a: ['kale', 'kalem'], b: ['kale'] }, false).kazanc.a, 3);
});
t('hamle: ızgarada olmayan, sözlükte olmayan, kısa ve tekrar eden kelime reddedilir; bulunan gizlidir', () => {
  let d = yeni();
  d.izgara = IZGARA; d.kokler = [];
  const z = d.basZ + 1000;
  assert.throws(() => uy(d, 'a', { t: 'kelime', kelime: 'ka' }, z), /3 harf/);
  assert.throws(() => uy(d, 'a', { t: 'kelime', kelime: 'kel' }, z), /ızgarada/);
  assert.throws(() => uy(d, 'a', { t: 'kelime', kelime: 'kalm' }, z), /ızgarada|sözlükte/);
  d = uy(d, 'a', { t: 'kelime', kelime: 'KALE' }, z);
  assert.throws(() => uy(d, 'a', { t: 'kelime', kelime: 'kale' }, z), /listende/);
  assert.deepEqual(gor(d, 'a').benim.map((k) => k.w), ['kale']);
  assert.deepEqual(gor(d, 'b').benim, []);
  assert.equal(gor(d, 'b').sayi.a, 1);
  assert.equal(gor(d, 'b').acilis, null);
  d = uy(d, 'b', { t: 'kelime', kelime: 'kale' }, z);
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis);
  assert.equal(d.asama, 'acik');
  assert.equal(d.turKazanc.a, 0); // ikisi de buldu: klasik kuralda 0
  assert.ok(gor(d, 'b').acilis!.a[0].ortak);
});
t('turlar ve oyun sonu', () => {
  let d = yeni({ avTur: 2, avTekil: false });
  d.izgara = IZGARA;
  d = uy(d, 'b', { t: 'kelime', kelime: 'kale' }, d.basZ + 10);
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis);
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis);
  assert.equal(d.asama, 'oyun'); assert.equal(d.no, 1); assert.deepEqual(d.bulunan.b, []);
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis);
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis);
  assert.equal(d.asama, 'bitti');
  assert.deepEqual(kelimeAviMotor.sonuc(d)!.kazananlar, ['b']);
});
t('büyük sözlükle: önek/kök bakışı, ızgara çözümü hızlı, botlar bulduğunu söyler', () => {
  sozlukKur(readFileSync(new URL('../../../../public/sozluk-oyun.txt', import.meta.url), 'utf8'));
  assert.ok(onekVar('kale')); assert.ok(onekVar('kitapl')); assert.ok(!onekVar('qxz'));
  assert.ok(kokSozlukte('kalem')); assert.ok(!kokSozlukte('kalemler')); // çekimli: bot söylemez
  const c = izgaraCoz(IZGARA, 4);
  assert.ok(c.includes('kale') && c.length >= 10, c.slice(0, 20).join());
  for (const w of c.slice(0, 30)) assert.ok(izBul(IZGARA, 4, w), w);
  const bas = Date.now();
  for (let i = 0; i < 3; i++) izgaraCoz(izgaraUret(5, rng), 5);
  assert.ok(Date.now() - bas < 6000, `5×5 çözüm çok yavaş: ${Date.now() - bas} ms`);
  const d = yeni({ botZorluk: 'zor', avBoyut: 4 }, ['a', 'b'], ['b']);
  assert.ok(d.kokler.length >= 10, String(d.kokler.length));
  assert.ok(d.botPlan.b.length >= 2);
  const gercek = Date.now;
  Date.now = () => d.bitis - 10;
  try {
    let e = d;
    for (let i = 0; i < 40; i++) { const h = kelimeAviMotor.botHamle(e, 'b', rng); if (!h) break; e = uy(e, 'b', h as object, d.bitis - 10); }
    assert.equal(e.bulunan.b.length, d.botPlan.b.length);
  } finally { Date.now = gercek; }
});
t('ızgarada ı yoksa yazılan ı, i sayılır (KIM → kim)', () => {
  let d = yeni();
  d.izgara = IZGARA; d.kokler = [];
  d = uy(d, 'a', { t: 'kelime', kelime: 'KIM' }, d.basZ + 1000);
  assert.deepEqual(gor(d, 'a').benim.map((k) => k.w), ['kim']);
});
console.log(`${n} sınama geçti.`);
