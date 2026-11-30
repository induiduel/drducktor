/* Hizmet işçisi: kabuk + değişmez /assets/ önbellekte (düşük bağlantı ve çevrimdışı açılış). API ve WebSocket önbelleğe alınmaz. */
const SURUM = 'masa-v1';
const KABUK = ['/', '/manifest.webmanifest', '/ikon/ikon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SURUM).then((c) => c.addAll(KABUK)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== SURUM).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (u.pathname.startsWith('/assets/') || u.pathname.startsWith('/lottie/') || u.pathname.startsWith('/ikon/') || u.pathname.startsWith('/ses/')) {
    e.respondWith(caches.open(SURUM).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => { caches.open(SURUM).then((c) => c.put('/', r.clone())); return r; }).catch(() => caches.match('/')));
  }
});
