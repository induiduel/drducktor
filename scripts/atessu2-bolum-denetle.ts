/**
 * Ateş ve Su 2 bölüm denetleyicisi (ajanlar için kısa çıktı).
 *   npx tsx scripts/atessu2-bolum-denetle.ts                 bütün bölümler + zorluk dağılımı
 *   npx tsx scripts/atessu2-bolum-denetle.ts orman2 vadi1    yalnız bunlar
 *   npx tsx scripts/atessu2-bolum-denetle.ts --tarif '{"id":"x","ad":"X","tema":"orman","zorluk":"orta","parcalar":["sivilar","plaka"]}'
 *   npx tsx scripts/atessu2-bolum-denetle.ts --parcalar      parça kataloğu (ad · zorluk · etiketler · açıklama)
 *   npx tsx scripts/atessu2-bolum-denetle.ts --ciz orman2    derlenen ızgarayı yazdırır
 * Çıkış kodu: hata varsa 1.
 */
import { BOLUM_TARIFLERI } from '../src/atessu2/tasarim/bolumTarifleri';
import { denetle } from '../src/atessu2/tasarim/denetim';
import { derle, type BolumTarifi } from '../src/atessu2/tasarim/derle';
import { PARCALAR } from '../src/atessu2/tasarim/parcalar';

const arg = process.argv.slice(2);
if (arg[0] === '--parcalar') {
  for (const [ad, p] of Object.entries(PARCALAR)) if (p.zorluk > 0) console.log(`${ad.padEnd(9)} z${p.zorluk}  [${p.etiket.join(',')}]  ${p.aciklama}`);
  process.exit(0);
}
if (arg[0] === '--ciz') {
  const t = BOLUM_TARIFLERI.find((x) => x.id === arg[1]);
  if (!t) { console.error('bölüm yok:', arg[1]); process.exit(1); }
  console.log(derle(t).bolum.harita.join('\n'));
  process.exit(0);
}
const hedef: BolumTarifi[] = arg[0] === '--tarif' ? [JSON.parse(arg[1]) as BolumTarifi] : arg.length ? BOLUM_TARIFLERI.filter((t) => arg.includes(t.id)) : BOLUM_TARIFLERI;
let hata = 0;
const say: Record<string, number> = {};
for (const t of hedef) {
  const s = denetle(t);
  say[t.zorluk] = (say[t.zorluk] ?? 0) + 1;
  console.log(`${s.tamam ? '✓' : '✗'} ${t.id.padEnd(10)} ${t.zorluk.padEnd(6)} puan ${String(s.puan).padEnd(4)} gen ${String(s.gen).padEnd(4)} süre ${String(s.sure).padEnd(3)}sn elmas ${s.elmas}${s.tamam ? '' : '\n    ' + s.hatalar.join('\n    ')}`);
  if (!s.tamam) hata++;
}
if (!arg.length) {
  const n = hedef.length, yuzde = (k: string) => Math.round(((say[k] ?? 0) / n) * 100);
  console.log(`dağılım: orta %${yuzde('orta')} · zor %${yuzde('zor')} · çok zor %${yuzde('cokZor')} · kolay %${yuzde('kolay')} (hedef: orta + zor karışık, az sayıda çok zor)`);
}
process.exit(hata ? 1 : 0);
