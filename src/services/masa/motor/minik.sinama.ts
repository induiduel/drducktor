/** Minik Dâhiler motor sınamaları: npx tsx src/services/masa/motor/minik.sinama.ts */
import assert from 'node:assert/strict';
import { minikMotor, minikModGecerli, soruPlani, type MinikDurum, type MinikGorunum } from './minik';
import { MINIK_TURLER } from '../../../minik/tipler';
import { soruGetir } from '../../../minik/katalog';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 11;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const yeni = (ayar = {}, ids = ['a', 'b'], botlar: string[] = []) => minikMotor.elBaslat({ oyuncular: ids.map((id) => ({ id, bot: botlar.includes(id) })), elNo: 1, baslayan: 0, rng, ayar }) as MinikDurum;
const uy = (d: MinikDurum, o: string, h: object, z: number) => { const r = minikMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as MinikDurum; };
const gor = (d: MinikDurum, b: string | null) => minikMotor.gorunum(d, b) as MinikGorunum;
/** Ezber aşamasını geç */
const soruya = (d: MinikDurum) => (d.asama === 'ezber' ? uy(d, 'a', { t: 'sureBitti' }, d.bitis) : d);

t('soru planı: kip uzunlukları, tür seçimi, tekrar yok, günün soruları tarihe bağlı', () => {
  assert.equal(soruPlani('duello', 'oruntu', 2, rng).length, 10);
  assert.ok(soruPlani('duello', 'oruntu', 2, rng).every((id) => id.startsWith('oruntu-2-')));
  // çoklu tür seçimi (beceri alanı): yalnız seçilen türler; geçersiz seçim tümüne döner
  const coklu = soruPlani('hizli', 'golge,ayna', 1, rng);
  assert.ok(coklu.length === 10 && coklu.every((id) => /^(golge|ayna)-1-/.test(id)) && coklu.some((id) => id.startsWith('ayna')));
  assert.equal(minikModGecerli('golge,yok,ayna'), 'golge,ayna');
  assert.equal(minikModGecerli('yok'), 'karisik');
  const d3 = soruPlani('deneme3', 'karisik', 1, rng);
  assert.equal(d3.length, 70); assert.equal(new Set(d3).size, 70);
  assert.ok(d3.every((id) => /-[234]-/.test(id)));
  assert.equal(new Set(soruPlani('deneme1', 'karisik', 1, rng).map((id) => id.split('-')[0])).size, MINIK_TURLER.length);
  const z = Date.UTC(2026, 11, 3, 10);
  assert.deepEqual(soruPlani('gunun', 'karisik', 1, rng, z), soruPlani('gunun', 'karisik', 1, rng, z + 3600_000));
  assert.notDeepEqual(soruPlani('gunun', 'karisik', 1, rng, z), soruPlani('gunun', 'karisik', 1, rng, z + 86400_000));
});
t('doğru şık açılışa dek görünümde yok; ezber yalnız ezber aşamasında', () => {
  for (const tur of MINIK_TURLER) {
    let d = yeni({ minikMod: tur, minikZorluk: 2 });
    const g0 = gor(d, 'a');
    assert.equal(g0.dogru, null);
    assert.ok(!('d' in g0.soru), `${tur}: d sızdı`);
    if (d.asama === 'ezber') { assert.ok(g0.soru.ezber?.length); d = soruya(d); assert.equal(gor(d, 'a').soru.ezber, undefined, 'ezber soru aşamasında gizli'); }
    d = uy(d, 'a', { t: 'cevap', i: 0 }, d.basZ + 1000);
    assert.equal(gor(d, 'b').dogru, null); assert.equal(gor(d, 'b').cevaplar, null);
    assert.equal(gor(d, 'b').benim, null); assert.equal(gor(d, 'a').benim, 0);
    d = uy(d, 'b', { t: 'cevap', i: 1 }, d.basZ + 2000);
    assert.equal(d.asama, 'acik');
    assert.equal(gor(d, 'b').dogru, soruGetir(d.sorular[0])!.d);
  }
});
t('puan: doğru 10 + hız (en çok 5), yanlış 0; hayatta kal canı düşer ve elenen cevap veremez', () => {
  let d = soruya(yeni({ minikMod: 'kup', minikKip: 'hayatta' }));
  const s = soruGetir(d.sorular[0])!;
  d = uy(d, 'a', { t: 'cevap', i: s.d }, d.basZ);
  d = uy(d, 'b', { t: 'cevap', i: (s.d + 1) % s.secenek.length }, d.basZ + 1000);
  assert.equal(d.puan.a, 15); assert.equal(d.puan.b || 0, 0);
  assert.equal(d.can!.b, 2); assert.equal(d.can!.a, 3);
  for (let k = 0; k < 2; k++) {
    d = uy(d, 'a', { t: 'sureBitti' }, d.bitis); d = soruya(d);
    const s2 = soruGetir(d.sorular[d.no])!;
    d = uy(d, 'a', { t: 'cevap', i: s2.d }, d.basZ + 100);
    d = uy(d, 'b', { t: 'cevap', i: (s2.d + 1) % s2.secenek.length }, d.basZ + 200);
  }
  assert.equal(d.can!.b, 0);
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis); d = soruya(d);
  assert.throws(() => uy(d, 'b', { t: 'cevap', i: 0 }, d.basZ + 100), /Canların bitti/);
  d = uy(d, 'a', { t: 'cevap', i: 0 }, d.basZ + 100); // tek aktif oyuncu cevaplayınca açılır
  assert.equal(d.asama, 'acik');
});
t('botlarla tam oyun biter (her kip); sonuç, yıldız ve beceri raporu', () => {
  const asil = Date.now;
  try {
    for (const kip of ['duello', 'hizli', 'hayatta', 'deneme1', 'gunun'] as const) {
      let d = yeni({ minikKip: kip, minikMod: 'karisik', botZorluk: 'zor' }, ['a', 'b1', 'b2'], ['b1', 'b2']);
      let saat = d.basZ, adim = 0;
      Date.now = () => saat;
      while (d.asama !== 'bitti' && adim++ < 5000) {
        let oynadi = false;
        for (const b of ['b1', 'b2']) { const h = minikMotor.botHamle(d, b, rng); if (h) { d = uy(d, b, h as object, saat); oynadi = true; } }
        if (oynadi) continue;
        const bz = minikMotor.botZamani!(d);
        if (d.asama === 'soru' && !d.cevaplar.a && (!d.can || d.can.a > 0) && rng() < 0.5) { const s = soruGetir(d.sorular[d.no])!; d = uy(d, 'a', { t: 'cevap', i: Math.floor(rng() * s.secenek.length) }, saat); continue; }
        saat = bz && bz < d.bitis ? bz : d.bitis;
        if (!bz || bz >= d.bitis) d = uy(d, 'a', { t: 'sureBitti' }, saat);
      }
      assert.equal(d.asama, 'bitti', `${kip} bitmedi`);
      const g = gor(d, 'a');
      assert.ok(g.yildiz && g.yildiz.a >= 1 && g.yildiz.a <= 3);
      assert.ok(minikMotor.sonuc(d));
      if (kip === 'deneme1') assert.ok(Object.keys(g.rapor!.a).length >= 4, 'deneme beceri raporu');
    }
  } finally { Date.now = asil; }
});
t('tek kişilik (bot yok) ve seviye listesi; geçersiz hamleler reddedilir', () => {
  const ids = ['oruntu-1-0000', 'kup-1-0001', 'yok-1-0000'];
  let d = yeni({ minikKip: 'seviye', minikSorular: ids }, ['ben']);
  assert.deepEqual(d.sorular, ids.slice(0, 2));
  assert.throws(() => uy(d, 'ben', { t: 'cevap', i: 9 }, d.basZ), /resim seç/);
  assert.throws(() => uy(d, 'x', { t: 'cevap', i: 0 }, d.basZ), /İzleyici/);
  d = uy(d, 'ben', { t: 'cevap', i: 0 }, d.basZ);
  assert.equal(d.asama, 'acik');
  assert.throws(() => uy(d, 'ben', { t: 'sureBitti' }, d.bitis - 2000), /bitmedi/);
});

console.log(`${n} sınama geçti`);
