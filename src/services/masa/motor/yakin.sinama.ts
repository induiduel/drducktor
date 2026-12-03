/** Kim Daha Yakın? sınamaları: npx tsx src/services/masa/motor/yakin.sinama.ts */
import assert from 'node:assert/strict';
import { puanla, yakinMotor, YAKIN_HAVUZ, type YakinDurum, type YakinGorunum } from './yakin';
import { YAKIN_SORULAR } from './yakinSorular';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 11;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const O = ['a', 'b', 'c'];
const yeni = (ayar = {}, oy = O) => yakinMotor.elBaslat({ oyuncular: oy.map((id) => ({ id })), elNo: 1, baslayan: 0, rng, ayar }) as YakinDurum;
const uy = (d: YakinDurum, o: string, h: object, z: number) => { const r = yakinMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as YakinDurum; };
const gor = (d: YakinDurum, b: string | null) => yakinMotor.gorunum(d, b) as YakinGorunum;

t('soru havuzu: en az 80 yeni Türkiye sorusu, metinler tekrar etmez, sayılar geçerli', () => {
  assert.ok(YAKIN_SORULAR.length >= 80, String(YAKIN_SORULAR.length));
  assert.equal(new Set(YAKIN_HAVUZ.map((s) => s.s)).size, YAKIN_HAVUZ.length);
  for (const s of YAKIN_HAVUZ) assert.ok(Number.isFinite(s.n) && typeof s.b === 'string', s.s);
});
t('puanlama: yakınlık sırası, tam isabet ve %10 bonusu; eşitlikte önce cevaplayan', () => {
  const k = puanla(100, { a: { n: 100, z: 5 }, b: { n: 105, z: 1 }, c: { n: 95, z: 2 }, d: { n: 300, z: 0 } }, 4);
  assert.equal(k.a, 100 + 50 + 15);
  assert.equal(k.b, 60 + 15); // 95 ile 105 eşit uzak; b önce cevapladı
  assert.equal(k.c, 35 + 15);
  assert.equal(k.d, 20);
  const iki = puanla(10, { a: { n: 12, z: 1 }, b: { n: 50, z: 1 } }, 2);
  assert.deepEqual(iki, { a: 100 });
});
t('tahminler açılana dek gizli; herkes tahmin edince açılır', () => {
  let d = yeni();
  d = uy(d, 'a', { t: 'tahmin', n: 5 }, d.basZ + 100);
  const g = gor(d, 'b');
  assert.equal(g.dogru, null); assert.equal(g.siralama, null); assert.equal(g.benim, null);
  assert.deepEqual(g.cevapladi, ['a']);
  assert.equal(gor(d, 'a').benim, 5);
  assert.throws(() => uy(d, 'a', { t: 'tahmin', n: 6 }, d.basZ + 200));
  const dogru = YAKIN_HAVUZ[d.soru].n;
  d = uy(d, 'b', { t: 'tahmin', n: dogru }, d.basZ + 300);
  d = uy(d, 'c', { t: 'tahmin', n: dogru * 3 + 100 }, d.basZ + 400);
  assert.equal(d.asama, 'acik');
  const a = gor(d, 'c');
  assert.equal(a.dogru, dogru);
  assert.equal(a.siralama![0].o, 'b');
  assert.ok(d.puan.b >= 150);
});
t('süre biter; son soru çift puan; oyun biter', () => {
  let d = yeni();
  d.toplam = 1;
  assert.equal(gor(d, 'a').final, true);
  const dogru = YAKIN_HAVUZ[d.soru].n;
  d = uy(d, 'a', { t: 'tahmin', n: dogru }, d.basZ + 10);
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis);
  assert.equal(d.puan.a, (100 + 50 + 15) * 2);
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis);
  assert.equal(d.asama, 'bitti');
  assert.deepEqual(yakinMotor.sonuc(d)!.kazananlar, ['a']);
});
t('2 kişiyle oynanır; botlar düşünme süresinden sonra sayı tahmin eder', () => {
  const d = yeni({ botZorluk: 'zor' }, ['a', 'b']);
  assert.equal(yakinMotor.botHamle(d, 'b', rng), null);
  d.basZ = Date.now() - d.sure;
  const h = yakinMotor.botHamle(d, 'b', rng) as { t: string; n: number };
  assert.equal(h.t, 'tahmin');
  assert.ok(Math.abs(h.n - YAKIN_HAVUZ[d.soru].n) <= Math.abs(YAKIN_HAVUZ[d.soru].n) * 0.08 + 1);
});
console.log(`${n} sınama geçti.`);
