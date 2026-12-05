// Ateş ve Su yan bölümlerini üretir, çözücüyle doğrular ve veri/atessu/yan/ altına yazar; dizin dosyasını yeniden kurar.
//   node scripts/atessu-yan-uret.mjs [adet=140] [ilkTohum=1] [iş=8]
// Kimlikler kalıcıdır (oyuncu ilerlemesi kimliğe bağlı): tohum t → yan-<tema>-t, tema = ['orman','kuru','magara'][t % 3].
// Kademe tohumdan gelir (atesSuUretec.kademeOf). Tohumlar `iş` alt sürece bölünür; sonuç belirlenimcidir (çözücü düğüm sınırlı).
import { register } from 'tsx/esm/api';
import { mkdirSync, writeFileSync } from 'fs';
import { execFileSync, spawn } from 'child_process';

const TEMALAR = ['orman', 'kuru', 'magara'];
const dir = 'veri/atessu/yan';

if (process.env.YAN_ALT) {
  // alt süreç: virgüllü tohum listesi; her satırda bir ölçüm (JSON)
  register();
  const { yanBolumUret } = await import('../src/services/masa/motor/atesSuUretec.ts');
  const { bolumJson } = await import('../src/services/masa/motor/atesSuDuzenle.ts');
  for (const t of process.env.YAN_ALT.split(',').map(Number)) {
    const tema = TEMALAR[t % 3];
    const u = yanBolumUret(t, tema);
    if (!u) { console.log(JSON.stringify({ tohum: t, hata: true })); continue; }
    writeFileSync(`${dir}/${u.bolum.id}.json`, bolumJson({ ...u.bolum, zorluk: u.zorluk }));
    console.log(JSON.stringify({ tohum: t, id: u.bolum.id, kademe: u.kademe, zorluk: u.zorluk, dugum: u.dugum, hamle: u.hamle }));
  }
  process.exit(0);
}

const adet = Number(process.argv[2] || 140), ilk = Number(process.argv[3] || 1), is = Number(process.argv[4] || 8);
mkdirSync(dir, { recursive: true });
const tohumlar = Array.from({ length: adet }, (_, i) => ilk + i);
const paylar = Array.from({ length: is }, (_, i) => tohumlar.filter((_, j) => j % is === i)).filter((p) => p.length);
const sonuclar = [];
await Promise.all(paylar.map((p) => new Promise((tamam) => {
  const c = spawn(process.execPath, [process.argv[1]], { env: { ...process.env, YAN_ALT: p.join(',') }, stdio: ['ignore', 'pipe', 'inherit'] });
  let tampon = '';
  c.stdout.on('data', (v) => {
    tampon += v;
    const satirlar = tampon.split('\n'); tampon = satirlar.pop();
    for (const s of satirlar) if (s.trim()) { const o = JSON.parse(s); sonuclar.push(o); console.log(`${sonuclar.length}/${adet}`, s); }
  });
  c.on('close', tamam);
})));
const hatali = sonuclar.filter((o) => o.hata);
if (hatali.length) console.error('üretilemeyen tohumlar:', hatali.map((o) => o.tohum).join(', '));
// dizin ve bölge parçaları (sayfalı yükleme) yeniden kurulur
execFileSync(process.execPath, ['scripts/atessu-dizin.mjs'], { stdio: 'inherit' });
console.log(`bitti: ${sonuclar.length - hatali.length} yazıldı`);
