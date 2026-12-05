/**
 * Site izleme işaretçisi: sayfa görüntüleme, nabız (her 60 sn, sekme görünürken), sayfa hızı (LCP/FCP/TTFB/CLS) ve JS hataları.
 * Sunucu: sunucu/izleme.ts (/api/izle). Bulut (edge) kipinde bu uç yok; sessizce geçilir. Kişisel veri gönderilmez.
 */
import { safeJsonFetch } from './api';
import { bulutMu } from './bulut';
import { soyYol } from '../vitrin/yol';

const oturum = (() => {
  try { let o = sessionStorage.getItem('izle-oturum'); if (!o) { o = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('izle-oturum', o); } return o; }
  catch { return Math.random().toString(36).slice(2); }
})();
const gonder = (govde: Record<string, unknown>) => {
  if (bulutMu()) return;
  void safeJsonFetch('/api/izle', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ oturum, yol: soyYol(), ...govde }), keepalive: true });
};

let sonYol = '';
const sayfaBak = () => { const y = soyYol(); if (y !== sonYol) { sonYol = y; gonder({ tur: 'sayfa' }); } };

export function izlemeBaslat() {
  if (typeof window === 'undefined' || bulutMu()) return;
  sayfaBak();
  for (const ad of ['pushState', 'replaceState'] as const) {
    const asil = history[ad].bind(history);
    history[ad] = (...a: Parameters<History['pushState']>) => { asil(...a); setTimeout(sayfaBak, 0); };
  }
  addEventListener('popstate', () => setTimeout(sayfaBak, 0));
  setInterval(() => { if (document.visibilityState === 'visible') gonder({ tur: 'nabiz' }); }, 60_000);

  // Sayfa hızı
  let lcp = 0, cls = 0, fcp = 0;
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
  } catch { /* eski tarayıcı */ }
  let gitti = false;
  const perf = () => {
    if (gitti) return; gitti = true;
    const n = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    gonder({ tur: 'perf', lcp: Math.round(lcp), fcp: Math.round(fcp), cls: Math.round(cls * 1000) / 1000, ttfb: n ? Math.round(n.responseStart) : null, yukleme: n ? Math.round(n.loadEventEnd || n.domContentLoadedEventEnd) : null });
  };
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') perf(); });
  setTimeout(perf, 15_000);

  let hataSay = 0;
  addEventListener('error', (e) => { if (hataSay++ < 5) gonder({ tur: 'hata', mesaj: `${e.message} @ ${(e.filename || '').split('/').pop()}:${e.lineno}` }); });
  addEventListener('unhandledrejection', (e) => { if (hataSay++ < 5) gonder({ tur: 'hata', mesaj: String((e.reason as Error)?.message || e.reason).slice(0, 200) }); });
}
