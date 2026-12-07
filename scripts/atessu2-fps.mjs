// Ateş ve Su 2 (PixiJS) kare hızı ölçümü: her bölüm betikli çözümüyle gerçek çizimle oynatılır.
//   node scripts/atessu2-fps.mjs [--kare 600] [--profil masaustu|mobil|telefon|tablet|hepsi] [--esik 16.7] [--json cikti.json] [--gpusuz] [--webgpu]
// Profiller atessu-fps.mjs ile aynıdır: mobil = 444×259 @1.25, dokunmatik, CPU 4× yavaş (orta/düşük Android);
// telefon = 812×375 @3 (yatay telefon, gerçek ekran yoğunluğu). Çizim her zaman tam DPR'dedir (kalite düşürülmez).
// "iş" = bir karede fizik + sahne güncelleme + Pixi çizim komutlarının ana iş parçacığı süresi (ms).
// "kare" = gerçek kare aralığı (rAF): GPU yükü dahil, ekran yenilemesiyle sınırlı.
// --esik verilirse herhangi bir bölümde iş p95 > eşik ise çıkış kodu 1.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const arg = (ad, varsay) => { const i = process.argv.indexOf('--' + ad); return i > 0 ? process.argv[i + 1] : varsay; };
const KARE = Number(arg('kare', 600)), PROFIL = arg('profil', 'hepsi'), ESIK = arg('esik') ? Number(arg('esik')) : null, JSONA = arg('json');
const PORT = 5196;
const BOLUM_SAYISI = 10;
const PROFILLER = {
  masaustu: { gen: 1280, yuk: 720, dpr: 2, dokun: false, cpu: 1 },
  mobil: { gen: 444, yuk: 259, dpr: 1.25, dokun: true, cpu: 4 },
  telefon: { gen: 812, yuk: 375, dpr: 3, dokun: true, cpu: 4 },
  tablet: { gen: 1180, yuk: 820, dpr: 2, dokun: true, cpu: 4 },
};

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--bypass-lock', '--logLevel', 'error'], { stdio: ['ignore', 'pipe', 'inherit'], detached: true });
const kapat = () => { try { process.kill(-vite.pid); } catch { /* zaten kapalı */ } };
process.on('exit', kapat);
const kok = `http://localhost:${PORT}/atessu2/`;
for (let i = 0; ; i++) { try { if ((await fetch(kok)).ok) break; } catch { /* henüz açılmadı */ } if (i > 120) throw new Error('vite açılmadı'); await new Promise((r) => setTimeout(r, 500)); }

const GPUSUZ = process.argv.includes('--gpusuz');
const tarayici = await chromium.launch({ args: GPUSUZ ? ['--disable-gpu'] : ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-unsafe-webgpu'] });
const hepsi = {};
let kotu = 0;
for (const [ad, p] of Object.entries(PROFILLER)) {
  if (PROFIL !== 'hepsi' && PROFIL !== ad) continue;
  const bag = await tarayici.newContext({ viewport: { width: p.gen, height: p.yuk }, deviceScaleFactor: p.dpr, hasTouch: p.dokun, isMobile: false });
  const satirlar = [];
  console.log(`\n■ ${ad} (${p.gen}×${p.yuk} @${p.dpr}${p.cpu > 1 ? `, CPU ${p.cpu}× yavaş` : ''}${p.dokun ? ', dokunmatik' : ''}) — ms`);
  console.log('bölüm       tuval        iş p50  iş p95  iş en çok  kare p50  kare p95  kare p99  >25ms  fps    çizici');
  for (let b = 0; b < BOLUM_SAYISI; b++) {
    const sayfa = await bag.newPage();
    sayfa.on('pageerror', (e) => console.error('sayfa hatası:', e.message));
    if (p.cpu > 1) { const cdp = await bag.newCDPSession(sayfa); await cdp.send('Emulation.setCPUThrottlingRate', { rate: p.cpu }); }
    await sayfa.goto(`${kok}?olc=${KARE}&bolum=${b}${process.argv.includes('--webgpu') ? '&webgpu' : ''}`);
    await sayfa.waitForFunction(() => window.__fps, null, { timeout: 10 * 60 * 1000, polling: 1000 });
    const s = await sayfa.evaluate(() => window.__fps);
    await sayfa.close();
    satirlar.push(s);
    const asti = ESIK !== null && s.isP95 > ESIK;
    if (asti) kotu++;
    console.log(`${s.bolum.padEnd(11)} ${(s.tuval.join('×')).padEnd(11)} ${s.isP50.toFixed(2).padStart(7)} ${s.isP95.toFixed(2).padStart(7)} ${s.isEnCok.toFixed(1).padStart(10)} ${s.kareP50.toFixed(1).padStart(9)} ${s.kareP95.toFixed(1).padStart(9)} ${s.kareP99.toFixed(1).padStart(9)} ${String(s.takilma).padStart(6)}  ${s.fps.toFixed(1).padStart(5)}  ${s.cizici}${asti ? '  ✗ eşik' : ''}`);
  }
  hepsi[ad] = satirlar;
  await bag.close();
}
await tarayici.close();
kapat();
if (JSONA) writeFileSync(JSONA, JSON.stringify(hepsi, null, 2));
if (kotu) { console.error(`✗ ${kotu} ölçüm eşiği (${ESIK} ms) aştı`); process.exit(1); }
process.exit(0);
