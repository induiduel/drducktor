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

sina('eşli: karşılıklı ortak, takım eli ile tutar, puan iki ortağa; botlar bütün eli oynar', () => {
  let tutan = 0, batan = 0, puanToplam = { A: 0, B: 0 } as Record<string, number>;
  for (let t = 1; t <= 40; t++) {
    const rng = tohumlu(500 + t);
    let d = batakMotor.elBaslat({ oyuncular: ['a', 'b', 'c', 'd'].map((id) => ({ id })), elNo: 1, baslayan: t, rng, ayar: { batakEsli: true } }) as BatakDurum;
    assert.equal(d.esli, true);
    const g = batakMotor.gorunum(d, 'a') as unknown as BatakGorunum;
    assert.deepEqual(g.oyuncular.map((p) => p.takim), ['A', 'B', 'A', 'B']);
    let ad = 0;
    while (!d.sonuc && ad++ < 400) {
      const kim = d.oyuncular[d.kim];
      // ortak ihaleyi aldıysa bot üstüne çıkmaz
      if (d.asama === 'ihale' && d.ihaleci === d.oyuncular[(d.kim + 2) % 4]) assert.deepEqual(batakMotor.botHamle(d, kim, rng), { t: 'pas' });
      const r = batakMotor.uygula(d, kim, batakMotor.botHamle(d, kim, rng), rng);
      assert.ok(!('hata' in r), JSON.stringify(r));
      d = r.durum as BatakDurum;
    }
    const s = d.sonuc!;
    const p = Object.fromEntries(s.satirlar.map((x) => [x.id, x.puan]));
    assert.equal(p.a, p.c); assert.equal(p.b, p.d);
    const it = d.oyuncular.indexOf(d.ihaleci!) % 2;
    const takimEl = d.alinan[d.oyuncular[it]] + d.alinan[d.oyuncular[it + 2]];
    if (takimEl >= d.en) { tutan++; assert.equal(p[d.oyuncular[it]], takimEl); } else { batan++; assert.equal(p[d.oyuncular[it]], -d.en); }
    if (p.a !== p.b) assert.equal(s.kazananTakim, p.a > p.b ? 'A' : 'B');
    puanToplam.A += p.a; puanToplam.B += p.b;
  }
  assert.ok(tutan > batan, `tutan ${tutan} batan ${batan}`);
  // tekli varsayılan bozulmadı
  const d = batakMotor.elBaslat({ oyuncular: ['a', 'b', 'c', 'd'].map((id) => ({ id })), elNo: 1, baslayan: 0, rng: tohumlu(3) }) as BatakDurum;
  assert.equal(d.esli, false);
  const d3 = batakMotor.elBaslat({ oyuncular: ['a', 'b', 'c'].map((id) => ({ id })), elNo: 1, baslayan: 0, rng: tohumlu(3), ayar: { batakEsli: true } }) as BatakDurum;
  assert.equal(d3.esli, false);
});

sina('eşli: el ortakta ve ortağın kartı kesinse üstüne çıkılmaz', () => {
  const g = { elim: [K('kupa', 13), K('kupa', 2), K('maca', 5)], masa: [{ o: 'b', kart: K('kupa', 5) }, { o: 'c', kart: K('kupa', 1) }, { o: 'd', kart: K('kupa', 7) }], koz: 'maca' as PistiRenk, kozAcildi: false, cikan: [], oyuncular: ['a', 'b', 'c', 'd'].map((id) => ({ id })) as BatakGorunum['oyuncular'], ihale: { en: 5, kim: 'b', min: 6, max: 13 }, esli: true };
  // a'nın ortağı c, As ile el onda; a son oyuncu → küçük kupa
  const o = batakOneri({ ...(g as unknown as BatakGorunum), sira: 'a', asama: 'oyun', bitti: false }, 'a');
  assert.equal(o?.hamle.t === 'oyna' && o.hamle.kart, K('kupa', 2).id);
});

console.log(`\nTAMAM: ${adet} sınama`);
