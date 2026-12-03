/** King motoru sınaması: `npx tsx src/services/masa/motor/king.sinama.ts` */
import assert from 'node:assert/strict';
import type { Rng } from '../tipler';
import { KING_EL, kingElPuan, kingKazanan, kingMotor, kingSecenekler, kingYasal, type KingDurum, type KingKart } from './king';
import type { PistiRenk } from './pisti';

const tohumlu = (t: number): Rng => () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
let adet = 0;
const sina = (ad: string, f: () => void) => { f(); adet++; console.log(`  ✓ ${ad}`); };
const K = (renk: PistiRenk, d: number): KingKart => ({ id: ['maca', 'kupa', 'karo', 'sinek'].indexOf(renk) * 13 + d - 1, renk, d });
const m = (...k: KingKart[]) => k.map((kart, i) => ({ o: `p${i}`, kart }));
const oy = ['a', 'b', 'c', 'd'].map((id) => ({ id }));

sina('el alma: koz keser, koz yoksa ilk rengin en büyüğü', () => {
  assert.equal(kingKazanan(m(K('kupa', 10), K('kupa', 1), K('maca', 2)), 'maca'), 2);
  assert.equal(kingKazanan(m(K('kupa', 10), K('kupa', 1), K('maca', 2)), null), 1);
  assert.equal(kingKazanan(m(K('kupa', 10), K('karo', 13)), null), 0);
});

sina('renge uy; renk yoksa ceza kartı zorunlu', () => {
  const el = [K('kupa', 13), K('karo', 12), K('sinek', 11), K('maca', 2)];
  assert.deepEqual(kingYasal(el, m(K('karo', 3)), 'kizAlmaz', null, false).map((k) => k.id), [K('karo', 12).id]);
  assert.deepEqual(kingYasal(el, m(K('kupa', 3)), 'rifki', null, true).map((k) => k.id), [K('kupa', 13).id]);
  const el2 = [K('kupa', 13), K('karo', 12), K('sinek', 11), K('sinek', 2)];
  assert.deepEqual(kingYasal(el2, m(K('maca', 3)), 'rifki', null, false).map((k) => k.id), [K('kupa', 13).id]);
  assert.deepEqual(kingYasal(el2, m(K('maca', 3)), 'kizAlmaz', null, false).map((k) => k.id), [K('karo', 12).id]);
  assert.deepEqual(kingYasal(el2, m(K('maca', 3)), 'erkekAlmaz', null, false).map((k) => k.id).sort(), [K('kupa', 13).id, K('sinek', 11).id].sort());
  assert.equal(kingYasal(el2, m(K('maca', 3)), 'elAlmaz', null, false).length, 4);
});

sina('koz: renk yoksa koz zorunlu, yerdeki kozu geç; koz açılmadan kozla başlanmaz', () => {
  const el = [K('maca', 4), K('maca', 9), K('karo', 2)];
  assert.deepEqual(kingYasal(el, m(K('kupa', 5)), 'koz', 'maca', false).map((k) => k.d).sort((a, b) => a - b), [4, 9]);
  assert.deepEqual(kingYasal(el, m(K('kupa', 5), K('maca', 6)), 'koz', 'maca', true).map((k) => k.d), [9]);
  assert.deepEqual(kingYasal(el, [], 'koz', 'maca', false).map((k) => k.renk), ['karo']);
  assert.equal(kingYasal(el, [], 'koz', 'maca', true).length, 3);
});

sina('kupa kırılmadan kupayla başlanmaz (kupa almaz, rıfkı); yalnız kupa kaldıysa başlanır', () => {
  assert.deepEqual(kingYasal([K('kupa', 2), K('maca', 5)], [], 'kupaAlmaz', null, false).map((k) => k.renk), ['maca']);
  assert.deepEqual(kingYasal([K('kupa', 2), K('maca', 5)], [], 'rifki', null, false).map((k) => k.renk), ['maca']);
  assert.equal(kingYasal([K('kupa', 2), K('kupa', 5)], [], 'kupaAlmaz', null, false).length, 2);
  assert.equal(kingYasal([K('kupa', 2), K('maca', 5)], [], 'elAlmaz', null, false).length, 2);
});

sina('puanlar', () => {
  const al = { a: [K('kupa', 13), K('kupa', 2), K('maca', 12), K('sinek', 11)], b: [], c: [], d: [] };
  const n = { a: 1, b: 0, c: 0, d: 0 };
  assert.equal(kingElPuan('elAlmaz', al, n, [])['a'], -50);
  assert.equal(kingElPuan('kupaAlmaz', al, n, [])['a'], -60);
  assert.equal(kingElPuan('erkekAlmaz', al, n, [])['a'], -120);
  assert.equal(kingElPuan('kizAlmaz', al, n, [])['a'], -100);
  assert.equal(kingElPuan('rifki', al, n, [])['a'], -320);
  assert.equal(kingElPuan('sonIki', al, n, ['a', 'a'])['a'], -360);
  assert.equal(kingElPuan('koz', al, n, [])['a'], 50);
  assert.equal(kingElPuan('rifki', al, n, [])['b'], 0);
});

sina('seçenekler: 3 ceza + 2 koz, her ceza en çok 2 kez', () => {
  const say = { elAlmaz: 2, kupaAlmaz: 0, erkekAlmaz: 1, kizAlmaz: 0, rifki: 2, sonIki: 0 };
  assert.deepEqual(kingSecenekler(say, { ceza: 0, koz: 0 }), ['kupaAlmaz', 'erkekAlmaz', 'kizAlmaz', 'sonIki', 'koz']);
  assert.deepEqual(kingSecenekler(say, { ceza: 3, koz: 1 }), ['koz']);
  assert.deepEqual(kingSecenekler(say, { ceza: 1, koz: 2 }), ['kupaAlmaz', 'erkekAlmaz', 'kizAlmaz', 'sonIki']);
});

sina('seçim kuralları: sıra, koz rengi zorunlu, hak dolunca reddedilir', () => {
  const rng = tohumlu(5);
  const d = kingMotor.elBaslat({ oyuncular: oy, elNo: 1, baslayan: 2, rng }) as KingDurum;
  assert.equal(d.oyuncular[d.kim], 'c');
  assert('hata' in kingMotor.uygula(d, 'a', { t: 'sec', oyun: 'rifki' }, rng));
  assert('hata' in kingMotor.uygula(d, 'c', { t: 'sec', oyun: 'koz' }, rng));
  assert('hata' in kingMotor.uygula(d, 'c', { t: 'oyna', kart: d.eller.c[0].id }, rng));
  const r = kingMotor.uygula(d, 'c', { t: 'sec', oyun: 'koz', koz: 'kupa' }, rng) as { durum: KingDurum };
  assert.equal(r.durum.asama, 'oyun'); assert.equal(r.durum.koz, 'kupa'); assert.equal(r.durum.oyuncular[r.durum.kim], 'c');
  const d2: KingDurum = JSON.parse(JSON.stringify(d)); d2.secim.c = { ceza: 3, koz: 0 };
  assert('hata' in kingMotor.uygula(d2, 'c', { t: 'sec', oyun: 'kizAlmaz' }, rng));
});

sina('gizlilik: başkasının eli görünmez', () => {
  const d = kingMotor.elBaslat({ oyuncular: oy, elNo: 1, baslayan: 0, rng: tohumlu(9) }) as KingDurum;
  const g = kingMotor.gorunum(d, 'a') as unknown as { elim: KingKart[] };
  assert.equal(g.elim.length, 13);
  assert.equal((kingMotor.gorunum(d, null) as unknown as { elim: KingKart[] }).elim.length, 0);
});

sina('bot maçları (× 60): hep yasal, 20 el, her oyuncu 3 ceza + 2 koz, cezalar ikişer', () => {
  for (let o = 0; o < 60; o++) {
    const rng = tohumlu(o * 7 + 1);
    let d = kingMotor.elBaslat({ oyuncular: oy, elNo: 1, baslayan: o % 4, rng, ayar: { botZorluk: ['kolay', 'orta', 'zor'][o % 3] } as never }) as KingDurum;
    let adim = 0;
    while (!d.sonuc && adim++ < 3000) {
      const kim = d.oyuncular[d.kim];
      const h = kingMotor.botHamle(d, kim, rng);
      assert(h, 'bot hamle bulamadı');
      for (const x of d.oyuncular) if (x !== kim) assert.equal(kingMotor.botHamle(d, x, rng), null);
      const r = kingMotor.uygula(d, kim, h, rng);
      assert(!('hata' in r), `bot hamlesi reddedildi: ${'hata' in r ? r.hata : ''}`);
      d = r.durum as KingDurum;
    }
    assert(d.sonuc, 'maç bitmedi');
    assert.equal(d.gecmis.length, KING_EL);
    for (const id of d.oyuncular) { assert.deepEqual(d.secim[id], { ceza: 3, koz: 2 }); }
    assert(Object.values(d.cezaSay).every((x) => x === 2));
    const toplam = d.gecmis.reduce((a, g) => a + Object.values(g.puan).reduce((x, y) => x + y, 0), 0);
    assert.equal(toplam, -(650 + 390 + 480 + 400 + 320 + 360) * 2 + 650 * 8, 'ceza ve koz toplamı tutmalı');
    assert.equal(d.sonuc.satirlar.reduce((a, s) => a + s.puan, 0), toplam);
  }
});

console.log(`King: ${adet} sınama geçti`);
