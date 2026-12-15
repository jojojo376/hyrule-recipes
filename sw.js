// Cache only this project. The recipe data and calculator are inside the page.
const scope = self.registration.scope;
const cacheName = 'hyrule-recipes-v1';
const home = new URL('index.html', scope).href;
async function remember(cache, key, response) {
  if (response.ok && !response.redirected) {
    try { await cache.put(key, response.clone()); } catch { /* Storage may be full. */ }
  }
  return response;
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const response = await fetch(scope, {cache:'force-cache'});
    await remember(cache, home, response);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return;
  const path = req.url.slice(scope.length).split('?')[0];
  if (req.mode === 'navigate' && (path === '' || path === 'index.html')) {
    // Update the saved copy in the background if the network is slow.
    const cached = caches.open(cacheName);
    const fresh = fetch(req).then(async r => {
      if (!r.ok) throw Error('Unavailable');
      return remember(await cached, home, r);
    });
    event.waitUntil(fresh.catch(() => {}));
    event.respondWith((async () => {
      const saved = await (await cached).match(home);
      if (!saved) return fresh;
      const timeout = new Promise(resolve => setTimeout(() => resolve(saved), 1200));
      return Promise.race([fresh.catch(() => saved), timeout]);
    })());
  } else if (path.startsWith('images/') && path.endsWith('.webp')) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(req)) || remember(cache, req, await fetch(req));
    })());
  }
});
