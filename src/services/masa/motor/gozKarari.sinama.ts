/** Göz Kararı motoru sınaması: `npx tsx src/services/masa/motor/gozKarari.sinama.ts` */
import assert from 'node:assert/strict';
import type { Rng } from '../tipler';
import { GK_KILIT_MS, GK_SIMGELER, GK_SIMGE_AD, gkDeste, gkKart, gkOrtak, gozKarariMotor, type GkDurum } from './gozKarari';

const tohumlu = (t: number): Rng => () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
let adet = 0;
const sina = (ad: string, f: () => void) => { f(); adet++; console.log(`  ✓ ${ad}`); };
const uyg = (d: GkDurum, o: string, h: object, rng: Rng) => gozKarariMotor.uygula(d, o, h, rng);

sina('deste: 57 kart × 8 farklı simge; her iki kartın tam bir ortak simgesi', () => {
  const D = gkDeste();
  assert.equal(D.length, 57);
  assert.equal(GK_SIMGELER.length, 57); assert.equal(GK_SIMGE_AD.length, 57);
  assert.equal(new Set(GK_SIMGELER).size, 57);
  for (const k of D) { assert.equal(k.length, 8); assert.equal(new Set(k).size, 8); assert(k.every((s) => s >= 0 && s < 57)); }
  for (let i = 0; i < 57; i++) for (let j = i + 1; j < 57; j++) {
    const b = new Set(D[j]);
    assert.equal(D[i].filter((s) => b.has(s)).length, 1, `${i}-${j}`);
  }
  // Her simge 8 kartta
  for (let s = 0; s < 57; s++) assert.equal(D.filter((k) => k.includes(s)).length, 8);
});

sina('başlangıç: herkese bir kart, ortada bir kart, 2–8 oyuncu', () => {
  const d = gozKarariMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b', bot: true }], elNo: 1, baslayan: 0, rng: tohumlu(1) }) as GkDurum;
  assert.equal(d.deste.length, 57 - 3);
  assert.notEqual(d.orta, null);
  assert.deepEqual(d.botlar, ['b']);
  assert.throws(() => gozKarariMotor.elBaslat({ oyuncular: [{ id: 'a' }], elNo: 1, baslayan: 0, rng: tohumlu(1) }));
  assert.throws(() => gozKarariMotor.elBaslat({ oyuncular: Array.from({ length: 9 }, (_, i) => ({ id: `o${i}` })), elNo: 1, baslayan: 0, rng: tohumlu(1) }));
});

sina('doğru dokunuş kartı alır; yanlış dokunuş 1 sn kilit; eski karta dokunuş reddedilir', () => {
  const rng = tohumlu(3);
  let d = gozKarariMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng }) as GkDurum;
  const z = d.basZ;
  const orta = d.orta!;
  const dogru = gkOrtak(d.ust.a, orta);
  const yanlis = gkKart(orta).find((s) => s !== dogru)!;
  let r = uyg(d, 'a', { t: 'dokun', s: yanlis, k: orta, z: z + 100 }, rng) as { durum: GkDurum };
  d = r.durum;
  assert.equal(d.kilit.a, z + 100 + GK_KILIT_MS);
  assert('hata' in uyg(d, 'a', { t: 'dokun', s: dogru, k: orta, z: z + 500 }, rng));
  r = uyg(d, 'a', { t: 'dokun', s: dogru, k: orta, z: z + 1200 }, rng) as { durum: GkDurum };
  d = r.durum;
  assert.equal(d.sayi.a, 1); assert.equal(d.ust.a, orta); assert.notEqual(d.orta, orta);
  assert('hata' in uyg(d, 'b', { t: 'dokun', s: gkOrtak(d.ust.b, orta), k: orta, z: z + 1300 }, rng));
});

sina('süre biterse kart atılır', () => {
  const rng = tohumlu(4);
  const d = gozKarariMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng }) as GkDurum;
  assert('hata' in uyg(d, 'a', { t: 'sureBitti', z: d.basZ + 10 }, rng));
  const r = uyg(d, 'a', { t: 'sureBitti', z: d.bitis + 1 }, rng) as { durum: GkDurum };
  assert.notEqual(r.durum.orta, d.orta); assert.equal(r.durum.deste.length, d.deste.length - 1);
});

sina('bot: gecikmeden önce dokunmaz, sonra hep doğru dokunur; deste biter, en çok kart kazanır', () => {
  for (const n of [2, 5, 8]) {
    const rng = tohumlu(n * 11);
    const oy = Array.from({ length: n }, (_, i) => ({ id: `o${i}`, bot: true }));
    let d = gozKarariMotor.elBaslat({ oyuncular: oy, elNo: 1, baslayan: 0, rng, ayar: { botZorluk: 'zor' } as never }) as GkDurum;
    assert.equal(gozKarariMotor.botHamle(d, 'o0', rng), null);
    let adim = 0;
    while (!d.sonuc && adim++ < 200) {
      // Saati ileri al: botların düşünme süresi geçmiş olsun
      d = { ...d, basZ: d.basZ - 60_000 };
      const kim = d.oyuncular[adim % n];
      const h = gozKarariMotor.botHamle(d, kim, rng);
      assert(h);
      const r = uyg(d, kim, { ...(h as object), z: Date.now() }, rng);
      assert(!('hata' in r), 'hata' in r ? r.hata : '');
      d = (r as { durum: GkDurum }).durum;
    }
    assert(d.sonuc);
    const toplam = Object.values(d.sayi).reduce((a, b) => a + b, 0);
    assert.equal(toplam, 57 - n);
    const en = Math.max(...Object.values(d.sayi));
    assert.deepEqual(d.sonuc.kazananlar, d.oyuncular.filter((id) => d.sayi[id] === en));
  }
});

console.log(`Göz Kararı: ${adet} sınama geçti`);
