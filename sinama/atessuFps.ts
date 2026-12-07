/**
 * Ateş ve Su kare süresi ölçümü: her bölgeden bir bölüm, kayıtlı çözümüyle (yoksa boşta) oynatılır; her karede
 * fizik (1 adım), canlandırma ve gerçek oyun çizimi (oyunCizimi.ciz) çalışır. Süreler window.__fps'e yazılır.
 * Adres: /sinama/atessu-fps.html?kare=300&gen=444&yuk=259
 */
import '../src/styles/arayuz/jetonlar.css';
import { oyunCizimi } from '../src/components/masa/atessu/AtesSuMasa';
import { kaliteAyarla, type Kademe } from '../src/components/masa/atessu/atesSuKalite';
import { adim, hazirla, yeniDunya } from '../src/services/masa/motor/atesSuFizik';
import { cozumGirdileri } from '../src/services/masa/motor/atesSuOyna';
import type { AtesSuBolum } from '../src/services/masa/motor/atesSuBolumler';

const q = new URLSearchParams(location.search);
const KARE = Number(q.get('kare') || 300), GEN = Number(q.get('gen') || 444), YUK = Number(q.get('yuk') || 259);
if (q.get('kalite')) kaliteAyarla(q.get('kalite') as Kademe, false);
const BOSALT = q.has('bosalt'); // GPU'suz ölçümde rasteri iş süresine kat
const tuval = document.getElementById('t') as HTMLCanvasElement;
tuval.style.width = GEN + 'px'; tuval.style.height = YUK + 'px';

const dosyalar = import.meta.glob('../veri/atessu/*/*.json', { eager: true, import: 'default' }) as Record<string, AtesSuBolum>;
const bolge = new Map<string, [string, AtesSuBolum]>();
for (const [yol, b] of Object.entries(dosyalar).sort(([a], [c]) => a.localeCompare(c))) {
  const ad = yol.split('/').at(-2)!;
  if (!bolge.has(ad) || (!bolge.get(ad)![1].cozum?.length && b.cozum?.length)) bolge.set(ad, [yol.split('/').at(-1)!.replace('.json', ''), b]);
}

const yuzdelik = (l: number[], p: number) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const kareBekle = () => new Promise<number>((r) => requestAnimationFrame(r));

type Sonuc = { bolge: string; bolum: string; cozum: boolean; p50: number; p95: number; enCok: number; fizikP95: number; cizP95: number; isP50: number; isP95: number; fps: number; isEnCok: number; takilma: number; ilk: number[] };
async function olc(ad: string, id: string, b: AtesSuBolum): Promise<Sonuc> {
  const h = hazirla(b), d = yeniDunya(h), renk = oyunCizimi.renkOku(), anim = oyunCizimi.yeniAnim();
  const girdi = cozumGirdileri(b);
  const toplam: number[] = [], fizik: number[] = [], ciz: number[] = [], is: number[] = [], ilk: number[] = [];
  let onceki = await kareBekle();
  const x = tuval.getContext('2d');
  for (let k = 0; k < KARE + 20; k++) {
    const t0 = performance.now();
    const g = girdi?.[k % girdi.length] ?? [0, 0];
    adim(h, d, { ates: g[0], su: g[1] });
    const t1 = performance.now();
    oyunCizimi.animYurut(anim, d, 1 / 60, h);
    oyunCizimi.ciz(tuval, h, d, renk, t1 / 1000, anim, 1 / 60);
    if (BOSALT) x?.getImageData(0, 0, 1, 1); // yalnız GPU'suz kipte: çizim süresi gerçek olsun (GPU'da geri okuma kendisi duraklatır)
    const t2 = performance.now();
    const simdi = await kareBekle();
    if (k < 5) ilk.push(t2 - t0); // açılış kareleri: katman/önbellek üretimi (takılma kaynağı)
    if (k >= 20) { fizik.push(t1 - t0); ciz.push(t2 - t1); is.push(t2 - t0); toplam.push(simdi - onceki); } // ilk 20 kare ısınma (önbellekler)
    onceki = simdi;
  }
  const p50 = yuzdelik(toplam, 0.5);
  return { bolge: ad, bolum: id, cozum: !!girdi, p50, p95: yuzdelik(toplam, 0.95), enCok: Math.max(...toplam), fizikP95: yuzdelik(fizik, 0.95), cizP95: yuzdelik(ciz, 0.95), isP50: yuzdelik(is, 0.5), isP95: yuzdelik(is, 0.95), isEnCok: Math.max(...is), takilma: is.filter((v) => v > 50).length, ilk, fps: 1000 / p50 };
}

(async () => {
  const sonuc: Sonuc[] = [];
  const o = document.getElementById('o')!;
  const yalniz = q.get('bolge');
  for (const [ad, [id, b]] of bolge) {
    if (yalniz && ad !== yalniz) continue;
    try { sonuc.push(await olc(ad, id, b)); } catch (e) { console.error(ad, e); }
    o.textContent = sonuc.map((s) => `${s.bolge.padEnd(10)} p50 ${s.p50.toFixed(1)} p95 ${s.p95.toFixed(1)} ms`).join('\n');
  }
  (window as unknown as { __fps: Sonuc[] }).__fps = sonuc;
})();
