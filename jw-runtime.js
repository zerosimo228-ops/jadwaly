/* Jadwaly Plus — runtime guard + usage counter.
 *
 * Two jobs, both invisible:
 *  1. Reads one flag from the server. If the developer has closed the site, it
 *     covers the page with a short «مقفول مؤقتاً» message.
 *  2. Counts, anonymously: one open per device per day, installs, first lesson,
 *     assistant questions, and how long each session lasted.
 *
 * Rules it obeys:
 *  - Nothing here can block, slow or break the app. Every request is
 *    fire-and-forget with a short timeout, and every error is swallowed.
 *  - If the flag cannot be read, the site stays OPEN. A database hiccup must
 *    never lock a student out of their own timetable.
 *  - No names, no emails, no user ids, no page content. The device id is random
 *    and is hashed on the server before anything is stored.
 */
(function () {
  'use strict';

  var BASE = 'https://yepvyqctkdgwovjsiely.supabase.co/functions/v1/jadwaly-stats/api';
  var DEV_KEY = 'jadwaly_dev';
  var SENT_KEY = 'jwrt_stats_sent';   // no jadwaly_ prefix: the app treats those keys as student data
  var CLOSED_CACHE = 'jwrt_closed';   // and must not count as a local lesson/exam key
  var startedAt = Date.now();
  var sessionSent = false;

  function ls() { try { return window.localStorage; } catch (e) { return null; } }
  function readJSON(key, fallback) {
    var s = ls();
    if (!s) return fallback;
    try { var v = JSON.parse(s.getItem(key) || 'null'); return v && typeof v === 'object' ? v : fallback; } catch (e) { return fallback; }
  }
  function writeJSON(key, value) { var s = ls(); if (!s) return; try { s.setItem(key, JSON.stringify(value)); } catch (e) {} }

  function deviceId() {
    var s = ls();
    if (!s) return '';
    var id = s.getItem(DEV_KEY);
    if (!id) {
      try {
        id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
          : 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      } catch (e) { id = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); }
      try { s.setItem(DEV_KEY, id); } catch (e) {}
    }
    return id;
  }

  function today() {
    try { return new Date().toLocaleDateString('en-CA'); } catch (e) { return new Date().toISOString().slice(0, 10); }
  }

  function post(payload) {
    try {
      var device = deviceId();
      if (!device) return;
      payload.device = device;
      var ctrl = null;
      try { ctrl = new AbortController(); setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 2500); } catch (e) {}
      fetch(BASE + '/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined,
      }).catch(function () {});
    } catch (e) { /* counting must never touch the app */ }
  }

  function send(kind, onceKey) {
    try {
      var sent = readJSON(SENT_KEY, {});
      if (onceKey && sent[onceKey]) return;
      if (kind === 'open' && sent.openDay === today()) return;
      if (kind === 'ask' && sent.askDay === today()) return;
      if (!deviceId()) return;
      if (onceKey) sent[onceKey] = 1;
      if (kind === 'open') sent.openDay = today();
      if (kind === 'ask') sent.askDay = today();
      writeJSON(SENT_KEY, sent);
      post({ kind: kind });
    } catch (e) {}
  }

  function idle(fn) {
    try {
      if ('requestIdleCallback' in window) { window.requestIdleCallback(fn, { timeout: 4000 }); return; }
    } catch (e) {}
    window.setTimeout(fn, 2200);
  }

  function isInstalled() {
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
      if (window.navigator.standalone === true) return true;
    } catch (e) {}
    return false;
  }

  function hasLesson() {
    var s = ls();
    if (!s) return false;
    try {
      var v = JSON.parse(s.getItem('jadwaly_lessons') || '[]');
      return Array.isArray(v) && v.length > 0;
    } catch (e) { return false; }
  }

  /* ------------------------------------------------------------- the switch --- */

  function showClosed() {
    try {
      if (document.getElementById('jwClosedWrap')) return;
      var wrap = document.createElement('div');
      wrap.id = 'jwClosedWrap';
      wrap.setAttribute('role', 'alertdialog');
      wrap.setAttribute('aria-label', 'مقفول مؤقتاً');
      wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;' +
        'padding:24px;background:radial-gradient(120% 80% at 50% -10%,#1b2450 0%,#0b0f1e 55%) #0b0f1e;' +
        'font-family:Tahoma,Arial,sans-serif;direction:rtl;text-align:center;color:#eef1ff';
      wrap.innerHTML =
        '<div style="max-width:360px">' +
        '<div style="font-size:34px;line-height:1;margin-bottom:16px">🔒</div>' +
        '<div style="font-size:20px;font-weight:800;margin-bottom:10px">مقفول مؤقتاً</div>' +
        '<div style="font-size:13px;line-height:2;color:#aab3d8">التطبيق مقفول دلوقتي من المطوّر، وراجع تاني بعد شوية.</div>' +
        '<div style="font-size:11.5px;line-height:1.9;color:#6f7899;margin-top:14px">ده إغلاق مؤقت مش حذف. البيانات اللي على جهازك زي ما هي.</div>' +
        '</div>';
      (document.body || document.documentElement).appendChild(wrap);
      try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
    } catch (e) {}
  }

  function hideClosed() {
    try {
      var el = document.getElementById('jwClosedWrap');
      if (el && el.parentNode) el.parentNode.removeChild(el);
      document.documentElement.style.overflow = '';
    } catch (e) {}
  }

  function readSwitch() {
    // a closed site stays closed on the next load, even before the network answers
    try {
      if (ls() && ls().getItem(CLOSED_CACHE) === '1') showClosed();
    } catch (e) {}
    try {
      var ctrl = new AbortController();
      setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 4000);
      fetch(BASE + '/state', { cache: 'no-store', signal: ctrl.signal })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (b) {
          if (!b || b.ok !== true) return;          // cannot tell: leave the site open
          try { ls().setItem(CLOSED_CACHE, b.closed ? '1' : '0'); } catch (e) {}
          if (b.closed) showClosed();
          else hideClosed();          // the dev reopened it: take the cover away now
        })
        .catch(function () { /* cannot tell: leave the site open */ });
    } catch (e) {}
  }

  /* ------------------------------------------------------------- the counter --- */

  function sendSession() {
    if (sessionSent) return;
    sessionSent = true;
    try {
      var minutes = Math.round((Date.now() - startedAt) / 60000);
      if (minutes < 1) return;                      // a glance is not a session
      post({ kind: 'time', minutes: Math.min(180, minutes) });
    } catch (e) {}
  }

  function boot() {
    readSwitch();

    idle(function () {
      send('open');
      if (isInstalled()) send('install', 'install');
      else send('open_browser');
      if (hasLesson()) send('first_lesson', 'lesson');
    });

    window.addEventListener('appinstalled', function () { send('install', 'install'); });

    try {
      var mo = new MutationObserver(function () {
        if (hasLesson()) { send('first_lesson', 'lesson'); mo.disconnect(); }
      });
      mo.observe(document.documentElement, { childList: true, subtree: true });
      window.setTimeout(function () { try { mo.disconnect(); } catch (e) {} }, 60000);
    } catch (e) {}

    // a click on a release download link, counted once a day per device
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = String(a.getAttribute('href') || '');
      if (!/\/releases\/|\\.(apk|zip|exe|msi)(\\?|$)/i.test(href)) return;
      idle(function () { send('download_click'); });
    }, true);

    document.addEventListener('submit', function (e) {
      var f = e.target;
      if (!f || f.id !== 'jadwalyHelpForm') return;
      idle(function () { send('ask'); });
    }, true);

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') sendSession();
    });
    window.addEventListener('pagehide', sendSession);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
