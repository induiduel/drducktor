/** Çizgi Yarışı motoru sınaması: `npx tsx src/services/masa/motor/cizgi.sinama.ts` */
import assert from 'node:assert/strict';
import type { Rng } from '../tipler';
import { cizgiMotor, type CizgiDurum } from './cizgi';

const rng: Rng = () => 0.5;
let adet = 0;
const sina = (ad: string, f: () => void) => { f(); adet++; console.log(`  ✓ ${ad}`); };
const yeni = () => cizgiMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng, ayar: {} as never }) as CizgiDurum;

sina('teslim: sırası olmayan da teslim olabilir, rakip kazanır', () => {
  const d = yeni();
  const r = cizgiMotor.uygula(d, 'b', { t: 'teslim' }, rng);
  assert(!('hata' in r));
  const s = cizgiMotor.sonuc(r.durum);
  assert.deepEqual(s?.kazananlar, ['a']);
  assert(r.olaylar.some((o) => o.t === 'elBitti'));
  assert.equal(d.sonuc, null); // girdi değişmez
});

sina('teslim: masada olmayan teslim olamaz; el bittikten sonra hamle yok', () => {
  const d = yeni();
  assert('hata' in cizgiMotor.uygula(d, 'x', { t: 'teslim' }, rng));
  const r = cizgiMotor.uygula(d, 'a', { t: 'teslim' }, rng);
  assert(!('hata' in r));
  assert('hata' in cizgiMotor.uygula(r.durum, 'b', { t: 'zar' }, rng));
});

console.log(`Çizgi: ${adet} sınama geçti.`);
