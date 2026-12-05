/**
 * Ateş ve Su sınaması: `npx tsx src/services/masa/motor/atesSu.sinama.ts`
 * Fizik kuralları + her bölümün betikli çözümle baştan sona oynanması + motor (geçiş, ölüm, akış süzgeci).
 */
import assert from 'node:assert/strict';
import type { AtesSuGorunum, Motor } from '../tipler';
import { atesSuMotor, type AtesSuDurum } from './atesSu';
import { BOLUMLER } from './atesSuBolumler';
import { CAN_BAS, DURAKLAR, TECHIZAT } from './atesSuHarita';
import { MALZEMELER, sandikAc } from './atesSuSimya';
import { adim, ASAGI, AT, hazirla, SAG, YUKARI, yeniDunya } from './atesSuFizik';
import { oynat, type BetikAdim } from './atesSuOyna';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };
const ok = (r: ReturnType<Motor['uygula']>) => { if ('hata' in r) throw new Error(r.hata); return r.durum as AtesSuDurum; };

const tirman = (k: 'ates' | 'su'): BetikAdim[] => [[k, 'git', 20.3], [k, 'atla', 1, 20], [k, 'git', 21.5], [k, 'atla', -1, 25], [k, 'git', 19.6], [k, 'atla', 1, 25], [k, 'git', 21.6], [k, 'atla', -1, 35]];
const b1 = (k: 'ates' | 'su'): BetikAdim[] => [[k, 'git', 16.4], [k, 'atla', 1, 20], [k, 'git', 18.5], [k, 'atla', 1, 25], [k, 'git', 20], [k, 'atla', 1, 25], [k, 'git', 22], [k, 'atla', -1, 30], [k, 'git', 14.4], [k, 'atla', -1, 25], [k, 'git', 7.6], [k, 'atla', -1, 20]];
const b3 = (k: 'ates' | 'su'): BetikAdim[] => [[k, 'git', 10.3], [k, 'atla', 1, 15], [k, 'atla', 1, 25], [k, 'git', 19.9], [k, 'atla', 1, 25], [k, 'git', 21.5], [k, 'atla', -1, 30], [k, 'git', 17.4], [k, 'atla', -1, 35], [k, 'git', 13.4], [k, 'atla', -1, 35], [k, 'git', 8], [k, 'atla', -1, 20]];
const b5 = (k: 'ates' | 'su'): BetikAdim[] => [...tirman(k), [k, 'git', 17.6], [k, 'atla', -1, 35], [k, 'git', 13.6], [k, 'atla', -1, 35], [k, 'git', 9.6], [k, 'atla', -1, 35]];

const b8 = (k: 'ates' | 'su'): BetikAdim[] => [[k, 'git', 4.6], [k, 'atla', 1, 22], [k, 'git', 7.1], [k, 'atla', 1, 30], [k, 'git', 11.1], [k, 'atla', 1, 30], [k, 'git', 15.1], [k, 'atla', 1, 25]];

export const COZUMLER: BetikAdim[][] = [
  [['ates', 'git', 10.2], ['ates', 'atla', 1, 30], ...b1('ates'), ['ates', 'git', 2.5], ['su', 'git', 4.2], ['su', 'atla', 1, 35], ...b1('su'), ['su', 'git', 4.5]],
  [['ates', 'git', 9.5], ['su', 'git', 15.5], ['ates', 'git', 17], ...tirman('ates'), ['ates', 'git', 14.6], ['ates', 'atla', -1, 35], ['ates', 'git', 4.5],
    ['su', 'git', 17.5], ...tirman('su'), ['su', 'git', 10.4], ['su', 'atla', -1, 35], ['su', 'git', 7.5]],
  [['ates', 'git', 11.5], ...b3('ates'), ['ates', 'git', 3.5], ...b3('su'), ['su', 'git', 6.5]],
  [['su', 'git', 11], ['ates', 'git', 7.5], ['bekle', 240], ['su', 'git', 11.6], ['su', 'atla', 1, 40], ['ates', 'git', 13], ['su', 'git', 17.5], ['bekle', 240], ['ates', 'git', 19.5], ['su', 'git', 22.5]],
  [['ates', 'git', 6.4], ['su', 'git', 6.1], ['bekle', 200], ['ates', 'git', 8.6], ['su', 'git', 7.6], ['bekle', 100], ['ates', 'git', 17.5], ['su', 'git', 17.4], ['ates', 'git', 19.6],
    ...b5('ates'), ['ates', 'git', 2.5], ...b5('su'), ['su', 'git', 4.5]],
  [['su', 'git', 14.5], ['ates', 'git', 8.75], ['bekle', 90], ['su', 'git', 15.6], ['su', 'atla', 1, 35], ['su', 'git', 21.5], ['su', 'git', 19.8], ['su', 'atla', 1, 25],
    ['su', 'git', 21.6], ['su', 'atla', -1, 30], ['su', 'git', 11.5], ['ates', 'git', 3.4], ['ates', 'atla', -1, 25], ['ates', 'git', 2.5], ['ates', 'atla', 1, 30],
    ['ates', 'git', 5.4], ['ates', 'atla', 1, 25], ['ates', 'git', 9.5]],
  [['ates', 'git', 11.0], ['su', 'git', 3.85], ['bekle', 150], ['ates', 'git', 11.5], ['ates', 'atla', 1, 20], ['ates', 'git', 16.5], ['ates', 'git', 20.5], ['bekle', 80],
    ['su', 'atla', 1, 30], ['su', 'git', 11.5], ['su', 'atla', 1, 20], ['su', 'git', 22.5]],
  [...b8('ates'), ['ates', 'git', 20.5], ['bekle', 400], ...b8('su'), ['su', 'git', 22.5]],
  [['ates', 'git', 11.5], ['bekle', 90], ['ates', 'git', 3.5], ['su', 'git', 11.5], ['bekle', 90], ['su', 'git', 5.5]],
  [['ates', 'git', 15.5], ['ates', 'atla', 1, 20], ['ates', 'git', 19.5], ['ates', 'atla', 1, 20], ['ates', 'git', 22.5], ['ates', 'git', 3.5],
    ['su', 'git', 15.5], ['su', 'atla', 1, 20], ['su', 'git', 19.5], ['su', 'atla', 1, 20], ['su', 'git', 22.5], ['su', 'git', 5.5]],
  [['su', 'git', 3.5], ['ates', 'git', 5.0], ['ates', 'atla', 1, 38], ['ates', 'git', 11.5], ['bekle', 90], ['ates', 'git', 8.5],
    ['su', 'git', 5.0], ['su', 'atla', 1, 38], ['su', 'git', 11.5], ['bekle', 90], ['su', 'git', 5.5], ['ates', 'git', 3.5]],
  [['ates', 'git', 5.5], ['su', 'git', 16.8], ['ates', 'git', 14.5], ['ates', 'git', 18.0], ['ates', 'atla', 1, 10], ['ates', 'git', 18.8], ['ates', 'atla', 1, 30],
    ['ates', 'git', 22.3], ['ates', 'atla', 1, 42], ['ates', 'git', 28.5], ['su', 'git', 17.6], ['su', 'atla', 1, 10], ['su', 'git', 18.8], ['su', 'atla', 1, 30],
    ['su', 'git', 22.3], ['su', 'atla', 1, 42], ['su', 'git', 30.5]],
  [['ates', 'git', 9.0], ['bekle', 60], ['ates', 'git', 19.5], ['ates', 'git', 28.5], ['su', 'git', 30.5]],
  [['ates', 'at'], ['ates', 'git', 12.5], ['ates', 'tirman', -1, 80], ['ates', 'git', 13.6], ['ates', 'at'], ['bekle', 60],
    ['su', 'git', 12.5], ['su', 'tirman', -1, 80], ['su', 'git', 14.5], ['su', 'at'], ['su', 'at'], ['su', 'at'], ['su', 'git', 17.75], ['bekle', 60],
    ['ates', 'git', 16.8], ['ates', 'atla', 1, 30], ['ates', 'git', 21.5], ['su', 'git', 16.8], ['su', 'atla', 1, 30], ['su', 'git', 22.5]],
];

dene('bölümler: en az 24 geniş, 14 yüksek, birer başlangıç ve kapı, en az bir elması', () => {
  assert.ok(BOLUMLER.length >= 5);
  for (const b of BOLUMLER) {
    assert.equal(b.harita.length, 14, b.ad);
    for (const s of b.harita) assert.equal(s.length, b.harita[0].length, `${b.ad}: ${s}`);
    assert.ok(b.harita[0].length >= 24);
    const t = b.harita.join('');
    for (const c of 'asAS') assert.equal(t.split(c).length - 1, 1, `${b.ad} ${c}`);
    assert.ok(t.includes('r') && t.includes('b'));
    const hedefler = new Set([...b.dugmeler, ...b.kollar, ...(b.anahtarlar || [])].map((x) => x.hedef));
    for (const g of b.gecitler) assert.ok(hedefler.has(g.id), `${b.ad} geçit ${g.id}`);
    for (const p of b.platformlar) assert.ok(p.oto || p.dus || hedefler.has(p.hedef || ''), `${b.ad} platform`);
  }
});

const SON = BOLUMLER.length - 1;
dene('merdiven: yukarı tırmanır, tepede durur, aşağı ile iner', () => {
  const h = hazirla(BOLUMLER[SON]), d = yeniDunya(h);
  d.ates.x = 12.15;
  for (let i = 0; i < 100; i++) adim(h, d, { ates: YUKARI, su: 0 });
  for (let i = 0; i < 30; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok(Math.abs(d.ates.y + 0.9 - 8) < 0.01, `tepede: ${d.ates.y}`);
  for (let i = 0; i < 100; i++) adim(h, d, { ates: ASAGI, su: 0 });
  assert.ok(Math.abs(d.ates.y + 0.9 - 12) < 0.01, `dipte: ${d.ates.y}`);
});
dene('atış: ateş topu böceği yakar, su topu yavaşlatır ve testiyi doldurur; boş testi ağır düğmeye basamaz', () => {
  const h = hazirla(BOLUMLER[SON]);
  let d = yeniDunya(h);
  adim(h, d, { ates: AT, su: 0 });
  for (let i = 0; i < 60; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok(d.bocek[0].olu);
  d = yeniDunya(h);
  adim(h, d, { ates: 0, su: AT });
  for (let i = 0; i < 60; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok(!d.bocek[0].olu && (d.bocek[0].yavas ?? 0) > 0);
  d.kutular[0].x = 18.05;
  for (let i = 0; i < 30; i++) adim(h, d, { ates: 0, su: 0 });
  assert.equal(d.gecit[0], 0);
  d.kutular[0].su = 1;
  for (let i = 0; i < 60; i++) adim(h, d, { ates: 0, su: 0 });
  assert.equal(d.gecit[0], 1);
});

BOLUMLER.forEach((b, i) => dene(`bölüm ${i + 1} (${b.ad}) betikle bitiyor`, () => {
  const r = oynat(b, COZUMLER[i]);
  assert.equal(r.d.olum, null, JSON.stringify(r.d.olum));
  assert.ok(r.bitti, `${b.ad}: iki kapıya ulaşılamadı (ateş ${r.d.ates.x.toFixed(2)},${r.d.ates.y.toFixed(2)} su ${r.d.su.x.toFixed(2)},${r.d.su.y.toFixed(2)})`);
}));

dene('fizik: düşer ve yere oturur; aynı girdi aynı sonuç', () => {
  const h = hazirla(BOLUMLER[0]);
  const a = yeniDunya(h), c = yeniDunya(h);
  a.ates.y -= 2; c.ates.y -= 2;
  for (let i = 0; i < 90; i++) { adim(h, a, { ates: SAG, su: 0 }); adim(h, c, { ates: SAG, su: 0 }); }
  assert.ok(a.ates.yerde > 0);
  assert.equal(a.ates.y + 0.9, 12);
  assert.deepEqual(a, c);
});

dene('sıvılar: Damla lavda, Kor suda yanar; zehir ikisini de bitirir', () => {
  assert.equal(oynat(BOLUMLER[0], [['su', 'git', 6]]).d.olum?.neden, 'lav');
  assert.equal(oynat(BOLUMLER[0], [['ates', 'git', 12]]).d.olum?.neden, 'su');
  const r = oynat(BOLUMLER[0], [['ates', 'git', 6]]);
  assert.equal(r.d.olum, null, 'Kor lavda yürüyebilmeli');
});

dene('geçit: düğmeye basılmadan geçilmez', () => {
  const r = oynat(BOLUMLER[1], [['su', 'git', 15.5]]);
  assert.ok(r.d.su.x + 0.7 <= 12.001, 'geçit kapalıyken Damla geçmemeli');
});

dene('tahterevalli: ağır taraf iner; anahtar geçidi kalıcı açar', () => {
  const b = BOLUMLER.find((x) => x.teraziler?.[0]?.tip === 'tahterevalli')!;
  const r = oynat(b, [['su', 'git', 14.5]]);
  assert.equal(r.d.terazi[0], -1, 'tek ağırlık indirili tarafta: yerinde kalır');
  const r2 = oynat(b, [['su', 'git', 14.5], ['ates', 'git', 8.75], ['bekle', 160]]);
  assert.equal(r2.d.terazi[0], 1, 'taş (2) Damla’dan (1) ağır');
  assert.ok(r2.d.su.y < 7.2, 'Damla yükseldi');
  const r3 = oynat(b, [['su', 'git', 14.5], ['ates', 'git', 8.75], ['bekle', 90], ['su', 'git', 15.6], ['su', 'atla', 1, 35], ['su', 'git', 21.5]]);
  assert.deepEqual(r3.d.anahtar, [true]);
});

dene('düşen tahta düşer ve geri gelir; dikenli ezici öldürür', () => {
  const b = BOLUMLER.find((x) => x.platformlar.some((p) => p.dus))!;
  const r = oynat(b, [['ates', 'git', 4.6], ['ates', 'atla', 1, 22], ['bekle', 60]]);
  assert.ok(r.d.olum, 'tahtada beklenince düşülür');
  const h = hazirla(b), d = yeniDunya(h);
  const i = b.platformlar.findIndex((p) => p.diken);
  d.ates.x = b.platformlar[i].x + 0.5; d.ates.y = 11.1;
  for (let t = 0; t < 200 && !d.olum; t++) adim(h, d, { ates: 0, su: 0 });
  assert.equal(d.olum?.neden, 'diken');
});

const motor = atesSuMotor;
const yeni = (bot = false) => motor.elBaslat({ oyuncular: [{ id: 'k' }, { id: 'd', bot }], elNo: 1, baslayan: 0, rng: Math.random }) as AtesSuDurum;

dene('motor: geçiş, ölüm, yeniden başlama ve bitiş', () => {
  let d = yeni();
  assert.equal(d.bolum, 0);
  d = ok(motor.uygula(d, 'k', { t: 'oldu', bolum: 0, deneme: 0, kim: 'su', neden: 'lav' }, Math.random));
  assert.equal(d.deneme, 1); assert.equal(d.olum, 1);
  // Aynı ölümü öbürü de bildirirse sayılmaz
  d = ok(motor.uygula(d, 'd', { t: 'oldu', bolum: 0, deneme: 0, kim: 'su', neden: 'lav' }, Math.random));
  assert.equal(d.olum, 1);
  assert.equal(ok(motor.uygula(d, 'k', { t: 'gec', bolum: 3, elmas: 0, sure: 10 }, Math.random)).bolum, 0, 'eski geçiş yok sayılır');
  assert.ok('hata' in motor.uygula(d, 'k', { t: 'sec', bolum: 2 }, Math.random));
  for (let i = 0; i < BOLUMLER.length && !d.sonuc; i++) d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: i, elmas: 2, sure: 30 }, Math.random));
  assert.ok(motor.sonuc(d));
  assert.deepEqual(motor.sonuc(d)!.kazananlar.sort(), ['d', 'k']);
  assert.ok('hata' in motor.uygula(yeni(), 'x', { t: 'bastan' }, Math.random));
});

dene('motor: akış süzgeci ve bot ortak (aynı cihaz) görünümü', () => {
  const d = yeni(true);
  const g = motor.gorunum(d, 'k') as { yerel: boolean; kim: string };
  assert.equal(g.yerel, true); assert.equal(g.kim, 'ates');
  const r = motor.akis!(d, 'k', { n: 0, b: 0, k: [1, 2, 0, 0], g: 2, e: 3, kp: 1, zz: 'x'.repeat(5000) });
  assert.ok(!('hata' in r));
  assert.equal(JSON.stringify((r as { ilet: unknown }).ilet).includes('zz'), false);
  assert.ok('hata' in motor.akis!(d, 'yabanci', { n: 0 }));
  assert.equal(motor.botHamle(d, 'd', Math.random), null);
});

console.log(`${say} sınama geçti`);

dene('yay fırlatır, rüzgâr taşır, ışınlayıcı geçirir, diken bitirir', () => {
  const yay = BOLUMLER.find((b) => b.ad === 'Yaylar ve Rüzgâr')!;
  const h = hazirla(yay), d = yeniDunya(h);
  let enYuksek = 99;
  for (let i = 0; i < 200; i++) { adim(h, d, { ates: d.ates.x + 0.35 < 8.5 ? SAG : 0, su: 0 }); enYuksek = Math.min(enYuksek, d.ates.y); }
  assert.ok(enYuksek < 8, `yay yükseltmeli (${enYuksek})`);
  const r = oynat(yay, [['ates', 'git', 11.5], ['bekle', 60]]);
  assert.ok(r.d.ates.y < 5, 'rüzgâr yukarı taşımalı');
  const isin = BOLUMLER.find((b) => b.ad === 'Işınlayıcı')!;
  assert.equal(oynat(isin, [['ates', 'git', 17.5]]).d.olum?.neden, 'diken');
  const r2 = oynat(isin, [['ates', 'git', 15.5], ['ates', 'atla', 1, 20], ['ates', 'git', 19.5], ['ates', 'atla', 1, 20], ['ates', 'git', 22.5]]);
  assert.ok(r2.d.ates.x < 12 && r2.d.ates.y < 4, 'ışınlayıcı öbür yana geçirmeli');
});

dene('boru lavı söndürür, sandık suda yüzer, böcek değeni bitirir; direk devrilir, halat gerilir', () => {
  const b = BOLUMLER.find((x) => x.ad === 'Boru, Sal ve Böcek')!;
  const r = oynat(b, [['ates', 'git', 5.5], ['su', 'git', 16.8]]);
  assert.deepEqual(r.d.sondu, [true]);
  assert.equal(r.d.olum, null, 'Damla taşa dönmüş lavda yürür');
  const r2 = oynat(b, [['ates', 'git', 14.5], ['ates', 'git', 18.0], ['bekle', 60]]);
  assert.ok(Math.abs(r2.d.kutular[0].y + 0.9 - 12.42) < 0.01, `sandık yüzmeli (${r2.d.kutular[0].y})`);
  const r3 = oynat(b, [['ates', 'git', 14.5], ['ates', 'git', 18.0], ['ates', 'atla', 1, 10], ['ates', 'git', 18.8], ['ates', 'atla', 1, 30], ['ates', 'git', 26]]);
  assert.equal(r3.d.olum?.neden, 'bocek');
  const c = BOLUMLER.find((x) => x.ad === 'Direk ve Halat')!;
  const r4 = oynat(c, [['ates', 'git', 9.0], ['bekle', 60], ['ates', 'git', 19.5]]);
  assert.deepEqual([r4.d.cubuk[0], r4.d.halat[0]], [1, true]);
});

dene('harita: duraklar geçerli bölümlere bakar, her bölüm bir durakta, kurallar tutarlı', () => {
  const ids = new Set(DURAKLAR.map((k) => k.id));
  assert.equal(ids.size, DURAKLAR.length);
  for (const k of DURAKLAR) {
    assert.ok(BOLUMLER[k.bolum], k.id);
    for (const o of k.onceki || []) assert.ok(ids.has(o), `${k.id} → ${o}`);
    if (k.odul?.techizat) assert.ok(TECHIZAT[k.odul.techizat], k.id);
  }
  assert.equal(new Set(DURAKLAR.map((k) => k.bolum)).size, BOLUMLER.length);
  for (const b of BOLUMLER) for (const n of b.balonlar || []) assert.ok(n.metin.length > 5 && n.x >= 0 && n.y >= 0 && n.x < b.harita[0].length && n.y < 14, b.ad);
});

dene('motor/harita: yan durak elmasla açılır, ödül bir kez verilir, ana yola dönülür', () => {
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  assert.equal(g().durak, 'o1');
  for (let i = 0; i < 4; i++) d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30 }, Math.random));
  assert.equal(g().durak, 'o5');
  assert.ok('hata' in motor.uygula(d, 'k', { t: 'sec', durak: 'o6' }, Math.random), 'elmas yetmez');
  // elmaslı yeniden oyna: o1..o4 en iyi sonuçları yükselir
  for (const id of ['o1', 'o2', 'o3', 'o4']) {
    d = ok(motor.uygula(d, 'k', { t: 'sec', durak: id }, Math.random));
    d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 9, sure: 30 }, Math.random));
  }
  const para = g().para;
  assert.ok(g().elmas >= 8);
  d = ok(motor.uygula(d, 'k', { t: 'sec', durak: 'o6' }, Math.random));
  assert.equal(d.bolum, 5);
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: 5, elmas: 1, sure: 30 }, Math.random));
  assert.deepEqual(g().techizat, ['pusula']);
  const yanSonra = g().para;
  assert.ok(yanSonra >= para + 20 + 15, 'durak parası + gümüş sandık');
  assert.equal(g().durak, 'o5', 'yan duraktan sonra ana yola dönülür');
  d = ok(motor.uygula(d, 'k', { t: 'sec', durak: 'o6' }, Math.random));
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: 5, elmas: 1, sure: 20 }, Math.random));
  assert.equal(g().para, yanSonra, 'ödül tekrar verilmez');
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: 4, elmas: 1, sure: 20 }, Math.random));
  assert.equal(g().parca, 1);
  assert.equal(g().durak, 'v1');
});

dene('motor/harita: can kipi isteğe bağlı; can bitince bölge başına dönülür', () => {
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  const ol = () => { d = ok(motor.uygula(d, 'k', { t: 'oldu', bolum: d.bolum, deneme: d.deneme, kim: 'su', neden: 'lav' }, Math.random)); };
  ol();
  assert.equal(g().can, CAN_BAS, 'kip kapalıyken can gitmez');
  for (let i = 0; i < 2; i++) d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30 }, Math.random));
  d = ok(motor.uygula(d, 'd', { t: 'canKipi', acik: true }, Math.random));
  assert.equal(d.bolum, 2);
  ol(); ol();
  assert.equal(g().can, 1);
  ol();
  assert.equal(g().can, CAN_BAS);
  assert.equal(g().durak, 'o1');
  assert.equal(d.bolum, 0);
  assert.deepEqual(g().bitti, ['o1', 'o2'], 'bitenler kalır');
  d = ok(motor.uygula(d, 'k', { t: 'canKipi', acik: false }, Math.random));
  assert.equal(g().canKipi, false);
});

dene('simya: sandık içeriği sınırlı, yalnız gidilen bölgelerin malzemesi çıkar', () => {
  let t = 1; const r = () => ((t = (t * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 300; i++) {
    const g = sandikAc('tahta', ['orman'], r);
    assert.ok(g.para >= 5 && g.para <= 15 && g.can === 0);
    const n = Object.values(g.malzeme).reduce((a, b) => a + b, 0);
    assert.ok(n >= 1 && n <= 2);
    for (const id of Object.keys(g.malzeme)) assert.equal(MALZEMELER[id].bolge, 'orman');
    assert.equal(sandikAc('altin', ['orman', 'vadi', 'magara'], r).can, 1);
  }
  for (const d of DURAKLAR) if (d.odul?.sandik) assert.ok(['tahta', 'gumus', 'altin'].includes(d.odul.sandik), d.id);
});

dene('motor/sandık: ilk bitirişte açılır, envantere ve paraya eklenir, tekrar açılmaz', () => {
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  for (let i = 0; i < 2; i++) d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30 }, () => 0.5));
  assert.deepEqual(g().envanter, {});
  const para = g().para;
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: 2, elmas: 0, sure: 30 }, () => 0.5)); // o3: tahta sandık
  const env = g().envanter;
  assert.ok(Object.values(env).reduce((a, b) => a + b, 0) >= 1);
  assert.ok(g().para > para + 10);
  const sonra = g().para;
  d = ok(motor.uygula(d, 'k', { t: 'sec', durak: 'o3' }, () => 0.5));
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: 2, elmas: 0, sure: 20 }, () => 0.5));
  assert.deepEqual(g().envanter, env);
  assert.equal(g().para, sonra);
});

dene('motor/tezgâh: tarif malzemeyi düşer; can kipine göre can ya da para; iksir saklanır', () => {
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  const iksir = (tarif: string) => motor.uygula(d, 'k', { t: 'iksir', tarif }, Math.random);
  assert.ok('hata' in iksir('ruhKivilcimi'), 'malzeme yok');
  assert.ok('hata' in iksir('__proto__'), 'bilinmeyen tarif');
  d.ilerleme!.envanter = { korTozu: 7, ciy: 2, catlakToprak: 2, yankiKristali: 1 };
  const para = g().para;
  d = ok(iksir('ruhKivilcimi'));
  assert.equal(g().para, para + 25, 'kip kapalı: para');
  assert.deepEqual(g().envanter, { korTozu: 4, ciy: 1, catlakToprak: 2, yankiKristali: 1 });
  d = ok(motor.uygula(d, 'k', { t: 'canKipi', acik: true }, Math.random));
  d = ok(iksir('ruhKivilcimi'));
  assert.equal(g().can, CAN_BAS + 1);
  d = ok(iksir('tasDeri'));
  assert.deepEqual(g().iksirler, { tasDeri: 1 });
  assert.deepEqual(g().envanter, { korTozu: 1 });
});

dene('yonca: dokunan alır; motor yalnız yoncalı bölümde, bir kez verir; sandığı iyileştirir', () => {
  const h = hazirla(BOLUMLER[0]), w = yeniDunya(h);
  const yo = BOLUMLER[0].yonca!;
  assert.equal(h.hucre[yo.y][yo.x], ' ', 'yonca boş karede');
  w.ates.x = yo.x + 0.2; w.ates.y = yo.y; w.ates.vy = 0;
  adim(h, w, { ates: 0, su: 0 });
  assert.equal(w.yonca, true);
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: 0, elmas: 0, sure: 30, yonca: true }, () => 0.5));
  assert.equal(g().envanter.yonca, 1);
  d = ok(motor.uygula(d, 'k', { t: 'sec', durak: 'o1' }, () => 0.5));
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: 0, elmas: 0, sure: 20, yonca: true }, () => 0.5));
  assert.equal(g().envanter.yonca, 1, 'bir kez');
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30, yonca: true }, () => 0.5));
  assert.ok(!g().envanter.yonca || g().envanter.yonca === 1, 'yoncasız bölümde verilmez');
  // o3 tahta sandık yonca ile gümüşe çıkar: gümüş en az 15 para
  const para = g().para;
  const d2 = ok(motor.uygula(structuredClone(d), 'k', { t: 'gec', bolum: 2, elmas: 0, sure: 30 }, () => 0));
  const d3 = { ...d }; (BOLUMLER[2] as { yonca?: { x: number; y: number } }).yonca = { x: 1, y: 1 };
  const d4 = ok(motor.uygula(d3, 'k', { t: 'gec', bolum: 2, elmas: 0, sure: 30, yonca: true }, () => 0));
  delete (BOLUMLER[2] as { yonca?: unknown }).yonca;
  assert.equal((motor.gorunum(d2, 'k') as AtesSuGorunum).harita.para - para, 10 + 5, 'tahta: durak 10 + en az 5');
  assert.equal((motor.gorunum(d4, 'k') as AtesSuGorunum).harita.para - para, 10 + 15, 'gümüş: durak 10 + en az 15');
});

dene('motor/harita: ilerlemesi olmayan eski kayıt açılır', () => {
  const d = yeni();
  delete d.ilerleme;
  d.sonuclar[0] = { elmas: 2, sure: 10 };
  const h = (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  assert.deepEqual(h.bitti, ['o1']);
  assert.deepEqual(h.envanter, {});
  assert.ok(!('hata' in motor.uygula(d, 'k', { t: 'sec', bolum: 1 }, Math.random)));
});
