/**
 * Ateş ve Su kalıcı ilerleme sınaması: `npx tsx src/services/masa/motor/atesSuIlerleme.sinama.ts`
 */
import assert from 'node:assert/strict';
import { atesSuMotor, type AtesSuDurum } from './atesSu';
import { BOLUMLER } from './atesSuBolumler';
import { DURAKLAR, TECHIZAT } from './atesSuHarita';
import { ilerlemeBirlestir, kayitAl, kayitGuncelle, kayitTemizle, kayitUygula, type AtesSuKayit } from './atesSuIlerleme';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };
const [d1, d2, d3] = DURAKLAR.map((d) => d.id);
const [b1, b2] = BOLUMLER.map((b) => b.id);
const tek = Object.keys(TECHIZAT)[0];
const kayit = (il: Partial<AtesSuKayit['ilerleme']>, sonuclar: AtesSuKayit['sonuclar'] = {}): AtesSuKayit =>
  kayitTemizle({ ilerleme: { durak: d1, bitti: [], para: 0, can: 3, canKipi: false, techizat: [], parca: 0, ...il }, sonuclar })!;

dene('birleştirme: bitenler birleşimi, elmas en büyüğü, harcanabilir en çok', () => {
  const a = kayit({ bitti: [d1, d2], durak: d3, para: 50, envanter: { kum: 2 }, yoncalar: [b1] }, { [b1]: { elmas: 3, sure: 40 } });
  const b = kayit({ bitti: [d1], para: 10, techizat: [tek], envanter: { kum: 5, tuz: 1 } }, { [b1]: { elmas: 2, sure: 10 }, [b2]: { elmas: 1, sure: 30 } });
  const aKopya = JSON.stringify(a);
  const m = ilerlemeBirlestir(a, b);
  assert.equal(JSON.stringify(a), aKopya, 'girdi değişmez');
  assert.deepEqual([...m.ilerleme.bitti].sort(), [d1, d2].sort());
  assert.equal(m.ilerleme.durak, d3, 'daha çok bitirenin durağı');
  assert.deepEqual(m.sonuclar[b1], { elmas: 3, sure: 40 });
  assert.deepEqual(m.sonuclar[b2], { elmas: 1, sure: 30 });
  assert.equal(m.ilerleme.para, 50);
  assert.deepEqual(m.ilerleme.envanter, { kum: 5, tuz: 1 });
  assert.deepEqual(m.ilerleme.techizat, [tek]);
  assert.deepEqual(m.ilerleme.yoncalar, [b1]);
  // eşit elmasta kısa süre kazanır; değişme özelliği (kalıcı alanlar)
  const e = ilerlemeBirlestir(kayit({}, { [b1]: { elmas: 2, sure: 50 } }), kayit({}, { [b1]: { elmas: 2, sure: 20 } }));
  assert.equal(e.sonuclar[b1].sure, 20);
  assert.deepEqual(ilerlemeBirlestir(b, a).sonuclar, m.sonuclar);
});

dene('birleştirme "yeni": harcanan para/malzeme geri gelmez, kazanımlar kaybolmaz', () => {
  const eski = kayit({ bitti: [d1, d2], para: 100, envanter: { kum: 4 } }, { [b1]: { elmas: 3, sure: 40 } });
  const masa = kayit({ bitti: [d1], para: 20, envanter: { kum: 1 } }, { [b1]: { elmas: 1, sure: 9 } });
  const m = ilerlemeBirlestir(eski, masa, 'yeni');
  assert.equal(m.ilerleme.para, 20);
  assert.deepEqual(m.ilerleme.envanter, { kum: 1 });
  assert.deepEqual([...m.ilerleme.bitti].sort(), [d1, d2].sort());
  assert.equal(m.sonuclar[b1].elmas, 3);
});

dene('temizleme: bozuk/bilinmeyen alanlar atılır, geçici alanlar kaydedilmez', () => {
  assert.equal(kayitTemizle(null), null);
  const k = kayitTemizle({ ilerleme: { durak: 'yok', bitti: [d1, 'uydurma', 5], para: -5, can: 999, techizat: ['yok'], hazir: ['tasDeri'], sonOdul: {} }, sonuclar: { uydurma: { elmas: 9 }, [b1]: { elmas: 'x' } } })!;
  assert.deepEqual(k.ilerleme.bitti, [d1]);
  assert.equal(k.ilerleme.para, 0);
  assert.ok(k.ilerleme.can <= 9);
  assert.deepEqual(k.ilerleme.techizat, []);
  assert.deepEqual(k.ilerleme.hazir, []);
  assert.ok(!('sonOdul' in k.ilerleme));
  assert.deepEqual(Object.keys(k.sonuclar), [b1]);
});

dene('masa: kayıt yükleme ve güncel durumdan kayıt', () => {
  const d0 = atesSuMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng: Math.random }) as AtesSuDurum;
  assert.equal(kayitUygula(d0, []), d0, 'kayıt yoksa durum aynen');
  const k1 = kayit({ bitti: [d1], durak: d2, para: 30 }, { [b1]: { elmas: 2, sure: 30 } });
  const k2 = kayit({ bitti: [d1, d2], durak: d3, para: 5 });
  const d = kayitUygula(d0, [k1, k2, 'bozuk']) as AtesSuDurum;
  assert.deepEqual([...d.ilerleme!.bitti].sort(), [d1, d2].sort());
  assert.equal(d.ilerleme!.durak, d3);
  assert.equal(d.bolum, DURAKLAR[2].bolum);
  assert.equal(d.ilerleme!.para, 30);
  assert.equal(d.sonuclar[b1].elmas, 2);
  // motor yüklü durumla çalışır; kayıt geri alınınca aynı
  assert.ok(atesSuMotor.gorunum(d, 'a'));
  assert.deepEqual(kayitAl(d).ilerleme.bitti, d.ilerleme!.bitti);
  // yazım: hesabın eski kaydı + masa → kazanımlar korunur; masada para değişmediyse hesabın parası aynen kalır
  const taban = kayitAl(d);
  const yaz = kayitGuncelle(kayit({ bitti: ['x', d3], para: 7 }, { [b2]: { elmas: 4, sure: 10 } }), d, taban);
  assert.deepEqual([...yaz.ilerleme.bitti].sort(), [d1, d2, d3].sort());
  assert.equal(yaz.sonuclar[b2].elmas, 4);
  assert.equal(yaz.ilerleme.para, 7, 'masadaki (öbür hesabın) parası kopyalanmaz');
  assert.equal(kayitGuncelle(null, d, taban).ilerleme.para, 0);
});

dene('yazım farkı: iki hesap, farklı paralar, biri harcıyor → her hesap yalnız kendi farkını alır', () => {
  const zengin = kayit({ para: 100, envanter: { kum: 5 }, parca: 3 }), fakir = kayit({ para: 10, envanter: { kum: 1 } });
  const d0 = atesSuMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng: Math.random }) as AtesSuDurum;
  const d = kayitUygula(d0, [zengin, fakir]) as AtesSuDurum;
  assert.equal(d.ilerleme!.para, 100, 'masa açılışında en çok');
  const taban = kayitAl(d);
  // masada 60 para + 2 kum harcandı, 1 parça kazanıldı, bir teçhizat alındı
  const simdi = kayitAl({ ...d, ilerleme: { ...d.ilerleme!, para: 40, envanter: { kum: 3 }, parca: 4, techizat: [tek] } });
  const z = kayitGuncelle(zengin, simdi, taban), f = kayitGuncelle(fakir, simdi, taban);
  assert.equal(z.ilerleme.para, 40);
  assert.equal(f.ilerleme.para, 0, 'alt sınır 0; zenginin parası fakire geçmez');
  assert.deepEqual(z.ilerleme.envanter, { kum: 3 });
  assert.deepEqual(f.ilerleme.envanter, {});
  assert.equal(z.ilerleme.parca, 4);
  assert.equal(f.ilerleme.parca, 1);
  assert.deepEqual(f.ilerleme.techizat, [tek], 'kazanım birleşir');
  // kazanç: fakir hesap da yalnız farkı alır (100'e çıkmaz)
  const kazanc = kayitAl({ ...d, ilerleme: { ...d.ilerleme!, para: 125 } });
  assert.equal(kayitGuncelle(fakir, kazanc, taban).ilerleme.para, 35);
  assert.equal(kayitGuncelle(zengin, kazanc, taban).ilerleme.para, 125);
  // ardışık yazım: taban ilerleyince fark iki kez uygulanmaz
  const z2 = kayitGuncelle(z, simdi, simdi);
  assert.equal(z2.ilerleme.para, 40);
});

console.log(`${say} sınama geçti`);
