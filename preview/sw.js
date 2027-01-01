/* جدولي بلس — service worker المعاينة
   هدفه: صفحات المعاينة (app.html و library.html) تفتح من غير نت بعد أول زيارة،
   والملفات اللي المستخدم حمّلها للمكتبة أوفلاين تتخدم من الكاش.
   - نسخة واحدة للكاش، بتتغيّر مع كل إصدار.
   - أي طلب نفس-الأصل: من الكاش الأول، ولو مش موجود يجيبه من الشبكة ويخزنه.
   - صفحات التنقل لو النت واقف: بترجع نسخة الكاش، ولو مفيش، صفحة عربية بسيطة. */

var VERSION = 'jw-preview-2027-01-01a';
var SHELL_CACHE = VERSION + '-shell';
var RUNTIME_CACHE = VERSION + '-runtime';
var SHELL = [
  './app.html',
  './library.html',
  './js/exams.js',
  './js/print.js',
  './icons/icon-192.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(SHELL_CACHE).then(function (c) {
      return Promise.all(SHELL.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== SHELL_CACHE && k !== RUNTIME_CACHE && k.indexOf('jw-library-offline') !== 0) {
          return caches.delete(k);
        }
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

var OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1"><title>محتاج نت مرة واحدة</title>' +
  '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f1330;color:#eef0ff;font-family:Tahoma,Arial,sans-serif;padding:22px}' +
  '.c{max-width:400px;background:#171b3b;border:1px solid #2b3160;border-radius:18px;padding:24px;text-align:center}' +
  'h1{font-size:18px;margin:0 0 10px}p{font-size:13.5px;line-height:2;color:#c9cdf0;margin:0}</style></head>' +
  '<body><div class="c"><h1>الصفحة دي محتاجة نت مرة واحدة</h1>' +
  '<p>افتحها مرة واحدة والنت شغال، وبعد كده بتشتغل من غير نت.</p></div></body></html>';

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (r) {
        var copy = r.clone();
        caches.open(RUNTIME_CACHE).then(function (c) { c.put(req, copy); });
        return r;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          return hit || caches.match('./app.html').then(function (app) {
            return app || new Response(OFFLINE_HTML, { headers: { 'content-type': 'text/html; charset=utf-8' } });
          });
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (r) {
        if (r && r.ok) {
          var copy = r.clone();
          caches.open(RUNTIME_CACHE).then(function (c) { c.put(req, copy); });
        }
        return r;
      }).catch(function () { return hit || Response.error(); });
    })
  );
});
