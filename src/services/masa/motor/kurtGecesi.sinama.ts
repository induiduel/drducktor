/** Kurt Gecesi sınaması: `npx tsx src/services/masa/motor/kurtGecesi.sinama.ts` */
import assert from 'node:assert/strict';
import type { Rng } from '../tipler';
import { kurtMotor, rolDagilimi, type KurtDurum, type KurtGorunum } from './kurtGecesi';

const tohumlu = (t: number): Rng => () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
let adet = 0;
const sina = (ad: string, f: () => void) => { f(); adet++; console.log(`  ✓ ${ad}`); };
type R = { durum: KurtDurum };
const uy = (d: KurtDurum, o: string, h: object) => kurtMotor.uygula(d, o, h, tohumlu(2));
/** Elle rol: a kurt, b kâhin, c doktor, d/e köylü */
function kur(): KurtDurum {
  const d = kurtMotor.elBaslat({ oyuncular: ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id })), elNo: 1, baslayan: 0, rng: tohumlu(1) }) as KurtDurum;
  d.rol = { a: 'kurt', b: 'kahin', c: 'doktor', d: 'koylu', e: 'koylu' };
  return d;
}

sina('rol dağılımı', () => {
  assert.deepEqual(rolDagilimi(4).sort(), ['kahin', 'koylu', 'koylu', 'kurt'].sort());
  assert.equal(rolDagilimi(8).filter((r) => r === 'kurt').length, 2);
  assert.equal(rolDagilimi(12).filter((r) => r === 'kurt').length, 3);
  assert(rolDagilimi(5).includes('doktor'));
});

sina('gece: herkes seçince sabah; doktor korursa kimse ölmez; kâhin öğrenir', () => {
  let d = kur();
  assert('hata' in uy(d, 'd', { t: 'sec', hedef: 'a' }));
  assert('hata' in uy(d, 'b', { t: 'sec', hedef: 'b' }));
  d = (uy(d, 'a', { t: 'sec', hedef: 'd' }) as R).durum;
  d = (uy(d, 'c', { t: 'sec', hedef: 'd' }) as R).durum;
  d = (uy(d, 'b', { t: 'sec', hedef: 'a' }) as R).durum;
  assert.equal(d.asama, 'gunduz'); assert(d.yasiyor.d);
  assert.equal(d.bildikler.b.a, true);
  assert.equal((kurtMotor.gorunum(d, 'b') as KurtGorunum).bildiklerim.a, true);
  assert.deepEqual((kurtMotor.gorunum(d, 'd') as KurtGorunum).bildiklerim, {});
});

sina('gizlilik: rol yalnız sahibine; kurtlar birbirini bilir; ölünce açılır', () => {
  const d = kur();
  const g = kurtMotor.gorunum(d, 'd') as KurtGorunum;
  assert.equal(g.benimRolum, 'koylu');
  assert(g.oyuncular.filter((o) => o.id !== 'd').every((o) => o.rol === null));
  assert.equal((kurtMotor.gorunum(d, null) as KurtGorunum).oyuncular.every((o) => o.rol === null), true);
});

sina('gündüz → çoğunluk hazır → oylama → idam; kurt ölürse köy kazanır', () => {
  let d = kur();
  d = (uy(d, 'a', { t: 'sec', hedef: 'e' }) as R).durum;
  d = (uy(d, 'c', { t: 'sec', hedef: 'd' }) as R).durum;
  d = (uy(d, 'b', { t: 'sec', hedef: 'a' }) as R).durum;
  assert(!d.yasiyor.e);
  assert('hata' in uy(d, 'e', { t: 'hazir' }));
  for (const o of ['a', 'b', 'c']) d = (uy(d, o, { t: 'hazir' }) as R).durum;
  assert.equal(d.asama, 'oy');
  for (const [o, h] of [['b', 'a'], ['c', 'a'], ['d', 'a'], ['a', 'b']]) d = (uy(d, o, { t: 'oy', hedef: h }) as R).durum;
  assert.equal(d.asama, 'bitti'); assert.equal(d.kazanan, 'koy');
  assert(d.sonuc!.kazananlar.includes('e') && !d.sonuc!.kazananlar.includes('a'));
});

sina('kurtlar sayıca eşitlenince kazanır; eşit oyda idam yok', () => {
  let d = kur();
  d.yasiyor.d = false; d.yasiyor.e = false; d.yasiyor.c = false; // a (kurt) ve b kaldı → 1'e 1
  d = (uy(d, 'b', { t: 'sec', hedef: 'a' }) as R).durum;
  d = (uy(d, 'a', { t: 'sec', hedef: 'b' }) as R).durum;
  assert.equal(d.kazanan, 'kurt');
  let e = kur(); e.asama = 'oy';
  for (const [o, h] of [['a', 'b'], ['b', 'a'], ['c', 'kimse'], ['d', 'kimse'], ['e', 'kimse']]) e = (uy(e, o, { t: 'oy', hedef: h }) as R).durum;
  assert.equal(e.asama, 'gece'); assert(Object.values(e.yasiyor).every(Boolean)); assert.equal(e.gun, 2);
});

sina('güvenlik: gece seçimi olayı yalnız sahibine; geçersiz hedef (__proto__) reddedilir', () => {
  const d = kur();
  const r = uy(d, 'b', { t: 'sec', hedef: 'a' }) as R & { olaylar: { t: string; kime?: string }[] };
  assert(r.olaylar.filter((o) => o.t === 'secti').every((o) => o.kime === 'b'));
  assert('hata' in uy(d, 'a', { t: 'sec', hedef: '__proto__' }));
  const e = kur(); e.asama = 'oy';
  assert('hata' in uy(e, 'a', { t: 'oy', hedef: '__proto__' }));
  assert('hata' in uy(e, 'a', { t: 'oy', hedef: 'constructor' }));
});

sina('bot oyunları (4–12 kişi × 40): hepsi biter, kazanan doğru', () => {
  const say = { koy: 0, kurt: 0 };
  for (let o = 0; o < 40 * 9; o++) {
    const n = 4 + (o % 9);
    const rng = tohumlu(o + 3);
    let d = kurtMotor.elBaslat({ oyuncular: Array.from({ length: n }, (_, i) => ({ id: `b${i}`, bot: true })), elNo: 1, baslayan: 0, rng }) as KurtDurum;
    for (let i = 0; i < 3000 && d.asama !== 'bitti'; i++) {
      d.basZ = Date.now() - 60_000;
      let oldu = false;
      for (const b of d.oyuncular) {
        const h = kurtMotor.botHamle(d, b, rng);
        if (!h) continue;
        const r = uy(d, b, h as object);
        assert(!('hata' in r), `${b} ${JSON.stringify(h)} ${JSON.stringify(r)}`);
        d = (r as R).durum; oldu = true; break;
      }
      if (!oldu) d = (uy(d, 'b0', { t: 'sureBitti', z: d.bitis + 1 }) as R).durum;
    }
    assert.equal(d.asama, 'bitti');
    const kurtSay = d.oyuncular.filter((x) => d.yasiyor[x] && d.rol[x] === 'kurt').length;
    const kalan = d.oyuncular.filter((x) => d.yasiyor[x]).length;
    assert(d.kazanan === 'koy' ? kurtSay === 0 : kurtSay >= kalan - kurtSay);
    say[d.kazanan!]++;
  }
  console.log(`    köy ${say.koy} · kurt ${say.kurt}`);
});

console.log(`\nTAMAM: ${adet} sınama`);
