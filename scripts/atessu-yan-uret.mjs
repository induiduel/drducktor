// Ateş ve Su yan bölümlerini üretir, çözücüyle doğrular ve veri/atessu/yan/ altına yazar; dizin dosyasını yeniden kurar.
//   node scripts/atessu-yan-uret.mjs [adet=140] [ilkTohum=1]
import { register } from 'tsx/esm/api';
import { mkdirSync, readdirSync, writeFileSync } from 'fs';
register();
const { yanBolumUret } = await import('../src/services/masa/motor/atesSuUretec.ts');
const { bolumJson } = await import('../src/services/masa/motor/atesSuDuzenle.ts');
const adet = Number(process.argv[2] || 140), ilk = Number(process.argv[3] || 1);
const TEMALAR = ['orman', 'kuru', 'magara'];
const dir = 'veri/atessu/yan';
mkdirSync(dir, { recursive: true });
let yazilan = 0;
for (let t = ilk; yazilan < adet && t < ilk + adet * 3; t++) {
  const tema = TEMALAR[t % 3];
  const u = yanBolumUret(t, tema);
  if (!u) { console.error(`tohum ${t}: atlandı`); continue; }
  writeFileSync(`${dir}/${u.bolum.id}.json`, bolumJson({ ...u.bolum, zorluk: u.zorluk }));
  yazilan++;
  if (yazilan % 10 === 0) console.log(`${yazilan}/${adet}`);
}
const dosyalar = readdirSync(dir).filter((f) => f.endsWith('.json')).sort((a, b) => a.localeCompare(b, 'tr', { numeric: true }));
const ad = (f) => 'y_' + f.replace(/\.json$/, '').replace(/[^a-zA-Z0-9]/g, '_');
writeFileSync('src/services/masa/motor/atesSuYanBolumler.ts',
  `// ÜRETİLDİ: node scripts/atessu-yan-uret.mjs — elle düzenleme\nimport type { AtesSuBolum } from './atesSuBolumler';\n` +
  dosyalar.map((f) => `import ${ad(f)} from '../../../../veri/atessu/yan/${f}';`).join('\n') +
  `\n\n/** Üreteçle üretilmiş, çözücüyle doğrulanmış yan bölümler (zorluk: 1–10) */\nexport const YAN_BOLUMLER: readonly (AtesSuBolum & { zorluk?: number })[] = ([\n` +
  dosyalar.map((f) => `  ${ad(f)},`).join('\n') + `\n] as unknown[]) as (AtesSuBolum & { zorluk?: number })[];\n`);
console.log(`bitti: ${yazilan} yazıldı, dizinde ${dosyalar.length}`);
