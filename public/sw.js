/* Hizmet işçisi: kabuk + değişmez dosyalar önbellekte (düşük bağlantı, çevrimdışı açılış). API/WebSocket önbelleğe alınmaz.
   Taban yol kayıt kapsamından okunur (GitHub Pages alt yolu: /drducktor/). */
const SURUM = 'masa-v2';
const T = new URL(self.registration.scope).pathname; // ör. "/drducktor/" ya da "/"
const KABUK = [T, T + 'manifest.webmanifest', T + 'ikon/ikon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SURUM).then((c) => c.addAll(KABUK)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== SURUM).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith(T + 'api/')) return;
  const p = u.pathname.slice(T.length - 1);
  if (p.startsWith('/assets/') || p.startsWith('/lottie/') || p.startsWith('/ikon/') || p.startsWith('/ses/')) {
    e.respondWith(caches.open(SURUM).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  // Ateş ve Su 2 ayrı sayfa: ana sayfa önbelleğinin yerine yazılmasın
  if (e.request.mode === 'navigate' && !p.startsWith('/atessu2')) {
    e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(SURUM).then((c) => c.put(T, k)); } return r; }).catch(() => caches.match(T)));
  }
});
