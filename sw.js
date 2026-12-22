/* Jadwaly Plus offline shell — one worker, one cache.
   Rules:
   - one service worker only (this file); jadwaly-sw.js is retired
   - a page is cached only when it really is the app (successful, same origin, carries the app marker)
   - a slow network falls back to the cached copy instead of a blank screen
   - with nothing cached, the student gets a real Arabic page, never a white text screen */
/* اسم الكاش مربوط بإصدار الموقع: بنقراه من version.json وقت التثبيت، فأي إصدار
   جديد = كاش جديد، والكاش القديم بيتمسح عند التنشيط. لو القراءة فشلت (نت واقف
   وقت التثبيت) بنرجع للثابت ده — ولازم يتغيّر مع كل تعديل بننشره. */
var CACHE_FALLBACK = 'jadwaly-shell-4.3.2';
var CACHE = CACHE_FALLBACK;
function cacheNameFromVersion(){
  return fetch('./version.json?ts=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (v) {
      if (!v) return CACHE_FALLBACK;
      var name = String(v.version || '').trim();
      if (v.versionCode != null) name += (name ? '-' : '') + String(v.versionCode);
      return name ? ('jadwaly-shell-' + name) : CACHE_FALLBACK;
    })
    .catch(function () { return CACHE_FALLBACK; });
}
var SHELL = ['./','./index.html','./download.html','./manifest.json','./manifest.webmanifest','./version.json','./privacy.html','./zaghlool-character.png','./icons/icon-192.png','./icons/icon-512.png','./fonts/tajawal-400-arabic.woff2','./fonts/tajawal-700-arabic.woff2','./fonts/tajawal-800-arabic.woff2','./fonts/tajawal-400-latin.woff2','./fonts/tajawal-700-latin.woff2'];
var APP_MARK = 'jw-app-version-code';
var NET_WAIT = 3000;

var OFFLINE_HTML = [
'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">',
'<meta name="viewport" content="width=device-width, initial-scale=1">',
'<title>جدولي بلس — محتاج نت مرة واحدة</title>',
'<style>',
'*{box-sizing:border-box}',
'body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f1330;color:#eef0ff;font-family:Tajawal,system-ui,-apple-system,"Segoe UI",sans-serif;padding:22px}',
'.card{box-sizing:border-box;max-width:420px;width:100%;background:#171b3b;border:1px solid #2b3160;border-radius:20px;padding:26px 22px;text-align:center}',
'h1{font-size:19px;margin:0 0 10px}',
'p{font-size:13.5px;line-height:2;color:#c9cdf0;margin:0 0 14px}',
'button{font:inherit;font-weight:700;font-size:14px;background:linear-gradient(135deg,#9a8cff,#6353c9);color:#fff;border:0;border-radius:12px;padding:11px 22px;cursor:pointer}',
'.spin{width:26px;height:26px;margin:0 auto 14px;border:3px solid #3a3f70;border-top-color:#9a8cff;border-radius:50%;animation:s 1s linear infinite}',
'@keyframes s{to{transform:rotate(360deg)}}',
'small{display:block;margin-top:14px;font-size:11.5px;color:#8f95c4;line-height:1.9}',
'</style></head><body><div class="card">',
'<div class="spin"></div>',
'<h1>التطبيق محتاج نت مرة واحدة بس</h1>',
'<p>أول فتح لازم يكون فيه نت عشان التطبيق يتحمّل على الجهاز. بعد كده بيفتح من غير نت خالص.</p>',
'<button id="r" type="button">جرّب تاني</button>',
'<small>لو انت على شبكة المدرسة: اتأكد إنك عدّيت صفحة تسجيل الدخول بتاعة الشبكة الأول، وبعدها اضغط «جرّب تاني».</small>',
'</div><script>',
'var b=document.getElementById("r");',
'function go(){b.disabled=true;location.reload()}',
'b.addEventListener("click",go);',
'var n=0;',
'try{n=parseInt(sessionStorage.getItem("jwOfflineTries")||"0",10)||0}catch(e){}',
'if(n<2){try{sessionStorage.setItem("jwOfflineTries",String(n+1))}catch(e){}',
'setTimeout(function(){location.reload()},8000)}',
'</script></body></html>'
].join('');

self.addEventListener('install', function (e) {
  e.waitUntil(cacheNameFromVersion().then(function (name) {
    CACHE = name;
    return caches.open(CACHE).then(function (c) {
      return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
    });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return k !== CACHE && k.indexOf('jadwaly') === 0;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  /* the online check from the page: network only, never from cache */
  if (url.search.indexOf('jwprobe') >= 0) {
    e.respondWith(fetch(req).catch(function () { return new Response('', { status: 503, statusText: 'Offline' }); }));
    return;
  }

  var isDoc = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').indexOf('text/html') >= 0 ||
    /\/index\.html$/.test(url.pathname);
  if (isDoc) { e.respondWith(navFetch(req)); return; }
  /* version.json هو اللي بيقول للطالب إن فيه تحديث — لازم يتقرا من الشبكة
     الأول، وإلا إشعار التحديث بيفضل على رقم قديم متخزّن من وقت التثبيت. */
  if (/\/version\.json$/.test(url.pathname)) { e.respondWith(jsonFetch(req)); return; }
  e.respondWith(assetFetch(req));
});

function navFetch(req) {
  return new Promise(function (resolve) {
    var settled = false;
    var timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      cachedDoc(req).then(resolve);
    }, NET_WAIT);

    fetch(req).then(function (res) {
      if (settled) { rememberPage(res); return; }
      settled = true;
      clearTimeout(timer);
      rememberPage(res);
      resolve(res);
    }).catch(function () {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cachedDoc(req).then(resolve);
    });
  });
}

/* only a real page of our app is allowed into the cache — never a school login page */
function rememberPage(res) {
  if (!res || !res.ok) return;
  if ((res.headers.get('content-type') || '').indexOf('text/html') < 0) return;
  if (res.type === 'opaque' || res.type === 'opaqueredirect') return;
  var copy = res.clone();
  copy.text().then(function (html) {
    if (html.indexOf(APP_MARK) < 0) return;
    caches.open(CACHE).then(function (c) { return c.put('./index.html', new Response(html, {
      status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' }
    })); }).catch(function () {});
  }).catch(function () {});
}

function cachedDoc(req) {
  return caches.match(req).then(function (hit) {
    return hit || caches.match('./index.html');
  }).then(function (hit) {
    return hit || caches.match('./');
  }).then(function (hit) {
    return hit || new Response(OFFLINE_HTML, {
      status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  });
}

/* نفس فكرة الصفحة: الشبكة الأول بمهلة قصيرة، وبعدها الكاش */
function jsonFetch(req) {
  return new Promise(function (resolve) {
    var settled = false;
    function fromCache() {
      caches.match(req).then(function (hit) {
        resolve(hit || new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }));
      });
    }
    var timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      fromCache();
    }, NET_WAIT);
    fetch(req).then(function (res) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
      }
      resolve(res);
    }).catch(function () {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fromCache();
    });
  });
}

/* الملفات اللي بتتغيّر مع كل نشر (js/css) لازم تتقرا من الشبكة الأول: الكاش
   الأول كان بيخلّي الطالب يفضل على i18n.js قديم ل weeks، فالواجهة تفضل عربي. */
function isCode(url) {
  return /\.(js|css)$/i.test(url.pathname);
}

function codeFetch(req) {
  return new Promise(function (resolve) {
    var settled = false;
    function fromCache() {
      caches.match(req).then(function (hit) {
        resolve(hit || new Response('', { status: 504, statusText: 'Offline' }));
      });
    }
    var timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      fromCache();
    }, NET_WAIT);
    fetch(req).then(function (res) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (res && res.ok && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
      }
      resolve(res);
    }).catch(function () {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fromCache();
    });
  });
}

function assetFetch(req) {
  if (isCode(new URL(req.url))) return codeFetch(req);
  return caches.match(req).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (res && res.ok && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return new Response('', { status: 504, statusText: 'Offline' });
    });
  });
}
