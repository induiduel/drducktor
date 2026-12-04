/** Kaçış Odası sınamaları: npx tsx src/services/masa/motor/kilitli.sinama.ts */
import assert from 'node:assert/strict';
import { IPUCU_CEZA, YANLIS_BEKLE, YANLIS_CEZA, kilitliMotor, parcaDizinleri, type KilitliDurum, type KilitliGorunum } from './kilitli';
import { KILITLI_ODALAR } from './kilitliOdalar';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 9;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const yeni = (ids = ['a', 'b']) => kilitliMotor.elBaslat({ oyuncular: ids.map((id) => ({ id })), elNo: 1, baslayan: 0, rng }) as KilitliDurum;
const uy = (d: KilitliDurum, o: string, h: object, z = Date.now()) => { const r = kilitliMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as KilitliDurum; };
const gor = (d: KilitliDurum, b: string | null) => kilitliMotor.gorunum(d, b) as KilitliGorunum;

t('en az 4 oda × 3 bulmaca × 4 parça', () => {
  assert.ok(KILITLI_ODALAR.length >= 4);
  for (const o of KILITLI_ODALAR) for (const b of o.bulmacalar) { assert.equal(b.parcalar.length, 4); assert.ok(b.cevap && b.ipucu); }
});
t('parça dağıtımı: her oyuncu en az bir parça, her parça birine', () => {
  for (let nn = 2; nn <= 6; nn++) {
    const hepsi = new Set<number>();
    for (let i = 0; i < nn; i++) { const l = parcaDizinleri(i, nn); assert.ok(l.length >= 1); l.forEach((j) => hepsi.add(j)); }
    assert.equal(hepsi.size, 4);
  }
  assert.deepEqual(parcaDizinleri(0, 2), [0, 2]); assert.deepEqual(parcaDizinleri(1, 2), [1, 3]);
});
t('asimetrik görünüm: oyuncular farklı parça görür, cevap gizli', () => {
  const d = yeni();
  const a = gor(d, 'a'), b = gor(d, 'b');
  assert.deepEqual(a.parcalarim.map((p) => p.harf), ['A', 'C']);
  assert.deepEqual(b.parcalarim.map((p) => p.harf), ['B', 'D']);
  assert.equal(gor(d, null).parcalarim.length, 0);
  assert.ok(!JSON.stringify(a).includes(KILITLI_ODALAR[d.oda].bulmacalar[0].cevap));
});
t('yanlış kod süre düşürür; ipucu bir kez ve süre düşürür; doğru kod ilerletir (Türkçe harf duyarsız)', () => {
  let d = yeni();
  const b0 = d.bitis;
  d = uy(d, 'a', { t: 'kod', kod: 'yanlis-kod' });
  assert.equal(d.bitis, b0 - YANLIS_CEZA);
  d = uy(d, 'b', { t: 'ipucu' });
  assert.equal(d.bitis, b0 - YANLIS_CEZA - IPUCU_CEZA);
  assert.ok(gor(d, 'a').ipucu);
  assert.throws(() => uy(d, 'a', { t: 'ipucu' }));
  for (let i = 0; i < 3; i++) d = uy(d, i % 2 ? 'a' : 'b', { t: 'kod', kod: ` ${KILITLI_ODALAR[d.oda].bulmacalar[i].cevap.toLocaleLowerCase('tr-TR')} ` }, Date.now() + YANLIS_BEKLE + 1000);
  assert.equal(d.asama, 'bitti'); assert.equal(d.kazandi, true);
  assert.deepEqual(kilitliMotor.sonuc(d)!.kazananlar, ['a', 'b']);
  assert.ok(gor(d, 'a').tumParcalar);
});
t('süre biterse kaybedilir; izleyici kod giremez', () => {
  let d = yeni();
  assert.throws(() => uy(d, 'x', { t: 'kod', kod: '1' }));
  assert.throws(() => uy(d, 'a', { t: 'sureBitti' }, d.bitis - 5000));
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.kazandi, false);
  assert.equal(kilitliMotor.botHamle(d, 'a', rng), null);
});
t('bot koltuğunun parçaları herkese açık; yanlış koddan sonra 5 sn bekleme', () => {
  let d = kilitliMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b', bot: true }], elNo: 1, baslayan: 0, rng }) as KilitliDurum;
  assert.deepEqual(gor(d, 'a').parcalarim.map((p) => p.harf), ['A', 'B', 'C', 'D']);
  const z = Date.now();
  d = uy(d, 'a', { t: 'kod', kod: 'yanlis' }, z);
  assert.throws(() => uy(d, 'a', { t: 'kod', kod: 'yine' }, z + 1000), /bekle/i);
  d = uy(d, 'a', { t: 'kod', kod: 'yine' }, z + YANLIS_BEKLE);
  assert.equal(d.denemeler.length, 2);
});
console.log(`${n} sınama geçti.`);
