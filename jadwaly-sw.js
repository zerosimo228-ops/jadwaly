const CACHE_NAME = 'jadwaly-plus-1.4.0';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './jw-account.js',
  './jw-ach-js.js',
  './jw-bank-loader.js',
  './jw-bot2.js',
  './jw-cards-js.js',
  './jw-daily-js.js',
  './jw-designs-js.js',
  './jw-first-run.js',
  './jw-fix2-js.js',
  './jw-ladder-js.js',
  './jw-mascot-ctl.js',
  './jw-notify-js.js',
  './jw-prayer-js.js',
  './jw-settings-extra.js',
  './jw-test-notif.js',
  './jw-transitions.js',
  './jw-update-js.js',
  './jw-zaghlool-3d-js.js',
  './jw2-dedupe-js.js',
  './jw2-desktop-js.js',
  './jw2-emoji-sweep.js',
  './jw2-final-js.js',
  './jw2-final2-js.js',
  './jw2-hero-js.js',
  './jw2-polish-js.js',
  './jw2-pwa.js',
  './jw3-nav-js.js',
  './jw3-navfix.js',
  './jw3-pdf-js.js',
  './part-01.js',
  './part-03.js',
  './part-04.js',
  './part-05.js',
  './part-06.js',
  './part-07.js',
  './part-08.js',
  './part-25.js',
  './zg-canvas-guard.js',
  './zg-floor-js.js',
  './zg-peek-big-js.js',
  './zg-selfheal.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('jadwaly-plus-') && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put('./index.html', response.clone());
        }
        return response;
      } catch (_) {
        return (await caches.match('./index.html')) ||
          (await caches.match('./')) ||
          new Response('أنت غير متصل بالإنترنت. افتح التطبيق بعد الاتصال مرة واحدة لتحميله.', {
            status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    } catch (_) {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
