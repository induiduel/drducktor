import React from 'react';

/** React.lazy sarmalayıcı: parça yüklenemezse (ağ kopması, eski sürüm) bir kez sayfayı yeniler. */
export function guvenliLazy<T extends React.ComponentType<any>>(yukle: () => Promise<{ default: T }>) {
  return React.lazy(() => yukle().then((m) => {
    if (!m?.default) throw new Error('parça boş');
    return m;
  }).catch((e) => {
    const k = 'parca_yenile';
    try {
      if (navigator.onLine && !sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); location.reload(); }
    } catch { /* yok */ }
    throw e;
  }));
}
