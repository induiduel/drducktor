/** Ortak Akıl sınamaları: npx tsx src/services/masa/motor/frekans.sinama.ts */
import assert from 'node:assert/strict';
import { botIpucu, botTahmin, frekansMotor, ipucuHatasi, yakinlikPuan, type FrekansDurum, type FrekansGorunum } from './frekans';
import { FREKANS_CIFTLER } from './frekansCiftler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 11;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const O = ['a', 'b', 'c'];
const yeni = (ids = O) => frekansMotor.elBaslat({ oyuncular: ids.map((id) => ({ id })), elNo: 1, baslayan: 0, rng }) as FrekansDurum;
const uy = (d: FrekansDurum, o: string, h: object, z = Date.now()) => { const r = frekansMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as FrekansDurum; };
const gor = (d: FrekansDurum, b: string | null) => frekansMotor.gorunum(d, b) as FrekansGorunum;

t('en az 120 tekil çift; bot ipuçları kurala uyar', () => {
  assert.ok(FREKANS_CIFTLER.length >= 120, String(FREKANS_CIFTLER.length));
  assert.equal(new Set(FREKANS_CIFTLER.map((c) => `${c.sol}|${c.sag}`)).size, FREKANS_CIFTLER.length);
  FREKANS_CIFTLER.forEach((c, i) => { for (const h of [10, 50, 90]) assert.equal(ipucuHatasi(botIpucu(i, h), c.sol, c.sag), null, `${c.sol}/${c.sag}`); });
});
t('puan: yakınlık basamakları', () => { assert.deepEqual([0, 4, 5, 9, 10, 15, 16, 22, 23].map(yakinlikPuan), [4, 4, 3, 3, 2, 2, 1, 1, 0]); });
t('hedef yalnız ipucu verene görünür; uç kavram ipucu olamaz', () => {
  const d = yeni();
  const v = gor(d, null).sira!;
  assert.equal(gor(d, v).hedef, d.hedef);
  assert.equal(gor(d, O.find((o) => o !== v)!).hedef, null);
  const c = FREKANS_CIFTLER[d.cift];
  assert.throws(() => uy(d, v, { t: 'ipucu', metin: `çok ${c.sol}` }));
  assert.throws(() => uy(d, O.find((o) => o !== v)!, { t: 'ipucu', metin: 'deneme' }));
});
t('ortalama: kilitleyenlerin ortalaması; açılınca herkese görünür', () => {
  let d = yeni();
  const v = gor(d, null).sira!;
  const [x, y] = O.filter((o) => o !== v);
  d = uy(d, v, { t: 'ipucu', metin: 'deneme' });
  assert.throws(() => uy(d, v, { t: 'kilit', v: 10 }));
  d = uy(d, x, { t: 'kilit', v: d.hedef });
  assert.equal(gor(d, y).ibreler, null);
  d = uy(d, y, { t: 'kilit', v: d.hedef + (d.hedef > 50 ? -10 : 10) });
  assert.equal(d.asama, 'acik');
  assert.equal(gor(d, y).hedef, d.hedef);
  assert.equal(d.ortalama, d.hedef + (d.hedef > 50 ? -5 : 5));
  assert.equal(d.turPuan, 3); assert.equal(d.puan, 3);
});
t('süre: ipucusuz tur 0 puan; tahmin süresinde kilitlenmemiş ibre sayılır; tur sayısı sonunda biter', () => {
  let d = yeni(['a', 'b']);
  assert.equal(d.turSayisi, 6);
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.asama, 'acik'); assert.equal(d.turPuan, 0);
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.no, 1);
  const v = gor(d, null).sira!, g = v === 'a' ? 'b' : 'a';
  d = uy(d, v, { t: 'ipucu', metin: 'bir şey' });
  d = uy(d, g, { t: 'ibre', v: d.hedef });
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.turPuan, 4);
  while (d.asama !== 'bitti') d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(frekansMotor.sonuc(d)!.satirlar[0].puan, 4);
  assert.equal(d.kazandi, false);
  assert.ok(gor(d, 'a').derece);
});
t('bot: örnek kelimeyi tanır, bilinmeyende ortaya yakın; düşünme süresinden sonra ipucu verir', () => {
  const c = FREKANS_CIFTLER[0];
  assert.ok(botTahmin(0, c.kelimeler[2], rng) >= 75);
  assert.ok(botTahmin(0, c.kelimeler[0], rng) <= 25);
  const v = botTahmin(0, 'zxq', rng); assert.ok(v >= 30 && v <= 70);
  const d = yeni();
  const veren = gor(d, null).sira!;
  assert.equal(frekansMotor.botHamle(d, veren, rng), null);
  d.basZ -= 20_000;
  const h = frekansMotor.botHamle(d, veren, rng) as { t: string; metin: string };
  assert.equal(h.t, 'ipucu'); assert.equal(h.metin, botIpucu(d.cift, d.hedef));
});
t('süre geçince (500 ms payından sonra) ipucu reddedilir', () => {
  const d = yeni();
  const v = gor(d, null).sira!;
  assert.throws(() => uy(d, v, { t: 'ipucu', metin: 'deneme' }, d.bitis + 1000), /Süre doldu/);
});
console.log(`${n} sınama geçti.`);
