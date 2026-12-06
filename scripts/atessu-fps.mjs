// Ateş ve Su kare süresi ölçümü (Faz 0 "önce ölç"): her bölgeden bir bölüm gerçek çizimle oynatılır.
//   node scripts/atessu-fps.mjs [--kare 300] [--kalite gorsel|dengeli|performans] [--profil masaustu|mobil|telefon|tablet|hepsi] [--esik 33] [--json cikti.json]
// Profiller: masaustu (1280×720 çizim alanı, dpr 2) ve mobil (444×259, dpr 1.25, dokunmatik, CPU 4× yavaş: orta/düşük Android).
// "iş" = bir karede fizik + canlandırma + çizim komutlarının ana iş parçacığı (CPU) süresi (ms); GPU'suz kipte raster de dahil.
// "kare" = gerçek kare aralığı (rAF): GPU yükü dahil, ekran yenilemesiyle (16,7 ms) sınırlı.
// --gpusuz: GPU'suz (yazılım) çizim. --esik verilirse herhangi bir bölgede iş p95 > eşik ise çıkış kodu 1 (yayın kapısı olarak kullanılabilir).
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const arg = (ad, varsay) => { const i = process.argv.indexOf('--' + ad); return i > 0 ? process.argv[i + 1] : varsay; };
const KALITE = arg('kalite', ''), // boşsa cihazın varsayılan kademesi
  KARE = Number(arg('kare', 300)), PROFIL = arg('profil', 'hepsi'), ESIK = arg('esik') ? Number(arg('esik')) : null, JSONA = arg('json');
const PORT = 5193;
const PROFILLER = {
  masaustu: { gen: 1280, yuk: 720, dpr: 2, dokun: false, cpu: 1 },
  mobil: { gen: 444, yuk: 259, dpr: 1.25, dokun: true, cpu: 4 },
  telefon: { gen: 812, yuk: 375, dpr: 3, dokun: true, cpu: 4 }, // yatay telefon, gerçek ekran yoğunluğu
  tablet: { gen: 1180, yuk: 820, dpr: 2, dokun: true, cpu: 4 },
};

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--bypass-lock', '--logLevel', 'error'], { stdio: ['ignore', 'pipe', 'inherit'], detached: true });
const kapat = () => { try { process.kill(-vite.pid); } catch { /* zaten kapalı */ } }; // npx + vite süreç grubunu birlikte kapat
process.on('exit', kapat);
const adres = `http://localhost:${PORT}/sinama/atessu-fps.html`;
for (let i = 0; ; i++) { try { if ((await fetch(adres)).ok) break; } catch { /* henüz açılmadı */ } if (i > 120) throw new Error('vite açılmadı'); await new Promise((r) => setTimeout(r, 500)); }

// Varsayılan: donanım GPU'su (ANGLE/EGL; telefonlar da Canvas'ı GPU ile çizer). --gpusuz: yazılım çizici (SwiftShader)
const GPUSUZ = process.argv.includes('--gpusuz');
const tarayici = await chromium.launch({ args: GPUSUZ ? ['--disable-gpu'] : ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
{ const p0 = await tarayici.newPage(); console.log('çizici:', await p0.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'); if (!g) return 'WebGL yok'; const e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); })); await p0.close(); }
const hepsi = {};
let kotu = 0;
for (const [ad, p] of Object.entries(PROFILLER)) {
  if (PROFIL !== 'hepsi' && PROFIL !== ad) continue;
  const bag = await tarayici.newContext({ viewport: { width: Math.max(p.gen, 400), height: p.yuk + 400 }, deviceScaleFactor: p.dpr, hasTouch: p.dokun, isMobile: false });
  const sayfa = await bag.newPage();
  sayfa.on('pageerror', (e) => console.error('sayfa hatası:', e.message));
  if (p.cpu > 1) { const cdp = await bag.newCDPSession(sayfa); await cdp.send('Emulation.setCPUThrottlingRate', { rate: p.cpu }); }
  await sayfa.goto(`${adres}?kare=${KARE}${GPUSUZ ? '&bosalt' : ''}&kalite=${KALITE}&gen=${p.gen}&yuk=${p.yuk}`);
  await sayfa.waitForFunction(() => window.__fps, null, { timeout: 30 * 60 * 1000, polling: 1000 });
  const s = await sayfa.evaluate(() => window.__fps);
  hepsi[ad] = s;
  console.log(`\n■ ${ad}${KALITE ? ' / ' + KALITE : ''} (${p.gen}×${p.yuk} @${p.dpr}${p.cpu > 1 ? `, CPU ${p.cpu}× yavaş` : ''}${p.dokun ? ', dokunmatik' : ''}) — ms`);
  console.log('bölge       bölüm                     çözüm  iş p50  iş p95  fizik p95  çizim p95  kare p95  en çok  iş en çok  >50ms  açılış kareleri');
  for (const r of s) {
    const asti = ESIK !== null && r.isP95 > ESIK;
    if (asti) kotu++;
    console.log(`${r.bolge.padEnd(11)} ${r.bolum.slice(0, 25).padEnd(25)} ${r.cozum ? 'var  ' : 'yok  '}  ${r.isP50.toFixed(1).padStart(6)}  ${r.isP95.toFixed(1).padStart(6)}  ${r.fizikP95.toFixed(2).padStart(9)}  ${r.cizP95.toFixed(1).padStart(9)}  ${r.p95.toFixed(1).padStart(8)}  ${r.enCok.toFixed(0).padStart(6)}  ${r.isEnCok.toFixed(0).padStart(9)}  ${String(r.takilma).padStart(5)}  ${r.ilk.map((v) => v.toFixed(0)).join('/')}${asti ? '  ✗ eşik' : ''}`);
  }
  const is = s.map((r) => r.isP95).sort((a, b) => a - b);
  const tak = s.reduce((a, r) => a + r.takilma, 0);
  console.log(`takılma (>50 ms iş): ${tak} kare, en uzun ${Math.max(...s.map((r) => r.isEnCok)).toFixed(0)} ms`);
  console.log(`özet: iş p95 ortanca ${is[Math.floor(is.length / 2)]?.toFixed(1)} ms, en kötü ${is.at(-1)?.toFixed(1)} ms (${s.find((r) => r.isP95 === is.at(-1))?.bolge})`);
  await bag.close();
}
await tarayici.close();
kapat();
if (JSONA) writeFileSync(JSONA, JSON.stringify(hepsi, null, 2));
if (kotu) { console.error(`✗ ${kotu} ölçüm eşiği (${ESIK} ms) aştı`); process.exit(1); }
process.exit(0);
