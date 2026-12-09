/**
 * Senaryo test bölümleri denetleyicisi (kısa çıktı).
 *   npx tsx scripts/atessu2-senaryo-denetle.ts            bütün test bölümleri
 *   npx tsx scripts/atessu2-senaryo-denetle.ts test1      yalnız bunlar
 *   npx tsx scripts/atessu2-senaryo-denetle.ts --ciz test1  derlenen ızgarayı yazdır
 *   npx tsx scripts/atessu2-senaryo-denetle.ts --iz test1   çözüm betiğini adım adım izle
 *   npx tsx scripts/atessu2-senaryo-denetle.ts --dosya yol.json [--ciz] [--iz]
 *       henüz listeye eklenmemiş bir senaryoyu JSON dosyasından denetle (taslak aşaması)
 *   … --kati   tasarım uyarılarını da hata say (yeni bölümler için zorunlu; --dosya ile kendiliğinden açık)
 * Çıkış kodu: hata varsa 1.
 */
import { readFileSync } from 'node:fs';
import { TEST_SENARYOLARI } from '../src/atessu2/tasarim/senaryolar';
import { denetleSenaryo } from '../src/atessu2/tasarim/senaryoDenetim';
import { senaryoDerle } from '../src/atessu2/tasarim/senaryoDerle';

import type { Senaryo } from '../src/atessu2/tasarim/senaryoSemasi';

const ham = process.argv.slice(2);
const bayrak = (ad: string): boolean => ham.includes(ad);
const dosyaYeri = ham.indexOf('--dosya');
const dosya = dosyaYeri >= 0 ? ham[dosyaYeri + 1] : null;
const adlar = ham.filter((a, i) => !a.startsWith('--') && !(dosyaYeri >= 0 && i === dosyaYeri + 1));

let hedef: Senaryo[];
if (dosya) {
  try { hedef = [JSON.parse(readFileSync(dosya, 'utf8')) as Senaryo]; }
  catch (e) { console.error(`senaryo dosyası okunamadı (${dosya}): ${(e as Error).message}`); process.exit(1); }
} else {
  hedef = adlar.length ? TEST_SENARYOLARI.filter((s) => adlar.includes(s.id)) : TEST_SENARYOLARI;
  if (adlar.length && !hedef.length) { console.error('senaryo yok:', adlar.join(', ')); process.exit(1); }
}

const ciz = bayrak('--ciz'), izle = bayrak('--iz');
const kati = bayrak('--kati') || !!dosya;
if ((ciz || izle) && hedef.length !== 1) { console.error('--ciz ve --iz tek bir senaryoyla kullanılır'); process.exit(1); }

if (ciz) {
  // sütun cetveli: koordinat saymayı kolaylaştırır (onlar ve birler basamağı)
  const harita = senaryoDerle(hedef[0]).bolum.harita;
  const gen = harita[0].length;
  console.log('    ' + Array.from({ length: gen }, (_, x) => (x % 10 === 0 ? String(Math.floor(x / 10) % 10) : ' ')).join(''));
  console.log('    ' + Array.from({ length: gen }, (_, x) => String(x % 10)).join(''));
  harita.forEach((satir, y) => console.log(`${String(y).padStart(3)} ${satir}`));
  if (!izle) process.exit(0);
}

let hata = 0, uyari = 0;
for (const s of hedef) {
  const d = denetleSenaryo(s, izle ? (satir) => console.log(satir) : undefined);
  const gecti = d.tamam && (!kati || !d.uyarilar.length);
  const ek = [...d.hatalar.map((h) => '✗ ' + h), ...d.uyarilar.map((h) => (kati ? '✗ ' : '! ') + h)];
  console.log(`${gecti ? '✓' : '✗'} ${s.id.padEnd(7)} ${s.zorluk.padEnd(6)} ${String(d.gen).padStart(3)}×${String(d.yuk).padEnd(3)} kat ${s.katlar.length} grup ${d.olcum.grup} dönüş ${d.olcum.donus} ortak ${d.olcum.isbirligi} gerçek ${d.olcum.gercek} süre ${d.sure}sn elmas ${d.elmas}${ek.length ? '\n    ' + ek.join('\n    ') : ''}`);
  if (!gecti) hata++;
  uyari += d.uyarilar.length;
}
console.log(`${hedef.length - hata}/${hedef.length} test bölümü geçti${uyari && !kati ? ` · ${uyari} tasarım uyarısı (! ile işaretli; --kati ile hata sayılır)` : ''}`);
process.exit(hata ? 1 : 0);
