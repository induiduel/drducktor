/** Çiz Bil motoru sınamaları: npx tsx src/services/masa/motor/cizbil.sinama.ts */
import assert from 'node:assert/strict';
import { ciztahminDogru, cizbilMotor, maske, yakinMi, type CizbilDurum } from './cizbil';
import { CIZ_KELIMELER, CIZ_ZORLUK } from './cizKelime';
import type { CizbilGorunum } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 11;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const O = ['a', 'b', 'c', 'd'];
const yeni = (ayar = {}) => cizbilMotor.elBaslat({ oyuncular: O.map((id) => ({ id })), elNo: 1, baslayan: 0, rng, ayar }) as CizbilDurum;
const uy = (d: CizbilDurum, o: string, h: object, z = Date.now()) => { const r = cizbilMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r as { durum: CizbilDurum; olaylar: { t: string }[] }; };
const gor = (d: CizbilDurum, b: string | null) => cizbilMotor.gorunum(d, b) as CizbilGorunum;
const cizen = (d: CizbilDurum) => gor(d, null).cizer;
const baslat = (d: CizbilDurum, z = 1000) => uy(d, cizen(d), { t: 'sec', i: 0 }, z).durum;

t('kelimeler: tekil, zorluk aralıkları bitişik', () => {
  assert.equal(new Set(CIZ_KELIMELER.map((k) => k.toLocaleLowerCase('tr-TR'))).size, CIZ_KELIMELER.length);
  assert.equal(CIZ_ZORLUK[2].son, CIZ_KELIMELER.length);
});
t('metin: tahmin eşleşme, yakınlık, maske', () => {
  assert.ok(ciztahminDogru('deniz FENERİ', 'Deniz feneri'));
  assert.ok(ciztahminDogru('zürafalar', 'Zürafa'));
  assert.ok(!ciztahminDogru('zür', 'Zürafa'));
  assert.ok(ciztahminDogru('zurafa', 'Zürafa')); // Türkçe harfsiz yazım da doğru
  assert.ok(ciztahminDogru('KOPEK', 'Köpek'));
  assert.ok(yakinMi('zürfa', 'Zürafa'));
  assert.ok(!yakinMi('kedi', 'Zürafa'));
  assert.equal(maske('Deniz feneri'), '_____ ______');
});
t('karışık zorlukta 3 seçenek: kolay, orta, zor', () => {
  const d = yeni();
  assert.equal(d.secenekler.length, 3);
  d.secenekler.forEach((k, i) => assert.ok(k >= CIZ_ZORLUK[i].bas && k < CIZ_ZORLUK[i].son));
});
t('gizlilik: seçenekleri ve kelimeyi yalnız çizer görür; maske herkese', () => {
  let d = yeni();
  const c = cizen(d), diger = O.find((x) => x !== c)!;
  assert.equal(gor(d, diger).secenekler.length, 0);
  assert.equal(gor(d, c).secenekler.length, 3);
  d = baslat(d);
  assert.equal(gor(d, diger).kelime, null);
  assert.ok(gor(d, c).kelime);
  assert.equal(gor(d, diger).maske, maske(gor(d, c).kelime!));
});
t('doğru tahmin puanı: erken bilen çok alır, çizer de kazanır, bilen kelimeyi görür', () => {
  let d = baslat(yeni(), 1000);
  const c = cizen(d), [x, y] = O.filter((o) => o !== c);
  const kelime = gor(d, c).kelime!;
  d = uy(d, x, { t: 'tahmin', metin: kelime }, 2000).durum;
  d = uy(d, y, { t: 'tahmin', metin: kelime }, 60_000).durum;
  assert.ok(d.puan[x] > d.puan[y]);
  assert.ok(d.puan[c] > 0);
  assert.equal(gor(d, x).kelime, kelime);
  assert.throws(() => uy(d, x, { t: 'tahmin', metin: kelime }, 61_000));
});
t('yanlış tahmin herkese görünür; 1 harf yakın olan yalnız ona bildirilir', () => {
  let d = baslat(yeni(), 1000);
  const c = cizen(d), x = O.find((o) => o !== c)!;
  const kelime = gor(d, c).kelime!;
  const yanlis = kelime.length >= 4 ? kelime.slice(0, -1) + 'q' : 'yanlış';
  const r = uy(d, x, { t: 'tahmin', metin: yanlis }, 2000);
  assert.equal(r.durum.tahminler.at(-1)!.metin, yanlis);
  if (kelime.replace(/ /g, '').length >= 4) assert.ok(r.olaylar.some((o: any) => o.t === 'yakin' && o.kime === x));
  assert.throws(() => uy(r.durum, c, { t: 'tahmin', metin: kelime }, 3000)); // çizer tahmin edemez
});
t('herkes bilince tur erken biter, sıra sonraki çizere geçer', () => {
  let d = baslat(yeni(), 1000);
  const c = cizen(d), kelime = gor(d, c).kelime!;
  for (const o of O.filter((o) => o !== c)) d = uy(d, o, { t: 'tahmin', metin: kelime }, 5000).durum;
  assert.equal(d.asama, 'sec');
  assert.notEqual(cizen(d), c);
  assert.equal(d.gecmis.at(-1)!.bilen, 3);
});
t('seçim süresi dolarsa ilk kelime alınır; çizim süresi dolarsa tur biter', () => {
  let d = yeni();
  assert.throws(() => uy(d, cizen(d), { t: 'sureBitti' }, d.bitis - 5000));
  d = uy(d, cizen(d), { t: 'sureBitti' }, d.bitis + 1).durum;
  assert.equal(d.asama, 'ciz');
  const c = cizen(d);
  d = uy(d, c, { t: 'sureBitti' }, d.bitis + 1).durum;
  assert.equal(d.asama, 'sec'); assert.notEqual(cizen(d), c);
});
t('akış: yalnız çizer, sıralı çizgi no, koordinat sınırları, parça boyu', () => {
  const d = baslat(yeni());
  const c = cizen(d), x = O.find((o) => o !== c)!;
  assert.ok('hata' in cizbilMotor.akis!(d, x, { id: d.turId, n: 0, r: 0, k: 6, p: [1, 2] }));
  assert.ok('hata' in cizbilMotor.akis!(d, c, { id: d.turId, n: 1, r: 0, k: 6, p: [1, 2] }));
  assert.ok('hata' in cizbilMotor.akis!(d, c, { id: d.turId, n: 0, r: 0, k: 7, p: [1, 2] }));
  assert.ok('hata' in cizbilMotor.akis!(d, c, { id: d.turId + 1, n: 0, r: 0, k: 6, p: [1, 2] }));
  assert.ok('hata' in cizbilMotor.akis!(d, c, { id: d.turId, n: 0, r: 0, k: 6, p: new Array(400).fill(5) }));
  let r = cizbilMotor.akis!(d, c, { id: d.turId, n: 0, r: 1, k: 6, p: [-50, 2000, 10, 10] });
  assert.ok(!('hata' in r));
  let d2 = (r as any).durum as CizbilDurum;
  assert.deepEqual(d2.cizimler[0].p, [0, 1000, 10, 10]);
  r = cizbilMotor.akis!(d2, c, { id: d.turId, n: 0, r: 1, k: 6, p: [20, 20] });
  d2 = (r as any).durum;
  assert.equal(d2.cizimler[0].p.length, 6);
  assert.equal(d.cizimler.length, 0); // girdi değişmedi
  assert.equal(gor(d2, x).cizimSayisi, 1);
  assert.deepEqual((cizbilMotor.akisTam!(d2) as any).cizimler.length, 1);
  d2 = uy(d2, c, { t: 'geri' }).durum; assert.equal(d2.cizimler.length, 0);
});
t('her oyuncu cizTur kez çizer; sonunda en yüksek puan kazanır', () => {
  let d = yeni({ cizTur: 1 }); let z = 1000;
  const cizenler: string[] = [];
  for (let i = 0; i < O.length; i++) {
    cizenler.push(cizen(d));
    d = baslat(d, (z += 1000));
    const c = cizen(d), kelime = gor(d, c).kelime!;
    const bilen = O.find((o) => o !== c)!;
    d = uy(d, bilen, { t: 'tahmin', metin: kelime }, z + 100).durum;
    if (d.asama !== 'bitti') d = uy(d, c, { t: 'sureBitti' }, d.bitis + 1).durum;
  }
  assert.equal(new Set(cizenler).size, O.length);
  const s = cizbilMotor.sonuc(d)!;
  assert.ok(s && s.kazananlar.length >= 1);
  const enCok = Math.max(...O.map((o) => d.puan[o]));
  s.kazananlar.forEach((k) => assert.equal(d.puan[k], enCok));
});
t('bot çizere sıra gelirse atlar; durum düz JSON', () => {
  const d = yeni();
  assert.deepEqual(cizbilMotor.botHamle(d, cizen(d), rng), { t: 'atla' });
  assert.deepEqual(JSON.parse(JSON.stringify(d)), d);
});
t('harf ipucu: %50 süre dolunca bir harf açılır (vade sureSonu ile bildirilir), erken istenirse reddedilir', () => {
  let d = yeni();
  const ciz = O[d.baslangic];
  const k8 = CIZ_KELIMELER.findIndex((k) => k.replace(/ /g, '').length >= 8);
  d.secenekler = [k8, k8, k8];
  d = uy(d, ciz, { t: 'sec', i: 0 }).durum;
  const bas = d.turBas, sure = d.sure * 1000;
  assert.equal(cizbilMotor.sureSonu!(d), bas + sure * 0.5);
  assert.throws(() => uy(d, ciz, { t: 'sureBitti' }, bas + 1000));
  d = uy(d, ciz, { t: 'sureBitti' }, bas + sure * 0.5).durum;
  const m = gor(d, 'x').maske!;
  assert.equal(m.replace(/[_ ]/g, '').length, 1, 'bir harf açık');
  assert.equal(m[0], '_', 'ilk harf açılmaz');
  assert.equal(cizbilMotor.sureSonu!(d), bas + Math.round(sure * 0.72));
  d = uy(d, ciz, { t: 'sureBitti' }, bas + sure * 0.72).durum;
  assert.equal(gor(d, 'x').maske!.replace(/[_ ]/g, '').length, 2);
  assert.equal(cizbilMotor.sureSonu!(d), d.bitis);
  assert.equal(d.asama, 'ciz');
});
t('botlar beklenmez: insanlar bilince tur biter; bot çizer çizim aşamasında turu bitirir', () => {
  const d0 = cizbilMotor.elBaslat({ oyuncular: O.map((id) => ({ id, bot: id === 'd' })), elNo: 1, baslayan: 0, rng }) as CizbilDurum;
  let d = baslat(d0);
  const ciz = cizen(d);
  const once = d.turId;
  const kelime = gor(d, ciz).kelime!;
  const insanlar = O.filter((o) => o !== ciz && o !== 'd');
  for (const o of insanlar) d = uy(d, o, { t: 'tahmin', metin: kelime }, 2000).durum;
  assert.ok(d.turId > once, 'bot beklenmeden tur bitmeli');
  // Bot çizer: 'ciz' aşamasındaysa atla ile tur biter
  const b = { ...d0, oyuncular: ['d', 'a'], botlar: ['d'], baslangic: 0 } as CizbilDurum;
  const bb = uy(b, 'd', { t: 'sec', i: 0 }, 1000).durum;
  assert.equal(bb.asama, 'ciz');
  assert.deepEqual(cizbilMotor.botHamle(bb, 'd', rng), { t: 'atla' });
  const son = uy(bb, 'd', { t: 'atla' }, 1500);
  assert.ok(son.olaylar.some((o) => o.t === 'atlandi'));
});
console.log(`${n} sınama geçti.`);
