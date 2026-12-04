/** Tavla motoru sınaması: `npx tsx src/services/masa/motor/tavla.sinama.ts` */
import assert from 'node:assert/strict';
import type { Rng } from '../tipler';
import { baslangic, pip, tavlaMotor, yasalAdimlar, type TavlaDurum } from './tavla';

const tohumlu = (t: number): Rng => () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
let adet = 0;
const sina = (ad: string, f: () => void) => { f(); adet++; console.log(`  ✓ ${ad}`); };
const bos = () => ({ n: new Array(24).fill(0) as number[], bar: { A: 0, B: 0 }, cik: { A: 0, B: 0 } });
const pulSay = (d: TavlaDurum, r: 'A' | 'B') => d.n.reduce((s, v) => s + (r === 'A' ? Math.max(0, v) : Math.max(0, -v)), 0) + d.bar[r] + d.cik[r];

sina('başlangıç: 15+15 pul, pip 167', () => {
  const k = { n: baslangic(), bar: { A: 0, B: 0 }, cik: { A: 0, B: 0 } };
  assert.equal(pip(k, 'A'), 167); assert.equal(pip(k, 'B'), 167);
});

sina('kapı kapalı: iki rakip pulunun olduğu haneye gidilmez; tek pul kırılır', () => {
  const k = bos(); k.n[10] = 1; k.n[7] = -2; k.n[8] = -1;
  const y = yasalAdimlar(k, 'A', [3, 2]);
  assert(!y.some((a) => a.k === 10 && a.z === 3)); // 7 kapalı
  assert(y.some((a) => a.k === 10 && a.z === 2 && a.kir));
});

sina('kırık pul önce girer; giriş kapalıysa oynanamaz', () => {
  const k = bos(); k.bar.A = 1; k.n[5] = 3; for (const i of [18, 19, 20, 21, 22, 23]) k.n[i] = -2;
  assert.equal(yasalAdimlar(k, 'A', [1, 6]).length, 0);
  k.n[20] = 0; // 24-z=20 → z=4
  const y = yasalAdimlar(k, 'A', [4, 6]);
  assert(y.every((a) => a.k === -1) && y.some((a) => a.z === 4));
});

sina('toplama: tam zar, büyük zarla yalnız geride pul yoksa; evde değilken toplanmaz', () => {
  const k = bos(); k.n[2] = 1; k.n[4] = 1; // A: haneler 3 ve 5
  let y = yasalAdimlar(k, 'A', [6, 1]);
  assert(y.some((a) => a.k === 4 && a.z === 6 && a.h === -2));
  assert(!y.some((a) => a.k === 2 && a.z === 6));
  k.n[10] = 1; // evin dışında pul
  y = yasalAdimlar(k, 'A', [6, 1]);
  assert(!y.some((a) => a.h === -2));
});

sina('iki zar oynanabiliyorsa ikisi de; yalnız biri oynanabiliyorsa büyüğü', () => {
  const k = bos(); k.n[23] = 1; for (const i of [17, 16]) k.n[i] = -2; k.n[12] = -2; // 23-6=17 kapalı, 23-5... 
  // A'nın tek pulu 23'te: 6 → 17 kapalı, 5 → 18 açık; sonra 18-6=12 kapalı → yalnız 5 oynanır
  const y = yasalAdimlar(k, 'A', [6, 5]);
  assert.deepEqual(y.map((a) => a.z), [5]);
  const k2 = bos(); k2.n[8] = 1; for (const i of [0, 1]) k2.n[i] = -2;
  // 8: 6→2, 2-4 → -2 ama evde değil (aslında evde: 2 ≤ 5 ve başka pul yok) — 4 → 4, 4-6 toplanır: iki zar da oynanır
  const y2 = yasalAdimlar(k2, 'A', [6, 4]);
  assert(y2.length >= 1);
});

sina('uygula: zar → oyna → sıra geçer; girdi değişmez', () => {
  const rng = tohumlu(3);
  const d = tavlaMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng }) as TavlaDurum;
  const kop = JSON.stringify(d);
  const r = tavlaMotor.uygula(d, 'a', { t: 'zar' }, rng) as { durum: TavlaDurum };
  assert.equal(JSON.stringify(d), kop);
  assert(r.durum.zar && r.durum.zar.length >= 2);
  assert('hata' in tavlaMotor.uygula(d, 'b', { t: 'zar' }, rng));
  assert('hata' in tavlaMotor.uygula(d, 'a', { t: 'oyna', k: 23, z: 1 }, rng));
});

sina('bot oyunları: 300 oyun biter, pul korunur, mars sayılır', () => {
  let mars = 0, toplam = 0, hamle = 0;
  for (let o = 0; o < 300; o++) {
    const rng = tohumlu(o + 11);
    let d = tavlaMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: o % 2, rng, ayar: { botZorluk: o % 3 === 0 ? 'zor' : o % 3 === 1 ? 'kolay' : 'orta' } as never }) as TavlaDurum;
    for (let i = 0; i < 20000 && !d.sonuc; i++) {
      const kim = d.oyuncular[d.kim];
      const h = tavlaMotor.botHamle(d, kim, rng);
      assert(h, 'bot hamlesiz kaldı');
      const r = tavlaMotor.uygula(d, kim, h, rng);
      assert(!('hata' in r), JSON.stringify(r));
      d = r.durum as TavlaDurum; hamle++;
      assert.equal(pulSay(d, 'A'), 15); assert.equal(pulSay(d, 'B'), 15);
    }
    assert(d.sonuc, 'oyun bitmedi');
    toplam++; if (d.sonuc!.satirlar[0].puan === 2) mars++;
  }
  console.log(`    ${toplam} oyun, ${hamle} hamle, ${mars} mars`);
});

sina('zor bot kolay bota karşı çoğunlukla kazanır', () => {
  let zor = 0;
  const N = 120;
  for (let o = 0; o < N; o++) {
    const rng = tohumlu(o * 7 + 1);
    let d = tavlaMotor.elBaslat({ oyuncular: [{ id: 'z' }, { id: 'k' }], elNo: 1, baslayan: o % 2, rng }) as TavlaDurum;
    for (let i = 0; i < 20000 && !d.sonuc; i++) {
      const kim = d.oyuncular[d.kim];
      const h = tavlaMotor.botHamle({ ...d, zorluk: kim === 'z' ? 'zor' : 'kolay' }, kim, rng)!;
      d = (tavlaMotor.uygula(d, kim, h, rng) as { durum: TavlaDurum }).durum;
    }
    if (d.sonuc!.kazananlar[0] === 'z') zor++;
  }
  console.log(`    zor bot ${zor}/${N}`);
  assert(zor > N * 0.55);
});

sina('teslim: sıra beklemeden; hiç pul toplamadıysa mars (2), topladıysa 1 puan', () => {
  const rng = tohumlu(3);
  const d = tavlaMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng }) as TavlaDurum;
  const sirada = d.oyuncular[d.kim], oteki = d.oyuncular[1 - d.kim];
  const r = tavlaMotor.uygula(d, oteki, { t: 'teslim' }, rng) as { durum: TavlaDurum; olaylar: { t: string }[] };
  assert.deepEqual(r.durum.sonuc!.kazananlar, [sirada]);
  assert.equal(r.durum.sonuc!.satirlar.find((x) => x.id === sirada)!.puan, 2);
  assert(r.olaylar.some((o) => o.t === 'mars'));
  assert.equal(d.sonuc, null);
  const d2: TavlaDurum = { ...d, cik: { A: 3, B: 3 } };
  const r2 = tavlaMotor.uygula(d2, sirada, { t: 'teslim' }, rng) as { durum: TavlaDurum };
  assert.equal(r2.durum.sonuc!.satirlar.find((x) => x.id === oteki)!.puan, 1);
  assert('hata' in tavlaMotor.uygula(r2.durum, oteki, { t: 'zar' }, rng));
});

console.log(`\nTAMAM: ${adet} sınama`);
