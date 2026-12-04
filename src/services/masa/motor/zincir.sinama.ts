/** Kulaktan Kulağa Çiz sınamaları: npx tsx src/services/masa/motor/zincir.sinama.ts */
import assert from 'node:assert/strict';
import { BOT_YER_TUTUCU, zincirMotor, zincirNo, type ZincirDurum } from './zincir';
import type { ZincirGorunum } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 13;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const O = ['a', 'b', 'c'];
const yeni = () => zincirMotor.elBaslat({ oyuncular: O.map((id) => ({ id })), elNo: 1, baslayan: 0, rng }) as ZincirDurum;
const uy = (d: ZincirDurum, o: string, h: object, z = Date.now()) => { const r = zincirMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as ZincirDurum; };
const gor = (d: ZincirDurum, b: string | null) => zincirMotor.gorunum(d, b) as ZincirGorunum;
const akis = (d: ZincirDurum, o: string, v: object) => { const r = zincirMotor.akis!(d, o, v); if ('hata' in r) throw new Error(r.hata); return r as { durum: ZincirDurum; ilet: unknown }; };

t('başlangıç: herkese farklı kelime; adım 1’de herkes KENDİ kelimesini çizer', () => {
  const d = yeni();
  assert.equal(new Set(d.zincirler.map((z) => z[0].metin)).size, 3);
  for (const o of O) { const g = gor(d, o); assert.equal(g.gorev!.tip, 'ciz'); assert.equal((g.gorev as { metin: string }).metin, d.zincirler[O.indexOf(o)][0].metin); }
});
t('akış: yalnız kendi tuvaline, iletilmez (ilet null); akisTam yalnız bakanın çizimini verir', () => {
  const d = yeni();
  const r = akis(d, 'a', { id: 0, n: 0, r: 1, k: 6, p: [10, 10, 20, 20] });
  assert.equal(r.ilet, null);
  assert.equal((zincirMotor.akisTam!(r.durum, 'a') as { cizimler: unknown[] }).cizimler.length, 1);
  assert.equal((zincirMotor.akisTam!(r.durum, 'b') as { cizimler: unknown[] }).cizimler.length, 0);
  assert.throws(() => akis(d, 'a', { id: 1, n: 0, r: 1, k: 6, p: [1, 1] }));
});
t('herkes hazır olunca adım geçer; çizim zincire eklenir; sonraki oyuncu onu tahmin eder', () => {
  let d = yeni();
  d = akis(d, 'a', { id: 0, n: 0, r: 1, k: 6, p: [10, 10, 30, 30] }).durum;
  for (const o of O) d = uy(d, o, { t: 'tamam' });
  assert.equal(d.adim, 1);
  // adım 1: b, a'nın zincirindedir (b indeksi 1, 1-1=0)
  assert.equal(zincirNo(d, 'b'), 0);
  const g = gor(d, 'b');
  assert.equal(g.gorev!.tip, 'yaz');
  assert.equal((g.gorev as { cizim: { p: number[] }[] }).cizim[0].p.length, 4);
});
t('süre dolarsa boş çizim / "(boş)" tahmin aktarılır', () => {
  let d = yeni();
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.zincirler[0][1].tip, 'cizim'); assert.deepEqual(d.zincirler[0][1].cizim, []);
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.zincirler[0][2].metin, '(boş)');
});
t('N adım sonra sergi; doğru tahmin ve ona götüren çizim 10’ar puan; sergi bitince el biter', () => {
  let d = yeni();
  for (const o of O) d = uy(d, o, { t: 'tamam' });
  // adım 1 (yaz): herkes elindeki zincirin başlangıç kelimesini doğru yazsın
  for (const o of O) d = uy(d, o, { t: 'yaz', metin: d.zincirler[zincirNo(d, o)][0].metin! });
  for (const o of O) d = uy(d, o, { t: 'tamam' });
  assert.equal(d.asama, 'sergi');
  assert.ok(d.zincirler.every((z) => z.length === 4));
  for (const o of O) assert.equal(d.puan[o], 20);
  assert.equal(gor(d, 'a').sergi!.length, 1);
  d = uy(d, 'a', { t: 'ileri' }); d = uy(d, 'a', { t: 'ileri' }); d = uy(d, 'a', { t: 'ileri' });
  assert.equal(d.asama, 'bitti'); assert.equal(gor(d, 'a').sergi!.length, 3);
  assert.deepEqual(JSON.parse(JSON.stringify(d)), d);
});
t('beğeni: başkasının öğesine +3, kendi öğene olmaz, değiştirilebilir ve geri alınır', () => {
  let d = yeni();
  for (const o of O) d = uy(d, o, { t: 'tamam' });
  for (const o of O) d = uy(d, o, { t: 'yaz', metin: 'x' });
  for (const o of O) d = uy(d, o, { t: 'tamam' });
  const z = d.zincirler[0];
  const baska = (v: string) => z.findIndex((x, k) => k > 0 && x.o !== v);
  const kendi = z.findIndex((x, k) => k > 0 && x.o === 'a');
  assert.throws(() => uy(d, 'a', { t: 'begen', zincir: 0, oge: kendi }));
  assert.throws(() => uy(d, 'a', { t: 'begen', zincir: 0, oge: 0 }), 'başlangıç kelimesi beğenilmez');
  assert.throws(() => uy(d, 'a', { t: 'begen', zincir: 1, oge: 1 }), 'henüz gösterilmeyen zincir');
  const p0 = { ...d.puan };
  const i = baska('a'), sahip = z[i].o!;
  d = uy(d, 'a', { t: 'begen', zincir: 0, oge: i });
  assert.equal(d.puan[sahip], p0[sahip] + 3);
  assert.equal(gor(d, 'a').begeni![0].benim, i); assert.equal(gor(d, 'b').begeni![0].sayi[i], 1);
  d = uy(d, 'a', { t: 'begen', zincir: 0, oge: i });
  assert.deepEqual(d.puan, p0, 'geri alındı');
});
t('bot adımını yer tutucuyla geçer; süre geçince yazı reddedilir', () => {
  const d = yeni();
  assert.deepEqual(zincirMotor.botHamle(d, 'a', rng), { t: 'tamam' });
  assert.throws(() => uy(d, 'a', { t: 'tamam' }, d.bitis + 1000), /Süre doldu/);
  let d2 = uy(d, 'a', { t: 'tamam' }); d2 = uy(d2, 'b', { t: 'tamam' }); d2 = uy(d2, 'c', { t: 'tamam' });
  const h = zincirMotor.botHamle(d2, 'a', rng) as { t: string; metin: string };
  assert.equal(h.t, 'yaz'); assert.equal(h.metin, BOT_YER_TUTUCU);
});
console.log(`${n} sınama geçti.`);
