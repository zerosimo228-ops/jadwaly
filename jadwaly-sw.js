const CACHE_NAME = 'jadwaly-plus-1.4.0';
const APP_SHELL = [
 './',
 './index.html',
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

/* ===== إشعارات الموبايل: بتوصل من غير ما الصفحة تكون مفتوحة ===== */
self.addEventListener('push', event => {
 let data = {};
 try { data = event.data ? event.data.json() : {}; } catch (_) {
   try { data = { title: 'جدولي بلس', body: event.data.text() }; } catch (e) { data = {}; }
 }
 event.waitUntil(self.registration.showNotification(data.title || 'جدولي بلس', {
   body: data.body || '',
   dir: 'rtl',
   lang: 'ar',
   icon: './icons/icon-192.png',
   badge: './icons/icon-192.png',
   tag: data.tag || 'jadwaly',
   vibrate: [90, 50, 90],
   data: { url: data.url || './' }
 }));
});

self.addEventListener('notificationclick', event => {
 event.notification.close();
 const target = (event.notification.data && event.notification.data.url) || './';
 event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
   for (const client of list) {
     if (client.url.indexOf('jadwaly') >= 0) { try { client.focus(); } catch (_) {} return; }
   }
   return self.clients.openWindow(target);
 }));
});
