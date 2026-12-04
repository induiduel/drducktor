/**
 * Dört Bağla, Mangala, Sayı Tahmin sınaması: `npx tsx src/services/masa/motor/ikili.sinama.ts` (hata → çıkış ≠ 0)
 */
import assert from 'node:assert/strict';
import type { DortGorunum, MangalaGorunum, Motor, Rng, SayiGorunum } from '../tipler';
import { dortBotSec, dortMotor, dusus, type DortDurum } from './dortbagla';
import { dagit, mangalaMotor, type MangalaDurum } from './mangala';
import { adaylar, gecerliSayi, ipucu, sayiBotTahmin, sayiMotor, type SayiDurum } from './sayi';

const tohumlu = (t: number): Rng => () => {
  t = (t + 0x6d2b79f5) | 0;
  let x = Math.imul(t ^ (t >>> 15), 1 | t);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const OY = [{ id: 'a' }, { id: 'b' }];
let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };
const ok = (r: ReturnType<Motor['uygula']>) => { if ('hata' in r) throw new Error(r.hata); return r.durum; };
const hata = (r: ReturnType<Motor['uygula']>) => assert.ok('hata' in r, 'hata bekleniyordu');

function botOyun(m: Motor, ayar: object, tohum: number, sinir = 2000) {
  const rng = tohumlu(tohum);
  let d = m.elBaslat({ oyuncular: OY, elNo: 1, baslayan: tohum % 2, rng, ayar });
  for (let n = 0; n < sinir && !m.sonuc(d); n++) {
    const kim = OY.find((o) => m.botHamle(d, o.id, rng));
    assert(kim, 'kimse oynayamıyor');
    d = ok(m.uygula(d, kim.id, m.botHamle(d, kim.id, rng), rng));
  }
  assert(m.sonuc(d), 'el bitmedi');
  return d;
}

/* ---------------- dört bağla ---------------- */
const db = (z: 'kolay' | 'orta' | 'zor' = 'orta') => dortMotor.elBaslat({ oyuncular: OY, elNo: 1, baslayan: 0, rng: tohumlu(1), ayar: { botZorluk: z } }) as DortDurum;
const dbOyna = (d: DortDurum, s: number[]) => s.reduce((x, c, k) => ok(dortMotor.uygula(x, k % 2 ? 'b' : 'a', { t: 'birak', s: c }, tohumlu(0))) as DortDurum, d);

dene('dört bağla: pul en alta düşer, sıra değişir', () => {
  const d = dbOyna(db(), [3, 3]);
  assert.equal(d.tahta[5 * 7 + 3], 'K');
  assert.equal(d.tahta[4 * 7 + 3], 'S');
  hata(dortMotor.uygula(d, 'b', { t: 'birak', s: 0 }, tohumlu(0)));
});
dene('dört bağla: dikey dörtlü kazanır, dizi işaretlenir', () => {
  const d = dbOyna(db(), [0, 1, 0, 1, 0, 1, 0]);
  assert.equal(d.sonuc!.kazananlar[0], 'a');
  assert.equal(d.cizgi!.length, 4);
});
dene('dört bağla: yatay ve çapraz', () => {
  assert.equal(dbOyna(db(), [0, 0, 1, 1, 2, 2, 3]).sonuc!.kazananlar[0], 'a');
  // çapraz: K 0,1,2,3 sütunlarında yükselen
  const d = dbOyna(db(), [0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]);
  assert.equal(d.sonuc!.kazananlar[0], 'a');
});
dene('dört bağla: dolu sütuna bırakılmaz', () => {
  const d = dbOyna(db(), [0, 0, 0, 0, 0, 0]);
  assert.equal(dusus(d.tahta, 0), -1);
  hata(dortMotor.uygula(d, 'a', { t: 'birak', s: 0 }, tohumlu(0)));
  hata(dortMotor.uygula(d, 'a', { t: 'birak', s: 9 }, tohumlu(0)));
});
dene('dört bağla: bot kazancı alır ve tehdidi keser', () => {
  let d = dbOyna(db('zor'), [0, 6, 1, 6, 2]); // K 0,1,2 yatay; S engellemeli → 3
  assert.equal(dortBotSec(d, tohumlu(1)), 3);
  d = dbOyna(db('zor'), [0, 1, 0, 1, 0, 1]); // K oynar, kazanç 0. sütunda
  assert.equal(dortBotSec(d, tohumlu(1)), 0);
});
dene('dört bağla: görünüm renkleri', () => {
  const g = dortMotor.gorunum(db(), 'a') as DortGorunum;
  assert.deepEqual(g.renkler, { a: 'K', b: 'S' });
  assert.equal(g.sira, 'a');
});
for (const z of ['kolay', 'orta', 'zor'] as const) dene(`dört bağla: ${z} bot-bot biter`, () => { botOyun(dortMotor, { botZorluk: z }, z.length); });
dene('dört bağla: zor bot kolayı çoğunlukla yener', () => {
  let zorKazandi = 0;
  for (let t = 0; t < 6; t++) {
    const rng = tohumlu(t + 10);
    let d = db();
    const zor = t % 2 ? 'a' : 'b';
    while (!d.sonuc) {
      const kim = d.oyuncular[d.sira === 'K' ? 0 : 1];
      const s = dortBotSec({ ...d, zorluk: kim === zor ? 'zor' : 'kolay' }, rng);
      d = ok(dortMotor.uygula(d, kim, { t: 'birak', s }, rng)) as DortDurum;
    }
    if (d.sonuc.kazananlar[0] === zor) zorKazandi++;
  }
  assert.ok(zorKazandi >= 5, `zor bot ${zorKazandi}/6`);
});

/* ---------------- mangala ---------------- */
const mg = () => mangalaMotor.elBaslat({ oyuncular: OY, elNo: 1, baslayan: 0, rng: tohumlu(1), ayar: {} }) as MangalaDurum;
const kuyu = (k: number[]) => { const a = k.slice(); return a; };

dene('mangala: kuruluş 6×4 taş, hazineler boş', () => {
  const d = mg();
  assert.deepEqual(d.kuyular, [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]);
  assert.equal(d.kuyular.reduce((a, b) => a + b), 48);
});
dene('mangala: ilk taş aldığı kuyuya bırakılır; hazinede biten ek hamle', () => {
  const r = dagit(mg().kuyular, 0, 3)!; // 4 taş: 3,4,5,hazine
  assert.deepEqual(r.kuyular.slice(0, 7), [4, 4, 4, 1, 5, 5, 1]);
  assert.equal(r.olay, 'ekstra');
  const d = ok(mangalaMotor.uygula(mg(), 'a', { t: 'oyna', k: 3 }, tohumlu(0))) as MangalaDurum;
  assert.equal(d.sira, 0, 'ek hamle');
});
dene('mangala: tek taş yandaki kuyuya geçer', () => {
  const k = kuyu([1, 0, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]);
  const r = dagit(k, 0, 0)!;
  assert.equal(r.kuyular[0], 0);
  assert.equal(r.kuyular[1], 0, 'boş kuyuya düştü, karşısı (11) alındı');
  assert.equal(r.kuyular[11], 0);
  assert.equal(r.kuyular[6], 5);
  assert.equal(r.olay, 'bos');
});
dene('mangala: rakip kuyusunu çift yapan son taş alır', () => {
  const k = kuyu([4, 4, 4, 4, 4, 3, 0, 3, 4, 4, 4, 4, 4, 0]); // kuyu 5: 3 taş → 5, hazine, 7 → 7'de 4 olur
  const r = dagit(k, 0, 5)!;
  assert.equal(r.bitis, 7);
  assert.equal(r.olay, 'cift');
  assert.equal(r.kuyular[7], 0);
  assert.equal(r.kuyular[6], 1 + 4);
});
dene('mangala: tek yapan son taş almaz; rakip hazinesi atlanır', () => {
  const k = kuyu([4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]);
  const r = dagit(k, 0, 5)!; // 4 taş: 5,6,7,8 → 8'de 5 (tek)
  assert.equal(r.olay, null);
  const k2 = kuyu([0, 0, 0, 0, 0, 10, 0, 0, 0, 0, 0, 0, 0, 0]); k2[12] = 1;
  const r2 = dagit(k2, 0, 5)!; // 10 taş: 5,6,7..12 (6 taş), 13 atlanır, 0,1
  assert.equal(r2.kuyular[13], 0);
});
dene('mangala: kuyularını boşaltan rakibin taşlarını alır', () => {
  const k = kuyu([0, 0, 0, 0, 0, 1, 20, 2, 3, 0, 0, 0, 1, 21]);
  const r = dagit(k, 0, 5)!;
  assert.ok(r.bitti);
  assert.equal(r.kuyular[6], 21 + 6);
  assert.equal(r.kuyular.reduce((a, b) => a + b), 48);
});
dene('mangala: boş kuyu, sıra ve görünüm', () => {
  const d = ok(mangalaMotor.uygula(mg(), 'a', { t: 'oyna', k: 0 }, tohumlu(0))) as MangalaDurum;
  hata(mangalaMotor.uygula(d, 'a', { t: 'oyna', k: 1 }, tohumlu(0)));
  const g = mangalaMotor.gorunum(d, 'b') as MangalaGorunum;
  assert.equal(g.sira, 'b');
  assert.deepEqual(g.taraflar, { a: 0, b: 1 });
});
for (const z of ['kolay', 'orta', 'zor'] as const) dene(`mangala: ${z} bot-bot biter, 48 taş korunur`, () => {
  const d = botOyun(mangalaMotor, { botZorluk: z }, z.length + 3) as MangalaDurum;
  assert.equal(d.kuyular.reduce((a, b) => a + b), 48);
});

/* ---------------- sayı bulmaca ---------------- */
const sy = () => sayiMotor.elBaslat({ oyuncular: OY, elNo: 1, baslayan: 0, rng: tohumlu(1), ayar: {} }) as SayiDurum;
const syHazir = (a = '1234', b = '5678') => {
  let d = ok(sayiMotor.uygula(sy(), 'a', { t: 'sec', sayi: a }, tohumlu(0))) as SayiDurum;
  d = ok(sayiMotor.uygula(d, 'b', { t: 'sec', sayi: b }, tohumlu(0))) as SayiDurum;
  return d;
};
const tah = (d: SayiDurum, o: string, s: string) => ok(sayiMotor.uygula(d, o, { t: 'tahmin', sayi: s }, tohumlu(0))) as SayiDurum;
const DOLGU = Array.from({ length: 9000 }, (_, k) => String(9876 - k)).filter((s) => new Set(s).size === 4 && s[0] !== '0'); // b'nin tahminleri: hep farklı (aynı sayı yinelenemez)

dene('sayı: geçerli sayı ve ipucu', () => {
  assert.ok(gecerliSayi('1023'));
  for (const s of ['0123', '1123', '123', '12345', 'abcd', 1234]) assert.ok(!gecerliSayi(s), String(s));
  assert.deepEqual(ipucu('1234', '1243'), [2, 2]);
  assert.deepEqual(ipucu('1234', '5678'), [0, 0]);
  assert.deepEqual(ipucu('1234', '4321'), [0, 4]);
});
dene('sayı: geçersiz seçim reddedilir, tahmin seçimden önce olmaz', () => {
  hata(sayiMotor.uygula(sy(), 'a', { t: 'sec', sayi: '0123' }, tohumlu(0)));
  hata(sayiMotor.uygula(sy(), 'a', { t: 'tahmin', sayi: '1234' }, tohumlu(0)));
});
dene('sayı: gizli sayı görünümde süzülür', () => {
  const d = syHazir();
  const ga = sayiMotor.gorunum(d, 'a') as SayiGorunum, gb = sayiMotor.gorunum(d, 'b') as SayiGorunum, gi = sayiMotor.gorunum(d, null) as SayiGorunum;
  assert.equal(ga.benim, '1234'); assert.equal(gb.benim, '5678'); assert.equal(gi.benim, null);
  assert.equal(ga.acik, null);
  assert.ok(!JSON.stringify(ga).includes('5678'), 'rakibin sayısı sızmamalı');
  assert.ok(!JSON.stringify(gi).includes('1234') && !JSON.stringify(gi).includes('5678'));
});
dene('sayı: ipucu kaydı ve sıra', () => {
  let d = tah(syHazir(), 'a', '5687');
  assert.deepEqual([d.tahminler[0].arti, d.tahminler[0].eksi], [2, 2]);
  hata(sayiMotor.uygula(d, 'a', { t: 'tahmin', sayi: '1234' }, tohumlu(0)));
  d = tah(d, 'b', '1243');
  assert.equal(d.sira, 0);
});
dene('sayı: ilk bulursa ikinciye son hak; ikinci de bulursa berabere', () => {
  let d = tah(syHazir(), 'a', '5678');
  assert.ok(!d.sonuc && d.sonHak);
  d = tah(d, 'b', '1234');
  assert.equal(d.sonuc!.neden, 'berabere');
  const g = sayiMotor.gorunum(d, 'a') as SayiGorunum;
  assert.deepEqual(g.acik, { a: '1234', b: '5678' });
});
dene('sayı: son hakta bulamazsa ilk kazanır; ikinci bulursa hemen kazanır', () => {
  let d = tah(tah(syHazir(), 'a', '5678'), 'b', '9876');
  assert.equal(d.sonuc!.kazananlar[0], 'a');
  d = tah(tah(syHazir(), 'a', '9876'), 'b', '1234');
  assert.equal(d.sonuc!.kazananlar[0], 'b');
});
dene('sayı: adaylar tutarlı, bot bulur', () => {
  const d = tah(syHazir(), 'a', '5687');
  const l = adaylar(d.tahminler, 'a');
  assert.ok(l.includes('5678'));
  assert.ok(l.every((s) => { const [x, y] = ipucu(s, '5687'); return x === 2 && y === 2; }));
});
for (const z of ['kolay', 'orta', 'zor'] as const) dene(`sayı: ${z} bot-bot biter`, () => {
  const d = botOyun(sayiMotor, { botZorluk: z }, z.length + 7) as SayiDurum;
  assert.ok(d.tahminler.length <= 40);
});
dene('sayı: zor bot ortalama 8 tahminden az bulur', () => {
  let top = 0;
  for (let t = 0; t < 8; t++) {
    const rng = tohumlu(t + 50);
    let d = syHazir(['1234', '5678', '9012', '3456', '7890', '2468', '1357', '9753'][t], '1023');
    for (let n = 0; n < 20; n++) { const s = sayiBotTahmin({ ...d, zorluk: 'zor' }, 'a', rng); d = tah(d, 'a', s); if (s === '1023') { top += n + 1; break; } d = tah(d, 'b', DOLGU[n]); }
  }
  assert.ok(top / 8 < 8, `ortalama ${top / 8}`);
});

console.log(`${say} sınama geçti`);
