/** Yalancı sınamaları: npx tsx src/services/masa/motor/blof.sinama.ts */
import assert from 'node:assert/strict';
import { blofMotor, botItiraz, botKartlar, kartDeger, type BlofDurum, type BlofGorunum } from './blof';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 3;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const yeni = (ids = ['a', 'b', 'c'], botlar: string[] = []) => blofMotor.elBaslat({ oyuncular: ids.map((id) => ({ id, bot: botlar.includes(id) })), elNo: 1, baslayan: 0, rng }) as BlofDurum;
const uy = (d: BlofDurum, o: string, h: object, z = Date.now()) => { const r = blofMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as BlofDurum; };
const gor = (d: BlofDurum, b: string | null) => blofMotor.gorunum(d, b) as BlofGorunum;
/** Elden istenen değerde (ya da değil) bir kart */
const kartBul = (d: BlofDurum, o: string, dogru: boolean) => d.eller[o].find((k) => (kartDeger(k) === d.istenen) === dogru);

t('dağıtım: 3 kişide 52 kart, 2 kişide 13’er; eller gizli', () => {
  const d = yeni();
  assert.equal(Object.values(d.eller).flat().length, 52);
  assert.equal(new Set(Object.values(d.eller).flat()).size, 52);
  const d2 = yeni(['a', 'b']);
  assert.equal(d2.eller.a.length, 13); assert.equal(d2.eller.b.length, 13);
  const g = gor(d, 'b');
  assert.deepEqual(g.el, d.eller.b);
  assert.ok(!JSON.stringify(g).includes(JSON.stringify(d.eller.a)));
  assert.deepEqual(gor(d, null).el, []);
});
t('kart koyma: sıra, 1–4 kart, elde olmalı; konan kartlar görünümde gizli', () => {
  let d = yeni();
  assert.throws(() => uy(d, 'b', { t: 'oyna', kartlar: [d.eller.b[0]] }));
  assert.throws(() => uy(d, 'a', { t: 'oyna', kartlar: d.eller.a.slice(0, 5) }));
  assert.throws(() => uy(d, 'a', { t: 'oyna', kartlar: [d.eller.b[0]] }));
  const k = d.eller.a.slice(0, 2);
  d = uy(d, 'a', { t: 'oyna', kartlar: k });
  assert.equal(d.asama, 'itiraz');
  assert.equal(d.eller.a.length, 16);
  const g = gor(d, 'b');
  assert.deepEqual(g.beyan, { o: 'a', adet: 2, deger: 1 });
  assert.equal(g.itirazHakkim, true);
  assert.equal(gor(d, 'a').itirazHakkim, false);
  assert.ok(!('kartlar' in (g.beyan as object)));
});
t('herkes geçerse yığın kalır, sıra ve istenen değer ilerler', () => {
  let d = yeni();
  d = uy(d, 'a', { t: 'oyna', kartlar: [d.eller.a[0]] });
  d = uy(d, 'b', { t: 'gec' });
  assert.equal(d.asama, 'itiraz');
  d = uy(d, 'c', { t: 'gec' });
  assert.equal(d.asama, 'oyna'); assert.equal(d.istenen, 2); assert.equal(d.oyuncular[d.sira], 'b'); assert.equal(d.yigin.length, 1);
});
t('yalan yakalanırsa koyan, doğruysa itiraz eden bütün yığını alır', () => {
  let d = yeni();
  // a dürüstse ve b itiraz ederse b alır
  d.eller.a = [0, 13, 5]; // A♠, A♥, 6♠
  d = uy(d, 'a', { t: 'oyna', kartlar: [0, 13] });
  const bOnce = d.eller.b.length;
  d = uy(d, 'b', { t: 'yalan' });
  assert.equal(d.asama, 'acik');
  assert.equal(d.acilis!.yalan, false); assert.equal(d.acilis!.alan, 'b');
  assert.equal(d.eller.b.length, bOnce + 2); assert.equal(d.yigin.length, 0);
  assert.deepEqual(gor(d, 'c').acilis!.kartlar, [0, 13]);
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis);
  assert.equal(d.asama, 'oyna'); assert.equal(d.istenen, 2);
  // b blöf yapar (2 yerine bir 9 koyar), c yakalar
  const blof = kartBul(d, 'b', false)!;
  d = uy(d, 'b', { t: 'oyna', kartlar: [blof] });
  const bEl = d.eller.b.length;
  d = uy(d, 'c', { t: 'yalan' });
  assert.equal(d.acilis!.yalan, true); assert.equal(d.acilis!.alan, 'b');
  assert.equal(d.eller.b.length, bEl + 1);
  assert.equal(d.gecmis[d.gecmis.length - 1].sonuc, 'yalan');
});
t('son kartlarını itirazsız geçiren ya da itirazı boşa çıkaran kazanır', () => {
  let d = yeni();
  d.eller.a = [0];
  d = uy(d, 'a', { t: 'oyna', kartlar: [0] });
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis);
  assert.equal(d.asama, 'bitti'); assert.equal(d.kazanan, 'a');
  const s = blofMotor.sonuc(d)!;
  assert.deepEqual(s.kazananlar, ['a']);
  assert.equal(s.satirlar.find((x) => x.id === 'a')!.puan, d.eller.b.length + d.eller.c.length);
  let e = yeni();
  e.eller.a = [13];
  e = uy(e, 'a', { t: 'oyna', kartlar: [13] });
  e = uy(e, 'c', { t: 'yalan' });
  e = uy(e, 'a', { t: 'sureBitti' }, e.bitis);
  assert.equal(e.kazanan, 'a');
});
t('sıra süresi dolarsa ilk kart kendiliğinden konur', () => {
  let d = yeni();
  const ilk = d.eller.a[0];
  assert.throws(() => uy(d, 'a', { t: 'sureBitti' }, d.basZ + 1000));
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis);
  assert.equal(d.asama, 'itiraz'); assert.deepEqual(d.beyan!.kartlar, [ilk]);
});
t('bot: elindeki istenenlerin hepsini koyar; yoksa blöf yapar; kesin yalanı yakalar', () => {
  const d = yeni(['a', 'b', 'c'], ['b']);
  d.eller.a = [0, 13, 26, 5, 6]; // üç A
  const k = botKartlar(d, 'a');
  assert.ok([0, 13, 26].every((x) => k.includes(x)));
  d.eller.a = [5, 6, 7];
  const b = botKartlar(d, 'a');
  assert.ok(b.length >= 1 && b.length <= 2 && b.every((x) => d.eller.a.includes(x)));
  // b'nin elinde üç A var; a "2 tane A" derse 3 + 2 > 4: kesin yalan
  d.eller.b = [0, 13, 26, 9];
  d.beyan = { o: 'a', adet: 2, deger: 1, kartlar: [5, 6] };
  d.asama = 'itiraz';
  assert.equal(botItiraz(d, 'b'), true);
});
t('botlarla oyun sonuna dek oynanır (2 kişiyle de)', () => {
  for (const ids of [['a', 'b'], ['a', 'b', 'c', 'd']]) {
    let d = yeni(ids, ids);
    let z = Date.now();
    for (let adim = 0; adim < 3000 && d.asama !== 'bitti'; adim++) {
      z += 5000;
      const gercek = Date.now;
      Date.now = () => z;
      try {
        let yapti = false;
        for (const o of ids) { const h = blofMotor.botHamle(d, o, rng); if (h) { d = uy(d, o, h as object, z); yapti = true; break; } }
        if (!yapti) d = uy(d, ids[0], { t: 'sureBitti' }, Math.max(z, d.bitis));
      } finally { Date.now = gercek; }
    }
    assert.equal(d.asama, 'bitti', ids.join());
    assert.equal(Object.values(d.eller).flat().length + d.yigin.length, ids.length === 2 ? 26 : 52);
  }
});
console.log(`${n} sınama geçti.`);
