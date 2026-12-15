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


/* Developer support page. Move the existing payment data and handlers, without changing either. */
(() => {
  'use strict';
  const init = () => {
    const oldModal = document.querySelector('#supportModal');
    const oldTrigger = document.querySelector('#supportOpen');
    const settings = document.querySelector('main #settings');
    const cloud = document.querySelector('main #jadwalyCloudWidget');
    if (!oldModal || !oldTrigger || !settings || !cloud || typeof openTab !== 'function') return;
    const parse = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };
    const page = parse("<section id=\"supportPage\" class=\"tab\" aria-labelledby=\"supportTitle\">\n  <button id=\"supportClose\" type=\"button\"><svg class=\"\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h14m-6-6 6 6-6 6\"/></svg>رجوع</button>\n  <div class=\"support-hero\">\n    <span class=\"support-hero-icon\"><svg class=\"\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 20s-8-4.9-8-10a4.4 4.4 0 0 1 8-2.5 4.4 4.4 0 0 1 8 2.5c0 5.1-8 10-8 10Z\"/></svg></span>\n    <div><span class=\"support-kicker\">دعم اختياري</span>\n    <h2 id=\"supportTitle\" tabindex=\"-1\"><span>ساهم في تطوير</span> <span>جدولي بلس</span></h2>\n    <p>دعمك بيساعدنا نحسّن التطبيق ونضيف مميزات جديدة. شكرًا ليك!</p></div>\n  </div>\n  <div class=\"support-heading\"><h3>طرق الدعم</h3><p>اختار الطريقة اللي تناسبك. المبلغ بتحدده بنفسك.</p></div>\n  <div class=\"support-methods\"><section class=\"support-method insta\" aria-labelledby=\"supportMethod0\">\n      <span class=\"support-method-icon\"><svg class=\"\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3 4.8 13h6.3l-.9 8L19.2 10h-6.3L14 3Z\"/></svg></span>\n      <div class=\"support-method-info\"><h4 id=\"supportMethod0\" dir=\"ltr\">InstaPay</h4><p>تحويل من تطبيق InstaPay</p><bdi></bdi></div>\n      <a class=\"support-action\" target=\"_blank\" rel=\"noopener noreferrer\">فتح InstaPay <svg class=\"\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 18 18 6M8 6h10v10\"/></svg></a>\n    </section><section class=\"support-method telda\" aria-labelledby=\"supportMethod1\">\n      <span class=\"support-method-icon\"><svg class=\"\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"3\"/><path d=\"M3 10h18M7 15h4\"/></svg></span>\n      <div class=\"support-method-info\"><h4 id=\"supportMethod1\" dir=\"ltr\">Telda</h4><p>تحويل على رقم Telda</p><bdi></bdi></div>\n      <button class=\"support-action copy-support\" type=\"button\">نسخ الرقم <svg class=\"\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"8\" y=\"8\" width=\"12\" height=\"12\" rx=\"2\"/><path d=\"M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2\"/></svg></button>\n    </section><section class=\"support-method vodafone\" aria-labelledby=\"supportMethod2\">\n      <span class=\"support-method-icon\"><svg class=\"\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"7\" y=\"3\" width=\"10\" height=\"18\" rx=\"2\"/><path d=\"M11 17h2\"/></svg></span>\n      <div class=\"support-method-info\"><h4 id=\"supportMethod2\" dir=\"ltr\">Vodafone Cash</h4><p>تحويل على رقم المحفظة</p><bdi></bdi></div>\n      <button class=\"support-action copy-support\" type=\"button\">نسخ الرقم <svg class=\"\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"8\" y=\"8\" width=\"12\" height=\"12\" rx=\"2\"/><path d=\"M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2\"/></svg></button>\n    </section></div>\n  <div class=\"support-footnote\"><svg class=\"\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 22s7-3.5 7-10V5l-7-3-7 3v7c0 6.5 7 10 7 10Z\"/><path d=\"m9 12 2 2 4-4\"/></svg><p>التحويل بيتم من تطبيق الدفع. جدولي ما بيسحبش فلوس وما بيأكدش وصول التحويل.</p></div>\n  \n</section>");
    const row = parse("<div class=\"support-top-row\">\n  <div class=\"support-entry-row\">\n    <button id=\"supportOpen\" type=\"button\" aria-controls=\"supportPage\" aria-expanded=\"false\"><svg class=\"\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 20s-8-4.9-8-10a4.4 4.4 0 0 1 8-2.5 4.4 4.4 0 0 1 8 2.5c0 5.1-8 10-8 10Z\"/></svg><span>دعم المطوّر</span><svg class=\"\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m14 6-6 6 6 6\"/></svg></button>\n  </div></div>");
    const oldActions = [...oldModal.querySelectorAll('.support-action')];
    const newActions = [...page.querySelectorAll('.support-action')];
    const oldData = [...oldModal.querySelectorAll('.support-method-info bdi')];
    const newData = [...page.querySelectorAll('.support-method-info bdi')];
    const status = oldModal.querySelector('#supportStatus');
    if (!status || oldActions.length !== 3 || oldData.length !== 3) return;
    for (let i = 0; i < 3; i++) {
      newData[i].replaceWith(oldData[i]);
      oldActions[i].replaceChildren(...newActions[i].childNodes);
      newActions[i].replaceWith(oldActions[i]);
    }
    page.append(status);
    oldTrigger.remove();
    oldModal.remove();
    document.querySelectorAll('[data-jw-proxy="supportOpen"]').forEach(node => node.remove());
    settings.before(page);
    cloud.before(row);
    row.append(cloud);
    const style = document.createElement('style');
    style.id = 'jw-support-page-design';
    style.textContent = "body.support-active main > .tab:not(.active){display:none!important}\n.support-top-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 16px}.support-entry-row{display:flex;justify-content:flex-start}.support-top-row #jadwalyCloudWidget{margin:0!important}\n#supportOpen,#supportClose{display:inline-flex;align-items:center;justify-content:center;gap:8px;line-height:1.35;font-family:inherit;font-weight:800;font-size:13px;cursor:pointer;min-height:44px}\n.support-entry-row #supportOpen{display:inline-flex!important;color:#4936b4;background:#f0ebff;border:1px solid #ddd2ff;border-radius:13px;padding:0 12px 0 10px}\n#supportOpen svg{width:17px;height:17px}#supportOpen svg:last-child{width:13px;height:13px;margin-inline-start:2px;opacity:.8}\n#supportOpen:hover{background:#e8dfff}body.dark .support-entry-row #supportOpen{display:inline-flex!important;color:#e2d6ff;background:#282045;border-color:#47386f}body.dark #supportOpen:hover{background:#342857}\nbody.support-active .support-top-row{display:none!important}\nbody.support-active .topbar>div:first-child{visibility:hidden}\n#supportPage{--sup-copy:#505679;--sup-line:#e3dff2;--sup-card:#fff;--sup-muted:#535772;--sup-note:#45288e;--sup-note-bg:#f3eeff;color:var(--ink);max-width:1110px;margin-inline:auto;padding-bottom:16px}\nbody.dark #supportPage{--sup-copy:#c5c9e4;--sup-line:#353451;--sup-card:#1b1f35;--sup-muted:#bcc1df;--sup-note:#e6dcff;--sup-note-bg:#27213f}\n#supportClose{border:1px solid var(--sup-line);border-radius:12px;min-width:83px;background:var(--sup-card);color:var(--ink);margin:0 0 12px;padding:0 12px}\n#supportClose:hover{background:var(--sup-note-bg)}#supportClose svg{width:18px;height:18px}\n.support-hero{position:relative;overflow:hidden;isolation:isolate;display:grid;grid-template-columns:56px minmax(0,1fr);gap:20px;align-items:start;padding:32px 30px;border-radius:23px;border:1px solid #6256a2;background:linear-gradient(120deg,#26244d 16%,#372573 67%,#503399);color:#fff;box-shadow:0 13px 26px -18px #170f42}\n.support-hero::before,.support-hero::after{content:'';position:absolute;z-index:-1;inset-inline-end:-36px;inset-block-start:-120px;width:280px;height:280px;border:1px solid #bca6ff37;border-radius:50%;box-shadow:inset 0 0 52px #ae90ef22}.support-hero::after{width:218px;height:218px;inset-inline-end:-5px;inset-block-start:-88px}\n.support-hero-icon{width:56px;height:56px;display:grid;place-items:center;color:#f0eaff;border-radius:17px;border:1px solid #cbb7ff54;background:#bda6ff22}.support-hero-icon svg{width:29px;height:29px}\n.support-kicker{display:inline-block;background:#d6c3ff25;border:1px solid #d6c3ff55;color:#f1e9ff;border-radius:999px;padding:2px 9px;font-size:11.5px;font-weight:800;margin:0 0 7px}\n#supportPage #supportTitle{font-size:clamp(24px,4.1vw,36px);line-height:1.35;color:white!important;margin:0 0 8px;outline:none}\n#supportPage .support-hero p{color:#ece6ff!important;margin:0;font-size:15px;line-height:1.7}\n.support-heading{margin:23px 0 12px}.support-heading h3{margin:0 0 3px;font-size:20px}.support-heading p{margin:0;color:var(--sup-copy);font-size:13px}\n#supportPage .support-methods{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}\n#supportPage .support-method{display:grid;grid-template-columns:43px minmax(0,1fr);gap:9px 12px;align-items:start;padding:15px;border-radius:16px;border:1px solid var(--sup-line);background:var(--sup-card);box-shadow:0 4px 12px #14102d0a}\n#supportPage .support-method-icon{width:43px;height:43px;border-radius:12px;color:#5a3fc2;background:#ede8ff}#supportPage .telda .support-method-icon{color:#176c5c;background:#e1f3ea}#supportPage .vodafone .support-method-icon{color:#9b384e;background:#fbe8ed}\nbody.dark #supportPage .insta .support-method-icon{color:#d9c9ff;background:#382a59}body.dark #supportPage .telda .support-method-icon{color:#a2ebd0;background:#213e3c}body.dark #supportPage .vodafone .support-method-icon{color:#ffc0ce;background:#482a43}\n#supportPage .support-method-icon svg{width:23px;height:23px}#supportPage .support-method-info{display:block;min-width:0}\n#supportPage .support-method-info h4{font-size:15px;line-height:1.3;margin:1px 0 3px;text-align:right;color:var(--ink)}#supportPage .support-method-info p{font-size:12px;line-height:1.55;margin:0 0 4px;color:var(--sup-muted)}\n#supportPage .support-method-info bdi{display:block;text-align:right;font-size:11.5px;color:var(--sup-note);font-weight:700}\n#supportPage .support-action{grid-column:1/-1;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:6px 10px;margin:0;font:inherit;font-size:12px;font-weight:800;color:var(--sup-note);background:var(--sup-note-bg);border:1px solid var(--sup-line);border-radius:10px;white-space:nowrap;text-decoration:none}\n#supportPage .support-action svg,#supportPage .support-footnote svg{width:17px;height:17px;flex:none}#supportPage .support-action:is([disabled],[aria-disabled=true]){opacity:1;cursor:default}\n#supportPage .support-footnote{display:flex;align-items:flex-start;gap:9px;margin:13px 0 0;border-radius:12px;padding:10px 12px;border:1px solid var(--sup-line);color:var(--sup-muted)}#supportPage .support-footnote p{margin:0;font-size:12px}#supportPage .support-footnote svg{margin-top:3px;color:var(--sup-note)}\n#supportStatus:not(:empty){padding-top:8px;font-size:13px;color:var(--ok)}\n@media(max-width:820px){\n #supportPage .support-methods{grid-template-columns:1fr;gap:8px}\n #supportPage .support-method{grid-template-columns:38px minmax(0,1fr) auto;padding:10px;align-items:center;gap:8px}\n #supportPage .support-method-icon{width:38px;height:38px;border-radius:10px}#supportPage .support-method-icon svg{width:20px;height:20px}\n #supportPage .support-action{grid-column:auto;padding:5px 8px;font-size:11.5px}\n}\n@media(max-width:650px){\n .support-top-row{margin-bottom:12px}\n body.support-active .topbar{display:none!important}\n .support-hero{padding:17px 14px;gap:11px;grid-template-columns:40px minmax(0,1fr);border-radius:17px}.support-hero-icon{width:40px;height:40px;border-radius:12px}.support-hero-icon svg{width:22px;height:22px}.support-hero::before{opacity:.55}.support-hero::after{opacity:.55}\n #supportPage #supportTitle{font-size:22px}#supportPage .support-hero p{font-size:13px}.support-break{display:none}.support-heading{margin:15px 0 8px}.support-heading h3{font-size:18px}\n}\n@media(max-width:365px){#supportPage .support-action{grid-column:2/-1;justify-self:stretch}#supportPage .support-method{grid-template-columns:38px minmax(0,1fr)}#supportPage #supportTitle{font-size:20px}}\n@media print{.support-entry-row{display:none!important}}\n\n#supportTitle span{white-space:nowrap}\n@media(max-width:650px){#supportPage.tab.active{padding-bottom:16px!important}}\n\n#supportPage #supportTitle{display:flex;flex-wrap:wrap;column-gap:.28em}\n#supportPage #supportTitle span{color:inherit!important;white-space:nowrap}\n#supportOpen span,#supportPage .support-kicker{color:inherit!important}\n#supportPage .support-kicker{color:#f6efff!important}\n@media(max-width:650px){#supportPage #supportTitle{display:block}#supportPage #supportTitle span{display:block}}\n";
    document.head.append(style);
    const button = row.querySelector('#supportOpen');
    let previous = 'home';
    tabTitles.supportPage = 'دعم المطوّر';
    const originalOpenTab = openTab;
    openTab = function (name) {
      originalOpenTab.apply(this, arguments);
      const active = page.classList.contains('active');
      document.body.classList.toggle('support-active', active);
      button.setAttribute('aria-expanded', String(active));
    };
    button.addEventListener('click', () => {
      if (page.classList.contains('active')) return;
      previous = document.querySelector('main .tab.active')?.id || 'home';
      status.textContent = '';
      openTab('supportPage');
      page.querySelector('#supportTitle').focus({preventScroll:true});
    });
    page.querySelector('#supportClose').addEventListener('click', () => {
      openTab(previous);
      button.focus({preventScroll:true});
    });
  };
  // The mobile menu is generated during DOMContentLoaded; let it register first.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
