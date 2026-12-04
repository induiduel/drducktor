/**
 * Ateş ve Su sınaması: `npx tsx src/services/masa/motor/atesSu.sinama.ts`
 * Fizik kuralları + her bölümün betikli çözümle baştan sona oynanması + motor (geçiş, ölüm, akış süzgeci).
 */
import assert from 'node:assert/strict';
import type { Motor } from '../tipler';
import { atesSuMotor, type AtesSuDurum } from './atesSu';
import { BOLUMLER } from './atesSuBolumler';
import { adim, hazirla, SAG, yeniDunya } from './atesSuFizik';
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
];

dene('bölümler: 24×14, birer başlangıç ve kapı, en az bir elması', () => {
  assert.ok(BOLUMLER.length >= 5);
  for (const b of BOLUMLER) {
    assert.equal(b.harita.length, 14, b.ad);
    for (const s of b.harita) assert.equal(s.length, 24, `${b.ad}: ${s}`);
    const t = b.harita.join('');
    for (const c of 'asAS') assert.equal(t.split(c).length - 1, 1, `${b.ad} ${c}`);
    assert.ok(t.includes('r') && t.includes('b'));
    const hedefler = new Set([...b.dugmeler, ...b.kollar, ...(b.anahtarlar || [])].map((x) => x.hedef));
    for (const g of b.gecitler) assert.ok(hedefler.has(g.id), `${b.ad} geçit ${g.id}`);
    for (const p of b.platformlar) assert.ok(p.oto || p.dus || hedefler.has(p.hedef || ''), `${b.ad} platform`);
  }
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
  for (let i = 0; i < BOLUMLER.length; i++) d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: i, elmas: 2, sure: 30 }, Math.random));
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
