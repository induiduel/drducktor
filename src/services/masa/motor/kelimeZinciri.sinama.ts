/** Kelime Zinciri sınaması: `npx tsx src/services/masa/motor/kelimeZinciri.sinama.ts` */
import assert from 'node:assert/strict';
import type { Rng } from '../tipler';
import { ilkKatla, kelimeMotor, sonHarf, type KelimeDurum, type KelimeGorunum } from './kelimeZinciri';
import { SOZLUK, konuHarfleBaslayan, konuKur, konuda, ogrenilenEkle, ogrenilirMi, sozlukKur, sozluktedir } from './kelimeSozluk';
import { readFileSync } from 'node:fs';

const tohumlu = (t: number): Rng => () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
let adet = 0;
const sina = (ad: string, f: () => void) => { f(); adet++; console.log(`  ✓ ${ad}`); };
type R = { durum: KelimeDurum };
const yeni = (oy: { id: string; bot?: boolean }[], ayar = {}) => kelimeMotor.elBaslat({ oyuncular: oy, elNo: 1, baslayan: 0, rng: tohumlu(1), ayar }) as KelimeDurum;
const uy = (d: KelimeDurum, o: string, h: object) => kelimeMotor.uygula(d, o, h, tohumlu(2));

sina('sözlük dolu; son harf kuralı (ğ → önceki harf)', () => {
  assert(SOZLUK().size > 1500, String(SOZLUK().size));
  assert.equal(sonHarf('kitap'), 'p'); assert.equal(sonHarf('dağ'), 'a'); assert.equal(sonHarf('Ağaç'), 'ç');
});

sina('kurallar: harf, uzunluk, tekrar, sıra', () => {
  let d = yeni([{ id: 'a' }, { id: 'b' }]); d.harf = 'k';
  assert('hata' in uy(d, 'b', { t: 'kelime', kelime: 'kedi' }));
  assert('hata' in uy(d, 'a', { t: 'kelime', kelime: 'elma' }));
  assert('hata' in uy(d, 'a', { t: 'kelime', kelime: 'ka' }));
  assert('hata' in uy(d, 'a', { t: 'kelime', kelime: 'kedi2' }));
  d = (uy(d, 'a', { t: 'kelime', kelime: 'Kitap' }) as R).durum;
  assert.equal(d.harf, 'p'); assert.equal(d.oyuncular[d.sira], 'b'); assert.equal(d.sayi.a, 1);
  d = (uy(d, 'b', { t: 'kelime', kelime: 'portakal' }) as R).durum;
  d = (uy(d, 'a', { t: 'kelime', kelime: 'lale' }) as R).durum;
  d.harf = 'k';
  assert('hata' in uy(d, 'b', { t: 'kelime', kelime: 'kitap' }));
  assert.equal(d.puan.b, 2); // 8 harf: +1
});

sina('süre dolarsa can gider, son kalan kazanır', () => {
  let d = yeni([{ id: 'a' }, { id: 'b' }], { kelimeCan: 1 });
  assert('hata' in uy(d, 'a', { t: 'sureBitti', z: d.bitis - 2000 }));
  d = (uy(d, 'a', { t: 'sureBitti', z: d.bitis + 10 }) as R).durum;
  assert.equal(d.asama, 'bitti'); assert.equal(d.kazanan, 'b');
});

sina('sözlükte olmayan kelime: insan oylar; red → can kaybı; botlar oy vermez', () => {
  let d = yeni([{ id: 'a' }, { id: 'b' }, { id: 'c', bot: true }]); d.harf = 'z';
  d = (uy(d, 'a', { t: 'kelime', kelime: 'zıpzıpzıp' }) as R).durum;
  assert.equal(d.asama, 'oy');
  const g = kelimeMotor.gorunum(d, 'b') as KelimeGorunum;
  assert(g.oylama?.oyHakkim);
  assert('hata' in uy(d, 'c', { t: 'oy', kabul: true }));
  assert('hata' in uy(d, 'a', { t: 'oy', kabul: true }));
  d = (uy(d, 'b', { t: 'oy', kabul: false }) as R).durum;
  assert.equal(d.can.a, 1); assert.equal(d.oyuncular[d.sira], 'b'); assert.equal(d.harf, 'z');
  // Oy hakkı olan insan yoksa (yalnız botlar) sözlükte olmayan kelime reddedilir, can gider
  let e = yeni([{ id: 'a' }, { id: 'c', bot: true }]); e.harf = 'z';
  const r = uy(e, 'a', { t: 'kelime', kelime: 'zıpzıpzıp' }) as R & { olaylar: { t: string }[] };
  e = r.durum;
  assert.equal(e.asama, 'yaz'); assert.equal(e.harf, 'z'); assert.equal(e.can.a, e.maxCan - 1);
  assert(e.zincir.at(-1)!.ret); assert(r.olaylar.some((o) => o.t === 'sozlukteYok'));
});

sina('büyük sözlük ve öğrenilen kelimeler', () => {
  sozlukKur(readFileSync(new URL('../../../../public/sozluk-oyun.txt', import.meta.url), 'utf8'));
  for (const w of ['apandisit', 'kettle', 'ketıl', 'kitaplarımız', 'çaydanlık', 'futbol']) assert(sozluktedir(w), w);
  for (const w of ['zıpzıpzıp', 'kğzrt', 'aaaaaa']) assert(!sozluktedir(w), w);
  assert(!ogrenilirMi(2, 0)); assert(ogrenilirMi(3, 1)); assert(!ogrenilirMi(4, 3));
  ogrenilenEkle(['zıpzıpzıp']);
  assert(sozluktedir('zıpzıpzıp'));
  let e = yeni([{ id: 'a' }, { id: 'c', bot: true }]); e.harf = 'z';
  e = (uy(e, 'a', { t: 'kelime', kelime: 'zıpzıpzıp' }) as R).durum;
  assert.equal(e.harf, 'p'); assert.equal(e.can.a, e.maxCan);
});

sina('bot oyunları: hepsi biter, kelimeler kurala uyar', () => {
  for (let o = 0; o < 60; o++) {
    const n = 2 + (o % 5);
    const rng = tohumlu(o + 5);
    let d = kelimeMotor.elBaslat({ oyuncular: Array.from({ length: n }, (_, i) => ({ id: `b${i}`, bot: true })), elNo: 1, baslayan: 0, rng, ayar: { botZorluk: ['kolay', 'orta', 'zor'][o % 3] } as never }) as KelimeDurum;
    for (let i = 0; i < 2000 && d.asama !== 'bitti'; i++) {
      d.basZ = Date.now() - 60_000; // düşünme süresi geçti
      const kim = d.oyuncular[d.sira];
      const h = kelimeMotor.botHamle(d, kim, rng);
      const r = h ? kelimeMotor.uygula(d, kim, h, rng) : kelimeMotor.uygula(d, kim, { t: 'sureBitti', z: d.bitis + 1 }, rng);
      assert(!('hata' in r), JSON.stringify(r));
      d = (r as R).durum;
    }
    assert.equal(d.asama, 'bitti');
    for (let i = 1; i < d.zincir.length; i++) assert.equal(d.zincir[i].kelime[0], sonHarf(d.zincir[i - 1].kelime));
    assert.equal(new Set(d.kullanilan).size, d.kullanilan.length);
  }
});

sina('konu modu: konu listesi, oylama, serbest harf, botlar', () => {
  konuKur(JSON.parse(readFileSync(new URL('../../../../public/sozluk-konu.json', import.meta.url), 'utf8')));
  assert(konuda('yemek', 'lahmacun') && konuda('saglik', 'böbrek') && konuda('hayvan', 'kedi'));
  assert(!konuda('yemek', 'böbrek') && !konuda('spor', 'kedi'));
  // Sözlükte var ama konuda yok → yalnız botlu masada reddedilir
  let d = yeni([{ id: 'a' }, { id: 'c', bot: true }], { kelimeKonu: 'yemek' });
  assert.equal(d.konu, 'yemek'); assert(konuHarfleBaslayan('yemek', d.harf).length >= 15, String(d.harf));
  d.harf = 'b';
  d = (uy(d, 'a', { t: 'kelime', kelime: 'böbrek' }) as R).durum;
  assert.equal(d.can.a, d.maxCan - 1);
  d = (uy(d, 'c', { t: 'kelime', kelime: 'baklava' }) as R).durum;
  assert.equal(d.zincir.at(-1)!.kelime, 'baklava'); assert(!d.zincir.at(-1)!.ret);
  // Konu kelimesi kalmayan harf serbest olur
  const e = yeni([{ id: 'a' }, { id: 'b' }], { kelimeKonu: 'spor' }); e.harf = 'z';
  const harfsiz = [...'abcçdefghıijklmnoöprsştuüvyz'].find((h) => konuHarfleBaslayan('spor', h).length < 3);
  assert(harfsiz, 'spor konusunda kelimesi az harf yok');
  // Botlu konu oyunları biter ve bot kelimeleri konudan
  for (const konu of ['saglik', 'yemek', 'hayvan', 'spor', 'argo']) {
    const rng = tohumlu(konu.length);
    let o = kelimeMotor.elBaslat({ oyuncular: [{ id: 'x', bot: true }, { id: 'y', bot: true }, { id: 'z', bot: true }], elNo: 1, baslayan: 0, rng, ayar: { kelimeKonu: konu } as never }) as KelimeDurum;
    for (let i = 0; i < 3000 && o.asama !== 'bitti'; i++) {
      o.basZ = Date.now() - 60_000;
      const kim = o.oyuncular[o.sira];
      const h = kelimeMotor.botHamle(o, kim, rng);
      const r = h ? kelimeMotor.uygula(o, kim, h, rng) : kelimeMotor.uygula(o, kim, { t: 'sureBitti', z: o.bitis + 1 }, rng);
      assert(!('hata' in r), JSON.stringify(r));
      o = (r as R).durum;
    }
    assert.equal(o.asama, 'bitti', konu);
    assert(o.zincir.filter((k) => !k.ret).every((k) => konuda(konu, k.kelime)), konu);
    assert(o.zincir.length >= 10, `${konu}: ${o.zincir.length} kelime`);
  }
});

sina('baştaki ı/i aynı sayılır', () => {
  assert.equal(ilkKatla('ı'), 'i');
  assert.equal(ilkKatla('i'), 'i');
  assert.equal(ilkKatla('k'), 'k');
});
console.log(`\nTAMAM: ${adet} sınama`);
