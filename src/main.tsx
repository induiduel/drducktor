import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/temel.css';
import './styles/arayuz/jetonlar.css';
import './styles/arayuz/bilesen.css';
import './styles/arayuz/gecis.css';
import './styles/arayuz/masa.css';
import './styles/arayuz/masa-kart.css';
import './styles/arayuz/masa-tahta.css';
import './styles/arayuz/masa-parti.css';
import { arayuzUygula, kayitliArayuz } from './temalar/arayuz';
import { izlemeBaslat } from './services/izle';

// Ateş ve Su FPS kaydedici: ?perf yönlendirmede kaybolmasın diye kalıcı ayara yazılır (?perf=0 kapatır)
try { const q = new URLSearchParams(location.search); if (q.has('perf')) localStorage.setItem('atessu-perf', q.get('perf') === '0' ? '0' : '1'); } catch { /* gizli kip */ }
arayuzUygula(kayitliArayuz());
izlemeBaslat();

// Yayından sonra açık kalmış sekme eski bir parçayı isteyip alamazsa (Vite önyükleme hatası): bir kez yenile, yeni sürüm gelsin.
// guvenliLazy ile aynı anahtar: başarılı yüklemede silinir, böylece yenileme döngüye girmez.
addEventListener('vite:preloadError', (e) => {
  try {
    if (!navigator.onLine || sessionStorage.getItem('parca_yenile')) return;
    sessionStorage.setItem('parca_yenile', '1');
    e.preventDefault();
    location.reload();
  } catch { /* sessionStorage yok: tarayıcının kendi hatası görünür */ }
});

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined); });
}
