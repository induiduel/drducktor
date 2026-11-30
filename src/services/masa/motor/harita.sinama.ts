/** Harita Hâkimi sınamaları: npx tsx src/services/masa/motor/harita.sinama.ts */
import assert from 'node:assert/strict';
import { haritaMotor, hedefler, komsular, secilebilir, SUTUN, SATIR, toprakPuani, type HaritaDurum } from './harita';
import { COKTAN, SAYISAL } from './sorular';
import type { HaritaGorunum } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 9;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const yeni = (O = ['a', 'b'], ayar = {}) => haritaMotor.elBaslat({ oyuncular: O.map((id) => ({ id })), elNo: 1, baslayan: 0, rng, ayar }) as HaritaDurum;
const uy = (d: HaritaDurum, o: string, h: object, z = Date.now()) => { const r = haritaMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as HaritaDurum; };
const gor = (d: HaritaDurum, b: string | null) => haritaMotor.gorunum(d, b) as HaritaGorunum;
/** Yayılma sorusunu verilen sırayla en yakından en uzağa cevaplat */
function yayil(d: HaritaDurum, sira: string[]) {
  const dogru = SAYISAL[d.soru!.i].n;
  sira.forEach((o, k) => { if (d.asama === 'yayilma') d = uy(d, o, { t: 'cevap', n: dogru + k * 1000 }); });
  return d;
}
/** Seçim kuyruğunu ilk seçilebilir bölgeyle tüket */
function secHepsi(d: HaritaDurum) { while (d.asama === 'sec') { const o = d.kuyruk[0]; d = uy(d, o, { t: 'sec', hucre: secilebilir(d, o)[0] }); } return d; }

t('geometri: komşuluk simetrik, köşede 2–3, ortada 6 komşu', () => {
  for (let i = 0; i < SUTUN * SATIR; i++) for (const k of komsular(i)) assert.ok(komsular(k).includes(i), `${i}-${k}`);
  assert.ok(komsular(0).length <= 3);
  assert.equal(komsular(SUTUN + 2).length, 6);
});
t('başlangıç: köşede kale, 3 can, herkese aynı sayısal soru', () => {
  const d = yeni(['a', 'b', 'c']);
  assert.equal(d.hucreler.filter((h) => h.kale).length, 3);
  assert.deepEqual(d.can, { a: 3, b: 3, c: 3 });
  assert.equal(d.soru!.tip, 'n'); assert.deepEqual(d.soru!.kimler, ['a', 'b', 'c']);
});
t('yayılma: en yakın 2, ortadaki 1, sonuncu 0 seçer (3 kişi); cevaplar gizli', () => {
  let d = yeni(['a', 'b', 'c']);
  d = uy(d, 'b', { t: 'cevap', n: 1 });
  assert.equal(gor(d, 'a').soru!.benim, null);
  assert.deepEqual(gor(d, 'a').soru!.cevapladi, ['b']);
  d = yeni(['a', 'b', 'c']);
  d = yayil(d, ['c', 'a', 'b']);
  assert.equal(d.asama, 'sec');
  assert.deepEqual(d.kuyruk, ['c', 'c', 'a']);
});
t('seçim: yalnız komşu boş bölge; sıra dışı seçim reddedilir', () => {
  let d = yayil(yeni(), ['a', 'b']);
  const uzak = d.hucreler.findIndex((h, i) => !h.sahip && !komsular(i).some((k) => d.hucreler[k].sahip === 'a'));
  assert.throws(() => uy(d, 'a', { t: 'sec', hucre: uzak }));
  assert.throws(() => uy(d, 'b', { t: 'sec', hucre: secilebilir(d, 'b')[0] }));
  d = uy(d, 'a', { t: 'sec', hucre: secilebilir(d, 'a')[0] });
  assert.equal(d.hucreler.filter((h) => h.sahip === 'a').length, 2);
});
t('harita dolunca savaş başlar; saldırı yalnız komşu düşmana', () => {
  let d = yeni();
  for (let g = 0; g < 50 && !['hedef', 'bitti'].includes(d.asama); g++) d = secHepsi(yayil(d, g % 2 ? ['a', 'b'] : ['b', 'a']));
  assert.equal(d.asama, 'hedef');
  assert.equal(d.hucreler.filter((h) => !h.sahip).length, 0);
  const s = gor(d, null).sira!;
  const l = hedefler(d, s);
  assert.ok(l.length > 0);
  assert.deepEqual(gor(d, s).hedefler, l);
  const kendi = d.hucreler.findIndex((h) => h.sahip === s);
  assert.throws(() => uy(d, s, { t: 'saldir', hucre: kendi }));
});
function savasa(d: HaritaDurum) { for (let g = 0; g < 50 && d.asama !== 'hedef'; g++) d = secHepsi(yayil(d, ['a', 'b'])); return d; }
t('düello: yalnız saldıran bilirse bölge el değiştirir ve değeri artar', () => {
  let d = savasa(yeni());
  const s = gor(d, null).sira!, v = s === 'a' ? 'b' : 'a';
  const hedef = hedefler(d, s).find((i) => !d.hucreler[i].kale)!;
  d = uy(d, s, { t: 'saldir', hucre: hedef });
  assert.equal(d.asama, 'duello'); assert.deepEqual(d.soru!.kimler.sort(), ['a', 'b']);
  const dogru = COKTAN[d.soru!.i].d;
  d = uy(d, s, { t: 'cevap', i: dogru }); d = uy(d, v, { t: 'cevap', i: (dogru + 1) % 4 });
  assert.equal(d.asama, 'sonuc');
  assert.equal(d.hucreler[hedef].sahip, s); assert.equal(d.hucreler[hedef].deger, 300);
});
t('düello: ikisi de bilirse sayısal eşitlik; yakın olan kazanır, savunma değeri artırır', () => {
  let d = savasa(yeni());
  const s = gor(d, null).sira!, v = s === 'a' ? 'b' : 'a';
  const hedef = hedefler(d, s).find((i) => !d.hucreler[i].kale)!;
  d = uy(d, s, { t: 'saldir', hucre: hedef });
  const dogru = COKTAN[d.soru!.i].d;
  d = uy(d, s, { t: 'cevap', i: dogru }); d = uy(d, v, { t: 'cevap', i: dogru });
  assert.equal(d.asama, 'esitlik'); assert.equal(d.soru!.tip, 'n');
  const sn = SAYISAL[d.soru!.i].n;
  d = uy(d, s, { t: 'cevap', n: sn + 500 }); d = uy(d, v, { t: 'cevap', n: sn });
  assert.equal(d.hucreler[hedef].sahip, v); assert.equal(d.hucreler[hedef].deger, 300);
});
t('kale: 3 kazanılan saldırıda düşer, sahibi elenir, toprakları saldırana geçer, el biter', () => {
  let d = savasa(yeni());
  const s = gor(d, null).sira!, v = s === 'a' ? 'b' : 'a';
  const kale = d.hucreler.findIndex((h) => h.kale && h.sahip === v);
  // kale komşusu olsun diye kalenin bir komşusunu saldırana ver
  d.hucreler[komsular(kale)[0]].sahip = s;
  for (let k = 0; k < 3; k++) {
    d.asama = 'hedef'; d.saldiranNo = d.oyuncular.indexOf(s); d.savasTur = 0;
    d = uy(d, s, { t: 'saldir', hucre: kale });
    const dogru = COKTAN[d.soru!.i].d;
    d = uy(d, s, { t: 'cevap', i: dogru }); d = uy(d, v, { t: 'cevap', i: (dogru + 1) % 4 });
  }
  assert.ok(d.elenen.includes(v));
  assert.equal(d.hucreler.filter((h) => h.sahip === v).length, 0);
  d = uy(d, s, { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.asama, 'bitti');
  assert.deepEqual(haritaMotor.sonuc(d)!.kazananlar, [s]);
  assert.equal(toprakPuani(d, s), haritaMotor.sonuc(d)!.satirlar.find((x) => x.id === s)!.puan);
});
t('süre dolarsa: yayılmada cevapsız sona, seçimde/hedefte rastgele geçerli seçim', () => {
  let d = yeni(['a', 'b', 'c']);
  d = uy(d, 'a', { t: 'cevap', n: 5 });
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.kuyruk[0], 'a');
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.hucreler.filter((h) => h.sahip === 'a').length, 2);
});
t('bot: soruda düşünür, sonra geçerli cevap; seçim ve saldırıda geçerli hamle', () => {
  let d = yeni();
  assert.equal(haritaMotor.botHamle(d, 'b', rng), null);
  assert.ok(haritaMotor.botZamani!(d)! > Date.now());
  d.soru!.bas -= 60_000;
  const h = haritaMotor.botHamle(d, 'b', rng) as { t: string; n: number };
  assert.equal(h.t, 'cevap'); assert.ok(Number.isFinite(h.n));
  d = savasa(yeni());
  const s = gor(d, null).sira!;
  const b = haritaMotor.botHamle(d, s, rng) as { t: string; hucre: number };
  assert.equal(b.t, 'saldir'); assert.ok(hedefler(d, s).includes(b.hucre));
  assert.deepEqual(JSON.parse(JSON.stringify(d)), d);
});
console.log(`${n} sınama geçti.`);
