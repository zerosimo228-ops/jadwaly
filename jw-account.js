
/* Jadwaly Plus — accounts + cross-device sync.
 *
 * Accounts are Supabase Auth: sign up, log in, change the password, and reset it
 * by email. Old students log in with the email and password they already have,
 * so that is the ordinary path, not an import.
 *
 * The study data lives on Turso. The browser never holds a Turso URL or token:
 * every read and write goes to the small API in jadwaly-api.mjs, which checks the
 * Supabase session token and touches only that student's rows.
 */
(function () {
  'use strict';

  /* --- one line to point the app at its API (set after the function is deployed) --- */
  var API = 'https://yepvyqctkdgwovjsiely.supabase.co/functions/v1/rapid-responder/api';
  /* ------------------------------------------------------------------------------- */

  var READY = API.indexOf('__JADWALY_API__') === -1 && /^https?:\/\//.test(API);
  var SB = 'https://yepvyqctkdgwovjsiely.supabase.co';
  var SB_KEY = 'sb_publishable_pzpqGxg4IvftFdb4YvQwDw_8nwqftE4';

  var SESS_KEY = 'jadwaly_sb_session';
  var FP_KEY = 'jadwaly_sync_fp';
  var TS_KEY = 'jadwaly_sync_ts';
  var OWNER_KEY = 'jadwaly_sync_owner';
  var BACKUP_KEY = 'jadwaly_prev_owner_backup';
  var EXCLUDE = [
    'jadwaly_turso_url', 'jadwaly_turso_token', 'jadwaly_sync_state',
    'jadwaly_reminder_sent', 'jadwaly_zaghlool_position_v3',
    'jadwaly_prev_owner_backup', 'jadwaly_sync_owner',
    SESS_KEY, FP_KEY, TS_KEY
  ];
  // the only keys that are a student's own schoolwork. Everything else the app
  // writes by itself (theme, onboarding, profile, mascot, daily-question state)
  // is not "data on the phone" and must not block an old account's import.
  var DATA_KEYS = ['jadwaly_lessons', 'jadwaly_exams', 'jadwaly_exam_date', 'jadwaly_subjects',
    'jadwaly_grades', 'jadwaly_tasks', 'jadwaly_cards', 'jadwaly_track',
    'jadwaly_plan_start_date', 'jadwaly_plan_period', 'jadwaly_print_date_plans'];
  // Keys that belong to the device, not to a student's account.
  var DEVICE_KEYS = [
    'jadwaly_theme', 'jadwaly_flow_v1', 'jadwaly_onboard_v2', 'jadwaly_local_only',
    'jadwaly_zaghlool_hidden', 'jadwaly_reminder_sent', 'jadwaly_zaghlool_position_v3'
  ];

  var mode = 'login';
  var pending = false;
  var pushTimer = null;
  var pushing = false;
  var resetToken = '';
  var lastSync = 0;

  function $(id) { return document.getElementById(id); }
  function ls() { return window.localStorage; }
  function readJSON(key, fallback) {
    try {
      var raw = ls().getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v && typeof v === 'object' ? v : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { ls().setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  /* ------------------------------------------------------------- session --- */

  function session() {
    var s = readJSON(SESS_KEY, null);
    if (!s || !s.access_token) return null;
    return s;
  }
  function saveSession(raw) {
    var s = {
      access_token: raw.access_token,
      refresh_token: raw.refresh_token,
      expires_at: raw.expires_at || Math.floor(Date.now() / 1000) + (raw.expires_in || 3600),
      email: (raw.user && raw.user.email) || raw.email || '',
      user_id: (raw.user && raw.user.id) || raw.user_id || ''
    };
    writeJSON(SESS_KEY, s);
    return s;
  }
  function clearSession() {
    try { ls().removeItem(SESS_KEY); } catch (e) {}
    try { ls().removeItem(FP_KEY); } catch (e) {}
  }

  /* -------------------------------------------------- whose data is this --- */

  // Study data on this device belongs to exactly one account. Without this the
  // app uploaded whatever was on the device to whichever account signed in next,
  // so one student's timetable and profile landed in another student's account.
  function currentOwner() {
    try { return ls().getItem(OWNER_KEY) || ''; } catch (e) { return ''; }
  }
  function setOwner(id) {
    try { ls().setItem(OWNER_KEY, String(id || '')); } catch (e) {}
  }
  function studyKeys() {
    var out = [];
    var keys = Object.keys(ls());
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k.indexOf('jadwaly_') !== 0) continue;
      if (EXCLUDE.indexOf(k) >= 0) continue;
      if (k === OWNER_KEY || k === BACKUP_KEY) continue;
      if (DEVICE_KEYS.indexOf(k) >= 0) continue;
      out.push(k);
    }
    return out;
  }
  // Seal this device's study data into one copy, then clear the working set, so
  // nothing from the previous account can be shown to the next one or uploaded
  // into it. The copy stays on the device; nothing is thrown away.
  function archiveLocal(reason) {
    var keys = studyKeys();
    var box = { owner: currentOwner() || 'unknown', at: Date.now(), reason: reason || '', keys: {} };
    for (var i = 0; i < keys.length; i++) {
      try { box.keys[keys[i]] = ls().getItem(keys[i]); } catch (e) {}
      try { ls().removeItem(keys[i]); } catch (e) {}
    }
    writeJSON(BACKUP_KEY, box);
    try { ls().removeItem(TS_KEY); } catch (e) {}
    try { ls().removeItem(FP_KEY); } catch (e) {}
    return keys.length;
  }
  // Decide, before any sync, whether this device's data is the signed-in
  // account's to upload.
  async function bindAccount(s) {
    if (!s || !s.user_id) return;
    var own = currentOwner();
    if (own === s.user_id) return;
    if (own) {
      archiveLocal('account_switch');
      setOwner(s.user_id);
      return;
    }
    // No owner recorded yet (first sign-in on this device, or an app updated
    // from a build that did not record one). The device's work belongs to this
    // account only when the account is still empty AND this device has never
    // synced anything: a device that has synced once is holding some account's
    // data, and a new account must not be fed it.
    var serverHasData = false;
    try {
      var probe = await api('/data', { method: 'GET' });
      // Device flags are not the student's work; an account holding only those
      // is still an empty account.
      serverHasData = !!(probe && probe.records && Object.keys(probe.records).filter(function (k) {
        return DEVICE_KEYS.indexOf(k) < 0 && k !== OWNER_KEY && k !== BACKUP_KEY;
      }).length);
    } catch (e) { serverHasData = false; }
    var everSynced = false;
    try { everSynced = Object.keys(readJSON(TS_KEY, {})).length > 0; } catch (e) { everSynced = false; }
    if ((serverHasData || everSynced) && studyKeys().length) archiveLocal('account_not_empty');
    setOwner(s.user_id);
  }

  function sbHeaders(token) {
    var h = { apikey: SB_KEY, 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    return h;
  }

  function sbError(payload, fallback) {
    if (!payload) return fallback;
    var code = payload.error_code || payload.error || '';
    var map = {
      invalid_credentials: 'الإيميل أو كلمة المرور مش مظبوطين.',
      invalid_grant: 'الإيميل أو كلمة المرور مش مظبوطين.',
      email_not_confirmed: 'الحساب ده محتاج تأكيد من الإيميل الأول. افتح الإيميل واضغط رابط التأكيد.',
      user_already_exists: 'الإيميل ده متسجل قبل كده. جرّب تسجيل الدخول.',
      email_exists: 'الإيميل ده متسجل قبل كده. جرّب تسجيل الدخول.',
      weak_password: 'كلمة المرور ضعيفة. اختار واحدة أقوى، 8 حروف على الأقل.',
      over_email_send_rate_limit: 'بعتنالك رسائل كتير في وقت قصير. استنى شوية وجرّب تاني.',
      over_request_rate_limit: 'محاولات كتير في وقت قصير. استنى دقيقة وجرّب تاني.',
      signup_disabled: 'التسجيل مقفول دلوقتي.',
      validation_failed: 'راجع البيانات اللي كتبتها.'
    };
    return map[code] || (payload.msg || payload.message || fallback);
  }

  async function sb(path, opts) {
    opts = opts || {};
    var res;
    try {
      res = await fetch(SB + path, {
        method: opts.method || 'POST',
        headers: sbHeaders(opts.token),
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        cache: 'no-store'
      });
    } catch (e) {
      var net = new Error('network');
      throw net;
    }
    var data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      var err = new Error(sbError(data, 'حصلت مشكلة، جرّب تاني.'));
      err.code = (data && (data.error_code || data.error)) || 'http_' + res.status;
      err.status = res.status;
      throw err;
    }
    return data || {};
  }

  async function refreshSession() {
    var s = session();
    if (!s || !s.refresh_token) return null;
    try {
      var data = await sb('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: s.refresh_token } });
      if (!data.access_token) { clearSession(); return null; }
      return saveSession(data);
    } catch (e) {
      if (e.code === 'invalid_grant' || e.status === 400 || e.status === 401) clearSession();
      return null;
    }
  }

  async function freshToken() {
    var s = session();
    if (!s) return '';
    var now = Math.floor(Date.now() / 1000);
    if (s.expires_at && s.expires_at - 90 > now) return s.access_token;
    var refreshed = await refreshSession();
    return refreshed ? refreshed.access_token : '';
  }

  /* ----------------------------------------------------------------- API --- */

  async function api(path, opts) {
    opts = opts || {};
    if (!READY) throw new Error('unconfigured');
    var token = await freshToken();
    if (!token) { var e401 = new Error('unauthorized'); e401.status = 401; throw e401; }
    var res;
    try {
      res = await fetch(API + path, {
        method: opts.method || 'GET',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        cache: 'no-store'
      });
    } catch (e) {
      var net = new Error('network');
      throw net;
    }
    var data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      var err = new Error((data && data.error) || 'http_' + res.status);
      err.status = res.status;
      throw err;
    }
    return data || {};
  }

  function msg(e) {
    if (!e) return 'حصلت مشكلة، جرّب تاني.';
    if (e.message === 'network') return 'مفيش اتصال بالنت دلوقتي. جرّب تاني لما النت يرجع.';
    if (e.message === 'unconfigured') return 'خدمة المزامنة لسه مش متظبطة على السيرفر.';
    if (e.status === 401) return 'الجلسة انتهت. سجّل دخولك تاني.';
    return e.message || 'حصلت مشكلة، جرّب تاني.';
  }

  /* ------------------------------------------------------------------ ui --- */

  function status(text, tone) {
    var el = $('jwAcctStatus');
    if (!el) return;
    if (!text) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = false;
    el.textContent = text;
    if (tone) el.setAttribute('data-tone', tone); else el.removeAttribute('data-tone');
  }

  function busy(btn, on, label) {
    if (!btn) return;
    if (on) {
      btn.dataset.label = btn.textContent;
      btn.disabled = true;
      btn.textContent = label || 'لحظة…';
    } else {
      btn.disabled = false;
      if (btn.dataset.label) btn.textContent = btn.dataset.label;
    }
  }

  function showView(name) {
    var views = document.querySelectorAll('#jwAcctSheet .jw-acct-view');
    for (var i = 0; i < views.length; i++) {
      views[i].hidden = views[i].getAttribute('data-view') !== name;
    }
    var sheet = $('jwAcctSheet');
    if (sheet) sheet.scrollTop = 0;
  }

  function setMode(next) {
    mode = next === 'signup' ? 'signup' : 'login';
    var isSignup = mode === 'signup';
    var login = $('jwModeLogin');
    var signup = $('jwModeSignup');
    if (login) { login.classList.toggle('sel', !isSignup); login.setAttribute('aria-selected', String(!isSignup)); }
    if (signup) { signup.classList.toggle('sel', isSignup); signup.setAttribute('aria-selected', String(isSignup)); }
    var confirmWrap = $('jwConfirmWrap');
    if (confirmWrap) confirmWrap.hidden = !isSignup;
    var submit = $('jwAuthSubmit');
    if (submit) submit.textContent = isSignup ? 'إنشاء الحساب' : 'دخول';
    var pass = $('jwAuthPass');
    if (pass) pass.setAttribute('autocomplete', isSignup ? 'new-password' : 'current-password');
    var forgot = $('jwForgotOpen');
    if (forgot) forgot.hidden = isSignup;
    status('');
  }

  function openSheet(view) {
    var sheet = $('jwAcctSheet');
    var back = $('jwAcctBackdrop');
    if (!sheet) return;
    if (session() && !view) view = 'account';
    showView(view || 'auth');
    sheet.classList.add('show');
    if (back) back.classList.add('show');
    document.body.classList.add('auth-open');
    if (!session() && (!view || view === 'auth')) setMode(mode);
  }

  function closeSheet() {
    var sheet = $('jwAcctSheet');
    if (sheet && sheet.classList.contains('gate')) return; // the account is the door on a new device
    var back = $('jwAcctBackdrop');
    if (sheet) sheet.classList.remove('show');
    if (back) back.classList.remove('show');
    document.body.classList.remove('auth-open');
  }

  function setGate(on) {
    var sheet = $('jwAcctSheet');
    var back = $('jwAcctBackdrop');
    var close = $('jwAcctClose');
    if (sheet) sheet.classList.toggle('gate', !!on);
    if (back) back.classList.toggle('gate', !!on);
    if (close) close.style.display = on ? 'none' : '';
    document.body.classList.toggle('jw-gate', !!on);
  }

  function offerOffline() {
    var btn = $('jwOfflineGo');
    var note = $('jwOfflineNote');
    if (btn) btn.hidden = false;
    if (note) note.hidden = false;
  }

  function goLocalOnly() {
    try { ls().setItem('jadwaly_local_only', '1'); } catch (e) {}
    setGate(false);
    closeSheet();
    window.location.reload();
  }

  function render() {
    var s = session();
    var chip = $('jadwalyCloudOpen');
    if (chip) chip.textContent = s ? '👤 ' + String(s.email || '').split('@')[0] : '👤 دخول';

    var name = $('jwAcctCardName');
    var state = $('jwAcctCardState');
    var sub = $('jwAcctCardSub');
    var btn = $('jwAcctCardBtn');
    if (name) name.textContent = s ? (s.email || 'حسابك') : 'مش مسجل دخول';
    if (state) {
      state.textContent = s
        ? (lastSync ? 'بياناتك بتتزامن. آخر مزامنة: ' + timeText(lastSync) : 'بياناتك بتتزامن بين أجهزتك.')
        : 'بياناتك محفوظة على الجهاز ده. سجّل حسابك عشان تلاقيها على أي جهاز.';
    }
    if (sub) {
      sub.textContent = s
        ? 'أي تعديل بتحفظه بيروح لحسابك، وتلاقيه على أي جهاز تسجل دخولك منه.'
        : 'سجّل دخولك بحسابك، أو اعمل حساب جديد، وبياناتك تمشي معاك على كل أجهزتك.';
    }
    if (btn) btn.textContent = s ? 'إدارة الحساب' : 'دخول أو حساب جديد';

    var mail = $('jwAcctEmail');
    if (mail) mail.textContent = s ? (s.email || '—') : '—';
    var st = $('jwAcctState');
    if (st) st.textContent = lastSync ? 'آخر مزامنة: ' + timeText(lastSync) : 'متصل';
  }

  function timeText(ms) {
    try {
      var d = new Date(ms);
      return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }

  /* ---------------------------------------------------------------- sync --- */

  function collect() {
    var out = {};
    var keys = Object.keys(ls());
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k.indexOf('jadwaly_') !== 0) continue;
      if (EXCLUDE.indexOf(k) >= 0) continue;
      var v = ls().getItem(k);
      if (typeof v === 'string') out[k] = v;
    }
    return out;
  }

  function fp(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    return h.toString(36) + ':' + str.length.toString(36);
  }

  function applyServer(payload) {
    if (!payload || !payload.records) return false;
    var ts = readJSON(TS_KEY, {});
    var fps = readJSON(FP_KEY, {});
    var changed = false;
    var keys = Object.keys(payload.records);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var rec = payload.records[k];
      if (!rec || typeof rec.d !== 'string') continue;
      if (k === OWNER_KEY || k === BACKUP_KEY || EXCLUDE.indexOf(k) >= 0) continue;
      if ((ts[k] || 0) >= rec.ts) continue;
      try { ls().setItem(k, rec.d); } catch (e) { continue; }
      ts[k] = rec.ts;
      fps[k] = fp(rec.d);
      changed = true;
    }
    writeJSON(TS_KEY, ts);
    writeJSON(FP_KEY, fps);
    return changed;
  }

  async function pull() {
    var data = await api('/data', { method: 'GET' });
    lastSync = data.now || Date.now();
    return applyServer(data);
  }

  async function push(force) {
    if (pushing || !session()) return false;
    // Never upload this device's data into an account it does not belong to.
    if (currentOwner() !== session().user_id) return false;
    pushing = true;
    try {
      var records = collect();
      var fps = readJSON(FP_KEY, {});
      var now = Date.now();
      var out = {};
      var keys = Object.keys(records);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (!force && fps[k] === fp(records[k])) continue;
        out[k] = { d: records[k], ts: now };
      }
      if (!Object.keys(out).length) return false;
      var data = await api('/data', { method: 'POST', body: { records: out } });
      var saved = readJSON(FP_KEY, {});
      for (var j = 0; j < keys.length; j++) {
        if (out[keys[j]]) saved[keys[j]] = fp(records[keys[j]]);
      }
      writeJSON(FP_KEY, saved);
      lastSync = data.now || Date.now();
      applyServer(data);
      render();
      return true;
    } finally {
      pushing = false;
    }
  }

  function maybeReload(changed) {
    if (!changed) return;
    try {
      var last = Number(window.sessionStorage.getItem('jadwaly_sync_reload_ts') || 0);
      if (Date.now() - last < 10000) return;
      window.sessionStorage.setItem('jadwaly_sync_reload_ts', String(Date.now()));
    } catch (e) {}
    window.location.reload();
  }

  async function syncNow(opts) {
    opts = opts || {};
    if (!session()) return;
    try {
      await bindAccount(session());
      var changed = await pull();
      var hadEmptyServer = false;
      if (opts.importLegacyIfEmpty) {
        // Only when this phone has nothing of its own yet. A student who has been
        // using the app offline must not have months of work replaced by an old
        // account's older copy.
        var serverEmpty = !Object.keys(readJSON(TS_KEY, {})).length;
        var localEmpty = !Object.keys(collect()).some(function (k) { return DATA_KEYS.indexOf(k) >= 0; });
        if (serverEmpty && localEmpty) hadEmptyServer = await importLegacy(true);
      }
      await push(false);
      status(opts.quiet ? '' : 'متزامن. آخر مزامنة: ' + timeText(lastSync), 'ok');
      render();
      if (hadEmptyServer || changed) maybeReload(opts.reloadOnChange !== false);
    } catch (e) {
      if (e.status === 401) { clearSession(); render(); openSheet('auth'); }
      status(msg(e), 'error');
    }
  }

  function schedulePush() {
    if (!session()) return;
    if (pushTimer) window.clearTimeout(pushTimer);
    pushTimer = window.setTimeout(function () {
      pushTimer = null;
      push(false).catch(function () {});
    }, 2500);
  }

  /* -------------------------------------------------------- legacy import --- */

  async function importLegacy(silent) {
    var s = session();
    if (!s || !s.user_id) return false;
    try {
      var res = await fetch(SB + '/rest/v1/student_data?select=data&user_id=eq.' + encodeURIComponent(s.user_id), {
        headers: sbHeaders(await freshToken()),
        cache: 'no-store'
      });
      if (!res.ok) return false;
      var rows = await res.json();
      var storage = rows && rows[0] && rows[0].data && rows[0].data.storage;
      if (!storage || typeof storage !== 'object') return false;
      var keys = Object.keys(storage).filter(function (k) {
        return k.indexOf('jadwaly_') === 0 && EXCLUDE.indexOf(k) < 0;
      });
      if (!keys.length) return false;
      if (!silent) {
        var hasLocal = Object.keys(collect()).some(function (k) { return DATA_KEYS.indexOf(k) >= 0; });
        if (hasLocal && !window.confirm('في بيانات على الجهاز. بيانات الحساب القديم هتستبدلها. تحب تكمل؟')) return false;
      }
      for (var i = 0; i < keys.length; i++) {
        if (typeof storage[keys[i]] === 'string') ls().setItem(keys[i], storage[keys[i]]);
      }
      try { ls().removeItem(FP_KEY); } catch (e) {}
      return true;
    } catch (e) {
      return false;
    }
  }

  /* -------------------------------------------------------------- actions --- */

  async function doAuth() {
    if (pending) return;
    var email = ($('jwAuthEmail').value || '').trim();
    var pass = $('jwAuthPass').value || '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { status('اكتب إيميل صحيح.', 'error'); return; }
    if (pass.length < 8) { status('كلمة المرور 8 حروف على الأقل.', 'error'); return; }
    if (mode === 'signup') {
      var pass2 = $('jwAuthPass2').value || '';
      if (pass !== pass2) { status('كلمتين المرور مش زي بعض.', 'error'); return; }
    }
    pending = true;
    var btn = $('jwAuthSubmit');
    busy(btn, true, mode === 'signup' ? 'بنعمل الحساب…' : 'بندخل…');
    status('');
    try {
      if (mode === 'signup') {
        var up = await sb('/auth/v1/signup', { body: { email: email, password: pass } });
        if (up.access_token) {
          saveSession(up);
          status('تم إنشاء الحساب. أهلاً بيك!', 'ok');
        } else {
          status('تم إنشاء الحساب. افتح إيميلك واضغط رابط التأكيد، وبعدها سجّل دخولك.', 'ok');
          setMode('login');
          pending = false;
          busy(btn, false);
          return;
        }
      } else {
        var data = await sb('/auth/v1/token?grant_type=password', { body: { email: email, password: pass } });
        if (!data.access_token) throw new Error('حصلت مشكلة في الدخول، جرّب تاني.');
        saveSession(data);
      }
      lastSync = 0;
      status('اتصلت. بجيب بياناتك…', 'ok');
      render();
      showView('account');
      await syncNow({ importLegacyIfEmpty: true, reloadOnChange: true });
      var wasGated = $('jwAcctSheet').classList.contains('gate');
      setGate(false);
      if (!wasGated) closeSheet();
      // the profile flow waits for this on a new device
      try { window.dispatchEvent(new Event('jadwaly:signed-in')); } catch (e) {}
    } catch (e) {
      status(msg(e), 'error');
      if (e && e.message === 'network') offerOffline();
    } finally {
      pending = false;
      busy(btn, false);
    }
  }

  async function doChangePassword() {
    if (pending) return;
    var current = $('jwPwCurrent').value || '';
    var next = $('jwPwNext').value || '';
    var next2 = $('jwPwNext2').value || '';
    if (!current) { status('اكتب كلمة المرور الحالية.', 'error'); return; }
    if (next.length < 8) { status('كلمة المرور الجديدة 8 حروف على الأقل.', 'error'); return; }
    if (next !== next2) { status('كلمتين المرور مش زي بعض.', 'error'); return; }
    pending = true;
    var btn = $('jwPwSubmit');
    busy(btn, true, 'بنحفظ…');
    try {
      // Supabase asks for the current password again when it is set to be strict,
      // so sign in with it first: that also proves it is the owner doing this.
      // The update itself carries the current password too, so the dashboard's
      // "require current password" setting can be on without breaking this screen.
      var s = session();
      var check = await sb('/auth/v1/token?grant_type=password', { body: { email: s.email, password: current } });
      if (!check.access_token) throw new Error('كلمة المرور الحالية مش مظبوطة.');
      saveSession(check);
      await sb('/auth/v1/user', { method: 'PUT', token: check.access_token, body: { password: next, current_password: current } });
      status('كلمة المرور اتغيرت. استخدمها في المرة الجاية.', 'ok');
      $('jwPwForm').hidden = true;
      $('jwPwToggle').setAttribute('aria-expanded', 'false');
      $('jwPwCurrent').value = '';
      $('jwPwNext').value = '';
      $('jwPwNext2').value = '';
      render();
    } catch (e) {
      status(msg(e), 'error');
    } finally {
      pending = false;
      busy(btn, false);
    }
  }

  async function doForgot() {
    if (pending) return;
    var email = ($('jwForgotEmail').value || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { status('اكتب إيميل صحيح.', 'error'); return; }
    pending = true;
    var btn = $('jwForgotSend');
    busy(btn, true, 'بنبعت…');
    try {
      var redirect = window.location.origin + window.location.pathname;
      await sb('/auth/v1/recover?redirect_to=' + encodeURIComponent(redirect), { body: { email: email } });
      status('لو الإيميل ده متسجل عندنا، هيوصلك رابط لإعادة تعيين كلمة المرور. شوف صندوق الوارد (والإسبام).', 'ok');
    } catch (e) {
      status(msg(e), 'error');
    } finally {
      pending = false;
      busy(btn, false);
    }
  }

  async function doReset() {
    if (pending) return;
    var pass = $('jwResetPass').value || '';
    var pass2 = $('jwResetPass2').value || '';
    if (pass.length < 8) { status('كلمة المرور 8 حروف على الأقل.', 'error'); return; }
    if (pass !== pass2) { status('كلمتين المرور مش زي بعض.', 'error'); return; }
    var s = session();
    if (!s) { status('الرابط ده انتهت صلاحيته. اطلب رابط جديد من «نسيت كلمة المرور؟».', 'error'); return; }
    pending = true;
    var btn = $('jwResetSubmit');
    busy(btn, true, 'بنحفظ…');
    try {
      await sb('/auth/v1/user', { method: 'PUT', token: s.access_token, body: { password: pass } });
      render();
      showView('account');
      await syncNow({ importLegacyIfEmpty: true });
      status('كلمة المرور اتغيرت. جاهز تكمل.', 'ok');
    } catch (e) {
      status(msg(e), 'error');
    } finally {
      pending = false;
      busy(btn, false);
    }
  }

  async function doLogout() {
    var s = session();
    if (s && s.access_token) {
      try { await sb('/auth/v1/logout', { token: s.access_token, body: {} }); } catch (e) {}
    }
    clearSession();
    lastSync = 0;
    render();
    setMode('login');
    showView('auth');
    status('خرجت من حسابك. بياناتك لسه على الجهاز.', 'ok');
  }

  /* ----------------------------------------------------------------- wire --- */

  function wire() {
    var chip = $('jadwalyCloudOpen');
    if (chip) chip.addEventListener('click', function () { openSheet(); });
    var cardBtn = $('jwAcctCardBtn');
    if (cardBtn) cardBtn.addEventListener('click', function () { openSheet(); });
    var close = $('jwAcctClose');
    if (close) close.addEventListener('click', closeSheet);
    var back = $('jwAcctBackdrop');
    if (back) back.addEventListener('click', closeSheet);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && $('jwAcctSheet').classList.contains('show')) closeSheet();
    });

    var login = $('jwModeLogin');
    if (login) login.addEventListener('click', function () { setMode('login'); });
    var signup = $('jwModeSignup');
    if (signup) signup.addEventListener('click', function () { setMode('signup'); });

    var form = $('jwAuthForm');
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); doAuth(); });

    var eye = $('jwAuthEye');
    if (eye) eye.addEventListener('click', function () {
      var f = $('jwAuthPass');
      var show = f.type === 'password';
      f.type = show ? 'text' : 'password';
      eye.textContent = show ? '🙈' : '👁️';
      eye.setAttribute('aria-label', show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
    });

    var forgotOpen = $('jwForgotOpen');
    if (forgotOpen) forgotOpen.addEventListener('click', function () {
      var s = session();
      $('jwForgotEmail').value = s ? (s.email || '') : ($('jwAuthEmail').value || '');
      status('');
      showView('forgot');
    });
    var forgotBack = $('jwForgotBack');
    if (forgotBack) forgotBack.addEventListener('click', function () { showView(session() ? 'account' : 'auth'); });
    var forgotSend = $('jwForgotSend');
    if (forgotSend) forgotSend.addEventListener('click', doForgot);

    var syncBtn = $('jwSyncNow');
    if (syncBtn) syncBtn.addEventListener('click', function () {
      busy(syncBtn, true, 'بزامن…');
      syncNow({}).finally(function () { busy(syncBtn, false); });
    });

    var pwToggle = $('jwPwToggle');
    if (pwToggle) pwToggle.addEventListener('click', function () {
      var f = $('jwPwForm');
      f.hidden = !f.hidden;
      pwToggle.setAttribute('aria-expanded', String(!f.hidden));
      if (!f.hidden) $('jwPwCurrent').focus();
    });
    var pwForm = $('jwPwForm');
    if (pwForm) pwForm.addEventListener('submit', function (e) { e.preventDefault(); doChangePassword(); });

    var logout = $('jwLogout');
    if (logout) logout.addEventListener('click', doLogout);

    var resetBtn = $('jwResetSubmit');
    if (resetBtn) resetBtn.addEventListener('click', doReset);

    var offlineBtn = $('jwOfflineGo');
    if (offlineBtn) offlineBtn.addEventListener('click', goLocalOnly);

    var legacyBtn = $('jwLegacyImportBtn');
    if (legacyBtn) legacyBtn.addEventListener('click', async function () {
      var email = ($('jwLegacyEmail').value || '').trim();
      var pass = $('jwLegacyPassword').value || '';
      if (!email || !pass) { status('اكتب الإيميل والباسورد القديمين.', 'error'); return; }
      busy(legacyBtn, true, 'بجيب البيانات…');
      try {
        var data = await sb('/auth/v1/token?grant_type=password', { body: { email: email, password: pass } });
        if (!data.user || !data.user.id) throw new Error('مقدرتش أفتح الحساب القديم.');
        var res = await fetch(SB + '/rest/v1/student_data?select=data&user_id=eq.' + encodeURIComponent(data.user.id), {
          headers: sbHeaders(data.access_token), cache: 'no-store'
        });
        if (!res.ok) throw new Error('مقدرتش أقرأ بيانات الحساب القديم.');
        var rows = await res.json();
        var storage = rows && rows[0] && rows[0].data && rows[0].data.storage;
        if (!storage || typeof storage !== 'object') throw new Error('مفيش بيانات محفوظة في الحساب القديم.');
        var keys = Object.keys(storage).filter(function (k) { return k.indexOf('jadwaly_') === 0 && EXCLUDE.indexOf(k) < 0; });
        if (!keys.length) throw new Error('مفيش بيانات محفوظة في الحساب القديم.');
        for (var i = 0; i < keys.length; i++) {
          if (typeof storage[keys[i]] === 'string') ls().setItem(keys[i], storage[keys[i]]);
        }
        try { ls().removeItem(FP_KEY); } catch (e) {}
        status('تم استيراد ' + keys.length + ' مجموعة بيانات. جاري رفعها لحسابك…', 'ok');
        if (session()) await push(true);
        window.setTimeout(function () { window.location.reload(); }, 900);
      } catch (e) {
        status(msg(e), 'error');
      } finally {
        busy(legacyBtn, false);
      }
    });
  }

  /* ------------------------------------------------------------ deep link --- */

  function readHashSession() {
    var hash = String(window.location.hash || '').replace(/^#/, '');
    if (!hash) return '';
    var params = {};
    hash.split('&').forEach(function (pair) {
      var i = pair.indexOf('=');
      if (i < 0) return;
      params[decodeURIComponent(pair.slice(0, i))] = decodeURIComponent(pair.slice(i + 1));
    });
    if (params.access_token && params.refresh_token) {
      saveSession({
        access_token: params.access_token,
        refresh_token: params.refresh_token,
        expires_in: Number(params.expires_in || 3600),
        user_id: params.user_id || ''
      });
      if (!session().email) {
        // the recovery link carries no email; ask Supabase who this is
        sb('/auth/v1/user', { method: 'GET', token: params.access_token })
          .then(function (user) {
            if (user && user.email) {
              var s = session();
              s.email = user.email;
              s.user_id = user.id || s.user_id;
              writeJSON(SESS_KEY, s);
              render();
            }
          })
          .catch(function () {});
      }
      var type = params.type || '';
      try {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (e) {}
      return type === 'recovery' ? 'reset' : 'account';
    }
    var m = /(?:^|&)reset=([A-Za-z0-9_\-]+)/.exec(hash);
    if (m) {
      resetToken = m[1];
      try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) {}
      return 'reset';
    }
    return '';
  }

  /* ----------------------------------------------------------------- boot --- */

  // A mascot image that fails to load must disappear, not sit there broken.
  function guardMascot() {
    function hide(img) {
      img.setAttribute('aria-hidden', 'true');
      img.style.setProperty('display', 'none', 'important');
      var host = null;
      try { host = img.closest('#zaghloolFloat, #zaghloolPanel, .zaghlool-card'); } catch (e) {}
      if (host) host.style.setProperty('display', 'none', 'important');
    }
    document.addEventListener('error', function (e) {
      var t = e.target;
      if (t && t.tagName === 'IMG' && /zaghlool/i.test(t.getAttribute('src') || '')) hide(t);
    }, true);
    function scan() {
      var imgs = document.querySelectorAll('img[src*="zaghlool"]');
      for (var i = 0; i < imgs.length; i++) {
        if (imgs[i].complete && imgs[i].naturalWidth === 0) hide(imgs[i]);
      }
    }
    scan();
    // the mascot is drawn by other scripts after load, and an image can fail
    // before it is attached to the page, so watch for it and re-check a few times
    try {
      var mo = new MutationObserver(function (records) {
        for (var r = 0; r < records.length; r++) {
          var added = records[r].addedNodes || [];
          for (var a = 0; a < added.length; a++) {
            var node = added[a];
            if (node.nodeType !== 1) continue;
            if (node.tagName === 'IMG' && /zaghlool/i.test(node.getAttribute('src') || '')) {
              node.addEventListener('error', function () { hide(this); });
            }
          }
        }
        scan();
      });
      mo.observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
    // belt and braces: the widget is re-drawn as the app changes tabs
    var ticks = 0;
    var timer = window.setInterval(function () {
      scan();
      if (++ticks > 30) window.clearInterval(timer);
    }, 700);
  }

  function boot() {
    wire();
    guardMascot();
    // a saved database URL or token from the old build must not stay on the device
    try { ls().removeItem('jadwaly_turso_url'); } catch (e) {}
    try { ls().removeItem('jadwaly_turso_token'); } catch (e) {}
    try { ls().removeItem('jadwaly_sync_state'); } catch (e) {}

    var deepView = readHashSession();
    render();

    var needsAccount = false;
    try {
      var hasProfile = false;
      try {
        var prof = JSON.parse(ls().getItem('jadwaly_profile') || 'null');
        hasProfile = !!(prof && prof.name);
      } catch (e4) {}
      // A phone that already holds a timetable is never locked out of it: the
      // account is the door for a new device, not a lock on someone's own data.
      needsAccount = !ls().getItem('jadwaly_flow_v1') && !session() && !hasProfile && !ls().getItem('jadwaly_local_only');
    } catch (e) {}
    if (needsAccount && !deepView) {
      setGate(true);
      openSheet('auth');
      status('');
      if (navigator.onLine === false) offerOffline();
    }

    if (deepView) openSheet(deepView);
    if (deepView === 'reset') {
      status('اختار كلمة مرور جديدة لحسابك.', 'ok');
      if (session()) showView('reset');
    }

    if (session()) {
      freshToken().then(function (t) {
        if (!t) { render(); return; }
        syncNow({ quiet: true, importLegacyIfEmpty: true, reloadOnChange: false });
      });
    }

    window.jadwalyCloudScheduleSave = schedulePush;

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      if (!session()) return;
      if (Date.now() - lastSync < 120000) return;
      syncNow({ quiet: true, reloadOnChange: false });
    });
    window.addEventListener('online', function () {
      if (session()) syncNow({ quiet: true, reloadOnChange: false });
    });

    // Safety net: some screens save without calling the app's save hook. This
    // check costs nothing when nothing changed, because push() returns before
    // any request when every key still matches what the account already has.
    window.setInterval(function () {
      if (!session()) return;
      if (document.visibilityState !== 'visible') return;
      push(false).catch(function () {});
    }, 45000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

