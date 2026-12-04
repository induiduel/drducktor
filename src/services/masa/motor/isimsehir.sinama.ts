/** İsim Şehir sınamaları: npx tsx src/services/masa/motor/isimsehir.sinama.ts */
import assert from 'node:assert/strict';
import { isimsehirMotor, listeDenetim, otoNeden, type IsimDurum } from './isimsehir';
import { ILLER } from './isimListeler';
import type { IsimGorunum } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 21;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const O = ['a', 'b', 'c'];
const yeni = (ayar = {}) => isimsehirMotor.elBaslat({ oyuncular: O.map((id) => ({ id })), elNo: 1, baslayan: 0, rng, ayar: { isimKategori: ['isim', 'sehir', 'hayvan'], ...ayar } }) as IsimDurum;
const uy = (d: IsimDurum, o: string, h: object, z = Date.now()) => { const r = isimsehirMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as IsimDurum; };
const gor = (d: IsimDurum, b: string | null) => isimsehirMotor.gorunum(d, b) as IsimGorunum;
const harfle = (d: IsimDurum, h: string) => { d.harf = h; return d; };

t('il listesi 81 ve tekil; yaygın eş adlar ve Türkçe harfsiz yazım kabul', () => {
  assert.equal(ILLER.length, 81); assert.equal(new Set(ILLER).size, 81);
  assert.equal(listeDenetim('sehir', 'antep'), true);
  assert.equal(listeDenetim('sehir', 'canakkale'), true);
  assert.equal(listeDenetim('sehir', 'Paris'), false);
  assert.equal(listeDenetim('ulke', 'Fransa'), true);
  assert.equal(listeDenetim('hayvan', 'kedi'), null);
});
t('oto denetim: boş, harf, kısa, liste dışı', () => {
  assert.equal(otoNeden('isim', '', 'K'), 'boş');
  assert.match(otoNeden('isim', 'Ali', 'K')!, /başlamıyor/);
  assert.equal(otoNeden('isim', 'kemal', 'K'), null);
  assert.equal(otoNeden('isim', 'ismail', 'İ'), null); // tr büyük harf
  assert.match(otoNeden('sehir', 'Kamçatka', 'K')!, /il listesinde yok/);
});
t('cevaplar yazma bitene dek gizli; "Bitti" yalnız hepsi doluyken ve süreyi 10 sn’ye indirir', () => {
  let d = harfle(yeni(), 'K');
  d = uy(d, 'a', { t: 'yaz', cevaplar: { isim: 'Kemal', sehir: 'Kars', hayvan: '' } });
  assert.equal(gor(d, 'b').cevaplar, null); assert.equal(gor(d, 'a').benim!.isim, 'Kemal');
  assert.throws(() => uy(d, 'a', { t: 'bitti' }));
  d = uy(d, 'a', { t: 'yaz', cevaplar: { isim: 'Kemal', sehir: 'Kars', hayvan: 'Kedi' } });
  const z = Date.now();
  d = uy(d, 'a', { t: 'bitti' }, z);
  assert.ok(d.bitis <= z + 10_000); assert.deepEqual(gor(d, 'b').dolduran, ['a']);
});
t('puanlama: tek geçerli 20, farklı 10, aynı 5, geçersiz 0; itiraz çoğunluğu geçersiz sayar', () => {
  let d = harfle(yeni(), 'K');
  d = uy(d, 'a', { t: 'yaz', cevaplar: { isim: 'Kemal', sehir: 'Kars', hayvan: 'Kedi' } });
  d = uy(d, 'b', { t: 'yaz', cevaplar: { isim: 'Kerem', sehir: 'Kars', hayvan: 'Kartal' } });
  d = uy(d, 'c', { t: 'yaz', cevaplar: { isim: 'Kaan', sehir: 'Paris', hayvan: 'Kalem' } });
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.asama, 'itiraz');
  assert.throws(() => uy(d, 'a', { t: 'itiraz', hedef: 'b', kat: 'sehir' })); // listeyle denetlenen
  d = uy(d, 'a', { t: 'itiraz', hedef: 'c', kat: 'hayvan' });
  d = uy(d, 'b', { t: 'itiraz', hedef: 'c', kat: 'hayvan' });
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  const p = (o: string, k: string) => d.tablo.find((x) => x.o === o && x.kat === k)!.puan;
  assert.equal(p('a', 'isim'), 10); assert.equal(p('a', 'sehir'), 5); assert.equal(p('b', 'sehir'), 5); assert.equal(p('c', 'sehir'), 0);
  assert.equal(p('c', 'hayvan'), 0); assert.equal(p('a', 'hayvan'), 10);
  assert.equal(d.puan.a, 25);
});
t('tek geçerli cevap 20 puan; itiraz geri alınabilir', () => {
  let d = harfle(yeni(), 'Z');
  d = uy(d, 'a', { t: 'yaz', cevaplar: { isim: 'Zeynep', sehir: 'Zonguldak', hayvan: 'Zürafa' } });
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  d = uy(d, 'b', { t: 'itiraz', hedef: 'a', kat: 'isim' }); d = uy(d, 'b', { t: 'itiraz', hedef: 'a', kat: 'isim' });
  assert.equal(d.itirazlar['a|isim'].length, 0);
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.puan.a, 60);
});
t('tur sayısı dolunca el biter; harf tekrar etmez', () => {
  let d = yeni({ isimTur: 3 });
  const harfler = [d.harf];
  while (d.asama !== 'bitti') { d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1); if (d.asama === 'yaz') harfler.push(d.harf); }
  assert.equal(new Set(harfler).size, 3);
  assert.ok(isimsehirMotor.sonuc(d));
  assert.deepEqual(JSON.parse(JSON.stringify(d)), d);
});
t('güvenlik: miras alınan anahtarlar ("constructor", "__proto__") kategori sayılmaz', () => {
  const d = isimsehirMotor.elBaslat({ oyuncular: O.map((id) => ({ id })), elNo: 1, baslayan: 0, rng, ayar: { isimKategori: ['constructor', 'toString', '__proto__', 'isim', 'sehir', 'hayvan'] } }) as IsimDurum;
  assert.deepEqual(d.kategoriler, ['isim', 'sehir', 'hayvan']);
  assert.equal(otoNeden('isim', undefined as unknown as string, 'K'), 'boş');
});
t('"Bitti!" riski: hepsi geçerliyse +15, geçersiz varsa −10', () => {
  for (const [hayvan, beklenen] of [['Kedi', 15], ['Kalem', -10]] as const) {
    let d = harfle(yeni(), 'K');
    d = uy(d, 'a', { t: 'yaz', cevaplar: { isim: 'Kemal', sehir: 'Kars', hayvan } });
    d = uy(d, 'a', { t: 'bitti' });
    d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
    d = uy(d, 'b', { t: 'itiraz', hedef: 'a', kat: 'hayvan' }); d = uy(d, 'c', { t: 'itiraz', hedef: 'a', kat: 'hayvan' });
    if (hayvan === 'Kedi') { d = uy(d, 'b', { t: 'itiraz', hedef: 'a', kat: 'hayvan' }); d = uy(d, 'c', { t: 'itiraz', hedef: 'a', kat: 'hayvan' }); }
    d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
    assert.deepEqual(gor(d, 'b').bittiSonuc, { o: 'a', puan: beklenen });
    const tablo = d.tablo.filter((x) => x.o === 'a').reduce((t, x) => t + x.puan, 0);
    assert.equal(d.puan.a, tablo + beklenen);
  }
});
t('ilk harf denetimi kategoriyle aynı katlamayı kullanır (I/İ, Ş/S)', () => {
  assert.equal(otoNeden('isim', 'ismail', 'İ'), null);
  assert.equal(otoNeden('isim', 'Ismail', 'İ'), null);
  assert.equal(otoNeden('hayvan', 'serçe', 'Ş'), null);
  assert.ok(otoNeden('hayvan', 'kedi', 'Ş'));
});
console.log(`${n} sınama geçti.`);
