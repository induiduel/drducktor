/** Dama motoru sınaması: `npx tsx src/services/masa/motor/dama.sinama.ts` */
import assert from 'node:assert/strict';
import type { Rng } from '../tipler';
import { damaBaslangic, damaBotSec, damaMotor, damaYasal, type DamaDurum, type DamaKare } from './dama';

const tohumlu = (t: number): Rng => () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
let adet = 0;
const sina = (ad: string, f: () => void) => { f(); adet++; console.log(`  ✓ ${ad}`); };
const bos = (): DamaKare[] => Array(64).fill('');
const i = (r: number, c: number) => r * 8 + c;

sina('başlangıç: 16+16 taş, beyazın 8 taşı ileri, 0 yana (dolu) — toplam 8 hamle', () => {
  const t = damaBaslangic();
  assert.equal(t.filter((k) => k === 'b').length, 16);
  assert.equal(damaYasal(t, 'b').length, 8);
  assert.equal(damaYasal(t, 's').length, 8);
});

sina('taş geri gidemez, yana gider', () => {
  const t = bos(); t[i(4, 4)] = 'b';
  const y = damaYasal(t, 'b').map((h) => h.yol[1]).sort((a, b) => a - b);
  assert.deepEqual(y, [i(3, 4), i(4, 3), i(4, 5)].sort((a, b) => a - b));
});

sina('alma zorunlu ve en çok alan dizi seçilir', () => {
  const t = bos(); t[i(5, 0)] = 'b'; t[i(5, 7)] = 'b';
  t[i(4, 0)] = 's'; // tek alma
  t[i(4, 7)] = 's'; t[i(2, 7)] = 's'; // çift alma
  const y = damaYasal(t, 'b');
  assert.equal(y.length, 1);
  assert.deepEqual(y[0].yol, [i(5, 7), i(3, 7), i(1, 7)]);
  assert.equal(y[0].al.length, 2);
});

sina('dama uzaktan alır, arkasındaki her boş kareye konabilir', () => {
  const t = bos(); t[i(7, 0)] = 'B'; t[i(3, 0)] = 's'; t[i(7, 7)] = 's';
  const y = damaYasal(t, 'b');
  // (7,0) → sağa (7,7) alamaz (arkası tahta dışı); yukarı: (3,0)'ı alıp (2,0),(1,0),(0,0)
  assert.deepEqual(y.map((h) => h.yol[1]).sort((a, b) => a - b), [i(0, 0), i(1, 0), i(2, 0)]);
});

sina('dama alma dizisinde geri dönemez; alınan taş hemen kalkar', () => {
  const t = bos(); t[i(4, 0)] = 'B'; t[i(4, 2)] = 's'; t[i(4, 5)] = 's';
  const y = damaYasal(t, 'b');
  assert(y.every((h) => h.al.length === 2));
});

sina('uç sıraya varan taş dama olur', () => {
  const d0 = damaMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng: tohumlu(1) }) as DamaDurum;
  const t = bos(); t[i(1, 3)] = 'b'; t[i(6, 0)] = 's'; t[i(7, 7)] = 's';
  const d: DamaDurum = { ...d0, tahta: t };
  const kop = JSON.stringify(d);
  const r = damaMotor.uygula(d, 'a', { t: 'oyna', yol: [i(1, 3), i(0, 3)] }, tohumlu(1)) as { durum: DamaDurum };
  assert.equal(JSON.stringify(d), kop);
  assert.equal(r.durum.tahta[i(0, 3)], 'B');
});

sina('almayı atlayan hamle reddedilir; son taşı alınan kaybeder', () => {
  const d0 = damaMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng: tohumlu(1) }) as DamaDurum;
  const t = bos(); t[i(5, 3)] = 'b'; t[i(4, 3)] = 's'; t[i(5, 6)] = 'b';
  const d: DamaDurum = { ...d0, tahta: t };
  assert('hata' in damaMotor.uygula(d, 'a', { t: 'oyna', yol: [i(5, 6), i(4, 6)] }, tohumlu(1)));
  const r = damaMotor.uygula(d, 'a', { t: 'oyna', yol: [i(5, 3), i(3, 3)] }, tohumlu(1)) as { durum: DamaDurum };
  assert.equal(r.durum.sonuc?.kazananlar[0], 'a');
});

sina('birer dama kalınca berabere', () => {
  const d0 = damaMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng: tohumlu(1) }) as DamaDurum;
  const t = bos(); t[i(7, 0)] = 'B'; t[i(0, 7)] = 'S'; t[i(3, 3)] = 's';
  const d: DamaDurum = { ...d0, tahta: t };
  const r = damaMotor.uygula(d, 'a', { t: 'oyna', yol: [i(7, 0), i(3, 0)] }, tohumlu(1)) as { durum: DamaDurum };
  assert(!r.durum.sonuc);
  const t2 = bos(); t2[i(7, 0)] = 'B'; t2[i(0, 7)] = 'S'; t2[i(3, 0)] = 's';
  const r2 = damaMotor.uygula({ ...d0, tahta: t2 }, 'a', { t: 'oyna', yol: [i(7, 0), i(2, 0)] }, tohumlu(1)) as { durum: DamaDurum };
  assert.equal(r2.durum.sonuc?.neden, 'berabere');
});

sina('bot iki taş alan yolu bulur', () => {
  const t = bos(); t[i(5, 7)] = 'b'; t[i(4, 7)] = 's'; t[i(2, 7)] = 's'; t[i(5, 0)] = 'b'; t[i(4, 0)] = 's';
  const h = damaBotSec(t, 'b', 'orta', tohumlu(3))!;
  assert.equal(h.al.length, 2);
});

sina('bot oyunları biter, zor kolayı çoğunlukla yener', () => {
  let zor = 0, bitti = 0;
  const N = 4;
  for (let o = 0; o < N; o++) {
    const rng = tohumlu(o * 13 + 1);
    let d = damaMotor.elBaslat({ oyuncular: [{ id: 'z' }, { id: 'k' }], elNo: 1, baslayan: o % 2, rng }) as DamaDurum;
    for (let n = 0; n < 400 && !d.sonuc; n++) {
      const kim = d.oyuncular[d.sira === 'b' ? 0 : 1];
      const h = damaMotor.botHamle({ ...d, zorluk: kim === 'z' ? 'zor' : 'kolay' }, kim, rng)!;
      const r = damaMotor.uygula(d, kim, h, rng);
      assert(!('hata' in r), JSON.stringify(r));
      d = r.durum as DamaDurum;
    }
    if (d.sonuc) bitti++;
    if (d.sonuc?.kazananlar[0] === 'z') zor++;
  }
  console.log(`    ${bitti}/${N} bitti, zor bot ${zor} kazandı`);
  assert(zor >= N * 0.6);
});

console.log(`\nTAMAM: ${adet} sınama`);
