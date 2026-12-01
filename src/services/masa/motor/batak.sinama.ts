/** Batak motoru sınaması: `npx tsx src/services/masa/motor/batak.sinama.ts` */
import assert from 'node:assert/strict';
import type { Rng } from '../tipler';
import { batakMotor, batakOneri, kazananDizin, yasalKartlar, type BatakDurum, type BatakGorunum, type BatakKart } from './batak';
import type { PistiRenk } from './pisti';

const tohumlu = (t: number): Rng => () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
let adet = 0;
const sina = (ad: string, f: () => void) => { f(); adet++; console.log(`  ✓ ${ad}`); };
const K = (renk: PistiRenk, d: number): BatakKart => ({ id: ['maca', 'kupa', 'karo', 'sinek'].indexOf(renk) * 13 + d - 1, renk, d });
const m = (...k: BatakKart[]) => k.map((kart, i) => ({ o: `p${i}`, kart }));

sina('el alma: koz her şeyi keser; koz yoksa ilk rengin en büyüğü (As en büyük)', () => {
  assert.equal(kazananDizin(m(K('kupa', 10), K('kupa', 1), K('maca', 2)), 'maca'), 2);
  assert.equal(kazananDizin(m(K('kupa', 10), K('kupa', 1), K('karo', 13)), 'maca'), 1);
  assert.equal(kazananDizin(m(K('kupa', 10), K('karo', 13)), null), 0);
});

sina('renge uy + büyükse geç zorunlu; kesilmişse geçmek gerekmez', () => {
  const el = [K('kupa', 3), K('kupa', 12), K('maca', 5)];
  assert.deepEqual(yasalKartlar(el, m(K('kupa', 10)), 'maca', false).map((k) => k.d), [12]);
  assert.deepEqual(yasalKartlar(el, m(K('kupa', 13)), 'maca', false).map((k) => k.d).sort(), [12, 3].sort());
  assert.deepEqual(yasalKartlar(el, m(K('kupa', 10), K('maca', 2)), 'maca', true).map((k) => k.d).sort((a, b) => a - b), [3, 12]);
});

sina('renk yoksa koz zorunlu, yerdeki kozu geçebiliyorsan geç', () => {
  const el = [K('karo', 3), K('maca', 4), K('maca', 9)];
  assert.deepEqual(yasalKartlar(el, m(K('kupa', 10)), 'maca', false).map((k) => k.d).sort((a, b) => a - b), [4, 9]);
  assert.deepEqual(yasalKartlar(el, m(K('kupa', 10), K('maca', 6)), 'maca', true).map((k) => k.d), [9]);
});

sina('koz açılmadan kozla başlanmaz (yalnız koz kaldıysa başlanır)', () => {
  assert.deepEqual(yasalKartlar([K('maca', 1), K('kupa', 2)], [], 'maca', false).map((k) => k.renk), ['kupa']);
  assert.equal(yasalKartlar([K('maca', 1), K('maca', 2)], [], 'maca', false).length, 2);
});

sina('ihale: en az söz, geçme zorunluluğu; herkes pas → ilk söz sırasındaki alır', () => {
  const rng = tohumlu(1);
  let d = batakMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }], elNo: 1, baslayan: 1, rng }) as BatakDurum;
  assert.equal(d.oyuncular[d.kim], 'b');
  assert('hata' in batakMotor.uygula(d, 'b', { t: 'ihale', n: 4 }, rng));
  for (const id of ['b', 'c', 'd', 'a']) d = (batakMotor.uygula(d, id, { t: 'pas' }, rng) as { durum: BatakDurum }).durum;
  assert.equal(d.ihaleci, 'b'); assert.equal(d.en, 5); assert.equal(d.asama, 'koz');
});

sina('3 kişide ♣2 çıkar, 17 kart; 2 kişide 13 kart', () => {
  const d3 = batakMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], elNo: 1, baslayan: 0, rng: tohumlu(2) }) as BatakDurum;
  assert(Object.values(d3.eller).every((e) => e.length === 17));
  assert(!Object.values(d3.eller).flat().some((k) => k.renk === 'sinek' && k.d === 2));
  const d2 = batakMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng: tohumlu(2) }) as BatakDurum;
  assert(Object.values(d2.eller).every((e) => e.length === 13));
});

sina('bot oyunları (2–4 kişi × 200): hep yasal, el sayısı tutar, puan kuralı', () => {
  let tuttu = 0, toplam = 0;
  for (const n of [2, 3, 4]) for (let o = 0; o < 200; o++) {
    const rng = tohumlu(o * 3 + n);
    const oy = Array.from({ length: n }, (_, i) => ({ id: `o${i}` }));
    let d = batakMotor.elBaslat({ oyuncular: oy, elNo: 1, baslayan: o % n, rng, ayar: { botZorluk: ['kolay', 'orta', 'zor'][o % 3] } as never }) as BatakDurum;
    for (let i = 0; i < 500 && !d.sonuc; i++) {
      const kim = d.oyuncular[d.kim];
      const h = batakMotor.botHamle(d, kim, rng);
      assert(h, 'bot hamlesiz');
      // Asistan da yasal öneri verir
      const g = batakMotor.gorunum(d, kim) as BatakGorunum;
      const on = batakOneri(g, kim);
      assert(on && !('hata' in batakMotor.uygula(d, kim, on.hamle, rng)), JSON.stringify(on));
      const r = batakMotor.uygula(d, kim, h, rng);
      assert(!('hata' in r), JSON.stringify(r));
      d = r.durum as BatakDurum;
    }
    assert(d.sonuc);
    assert.equal(Object.values(d.alinan).reduce((a, b) => a + b, 0), d.elKart);
    const s = d.sonuc!.satirlar.find((x) => x.id === d.ihaleci)!;
    assert.equal(s.puan, d.alinan[d.ihaleci!] >= d.en ? d.alinan[d.ihaleci!] : -d.en);
    toplam++; if (s.puan > 0) tuttu++;
  }
  console.log(`    ${toplam} el, ihaleyi alan ${tuttu} kez tutturdu`);
});

sina('gizlilik: başkasının eli görünmez', () => {
  const d = batakMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng: tohumlu(5) });
  const g = batakMotor.gorunum(d, 'a') as BatakGorunum;
  assert.equal(g.elim.length, 13);
  assert(!JSON.stringify(g).includes(JSON.stringify((d as BatakDurum).eller.b[0])));
  assert.equal((batakMotor.gorunum(d, null) as BatakGorunum).elim.length, 0);
});

console.log(`\nTAMAM: ${adet} sınama`);
