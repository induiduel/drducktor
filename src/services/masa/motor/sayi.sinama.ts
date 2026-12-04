/** Sayı Tahmin motoru sınaması: `npx tsx src/services/masa/motor/sayi.sinama.ts` */
import assert from 'node:assert/strict';
import type { Rng } from '../tipler';
import { sayiBotTahmin, sayiMotor, type SayiDurum } from './sayi';

let adet = 0;
const sina = (ad: string, f: () => void) => { f(); adet++; console.log(`  ✓ ${ad}`); };
const tohumlu = (t: number): Rng => () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const uygula = (d: SayiDurum, o: string, h: unknown) => { const r = sayiMotor.uygula(d, o, h, tohumlu(1)); if ('hata' in r) throw new Error(r.hata); return r.durum as SayiDurum; };
const hazir = () => {
  let d = sayiMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng: tohumlu(1), ayar: {} as never }) as SayiDurum;
  d = uygula(d, 'a', { t: 'sec', sayi: '1234' });
  d = uygula(d, 'b', { t: 'sec', sayi: '5678' });
  return d;
};

sina('aynı sayı iki kez tahmin edilemez; rakibin denediği sayı denenebilir', () => {
  let d = hazir();
  d = uygula(d, 'a', { t: 'tahmin', sayi: '9876' });
  d = uygula(d, 'b', { t: 'tahmin', sayi: '9876' });
  const r = sayiMotor.uygula(d, 'a', { t: 'tahmin', sayi: '9876' }, tohumlu(1));
  assert('hata' in r && /zaten/.test(r.hata));
});

sina('kolay bot hiçbir zaman aynı sayıyı yinelemez', () => {
  for (let tohum = 1; tohum < 40; tohum++) {
    const rng = tohumlu(tohum);
    let d: SayiDurum = { ...hazir(), zorluk: 'kolay' };
    for (let i = 0; i < 30 && !d.sonuc; i++) {
      const kim = d.oyuncular[d.sira];
      const r = sayiMotor.uygula(d, kim, { t: 'tahmin', sayi: sayiBotTahmin(d, kim, rng) }, rng);
      assert(!('hata' in r), 'hata' in r ? r.hata : '');
      d = r.durum as SayiDurum;
    }
  }
});

console.log(`Sayı: ${adet} sınama geçti.`);
