/** Bilgi Yarışması sınamaları: npx tsx src/services/masa/motor/bilgi.sinama.ts */
import assert from 'node:assert/strict';
import { bilgiMotor, type BilgiDurum } from './bilgi';
import { COKTAN, SAYISAL } from './sorular';
import { botCoktan, botSayi, soruSec, yakinlikSirasi } from './soruOrtak';
import type { BilgiGorunum } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 5;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const O = ['a', 'b', 'c'];
const yeni = (ayar = {}) => bilgiMotor.elBaslat({ oyuncular: O.map((id) => ({ id })), elNo: 1, baslayan: 0, rng, ayar }) as BilgiDurum;
const uy = (d: BilgiDurum, o: string, h: object, z: number) => { const r = bilgiMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as BilgiDurum; };
const gor = (d: BilgiDurum, b: string | null) => bilgiMotor.gorunum(d, b) as BilgiGorunum;

t('soru bankası: 4 şık, geçerli doğru no, tekrar eden soru metni yok', () => {
  for (const s of COKTAN) { assert.equal(s.c.length, 4, s.s); assert.ok(s.d >= 0 && s.d <= 3); assert.equal(new Set(s.c).size, 4, s.s); }
  assert.equal(new Set(COKTAN.map((s) => s.s)).size, COKTAN.length);
  assert.equal(new Set(SAYISAL.map((s) => s.s)).size, SAYISAL.length);
  for (const s of SAYISAL) assert.ok(Number.isFinite(s.n));
});
t('soru seçimi kategoriye uyar ve tekrar etmez (banka bitene dek)', () => {
  const kul: number[] = [];
  for (let i = 0; i < 10; i++) { const s = soruSec('c', rng, kul, ['tarih']); assert.equal(COKTAN[s].k, 'tarih'); assert.ok(!kul.includes(s)); kul.push(s); }
});
t('cevaplar açılana dek gizli; doğru şık açılmadan görünmez', () => {
  let d = yeni(); const z0 = d.basZ;
  d = uy(d, 'a', { t: 'cevap', i: 0 }, z0 + 1000);
  const gb = gor(d, 'b');
  assert.equal(gb.dogru, null); assert.equal(gb.cevaplar, null);
  assert.deepEqual(gb.cevapladi, ['a']);
  assert.equal(gor(d, 'a').benim?.i, 0);
  assert.throws(() => uy(d, 'a', { t: 'cevap', i: 1 }, z0 + 1100));
});
t('herkes cevaplayınca açılır: doğruya 100–150, hızlı olan çok alır, yanlışa 0', () => {
  let d = yeni(); const z0 = d.basZ, dogru = COKTAN[d.soru].d, yanlis = (dogru + 1) % 4;
  d = uy(d, 'a', { t: 'cevap', i: dogru }, z0 + 500);
  d = uy(d, 'b', { t: 'cevap', i: dogru }, z0 + 12_000);
  d = uy(d, 'c', { t: 'cevap', i: yanlis }, z0 + 13_000);
  assert.equal(d.asama, 'acik');
  assert.ok(d.kazanc.a > d.kazanc.b && d.kazanc.b >= 100 && d.kazanc.a <= 150);
  assert.equal(d.kazanc.c, undefined);
  assert.equal(gor(d, 'c').dogru, dogru);
});
t('süre dolunca açılır, açık evreden sonra sıradaki soru', () => {
  let d = yeni();
  assert.throws(() => uy(d, 'a', { t: 'sureBitti' }, d.bitis - 3000));
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.asama, 'acik');
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.asama, 'soru'); assert.equal(d.no, 1);
});
t('5. soru sayısal: en yakın 100, tam isabet +50, ikinci 50', () => {
  let d = yeni();
  for (let i = 0; i < 4; i++) { d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1); d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1); }
  assert.equal(d.tip, 'n');
  const dogru = SAYISAL[d.soru].n, z0 = d.basZ;
  d = uy(d, 'a', { t: 'cevap', n: dogru }, z0 + 100);
  d = uy(d, 'b', { t: 'cevap', n: dogru + 10 }, z0 + 200);
  d = uy(d, 'c', { t: 'cevap', n: dogru + 1000 }, z0 + 300);
  assert.equal(d.kazanc.a, 150); assert.equal(d.kazanc.b, 50); assert.equal(d.kazanc.c, undefined);
});
t('yakınlık eşitliğinde önce cevaplayan öne', () => {
  const s = yakinlikSirasi(100, [{ o: 'x', n: 110, z: 5 }, { o: 'y', n: 90, z: 3 }]);
  assert.equal(s[0].o, 'y');
});
t('bot: her zaman geçerli cevap; zor bot kolaydan daha isabetli', () => {
  let ok = 0, kolay = 0, zor = 0;
  for (let i = 0; i < 2000; i++) { if (botCoktan(2, 1, 'kolay', rng) === 2) kolay++; if (botCoktan(2, 1, 'zor', rng) === 2) zor++; }
  assert.ok(zor > kolay);
  for (let i = 0; i < 200; i++) { const v = botSayi(1000, 'orta', rng); if (v >= 800 && v <= 1200) ok++; }
  assert.equal(ok, 200);
  const d = yeni();
  assert.equal(bilgiMotor.botHamle(d, 'a', rng), null); // hemen cevaplamaz: düşünür
  assert.ok(bilgiMotor.botZamani!(d)! > Date.now());
  const h = bilgiMotor.botHamle({ ...d, basZ: d.basZ - 60_000 }, 'a', rng) as { t: string; i: number };
  assert.equal(h.t, 'cevap'); assert.ok(h.i >= 0 && h.i <= 3);
});
t('soru sayısı dolunca el biter; açıklama "x/10 doğru"', () => {
  let d = yeni({ bilgiSoru: 10 });
  while (d.asama !== 'bitti') {
    if (d.asama === 'soru' && d.tip === 'c') d = uy(d, 'b', { t: 'cevap', i: COKTAN[d.soru].d }, d.basZ + 100);
    d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  }
  const s = bilgiMotor.sonuc(d)!;
  assert.deepEqual(s.kazananlar, ['b']);
  assert.match(s.satirlar.find((x) => x.id === 'b')!.aciklama!, /\/10 doğru/);
  assert.deepEqual(JSON.parse(JSON.stringify(d)), d);
});
t('seri: üst üste doğruya +20, +40; yanlış sıfırlar', () => {
  let d = yeni({ bilgiSoru: 10 });
  const z0 = d.basZ;
  const coz = (dogruMu: Record<string, boolean>) => {
    if (d.tip !== 'c') { d.tip = 'c'; d.soru = 0; }
    const dg = COKTAN[d.soru].d;
    for (const o of O) d = uy(d, o, { t: 'cevap', i: dogruMu[o] ? dg : (dg + 1) % 4 }, d.bitis);
    const k = { ...d.kazanc };
    d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
    return k;
  };
  void z0;
  assert.equal(coz({ a: true, b: true, c: false }).a, 100);
  assert.equal(coz({ a: true, b: false, c: false }).a, 120);
  assert.equal(coz({ a: true, b: true, c: false }).a, 140);
  assert.equal(d.seri!.b, 1);
  assert.equal(d.seri!.c, 0);
});
t('jokerler: %50 iki yanlışı siler (yalnız sahibine), ×2 kazancı katlar; ikisi de birer kez', () => {
  let d = yeni();
  if (d.tip !== 'c') { d.tip = 'c'; d.soru = 0; }
  d = uy(d, 'a', { t: 'joker', j: 'yari' }, d.basZ);
  const g = bilgiMotor.gorunum(d, 'a') as BilgiGorunum;
  assert.equal(g.silinen.length, 2); assert.ok(!g.silinen.includes(COKTAN[d.soru].d));
  assert.deepEqual((bilgiMotor.gorunum(d, 'b') as BilgiGorunum).silinen, []);
  assert.throws(() => uy(d, 'a', { t: 'cevap', i: g.silinen[0] }, d.basZ));
  assert.throws(() => uy(d, 'a', { t: 'joker', j: 'yari' }, d.basZ));
  d = uy(d, 'b', { t: 'joker', j: 'cift' }, d.basZ);
  assert.deepEqual((bilgiMotor.gorunum(d, 'a') as BilgiGorunum).cift, [], '×2 açanlar cevaplar açılana dek gizli');
  const dg = COKTAN[d.soru].d;
  for (const o of O) d = uy(d, o, { t: 'cevap', i: dg }, d.bitis);
  assert.equal(d.kazanc.b, d.kazanc.a * 2);
  assert.deepEqual((bilgiMotor.gorunum(d, 'a') as BilgiGorunum).cift, ['b']);
  assert.deepEqual((bilgiMotor.gorunum(d, 'b') as BilgiGorunum).jokerler, ['yari']);
});
t('büyük final: son soru çift puan', () => {
  let d = yeni({ bilgiSoru: 10 });
  d.no = 9; d.tip = 'c'; d.soru = 0;
  assert.equal((bilgiMotor.gorunum(d, 'a') as BilgiGorunum).final, true);
  const dg = COKTAN[0].d;
  for (const o of O) d = uy(d, o, { t: 'cevap', i: dg }, d.bitis);
  assert.equal(d.kazanc.a, 200);
});
console.log(`${n} sınama geçti.`);
