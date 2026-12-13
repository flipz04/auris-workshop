const PREFIX = `auri-workshop:${self.registration.scope}:`;
const CACHE = `${PREFIX}v2`;

const FILES = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './icon.svg'
].map(path => new URL(path, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);

    await cache.addAll(FILES.map(url =>
      new Request(url, { cache: 'reload' })
    ));

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys.filter(key =>
        key.startsWith(PREFIX) && key !== CACHE
      ).map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET' ||
      !FILES.includes(request.url)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    try {
      const response = await fetch(request);

      if (response.ok) {
        try {
          await cache.put(request, response.clone());
        } catch (error) {
          console.warn('Workshop cache:', error);
        }
      }

      return response;

    } catch (error) {
      const cached = await cache.match(request);

      if (cached) return cached;

      return new Response('Workshop is offline.', {
        status: 503,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8'
        }
      });
    }
  })());
});
