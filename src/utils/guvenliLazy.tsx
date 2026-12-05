import React from 'react';

/** React.lazy sarmalayıcı: parça yüklenemezse (ağ kopması, eski sürüm) bir kez sayfayı yeniler. */
export function guvenliLazy<T extends React.ComponentType<any>>(yukle: () => Promise<{ default: T }>) {
  const dene = (n: number): Promise<{ default: T }> => yukle().catch((e) => (n > 0 ? new Promise((r) => setTimeout(r, 600)).then(() => dene(n - 1)) : Promise.reject(e)));
  return React.lazy(() => dene(2).then((m) => {
    if (!m?.default) throw new Error('parça boş');
    try { sessionStorage.removeItem('parca_yenile'); } catch { /* yok */ }
    return m;
  }).catch((e) => {
    const k = 'parca_yenile';
    try {
      if (navigator.onLine && !sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); location.reload(); }
    } catch { /* yok */ }
    throw e;
  }));
}
