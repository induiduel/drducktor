/** Tabu motoru sınamaları: npx tsx src/services/masa/motor/tabu.sinama.ts */
import assert from 'node:assert/strict';
import { tabuMotor, tahminDogru, yasakBul, type TabuDurum } from './tabu';
import { TABU_KARTLAR } from './tabuKelime';
import type { TabuGorunum } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 7;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const oyuncular = [{ id: 'a1', takim: 'A' as const }, { id: 'b1', takim: 'B' as const }, { id: 'a2', takim: 'A' as const }, { id: 'b2', takim: 'B' as const }];
const yeni = (ayar = {}) => tabuMotor.elBaslat({ oyuncular, elNo: 1, baslayan: 0, rng, ayar }) as TabuDurum;
const uy = (d: TabuDurum, o: string, h: object, z?: number) => {
  const r = tabuMotor.uygula(d, o, z ? { ...h, z } : h, rng);
  if ('hata' in r) throw new Error(r.hata);
  return r.durum as TabuDurum;
};
const anlatan = (d: TabuDurum) => (tabuMotor.gorunum(d, null) as TabuGorunum).anlatici;
const ortak = (d: TabuDurum) => d.takimlar[d.siraTakim].find((x) => x !== anlatan(d))!;
const rakip = (d: TabuDurum) => d.takimlar[d.siraTakim === 'A' ? 'B' : 'A'][0];

t('kartlar: her kartta kelime + 5 yasak, kelimeler tekil', () => {
  for (const k of TABU_KARTLAR) assert.equal(k.length, 6, k[0]);
  assert.equal(new Set(TABU_KARTLAR.map((k) => k[0].toLocaleLowerCase('tr-TR'))).size, TABU_KARTLAR.length);
  assert.ok(TABU_KARTLAR.length >= 200);
});
t('yasak bulma: ek alsa da kök yakalanır', () => {
  assert.equal(yasakBul('demliğe koyarsın', 'Çay', ['Demlik', 'Bardak']), 'Demlik');
  assert.equal(yasakBul('bardaklarda içilir', 'Çay', ['Bardak']), 'Bardak');
  assert.equal(yasakBul('sıcak bir içecek', 'Çay', ['Demlik', 'Bardak', 'Şeker', 'Rize', 'İçmek']), null);
  assert.equal(yasakBul('ÇAYCI', 'Çay', []), 'Çay');
  assert.equal(yasakBul('kardanadam yaptık', 'Kış', ['Kardan adam']), 'Kardan adam');
});
t('tahmin: büyük-küçük, boşluk, çekim eki hoş görülür', () => {
  assert.ok(tahminDogru('  ÇAY ', 'Çay'));
  assert.ok(tahminDogru('türkkahvesi', 'Türk kahvesi'));
  assert.ok(tahminDogru('vapurlar', 'Vapur'));
  assert.ok(!tahminDogru('vapurculuk', 'Vapur'));
  assert.ok(!tahminDogru('su', 'Sucuk'));
});
t('rol ve gizlilik: tahminci kartı görmez, anlatıcı ve gözcü görür', () => {
  let d = yeni();
  d = uy(d, anlatan(d), { t: 'basla' }, 1000);
  assert.equal((tabuMotor.gorunum(d, ortak(d)) as TabuGorunum).kart, null);
  assert.ok((tabuMotor.gorunum(d, anlatan(d)) as TabuGorunum).kart);
  assert.ok((tabuMotor.gorunum(d, rakip(d)) as TabuGorunum).kart);
  assert.equal((tabuMotor.gorunum(d, rakip(d)) as TabuGorunum).rol, 'gozcu');
});
t('yalnız anlatıcı başlatır', () => {
  const d = yeni();
  assert.ok('hata' in tabuMotor.uygula(d, ortak(d), { t: 'basla' }, rng));
});
t('doğru tahmin +1 ve yeni kart', () => {
  let d = uy(yeni(), anlatan(yeni()), { t: 'basla' }, 1000);
  const kelime = TABU_KARTLAR[d.kart!][0], no = d.kartNo, takim = d.siraTakim;
  d = uy(d, ortak(d), { t: 'tahmin', metin: kelime, kartNo: no }, 2000);
  assert.equal(d.puan[takim], 1); assert.equal(d.kartNo, no + 1);
});
t('yasaklı ipucu kendiliğinden −1', () => {
  let d = yeni(); d = uy(d, anlatan(d), { t: 'basla' }, 1000);
  const yas = TABU_KARTLAR[d.kart!][1], takim = d.siraTakim;
  d = uy(d, anlatan(d), { t: 'ipucu', metin: `bu bir ${yas}` }, 2000);
  assert.equal(d.puan[takim], -1); assert.equal(d.gecmis.at(-1)!.sonuc, 'tabu');
});
t('rakip tahmin edemez, anlatıcının takımı Tabu basamaz, aynı karta iki Tabu olmaz', () => {
  let d = yeni(); d = uy(d, anlatan(d), { t: 'basla' }, 1000);
  assert.ok('hata' in tabuMotor.uygula(d, rakip(d), { t: 'tahmin', metin: 'x' }, rng));
  assert.ok('hata' in tabuMotor.uygula(d, ortak(d), { t: 'tabu' }, rng));
  const r = d.takimlar[d.siraTakim === 'A' ? 'B' : 'A'];
  const d2 = { ...d, tabuKart: d.kartNo } as TabuDurum;
  assert.ok('hata' in tabuMotor.uygula(d2, r[1], { t: 'tabu', kartNo: d.kartNo }, rng));
});
t('pas hakkı tükenir', () => {
  let d = yeni(); d = uy(d, anlatan(d), { t: 'basla' }, 1000);
  for (let i = 0; i < 3; i++) d = uy(d, anlatan(d), { t: 'pas' }, 2000);
  assert.ok('hata' in tabuMotor.uygula(d, anlatan(d), { t: 'pas', z: 2000 }, rng));
});
t('süre bitmeden sureBitti reddedilir; bitince sıra karşı takıma ve yeni anlatıcıya', () => {
  let d = yeni({ tabuSure: 60 }); const ilk = d.siraTakim, ilkAnlatan = anlatan(d);
  d = uy(d, anlatan(d), { t: 'basla' }, 1000);
  assert.ok('hata' in tabuMotor.uygula(d, ilkAnlatan, { t: 'sureBitti', z: 30_000 }, rng));
  d = uy(d, ilkAnlatan, { t: 'sureBitti' }, 61_000);
  assert.notEqual(d.siraTakim, ilk); assert.equal(d.asama, 'hazir');
  // öbür takım da anlattıktan sonra ilk takımın anlatıcısı değişmiş olmalı
  d = uy(d, anlatan(d), { t: 'basla' }, 70_000); d = uy(d, anlatan(d), { t: 'sureBitti' }, 131_000);
  assert.notEqual(anlatan(d), ilkAnlatan);
});
t('tur sayısı dolunca el biter, kazanan takım bulunur', () => {
  let d = yeni({ tabuTur: 2 }); let z = 0;
  for (let i = 0; i < 4; i++) {
    d = uy(d, anlatan(d), { t: 'basla' }, (z += 1000));
    if (d.siraTakim === 'A') d = uy(d, ortak(d), { t: 'tahmin', metin: TABU_KARTLAR[d.kart!][0] }, z + 10);
    d = uy(d, anlatan(d), { t: 'sureBitti' }, (z += 61_000));
  }
  const s = tabuMotor.sonuc(d)!;
  assert.ok(s); assert.equal(s.kazananTakim, 'A'); assert.deepEqual(s.kazananlar.sort(), ['a1', 'a2']);
});
t('bot anlatıcı turu atlar', () => {
  const d = yeni();
  assert.deepEqual(tabuMotor.botHamle(d, anlatan(d), rng), { t: 'atla' });
  assert.equal(tabuMotor.botHamle(d, rakip(d), rng), null);
});
t('durum düz JSON (kalıcı yazılabilir) ve uygula girdiyi değiştirmez', () => {
  const d = yeni(); const once = JSON.stringify(d);
  uy(d, anlatan(d), { t: 'basla' }, 1000);
  assert.equal(JSON.stringify(d), once);
  assert.deepEqual(JSON.parse(JSON.stringify(d)), d);
});
console.log(`${n} sınama geçti.`);
