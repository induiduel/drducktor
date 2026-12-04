/** Sayı Sırası sınamaları: npx tsx src/services/masa/motor/sessizSira.sinama.ts */
import assert from 'node:assert/strict';
import { sessizMotor, sonSeviyeBul, type SessizDurum, type SessizGorunum } from './sessizSira';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 7;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const O = ['a', 'b', 'c'];
const yeni = (ids = O, bot: string[] = []) => sessizMotor.elBaslat({ oyuncular: ids.map((id) => ({ id, bot: bot.includes(id) })), elNo: 1, baslayan: 0, rng }) as SessizDurum;
const uy = (d: SessizDurum, o: string, h: object, z = Date.now()) => { const r = sessizMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as SessizDurum; };
const gor = (d: SessizDurum, b: string | null) => sessizMotor.gorunum(d, b) as SessizGorunum;
/** Doğru sırayla (en küçük sayının sahibi) oynat */
const dogruOyna = (d: SessizDurum) => { const o = d.oyuncular.filter((x) => d.eller[x].length).sort((x, y) => d.eller[x][0] - d.eller[y][0])[0]; return uy(d, o, { t: 'oyna' }); };

t('dağıtım: seviye kadar sayı, tekrarsız; gizlilik', () => {
  const d = yeni();
  const hepsi = O.flatMap((o) => d.eller[o]);
  assert.equal(hepsi.length, 3); assert.equal(new Set(hepsi).size, 3);
  assert.deepEqual(gor(d, 'a').benim, d.eller.a);
  assert.equal(gor(d, null).benim, null);
  assert.equal(JSON.stringify(gor(d, 'a')).includes(`"benim":[${d.eller.b[0]}]`), d.eller.a[0] === d.eller.b[0]);
  assert.equal(gor(d, 'b').kalan.a, 1);
  assert.equal(sonSeviyeBul(2), 12); assert.equal(sonSeviyeBul(5), 8);
});
t('doğru sıra → seviye geçilir, ara, sonra seviye 2 (2 sayı)', () => {
  let d = yeni();
  while (d.asama === 'oyna') d = dogruOyna(d);
  assert.equal(d.asama, 'ara'); assert.equal(d.can, 3);
  assert.throws(() => uy(d, 'a', { t: 'sureBitti' }, d.bitis - 2000));
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.seviye, 2); assert.equal(d.eller.a.length, 2);
});
t('yanlış sıra → küçük sayılar atılır, 1 can gider', () => {
  let d = yeni();
  const sirali = O.slice().sort((x, y) => d.eller[x][0] - d.eller[y][0]);
  d = uy(d, sirali[2], { t: 'oyna' });
  assert.equal(d.can, 2);
  assert.equal(d.atilan.length, 2);
  assert.ok(gor(d, 'a').son?.hata);
  assert.equal(d.asama, 'ara');
});
t('can biterse kaybedilir; sonuç herkese aynı', () => {
  let d = yeni(['a', 'b']);
  d.can = 1;
  const sirali = ['a', 'b'].sort((x, y) => d.eller[x][0] - d.eller[y][0]);
  d = uy(d, sirali[1], { t: 'oyna' });
  assert.equal(d.asama, 'bitti'); assert.equal(d.kazandi, false);
  assert.deepEqual(sessizMotor.sonuc(d)!.kazananlar, []);
});
t('yıldız: herkes onaylayınca herkes en küçüğünü atar; red öneriyi düşürür', () => {
  let d = yeni();
  d = uy(d, 'a', { t: 'yildiz' });
  assert.deepEqual(gor(d, 'b').yildizOneri, ['a']);
  d = uy(d, 'b', { t: 'yildizRed' });
  assert.equal(d.yildizOneri, null);
  d = uy(d, 'a', { t: 'yildiz' }); d = uy(d, 'b', { t: 'yildiz' }); d = uy(d, 'c', { t: 'yildiz' });
  assert.equal(d.yildiz, 0); assert.equal(d.atilan.length, 3); assert.equal(d.asama, 'ara');
  assert.throws(() => uy(d, 'a', { t: 'yildiz' }));
});
t('bütün seviyeler geçilince takım kazanır; ödüller verilir', () => {
  let d = yeni(['a', 'b', 'c', 'd']);
  while (d.asama !== 'bitti') {
    if (d.asama === 'ara') d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
    else d = dogruOyna(d);
  }
  assert.equal(d.kazandi, true); assert.equal(d.seviye, 8);
  assert.equal(d.yildiz, 3); // 1 + seviye 2 ve 5 ödülü (8 son seviye)
  assert.deepEqual(sessizMotor.sonuc(d)!.kazananlar.length, 4);
});
t('bot: zamanı gelmeden oynamaz, botZamani ileride; zamanı gelince en küçüğünü bırakır', () => {
  const d = yeni(['a', 'b'], ['b']);
  d.sonZ = Date.now();
  assert.equal(sessizMotor.botHamle(d, 'b', rng), null);
  const z = sessizMotor.botZamani!(d)!;
  assert.ok(z > Date.now());
  d.sonZ = Date.now() - 60_000;
  assert.deepEqual(sessizMotor.botHamle(d, 'b', rng), { t: 'oyna' });
  d.yildizOneri = ['a'];
  assert.deepEqual(sessizMotor.botHamle(d, 'b', rng), { t: 'yildiz' });
  assert.deepEqual(JSON.parse(JSON.stringify(d)), d);
});
console.log(`${n} sınama geçti.`);
