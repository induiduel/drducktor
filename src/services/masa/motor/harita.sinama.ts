/** Harita Savaşı sınamaları: npx tsx src/services/masa/motor/harita.sinama.ts */
import assert from 'node:assert/strict';
import { baskentler, bolgeDurumu, haritaMotor, hedefler, IL, ILLER, komsular, kusatma, secilebilir, tahkimler, toprakPuani, type HaritaDurum } from './harita';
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

t('il verisi: 81 il, plaka sırası, komşuluk simetrik, bütün iller bağlı', () => {
  assert.equal(ILLER.length, 81);
  ILLER.forEach((il, i) => assert.equal(il.p, i + 1));
  for (const il of ILLER) for (const k of il.k) assert.ok(IL(k).k.includes(il.p), `${il.ad}-${IL(k).ad}`);
  assert.ok(IL(6).k.includes(71) && IL(34).k.includes(41), 'Ankara–Kırıkkale, İstanbul–Kocaeli komşu');
  const gorulen = new Set([1]), q = [1];
  while (q.length) for (const k of IL(q.shift()!).k) if (!gorulen.has(k)) { gorulen.add(k); q.push(k); }
  assert.equal(gorulen.size, 81);
});
t('alan: 2 kişide 2 bölge, tüm Türkiye 81 il; alan bağlı ve komşuluk alan içinde', () => {
  for (let k = 0; k < 10; k++) {
    const d = yeni();
    assert.equal(new Set(d.alan.map((p) => IL(p).b)).size, 2);
    assert.ok(d.alan.length >= 10);
    const g = new Set([0]), q = [0];
    while (q.length) for (const x of komsular(d, q.shift()!)) if (!g.has(x)) { g.add(x); q.push(x); }
    assert.equal(g.size, d.alan.length, 'alan bağlı');
  }
  assert.equal(yeni(['a', 'b'], { haritaAlan: 'tum' }).alan.length, 81);
  assert.equal(new Set(yeni(['a', 'b', 'c']).alan.map((p) => IL(p).b)).size, 4);
});
t('başkentler birbirinden uzak (tüm haritada en az 6 adım)', () => {
  const d = yeni(['a', 'b', 'c', 'd'], { haritaAlan: 'tum' });
  const l = baskentler(d, 4, rng);
  const uz = (x: number, y: number) => { const u = new Map([[x, 0]]), q = [x]; while (q.length) { const z = q.shift()!; for (const k of komsular(d, z)) if (!u.has(k)) { u.set(k, u.get(z)! + 1); q.push(k); } } return u.get(y)!; };
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) assert.ok(uz(l[i], l[j]) >= 6, `${IL(d.alan[l[i]]).ad}–${IL(d.alan[l[j]]).ad}`);
});
t('başlangıç: her oyuncuya bir kale, 3 can, herkese aynı sayısal soru', () => {
  const d = yeni(['a', 'b', 'c']);
  assert.equal(d.hucreler.filter((h) => h.kale).length, 3);
  assert.deepEqual(d.can, { a: 3, b: 3, c: 3 });
  assert.equal(d.soru!.tip, 'n'); assert.deepEqual(d.soru!.kimler, ['a', 'b', 'c']);
});
t('yayılma: en yakın k+1, ortadaki k, sonuncu k−1 seçer (3 kişi); cevaplar gizli', () => {
  let d = yeni(['a', 'b', 'c']);
  d = uy(d, 'b', { t: 'cevap', n: 1 });
  assert.equal(gor(d, 'a').soru!.benim, null);
  assert.deepEqual(gor(d, 'a').soru!.cevapladi, ['b']);
  d = yeni(['a', 'b', 'c']);
  d = yayil(d, ['c', 'a', 'b']);
  assert.equal(d.asama, 'sec');
  const k = d.kuyruk.filter((x) => x === 'a').length;
  assert.equal(d.kuyruk.filter((x) => x === 'c').length, k + 1);
  assert.equal(d.kuyruk.filter((x) => x === 'b').length, k - 1);
});
t('seçim: yalnız komşu boş bölge; sıra dışı seçim reddedilir', () => {
  let d = yayil(yeni(), ['a', 'b']);
  const uzak = d.hucreler.findIndex((h, i) => !h.sahip && !komsular(d, i).some((k) => d.hucreler[k].sahip === 'a'));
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
  const onceki = d.hucreler[hedef].deger;
  d = uy(d, s, { t: 'saldir', hucre: hedef });
  assert.equal(d.asama, 'duello'); assert.deepEqual(d.soru!.kimler.sort(), ['a', 'b']);
  const dogru = COKTAN[d.soru!.i].d;
  d = uy(d, s, { t: 'cevap', i: dogru }); d = uy(d, v, { t: 'cevap', i: (dogru + 1) % 4 });
  assert.equal(d.asama, 'sonuc');
  assert.equal(d.hucreler[hedef].sahip, s); assert.equal(d.hucreler[hedef].deger, Math.min(500, onceki + 100));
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
  const onceki2 = d.hucreler[hedef].deger;
  d = uy(d, s, { t: 'cevap', n: sn + 500 }); d = uy(d, v, { t: 'cevap', n: sn });
  assert.equal(d.hucreler[hedef].sahip, v); assert.equal(d.hucreler[hedef].deger, Math.min(500, onceki2 + 100));
});
t('kale: 3 kazanılan saldırıda düşer, sahibi elenir, toprakları saldırana geçer, el biter', () => {
  let d = savasa(yeni());
  const s = gor(d, null).sira!, v = s === 'a' ? 'b' : 'a';
  const kale = d.hucreler.findIndex((h) => h.kale && h.sahip === v);
  // kale komşusu olsun diye kalenin bir komşusunu saldırana ver
  d.hucreler[komsular(d, kale)[0]].sahip = s;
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
  assert.ok(d.hucreler.filter((h) => h.sahip === 'a').length >= 2);
});
t('tahkim: sınırdaki kendi iline +100 (kale hariç), tur ilerler; joker iki yanlışı siler', () => {
  let d = savasa(yeni());
  const s = gor(d, null).sira!, v = s === 'a' ? 'b' : 'a';
  const l = tahkimler(d, s);
  assert.ok(l.length > 0 && l.every((i) => !d.hucreler[i].kale && d.hucreler[i].sahip === s));
  assert.deepEqual(gor(d, s).tahkimler, l);
  const once = d.hucreler[l[0]].deger, tur = d.savasTur;
  d = uy(d, s, { t: 'tahkim', hucre: l[0] });
  assert.equal(d.hucreler[l[0]].deger, once + 100); assert.equal(d.savasTur, tur + 1); assert.equal(d.asama, 'sonuc');
  d = uy(d, s, { t: 'sureBitti' }, d.bitis + 1);
  const s2 = gor(d, null).sira!;
  assert.notEqual(s2, s);
  d = uy(d, s2, { t: 'saldir', hucre: hedefler(d, s2)[0] });
  d = uy(d, v === s2 ? s : v, { t: 'joker' });
  const j = v === s2 ? s : v;
  const sil = gor(d, j).soru!.silinen;
  assert.equal(sil.length, 2); assert.ok(!sil.includes(COKTAN[d.soru!.i].d));
  assert.deepEqual(gor(d, s2).soru!.silinen, [], 'başkası göremez');
  assert.throws(() => uy(d, j, { t: 'cevap', i: sil[0] }));
  assert.throws(() => uy(d, j, { t: 'joker' }));
  assert.equal(gor(d, j).jokerVar, false);
});
t('bölge bonusu: bir bölgenin bütün illeri tek elde +300; kuşatma eşitlikte saldırana', () => {
  const d = yeni();
  const b = bolgeDurumu(d)[0];
  for (const i of b.iller) d.hucreler[i] = { ...d.hucreler[i], sahip: 'a', deger: 200, kale: false };
  const ham = d.hucreler.reduce((t, h) => t + (h.sahip === 'a' ? h.deger : 0), 0);
  assert.equal(bolgeDurumu(d).find((x) => x.b === b.b)!.sahip, 'a');
  assert.equal(toprakPuani(d, 'a'), ham + 300);
  const i = b.iller.find((x) => komsular(d, x).length >= 2)!;
  assert.ok(kusatma(d, 'a', i) >= 1);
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
  for (let k = 0; k < 20; k++) {
    const b = haritaMotor.botHamle(d, s, rng) as { t: string; hucre: number };
    assert.ok(b.t === 'saldir' ? hedefler(d, s).includes(b.hucre) : b.t === 'tahkim' && tahkimler(d, s).includes(b.hucre));
  }
  assert.deepEqual(JSON.parse(JSON.stringify(d)), d);
});
console.log(`${n} sınama geçti.`);
