/* Service worker de Stock TCG: la página abre sin conexión. Red primero (4 s), caché si falla. */
const C = 'stock-v1';
const CDN = [
  'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(async c => {
    await Promise.all([self.registration.scope, self.registration.scope + 'index.html'].map(u => fetch(u).then(r => r.ok && c.put(u, r)).catch(() => {})));
    await Promise.all(CDN.map(u => fetch(u, { mode: 'no-cors' }).then(r => c.put(u, r)).catch(() => {})));
  }));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin && u.host !== 'cdnjs.cloudflare.com') return;
  e.respondWith(
    Promise.race([fetch(r), new Promise((_, no) => setTimeout(no, 4000))]).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match(self.registration.scope + 'index.html')))
  );
});
