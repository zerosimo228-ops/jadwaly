/* «اسأل جدولي» — المساعد الذكي (نسخة المعاينة)
   ------------------------------------------------------------------
   • الذكاء الاصطناعي بيتنادى بس لما مساعد التطبيق المحلي ميعرفش يرد.
   • المحادثة كلها متخزنة في التطبيق نفسه (localStorage) مش عند أي مزوّد،
     وبتتبعت مع كل سؤال — فأي مزوّد يكمّل مكان اللي قبله والطالب مش بيحس بفرق.
   • مفيش أي مفتاح في الصفحة: المفاتيح على السيرفر (Supabase secrets)،
     والسيرفر هو اللي بيبدّل بين المزوّدين لما عدّاد واحد يخلص.
   • لو السيرفر مش متاح أو الجلسة انتهت: بنرجّع null، والبوت المحلي يرد عادي. */
(function () {
  'use strict';

  var FN = 'https://yepvyqctkdgwovjsiely.supabase.co/functions/v1/ask-ai-v2';
  var SESS_KEY = 'jadwaly_sb_session';
  var CHAT_KEY = 'jadwaly_ai_chat_v1';
  var HINT_KEY = 'jadwaly_ai_guest_hint';
  var MAX_TURNS = 16;
  var MAX_CHARS = 5000;
  var TURN_CHARS = 900;
  var TIMEOUT = 25000;

  /* سؤال منهج/شرح؟ (يعني حاجة تستاهل الذكاء الاصطناعي) */
  var CURR = /(اشرح|فسّر|فسر|وضّح|وضح|عرّف|عرف|الفرق بين|قارن|علّل|علل|اذكر|احسب|حلّ|حل |مثال|امثلة|أمثلة|أنواع|انواع|قاعدة|قواعد|إعراب|اعراب|تعريف|منهج|ليه|لماذا|هل |ما هو|ايه هو|إيه هو|اكتب|لخص|تلخيص|سبب|أسباب|اسباب|خطوات|قانون|معادلة|تمرين|مسألة|مساله)/;
  /* سؤال عن التطبيق نفسه؟ ده بيتجاوب محليًا ومن غير أي مفتاح */
  var APPW = /(ازاي|إزاي|اضيف|أضيف|احذف|أحذف|نسخة|نسخ|احتياطي|جدول|جدولي|مهمة|مهام|امتحان|امتحانات|درجة|درجات|ملاحظة|ملاحظات|بطاقات|مراجعة|التطبيق|الموقع|حساب|تسجيل|دخول|اعدادات|إعدادات|وضع ليلي|طباعة|اطبع|مزامنة|بياناتي|النهارده|عندي ايه|فاضل|أقرب|اقرب|ميعاد|حصص|يومي|متوسط|أضعف|اضعف|المكتبة|بريميوم|زغلول)/;

  function readJSON(k) {
    try {
      var raw = localStorage.getItem(k);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function writeJSON(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }

  function session() {
    var s = readJSON(SESS_KEY);
    return s && s.access_token ? s : null;
  }

  /* رقم الطالب من التوكن — عشان محادثة كل حساب تفضل لوحدها */
  function userId(s) {
    try {
      if (s.user && s.user.id) return String(s.user.id);
      var p = String(s.access_token).split('.')[1] || '';
      p = p.replace(/-/g, '+').replace(/_/g, '/');
      while (p.length % 4) p += '=';
      var claims = JSON.parse(decodeURIComponent(escape(atob(p))));
      return String(claims.sub || 'anon');
    } catch (e) { return 'anon'; }
  }

  function chatStore() {
    var s = session();
    var uid = s ? userId(s) : 'anon';
    var d = readJSON(CHAT_KEY);
    if (!d || d.v !== 1 || d.uid !== uid || !Array.isArray(d.turns)) {
      d = { v: 1, uid: uid, turns: [] };
      writeJSON(CHAT_KEY, d);
    }
    return d;
  }

  function trimTurns(d) {
    var turns = d.turns;
    while (turns.length > MAX_TURNS) turns.shift();
    var total = 0, i;
    for (i = 0; i < turns.length; i++) total += (turns[i].t || '').length;
    while (turns.length > 1 && total > MAX_CHARS) {
      total -= (turns[0].t || '').length;
      turns.shift();
    }
    return d;
  }

  /* البوت المحلي بينادي الدالة دي مع كل سؤال وكل رد — محلي أو ذكي */
  function log(role, text, src) {
    var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!t) return;
    var d = chatStore();
    var r = role === 'assistant' ? 'assistant' : 'user';
    var last = d.turns[d.turns.length - 1];
    if (last && last.r === r && last.t === t.slice(0, TURN_CHARS)) return;
    d.turns.push({ r: r, t: t.slice(0, TURN_CHARS), s: src || '', ts: Date.now() });
    writeJSON(CHAT_KEY, trimTurns(d));
  }

  function clear() {
    var s = session();
    writeJSON(CHAT_KEY, { v: 1, uid: s ? userId(s) : 'anon', turns: [] });
  }

  function history() {
    var d = chatStore();
    return d.turns.map(function (x) { return { role: x.r, text: x.t }; });
  }

  /* آخر سؤال اتسجل هو السؤال الحالي — بنشيله عشان ميبقاش مكرر */
  function historyWithoutCurrent(q) {
    var h = history();
    var last = h[h.length - 1];
    if (last && last.role === 'user' && last.text === String(q).replace(/\s+/g, ' ').trim().slice(0, TURN_CHARS)) h.pop();
    return h.slice(-12);
  }

  /* فقاعة الرسالة في التطبيق نص عادي، فبنشيل أي رموز ماركداون جاية من المزوّد */
  function plain(t) {
    return String(t == null ? '' : t)
      .replace(/\r/g, '')
      .replace(/^#{1,6}\s*/gm, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^\s*[-*]\s+/gm, '• ')
      .replace(/\*\*/g, '')
      .replace(/[ \t]+$/gm, '')
      .trim();
  }

  function shouldAnswer(q) {
    var t = String(q || '').trim();
    if (t.length < 8) return false;
    if (APPW.test(t)) return false;
    return CURR.test(t) || t.indexOf('?') >= 0 || t.indexOf('؟') >= 0;
  }

  var CHIPS = [
    { t: 'الامتحانات', act: 'nav:exams' },
    { t: 'درجاتي', act: 'nav:grades' },
    { t: 'محادثة جديدة', act: 'ai-reset' }
  ];

  function ask(opts) {
    var q = String((opts && opts.question) || '').trim();
    if (q.length < 2) return Promise.resolve(null);

    var s = session();
    if (!s) {
      /* مش مسجل دخول: نقول له مرة واحدة بس، والباقي البوت المحلي يرد عادي */
      var hinted = false;
      try { hinted = sessionStorage.getItem(HINT_KEY) === '1'; } catch (e) {}
      if (!hinted && shouldAnswer(q)) {
        try { sessionStorage.setItem(HINT_KEY, '1'); } catch (e) {}
        return Promise.resolve({
          text: 'السؤال ده محتاج المساعد الذكي، وهو بيشتغل لما تسجل دخول (مجاني).\nسجل من «الإعدادات» ← «حسابك في جدولي بلس»، وبعدها ارجع اسألني تاني.',
          chips: [{ t: 'افتح الإعدادات', act: 'nav:settings' }],
          via: 'hint'
        });
      }
      return Promise.resolve(null);
    }

    var c = (opts && opts.context) || {};
    var ctx = {};
    if (c.track) ctx.track = String(c.track).slice(0, 40);
    if (c.grade) ctx.grade = String(c.grade).slice(0, 40);
    if (c.subject) ctx.subject = String(c.subject).slice(0, 60);
    if (!ctx.subject && Array.isArray(c.subjects)) {
      for (var i = 0; i < c.subjects.length; i++) {
        var nm = String(c.subjects[i] || '');
        if (nm && q.indexOf(nm) >= 0) { ctx.subject = nm.slice(0, 60); break; }
      }
    }

    var ctrl = null, timer = null;
    try { ctrl = new AbortController(); timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, TIMEOUT); } catch (e) {}

    return fetch(FN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.access_token },
      body: JSON.stringify({ q: q, ctx: ctx, history: historyWithoutCurrent(q) }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; });
    }).then(function (d) {
      if (timer) clearTimeout(timer);
      if (d && d.answer) {
        var t = plain(d.answer);
        var left = (typeof d.limit === 'number' && typeof d.used === 'number') ? d.limit - d.used : null;
        if (left !== null && left <= 3 && left >= 0) t += '\n\n(فاضل ' + left + ' سؤال النهاردة)';
        if (!d.out) t += '\n\n✦ إجابة من المساعد الذكي — راجعها مع كتابك.';
        return { text: t, chips: CHIPS, via: d.out ? 'ai-out' : 'ai', provider: d.provider || '' };
      }
      if (d && d.message) return { text: d.message, chips: CHIPS, via: 'ai-msg' };
      return null;
    }).catch(function () {
      if (timer) clearTimeout(timer);
      return null;
    });
  }

  window.JadwalyAI = {
    ask: ask,
    log: log,
    clear: clear,
    history: history,
    shouldAnswer: shouldAnswer
  };
  /* الهوك اللي جوه بانل المساعد بيتنادى بس لما المحلي ميعرفش يرد */
  ask.shouldAnswer = shouldAnswer;
  window.JadwalyBotLLM = ask;
})();
