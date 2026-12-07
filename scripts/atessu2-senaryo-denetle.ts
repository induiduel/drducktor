/**
 * Senaryo test bölümleri denetleyicisi (kısa çıktı).
 *   npx tsx scripts/atessu2-senaryo-denetle.ts            bütün test bölümleri
 *   npx tsx scripts/atessu2-senaryo-denetle.ts test1      yalnız bunlar
 *   npx tsx scripts/atessu2-senaryo-denetle.ts --ciz test1  derlenen ızgarayı yazdır
 * Çıkış kodu: hata varsa 1.
 */
import { TEST_SENARYOLARI } from '../src/atessu2/tasarim/senaryolar';
import { denetleSenaryo } from '../src/atessu2/tasarim/senaryoDenetim';
import { senaryoDerle } from '../src/atessu2/tasarim/senaryoDerle';

const arg = process.argv.slice(2);
if (arg[0] === '--ciz') {
  const s = TEST_SENARYOLARI.find((x) => x.id === arg[1]);
  if (!s) { console.error('senaryo yok:', arg[1]); process.exit(1); }
  console.log(senaryoDerle(s).bolum.harita.join('\n'));
  process.exit(0);
}
const hedef = arg.length ? TEST_SENARYOLARI.filter((s) => arg.includes(s.id)) : TEST_SENARYOLARI;
let hata = 0;
for (const s of hedef) {
  const d = denetleSenaryo(s);
  console.log(`${d.tamam ? '✓' : '✗'} ${s.id.padEnd(7)} ${s.zorluk.padEnd(6)} ${String(d.gen).padStart(3)}×${String(d.yuk).padEnd(3)} kat ${s.katlar.length} grup ${d.olcum.grup} dönüş ${d.olcum.donus} ortak ${d.olcum.isbirligi} gerçek ${d.olcum.gercek} süre ${d.sure}sn elmas ${d.elmas}${d.tamam ? '' : '\n    ' + d.hatalar.join('\n    ')}`);
  if (!d.tamam) hata++;
}
console.log(`${hedef.length - hata}/${hedef.length} test bölümü geçti`);
process.exit(hata ? 1 : 0);
