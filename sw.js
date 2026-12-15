// Retire only the previous Hyrule Recipes offline cache. Never remove favorites.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (/^hyrule-recipes-(v1|[a-f0-9]{12})$/.test(key)) await caches.delete(key);
  }
  await self.clients.claim();
  await self.registration.unregister();
})()));
