/**
 * Ateş ve Su FPS kaydedici (gerçek cihaz ölçümü). Adrese bir kez ?perf eklenince açılır ve açık kalır (main.tsx kalıcı
 * ayara yazar; yönlendirmede kaybolmaz). ?perf=0 kapatır.
 * - Her saniye bir örnek: fps, p95 kare süresi, en uzun kare, takılma (>50 ms) sayısı.
 * - Örnek bağlama göre kümelenir: mod (tam ekran / normal), pencere (CSS boyutu @ dpr, yön), durum (oynuyor / menü / arka),
 *   bölüm, tema, tuval boyutu, kalite kademesi. Her küme için ortalama/en düşük fps, toplam süre ve takılma tutulur.
 * - Konsol kaydı: console.log/warn/error, yakalanmamış hata ve söz reddi zaman damgasıyla (son 300) saklanır.
 * - Rapor her 15 sn'de (ve sayfa gizlenince) sunucuya gönderilir: /api/atessu-fps → data/atessu-fps.jsonl.
 * Konsoldan: atessuFps.tablo() (küme ortalamaları), atessuFps.rapor() (tüm JSON), atessuFps.indir(), atessuFps.sifirla().
 */
type Kume = { mod: string; pencere: string; durum: string; bolum: string; tema: string; tuval: string; kalite: string; sn: number; kare: number; fpsTop: number; fpsMin: number; p95Top: number; enUzun: number; takilma: number };
type Baglam = Omit<Kume, 'sn' | 'kare' | 'fpsTop' | 'fpsMin' | 'p95Top' | 'enUzun' | 'takilma'>;

const acik = typeof location !== 'undefined' && ((new URLSearchParams(location.search).has('perf') && new URLSearchParams(location.search).get('perf') !== '0') || (() => { try { return localStorage.getItem('atessu-perf') === '1'; } catch { return false; } })());
const oturum = Math.random().toString(36).slice(2, 10);
const kumeler = new Map<string, Kume>();
const konsol: [number, string, string][] = [];
const bas = typeof performance !== 'undefined' ? performance.now() : 0;
let toplamKare = 0, toplamSn = 0, toplamTakilma = 0;
let gonderilen = 0;

function konsolYakala() {
  for (const d of ['log', 'warn', 'error'] as const) {
    const eski = console[d].bind(console);
    console[d] = (...a: unknown[]) => {
      try { konsol.push([Math.round(performance.now() - bas), d, a.map((v) => (v instanceof Error ? `${v.message} ${v.stack?.split('\n')[1] ?? ''}` : typeof v === 'string' ? v : JSON.stringify(v))).join(' ').slice(0, 300)]); if (konsol.length > 300) konsol.shift(); } catch { /* döngüsel nesne */ }
      eski(...a);
    };
  }
  addEventListener('error', (e) => { konsol.push([Math.round(performance.now() - bas), 'hata', `${e.message} @${e.filename?.split('/').pop()}:${e.lineno}`]); });
  addEventListener('unhandledrejection', (e) => { konsol.push([Math.round(performance.now() - bas), 'red', String(e.reason?.message ?? e.reason).slice(0, 300)]); });
}

export function fpsKayitAcik() { return acik; }

/** Bir saniyelik ölçüm kümesine eklenir (perfKare her saniye çağırır). */
export function fpsOrnek(kareSay: number, p95: number, enUzun: number, takilma: number, b: Baglam) {
  if (!acik) return;
  const a = `${b.mod}|${b.pencere}|${b.durum}|${b.bolum}|${b.tuval}|${b.kalite}`;
  let k = kumeler.get(a);
  if (!k) { k = { ...b, sn: 0, kare: 0, fpsTop: 0, fpsMin: Infinity, p95Top: 0, enUzun: 0, takilma: 0 }; kumeler.set(a, k); }
  k.sn++; k.kare += kareSay; k.fpsTop += kareSay; k.fpsMin = Math.min(k.fpsMin, kareSay); k.p95Top += p95; k.enUzun = Math.max(k.enUzun, enUzun); k.takilma += takilma;
  toplamKare += kareSay; toplamSn++; toplamTakilma += takilma;
}

const yuvarla = (n: number) => Math.round(n * 10) / 10;
export function fpsRapor() {
  const liste = [...kumeler.values()].map((k) => ({ mod: k.mod, pencere: k.pencere, durum: k.durum, bolum: k.bolum, tema: k.tema, tuval: k.tuval, kalite: k.kalite, sn: k.sn, ortFps: yuvarla(k.fpsTop / k.sn), minFps: k.fpsMin, ortP95: yuvarla(k.p95Top / k.sn), enUzun: Math.round(k.enUzun), takilma: k.takilma }))
    .sort((x, y) => y.sn - x.sn);
  // Mod başına özet: tam ekran ile normal arasındaki farkı tek bakışta gösterir
  const modOzet: Record<string, { sn: number; ortFps: number; takilmaDk: number }> = {};
  for (const k of kumeler.values()) { const m = (modOzet[`${k.mod} · ${k.durum}`] ??= { sn: 0, ortFps: 0, takilmaDk: 0 }); m.ortFps += k.fpsTop; m.sn += k.sn; m.takilmaDk += k.takilma; }
  for (const m of Object.values(modOzet)) { m.ortFps = yuvarla(m.ortFps / m.sn); m.takilmaDk = yuvarla((m.takilmaDk / m.sn) * 60); }
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    oturum, surum: (import.meta as { env?: Record<string, string> }).env?.VITE_SURUM ?? '', ua: navigator.userAgent, cekirdek: navigator.hardwareConcurrency, bellek: nav.deviceMemory ?? null,
    ekran: `${screen.width}×${screen.height}@${devicePixelRatio}`, gpu: gpuAdi(),
    genel: { sn: toplamSn, ortFps: toplamSn ? yuvarla(toplamKare / toplamSn) : 0, takilma: toplamTakilma },
    modOzet, kumeler: liste, konsol: konsol.slice(-150),
  };
}

let gpuBellek: string | null = null;
function gpuAdi() {
  if (gpuBellek !== null) return gpuBellek;
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const e = gl?.getExtension('WEBGL_debug_renderer_info');
    gpuBellek = e && gl ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { gpuBellek = ''; }
  return gpuBellek;
}

function gonder() {
  if (!toplamSn || toplamSn === gonderilen) return;
  gonderilen = toplamSn;
  try {
    const govde = JSON.stringify(fpsRapor());
    const blob = new Blob([govde], { type: 'application/json' });
    if (!navigator.sendBeacon?.('/api/atessu-fps', blob)) void fetch('/api/atessu-fps', { method: 'POST', body: govde, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => undefined);
  } catch { /* ağ yok */ }
}

if (acik && typeof window !== 'undefined') {
  konsolYakala();
  setInterval(gonder, 15000);
  addEventListener('visibilitychange', () => { if (document.hidden) gonder(); });
  addEventListener('pagehide', gonder);
  (window as unknown as { atessuFps: unknown }).atessuFps = {
    rapor: fpsRapor,
    tablo: () => { const r = fpsRapor(); console.table(r.modOzet); console.table(r.kumeler); return r.genel; },
    indir: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(fpsRapor(), null, 2)], { type: 'application/json' })); a.download = `atessu-fps-${oturum}.json`; a.click(); },
    sifirla: () => { kumeler.clear(); konsol.length = 0; toplamKare = toplamSn = toplamTakilma = 0; },
    gonder,
  };
}
