// Ateş ve Su yan bölümlerini üretir, çözücüyle doğrular ve veri/atessu/yan/ altına yazar; dizin dosyasını yeniden kurar.
//   node scripts/atessu-yan-uret.mjs [adet=140] [ilkTohum=1]
import { register } from 'tsx/esm/api';
import { mkdirSync, readdirSync, writeFileSync } from 'fs';
import { execFileSync } from 'child_process';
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
// dizin ve bölge parçaları (sayfalı yükleme) yeniden kurulur
execFileSync(process.execPath, ['scripts/atessu-dizin.mjs'], { stdio: 'inherit' });
const dosyalar = readdirSync(dir).filter((f) => f.endsWith('.json'));
console.log(`bitti: ${yazilan} yazıldı, dizinde ${dosyalar.length}`);
