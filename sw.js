const CACHE = 'health-lift-v6';
const FILES = ['./', './index.html', './manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('health-lift-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Zuerst Netz (damit Updates sofort ankommen), offline oder nach 3 s der Cache
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const net = fetch(e.request.url, { cache: 'no-cache' }).then(async res => {
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    });
    e.waitUntil(net.catch(() => {}));
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (!hit) return net;
    const slow = new Promise(done => setTimeout(() => done(hit), 3000));
    return Promise.race([net.then(res => res.ok ? res : hit, () => hit), slow]);
  }));
});
