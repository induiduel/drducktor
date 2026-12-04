/** Casus sınamaları: npx tsx src/services/masa/motor/yabanci.sinama.ts */
import assert from 'node:assert/strict';
import { yabanciMotor, type YabanciDurum } from './yabanci';
import { YABANCI_PAKETLER } from './yabanciKelime';
import type { YabanciGorunum } from '../tipler';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 3;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const O = ['a', 'b', 'c', 'd'];
const yeni = (ayar = {}) => yabanciMotor.elBaslat({ oyuncular: O.map((id) => ({ id })), elNo: 1, baslayan: 0, rng, ayar }) as YabanciDurum;
const uy = (d: YabanciDurum, o: string, h: object, z = Date.now()) => { const r = yabanciMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as YabanciDurum; };
const gor = (d: YabanciDurum, b: string | null) => yabanciMotor.gorunum(d, b) as YabanciGorunum;
const ipuclariBitir = (d: YabanciDurum) => { while (d.asama === 'ipucu') d = uy(d, gor(d, null).sira!, { t: 'ipucu', metin: 'bir ipucu' }); return d; };

t('paketler: tekil kelimeler, en az 16', () => { for (const p of YABANCI_PAKETLER) { assert.ok(p.kelimeler.length >= 16); assert.equal(new Set(p.kelimeler).size, p.kelimeler.length, p.id); } });
t('gizlilik: halk kelimeyi görür, yabancı görmez; adaylar herkese, kelime içinde', () => {
  const d = yeni();
  const halk = O.find((o) => o !== d.yabanci)!;
  assert.equal(gor(d, d.yabanci).kelime, null); assert.equal(gor(d, d.yabanci).rol, 'yabanci');
  assert.equal(gor(d, halk).kelime, d.kelime);
  assert.equal(gor(d, halk).yabanci, null);
  assert.ok(d.adaylar.includes(d.kelime)); assert.equal(d.adaylar.length, 12);
});
t('ipucu: yalnız sıradaki; halk kelimeyi yazamaz; turlar bitince oylama', () => {
  let d = yeni({ yabanciTur: 1 });
  const s = gor(d, null).sira!;
  assert.throws(() => uy(d, O.find((o) => o !== s)!, { t: 'ipucu', metin: 'x' }));
  if (s !== d.yabanci) assert.throws(() => uy(d, s, { t: 'ipucu', metin: `bu bir ${d.kelime.toLocaleUpperCase('tr-TR')} değil` }));
  d = ipuclariBitir(d);
  assert.equal(d.ipuclari.length, 4); assert.equal(d.asama, 'oy');
});
t('oylar açılana dek gizli; kendine oy yok; oy değiştirilebilir', () => {
  let d = ipuclariBitir(yeni({ yabanciTur: 1 }));
  assert.throws(() => uy(d, 'a', { t: 'oy', hedef: 'a' }));
  d = uy(d, 'a', { t: 'oy', hedef: 'b' }); d = uy(d, 'a', { t: 'oy', hedef: 'c' });
  assert.equal(d.oylar.a, 'c');
  assert.equal(gor(d, 'b').oylar, null); assert.deepEqual(gor(d, 'b').oyVerenler, ['a']);
});
t('yabancı yakalanır, kelimeyi bilemez → halk kazanır; doğru oy verene 2 puan', () => {
  let d = ipuclariBitir(yeni({ yabanciTur: 1 }));
  const y = d.yabanci, halk = O.filter((o) => o !== y);
  for (const o of halk) d = uy(d, o, { t: 'oy', hedef: y });
  d = uy(d, y, { t: 'oy', hedef: halk[0] });
  assert.equal(d.asama, 'tahmin');
  d = uy(d, y, { t: 'tahmin', kelime: d.adaylar.find((k) => k !== d.kelime)! });
  const s = yabanciMotor.sonuc(d)!;
  assert.equal(d.kazanan, 'halk'); assert.deepEqual([...s.kazananlar].sort(), [...halk].sort());
  assert.equal(s.satirlar.find((x) => x.id === halk[1])!.puan, 2);
  assert.equal(s.satirlar.find((x) => x.id === y)!.puan, 0);
});
t('yakalanan yabancı kelimeyi bilirse kazanır (3 puan)', () => {
  let d = ipuclariBitir(yeni({ yabanciTur: 1 }));
  const y = d.yabanci;
  for (const o of O) d = uy(d, o, { t: 'oy', hedef: o === y ? O.find((x) => x !== y)! : y });
  d = uy(d, y, { t: 'tahmin', kelime: d.kelime });
  assert.equal(d.kazanan, 'yabanci'); assert.equal(yabanciMotor.sonuc(d)!.satirlar.find((x) => x.id === y)!.puan, 3);
});
t('eşit oy ya da yanlış kişi → yabancı kazanır; süre dolarsa ipucu "(süre doldu)"', () => {
  let d = ipuclariBitir(yeni({ yabanciTur: 1 }));
  const [p, q] = O.filter((o) => o !== d.yabanci);
  d = uy(d, 'a', { t: 'oy', hedef: 'a' === p ? q : p });
  d = uy(d, d.yabanci, { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.kazanan, 'yabanci');
  let e = yeni();
  e = uy(e, 'a', { t: 'sureBitti' }, e.bitis + 1);
  assert.equal(e.ipuclari[0].metin, '(süre doldu)');
  assert.deepEqual(JSON.parse(JSON.stringify(e)), e);
});
t('2 kişi: yabancı olabilir de olmayabilir de; "yok" oyu; yalnız halkın oyu sayılır', () => {
  let varSay = 0, yokSay = 0;
  for (let i = 0; i < 60; i++) { const e = yabanciMotor.elBaslat({ oyuncular: [{ id: 'x' }, { id: 'y' }], elNo: 1, baslayan: 0, rng, ayar: { yabanciTur: 1 } }) as YabanciDurum; if (e.yabanci) varSay++; else yokSay++; }
  assert.ok(varSay > 10 && yokSay > 10);
  // yabancı varken: halk doğru kişiyi oylar, yabancı "yok" der → halkın oyu geçerli, yakalanır
  let d: YabanciDurum;
  do { d = yabanciMotor.elBaslat({ oyuncular: [{ id: 'x' }, { id: 'y' }], elNo: 1, baslayan: 0, rng, ayar: { yabanciTur: 1 } }) as YabanciDurum; } while (!d.yabanci);
  const y = d.yabanci!, h = y === 'x' ? 'y' : 'x';
  d = ipuclariBitir(d);
  d = uy(d, y, { t: 'oy', hedef: 'yok' }); d = uy(d, h, { t: 'oy', hedef: y });
  assert.equal(d.asama, 'tahmin');
  // yabancı yokken: "yok" diyen halk kazanır
  let e: YabanciDurum;
  do { e = yabanciMotor.elBaslat({ oyuncular: [{ id: 'x' }, { id: 'y' }], elNo: 1, baslayan: 0, rng, ayar: { yabanciTur: 1 } }) as YabanciDurum; } while (e.yabanci);
  e = ipuclariBitir(e);
  e = uy(e, 'x', { t: 'oy', hedef: 'yok' }); e = uy(e, 'y', { t: 'oy', hedef: 'x' });
  assert.equal(e.asama, 'bitti'); assert.equal(e.kazanan, 'kimse');
  assert.equal(yabanciMotor.sonuc(e)!.satirlar.find((s) => s.id === 'x')!.puan, 1);
  assert.equal(gor(e, 'x').kucuk, true);
});
t('erken tahmin: yalnız yabancı; doğruysa +4 ile kazanır, yanlışsa halk kazanır', () => {
  const uy = (d: YabanciDurum, o: string, h: object) => { const r = yabanciMotor.uygula(d, o, h, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as YabanciDurum; };
  let d = yeni();
  const y = d.yabanci!, halk = O.find((o) => o !== y)!;
  assert.throws(() => uy(d, halk, { t: 'erken', kelime: d.kelime }));
  assert.throws(() => uy(d, y, { t: 'erken', kelime: 'listede-yok' }));
  const dogru = uy(d, y, { t: 'erken', kelime: d.kelime });
  assert.equal(dogru.kazanan, 'yabanci'); assert.equal(dogru.sonuc!.satirlar.find((x) => x.id === y)!.puan, 4);
  assert.equal((yabanciMotor.gorunum(dogru, halk) as YabanciGorunum).erken, true);
  d = yeni();
  const yanlis = uy(d, d.yabanci!, { t: 'erken', kelime: d.adaylar.find((k) => k !== d.kelime)! });
  assert.equal(yanlis.kazanan, 'halk');
});
t('bot: sırası gelince kalıp ipucu, oylamada rastgele oy; süre geçince hamle reddedilir', () => {
  let d = yeni();
  const sira = gor(d, null).sira!;
  const h = yabanciMotor.botHamle(d, sira, rng) as { t: string; metin: string };
  assert.equal(h.t, 'ipucu'); assert.ok(h.metin);
  assert.throws(() => uy(d, sira, { t: 'ipucu', metin: 'geç kaldım' }, d.bitis + 1000), /Süre doldu/);
  d = ipuclariBitir(d);
  assert.equal(d.asama, 'oy');
  const oy = yabanciMotor.botHamle(d, 'a', rng) as { t: string; hedef: string };
  assert.equal(oy.t, 'oy'); assert.notEqual(oy.hedef, 'a');
  uy(d, 'a', oy);
});
console.log(`${n} sınama geçti.`);
