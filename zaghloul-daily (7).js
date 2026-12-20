/* ============================================================================
   zaghloul-daily.js — «زغلول النهارده»
   A single daily line from Zaghloul on the home page, tied to the student's real
   data (today's lessons, nearest exam, pending tasks), with a pre-recorded voice
   clip. One line per day, one automatic voice clip per day, no sentence repeats
   within a week. Everything is local: no network call, no live generation.

   Voice: ./zaghloul-voice.mp3 is one CBR sprite holding every recorded sentence;
   LIB[].s / LIB[].d are the byte-accurate offset and duration (ms) of each clip.
   Playback: WebAudio slice -> <audio> media fragment -> speechSynthesis -> silent.
   ========================================================================== */
(function () {
  'use strict';

  var SPRITE = 'zaghloul-voice.mp3';
  var LANG_KEY = 'jadwaly_lang';
  var SOUND_KEY = 'jadwaly_zaghlool_voice';      // 'on' (default) | 'off'
  var DAY_KEY = 'jadwaly_zaghlool_daily_v1';
  var NO_REPEAT_DAYS = 7;

  var LIB = [{"id":"lt1","cat":"lessons_today","ar":"عندك دروس النهارده، خلّينا نخلّص أول واحدة ونبني على كده.","en":"You have lessons today. Let's finish the first one and build on that.","s":0,"d":4032},{"id":"lt2","cat":"lessons_today","ar":"دروس النهارده مستنياك، ابدأ بدري وهتلاقي اليوم سهل.","en":"Today's lessons are waiting. Start early and the day gets easier.","s":4032,"d":3840},{"id":"lt3","cat":"lessons_today","ar":"يوم فيه دروس معناه يوم فيه إنجاز، خد كتابك وابدأ.","en":"A day with lessons is a day of progress. Grab your book and start.","s":7872,"d":4920},{"id":"lt4","cat":"lessons_today","ar":"قبل ما تخرج، بصّ على مواعيد النهارده وخد معاك اللي محتاجه.","en":"Before you head out, check today's times and take what you need.","s":12792,"d":3480},{"id":"nl1","cat":"no_lessons","ar":"النهارده فاضي من الدروس، فرصة تراجع حاجة صغيرة.","en":"No lessons today. A good chance to revise something small.","s":16272,"d":3360},{"id":"nl2","cat":"no_lessons","ar":"مفيش دروس النهارده، خد نص ساعة مراجعة وبعدها ارتاح.","en":"No lessons today. Take half an hour to revise, then rest.","s":19632,"d":3960},{"id":"nl3","cat":"no_lessons","ar":"يوم فاضي؟ خلّيه يوم مراجعة خفيفة بدل ما يعدي كده.","en":"An empty day? Make it a light revision day instead of letting it pass.","s":23592,"d":3864},{"id":"nl4","cat":"no_lessons","ar":"مفيش حصص النهارده، جرّب تحل أسئلة في أضعف مادة عندك.","en":"No classes today. Try some questions in your weakest subject.","s":27456,"d":4152},{"id":"ev1","cat":"exam_very_soon","ar":"الامتحان على الأبواب، ركز في المراجعة وبلاش حاجات جديدة.","en":"The exam is very close. Focus on revision, skip new material.","s":31608,"d":4152},{"id":"ev2","cat":"exam_very_soon","ar":"فاضل كام يوم على الامتحان، نام كويس وراجع الأساسيات.","en":"A few days left before the exam. Sleep well and revise the basics.","s":35760,"d":3984},{"id":"es1","cat":"exam_soon","ar":"فاضل أيام على الامتحان، راجع حاجة صغيرة كل يوم.","en":"A few days until the exam. Revise something small every day.","s":39744,"d":3816},{"id":"es2","cat":"exam_soon","ar":"الامتحان قرّب، خلي مراجعتك على الأسئلة مش على القراءة بس.","en":"The exam is near. Revise through questions, not just reading.","s":43560,"d":4152},{"id":"es3","cat":"exam_soon","ar":"الوقت اللي فاضل قبل الامتحان يكفي، بس محتاج تبدأ النهارده.","en":"There is enough time before the exam, but you need to start today.","s":47712,"d":3744},{"id":"td1","cat":"tasks_due","ar":"عندك مهام مستنياك النهارده، خلّص واحدة منهم دلوقتي.","en":"You have tasks waiting today. Finish one right now.","s":51456,"d":3792},{"id":"td2","cat":"tasks_due","ar":"مهامك مش هتخلص لوحدها، ابدأ بأصغر واحدة.","en":"Your tasks won't finish themselves. Start with the smallest one.","s":55248,"d":3384},{"id":"td3","cat":"tasks_due","ar":"عندك حاجات ناقصة النهارده، اقفل واحدة وارتاح بعدها.","en":"You have unfinished things today. Close one, then rest.","s":58632,"d":3696},{"id":"ad1","cat":"all_done","ar":"خلّصت مهامك النهارده، برافو عليك، خد راحة تستاهلها.","en":"You finished today's tasks. Well done, take a well-earned rest.","s":62328,"d":4032},{"id":"ad2","cat":"all_done","ar":"كل حاجة خلصت النهارده، فخور بيك، بكرة نبدأ غير.","en":"Everything is done today. Proud of you. Tomorrow we start fresh.","s":66360,"d":4056},{"id":"ad3","cat":"all_done","ar":"إنجاز النهارده كامل، حافظ على الحماس ده.","en":"Today's work is complete. Keep that momentum.","s":70416,"d":2832},{"id":"em1","cat":"empty","ar":"لسه مفيش دروس ولا مهام، ضيف أول درس وهنظّم معاك.","en":"No lessons or tasks yet. Add your first lesson and we'll organize it together.","s":73248,"d":4200},{"id":"em2","cat":"empty","ar":"ابدأ بحاجة صغيرة: ضيف مواعيدك وأنا هفكرك.","en":"Start small: add your schedule and I'll remind you.","s":77448,"d":3720},{"id":"em3","cat":"empty","ar":"جدولك فاضي، خلّينا نملا بأول خطوة بسيطة.","en":"Your schedule is empty. Let's fill it with one simple step.","s":81168,"d":3624},{"id":"g1","cat":"generic","ar":"نص ساعة بتركيز أحسن من ساعتين وانت مش مركز.","en":"Half an hour focused beats two hours distracted.","s":84792,"d":3408},{"id":"g2","cat":"generic","ar":"ذاكر وبعدين اختبر نفسك، الاختبار بيثبت المعلومة.","en":"Study, then test yourself. Testing makes it stick.","s":88200,"d":4224},{"id":"g3","cat":"generic","ar":"خد راحة خمس دقايق كل ساعة، دماغك هتشتغل أحسن.","en":"Take a five-minute break every hour. Your brain works better.","s":92424,"d":3456},{"id":"g4","cat":"generic","ar":"اشرب مياه، وابعد عن الموبايل وانت بتذاكر.","en":"Drink water and keep the phone away while you study.","s":95880,"d":2880},{"id":"g5","cat":"generic","ar":"لو حاسس إنك مش قادر تبدأ، ابدأ بخمس دقايق بس.","en":"If starting feels hard, start with just five minutes.","s":98760,"d":3840},{"id":"g6","cat":"generic","ar":"راجع اللي ذاكرته امبارح قبل ما تبدأ الجديد.","en":"Review yesterday's work before starting something new.","s":102600,"d":2784},{"id":"right","cat":"event","ar":"برافو! إجابة صح، كمّل كده.","en":"Nice! Correct answer, keep going.","s":105384,"d":2736},{"id":"wrong","cat":"event","ar":"مش مشكلة، غلطة وبتتعلم منها. جرّب تاني.","en":"No problem. Mistakes teach you. Try again.","s":108120,"d":3816},{"id":"celebrate","cat":"event","ar":"إنجاز جديد! برافو عليك.","en":"New achievement! Well done.","s":111936,"d":2256},{"id":"level","cat":"event","ar":"مستوى جديد! كمّل بنفس الحماس.","en":"New level! Keep that energy.","s":114192,"d":2856},{"id":"task_done","cat":"event","ar":"مهمة خلصت، خطوة أحسن.","en":"Task done. One step further.","s":117048,"d":2184},{"id":"streak","cat":"event","ar":"يوم ورا يوم وانت ماشي صح.","en":"Day after day, you are on track.","s":119232,"d":2232},{"id":"welcome","cat":"event","ar":"أهلًا بيك! يلا نبدأ.","en":"Welcome back! Let us start.","s":121464,"d":2088}];

    var CSS = ".zg-daily{position:relative;display:flex;gap:14px;align-items:flex-start;background:linear-gradient(135deg,#f4f1ff,#ffffff);border:1px solid #e2dcfb;border-radius:20px;padding:14px 16px;margin:14px 0 4px;box-shadow:0 6px 18px #241a4a0f;overflow:visible}\n.zg-daily *{box-sizing:border-box}\n.zg-daily-bear{flex:0 0 auto;width:64px;height:64px;border-radius:16px;background:#fff;border:1px solid #e6e1fb;display:grid;place-items:center;overflow:hidden}\n.zg-daily-bear img{width:100%;height:100%;object-fit:contain;display:block;transform-origin:50% 85%}\n.zg-daily.is-speaking .zg-daily-bear img{animation:zgTalk .55s ease-in-out infinite}\n@keyframes zgTalk{0%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-3px) rotate(-2deg)}75%{transform:translateY(-2px) rotate(2deg)}}\n.zg-daily-body{flex:1 1 auto;min-width:0}\n.zg-daily-kicker{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.2px;color:#6a53e8;background:#ece8ff;border-radius:999px;padding:2px 9px;margin-bottom:6px}\n.zg-daily-line{margin:0 0 8px;font-size:15px;line-height:1.85;font-weight:700;color:#1f2340;overflow-wrap:anywhere}\n.zg-daily-facts{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}\n.zg-fact{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;line-height:1.6;color:#4b5170;background:#fff;border:1px solid #e7e4f7;border-radius:999px;padding:3px 9px;max-width:100%;overflow-wrap:anywhere}\n.zg-fact b{font-weight:400}\n.zg-daily-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}\n.zg-daily-hint{display:inline-block;font-size:11px;color:#8a7f5a;background:#fff8e6;border:1px solid #f0e2bd;border-radius:999px;padding:2px 9px;margin-top:2px}\nbody.dark .zg-daily-hint{background:#2a2415;border-color:#4a3f22;color:#d9c98f}\n.zg-daily .zg-play{font:inherit;font-weight:800;font-size:13px;color:#fff;background:linear-gradient(135deg,#8a76ff,#5b47c8);border:0;border-radius:12px;padding:9px 15px;cursor:pointer;box-shadow:0 4px 12px #5b47c833}\n.zg-daily .zg-play:active{transform:translateY(1px)}\n.zg-daily .zg-mute{font:inherit;font-size:11.5px;color:#5a5f7d;background:#fff;border:1px solid #e3e0f3;border-radius:999px;padding:6px 11px;cursor:pointer}\n.zg-daily .zg-mute[aria-pressed=\"false\"]{color:#8a5b00;background:#fff6e2;border-color:#f2dfb2}\nbody.dark .zg-daily{background:linear-gradient(135deg,#1d2340,#171b33);border-color:#2c3260;box-shadow:none}\nbody.dark .zg-daily-bear{background:#12162c;border-color:#2c3260}\nbody.dark .zg-daily-kicker{background:#2a2a5c;color:#b9b0ff}\nbody.dark .zg-daily-line{color:#eef0ff}\nbody.dark .zg-fact{background:#151a33;border-color:#2b3059;color:#b9bedd}\nbody.dark .zg-daily .zg-mute{background:#1b2140;border-color:#333a63;color:#c3c8e6}\n@media(max-width:650px){.zg-daily{gap:10px;padding:12px;border-radius:16px}.zg-daily-bear{width:48px;height:48px;border-radius:13px}.zg-daily-line{font-size:13.5px;line-height:1.8}.zg-daily .zg-play{font-size:12.5px;padding:8px 13px}}\n@media(prefers-reduced-motion:reduce){.zg-daily.is-speaking .zg-daily-bear img{animation:none}}\n/* Islam: Zaghloul never disappears. Keep him visible on every page and size,\n   even when the layout has no empty spot (he can be dragged away). */\nhtml body #zaghloolFloat.jw-mascot-no-space{opacity:1!important;visibility:visible!important;pointer-events:auto!important}\nhtml body.auth-open #zaghloolFloat{opacity:1!important;pointer-events:auto!important;visibility:visible!important}\nhtml.jw-welcome body #zaghloolFloat{visibility:visible!important;pointer-events:auto!important}\n/* talking: a small bounce so it is obvious the voice comes from him */\n#zaghloolFloat.zg-talking{animation:zgTalkBounce .38s ease-in-out infinite}\n#zaghloolFloat.zg-talking img,#zaghloolFloat.zg-talking canvas{animation:zgTalkMouth .38s ease-in-out infinite!important}\n@keyframes zgTalkBounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}\n@keyframes zgTalkMouth{0%,100%{transform:scale(1) rotate(0)}30%{transform:scale(1.04,.97) rotate(-1.2deg)}70%{transform:scale(.98,1.03) rotate(1deg)}}\n@media(prefers-reduced-motion:reduce){#zaghloolFloat.zg-talking{animation:none!important}#zaghloolFloat.zg-talking img,#zaghloolFloat.zg-talking canvas{animation:none!important}}";

/* ---------------------------------------------------------------- helpers */
  function arr(k) { try { var v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function lang() { return ls(LANG_KEY) === 'en' ? 'en' : 'ar'; }
  function T(ar, en) { return lang() === 'en' ? en : ar; }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function isoDay(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey() { return isoDay(new Date()); }
  function dayIndex() { return (new Date().getDay() + 1) % 7; }   /* app week starts Saturday */
  function parseDay(s) {
    if (!s || typeof s !== 'string') return null;
    var m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return isNaN(d.getTime()) ? null : d;
  }
  function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
  function clock(t) {
    var p = String(t || '').split(':'), h = Number(p[0]), mi = Number(p[1] || 0);
    if (isNaN(h)) return '';
    var am = h >= 12 ? (lang() === 'en' ? 'PM' : 'م') : (lang() === 'en' ? 'AM' : 'ص');
    var hh = h % 12 || 12;
    return hh + ':' + pad(mi) + ' ' + am;
  }

  /* ------------------------------------------------------------- the data */
  function readState() {
    var now = new Date();
    var today = isoDay(now);
    var wd = dayIndex();

    var lessons = arr('jadwaly_lessons');
    var todayLessons = lessons.filter(function (l) { return Number(l.day) === wd; })
      .sort(function (a, b) { return String(a.start).localeCompare(String(b.start)); });

    var exams = [];
    arr('jadwaly_exams').forEach(function (x) {
      if (!x) return;
      var d = parseDay(x.date);
      if (d) exams.push({ subject: x.subject || x.name || '', date: d, iso: isoDay(d) });
    });
    var single = parseDay(ls('jadwaly_exam_date'));
    if (single) exams.push({ subject: '', date: single, iso: isoDay(single) });
    var todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    exams = exams.filter(function (e) { return daysBetween(todayMid, e.date) >= 0; })
      .sort(function (a, b) { return a.date - b.date; });
    var nextExam = exams[0] || null;
    var examIn = nextExam ? daysBetween(todayMid, nextExam.date) : null;

    var tasks = arr('jadwaly_tasks').filter(function (t) { return t && typeof t === 'object'; });
    var pending = tasks.filter(function (t) { return !t.done; });
    var dueNow = pending.filter(function (t) { var d = t.due || t.dueDate; return d && String(d).slice(0, 10) <= today; });

    return {
      today: today,
      lessons: lessons,
      todayLessons: todayLessons,
      nextExam: nextExam,
      examIn: examIn,
      tasks: tasks,
      pending: pending,
      dueNow: dueNow,
      allDone: tasks.length > 0 && pending.length === 0
    };
  }

  /* Which kinds of line fit today, most relevant first. */
  function categoryChain(st) {
    var chain = [];
    if (!st.lessons.length && !st.tasks.length && st.examIn === null) chain.push('empty');
    if (st.examIn !== null && st.examIn <= 3) chain.push('exam_very_soon', 'exam_soon');
    else if (st.examIn !== null && st.examIn <= 7) chain.push('exam_soon');
    if (st.dueNow.length) chain.push('tasks_due');
    if (st.allDone) chain.push('all_done');
    if (st.todayLessons.length) chain.push('lessons_today');
    if (st.lessons.length && !st.todayLessons.length) chain.push('no_lessons');
    chain.push('generic');
    return chain;
  }

  function recentIds(hist, day) {
    var seen = {};
    (hist || []).forEach(function (h) {
      if (!h || !h.id || !h.d) return;
      var d = parseDay(h.d);
      if (!d) return;
      var age = daysBetween(d, new Date(day + 'T00:00:00'));
      if (age >= 0 && age < NO_REPEAT_DAYS) seen[h.id] = true;
    });
    return seen;
  }

  function seedIndex(seed, n) {
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h % n;
  }

  function choose(st, hist, day) {
    var used = recentIds(hist, day);
    var chain = categoryChain(st);
    var i, pool, free;
    for (i = 0; i < chain.length; i++) {
      pool = LIB.filter(function (s) { return s.cat === chain[i] && !used[s.id]; });
      if (pool.length) return pool[seedIndex(day + '|' + chain[i], pool.length)];
    }
    free = LIB.filter(function (s) { return s.cat !== 'event' && !used[s.id]; });
    if (free.length) return free[seedIndex(day, free.length)];
    /* everything was used this week: take the least recently used one */
    var age = {};
    (hist || []).forEach(function (h) { if (h && h.id) age[h.id] = h.d; });
    var sorted = LIB.filter(function (s) { return s.cat !== 'event'; }).sort(function (a, b) { return String(age[a.id] || '').localeCompare(String(age[b.id] || '')); });
    return sorted[0];
  }

  function loadDay() {
    var day = todayKey();
    var st = null;
    try { st = JSON.parse(ls(DAY_KEY) || 'null'); } catch (e) { st = null; }
    if (!st || typeof st !== 'object') st = {};
    var hist = Array.isArray(st.hist) ? st.hist : [];
    if (st.day !== day || !st.id || !LIB.some(function (s) { return s.id === st.id; })) {
      var data = readState();
      var pick = choose(data, hist, day);
      hist = hist.filter(function (h) { return h && h.d && daysBetween(parseDay(h.d) || new Date(0), new Date(day + 'T00:00:00')) < 21; });
      hist.push({ d: day, id: pick.id });
      st = { day: day, id: pick.id, spoke: false, hist: hist };
      ls(DAY_KEY, JSON.stringify(st));
    }
    return st;
  }

  function saveDay(st) { ls(DAY_KEY, JSON.stringify(st)); }

  function soundOn() { return ls(SOUND_KEY) !== 'off'; }

  /* ------------------------------------------------------------- the audio */
  var AC = null, buf = null, loading = null, node = null, playing = false, lastPath = '', gen = 0;

  function ctx() {
    if (AC) return AC;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { AC = new C(); } catch (e) { AC = null; }
    return AC;
  }

  function loadSprite() {
    if (buf) return Promise.resolve(buf);
    if (loading) return loading;
    var c = ctx();
    if (!c) return Promise.reject(new Error('no-audio-context'));
    loading = fetch(SPRITE, { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
      .then(function (b) {
        return new Promise(function (res, rej) {
          var p = c.decodeAudioData(b, res, rej);
          if (p && p.then) p.then(res, rej);
        });
      })
      .then(function (b) { buf = b; return b; })
      .catch(function (e) { loading = null; throw e; });
    return loading;
  }

  function stopVoice() {
    gen++;
    playing = false;
    if (node) { try { node.stop(); } catch (e) { } node = null; }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) { } }
    playing = false;
  }

  function playWithAudioElement(item) {
    return new Promise(function (res) {
      var a = new Audio(SPRITE + '#t=' + (item.s / 1000).toFixed(2) + ',' + ((item.s + item.d) / 1000).toFixed(2));
      a.volume = 1;
      var started = false, done = false;
      function finish(ok) { if (done) return; done = true; res(ok); }
      a.addEventListener('playing', function () { started = true; });
      a.onended = function () { finish(started); };
      a.onerror = function () { finish(started); };
      setTimeout(function () { finish(started); }, item.d + 900);
      var p = a.play();
      if (p && p.catch) p.catch(function () { finish(false); });
    });
  }

  function playWithSpeech(item) {
    return new Promise(function (res) {
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return res(false);
      try {
        var u = new SpeechSynthesisUtterance(lang() === 'en' ? item.en : item.ar);
        u.lang = lang() === 'en' ? 'en-US' : 'ar-EG';
        u.rate = 0.95;
        var started = false;
        u.onstart = function () { started = true; };
        u.onend = function () { res(started); };
        u.onerror = function () { res(false); };
        setTimeout(function () { res(started); }, item.d + 2500);
        window.speechSynthesis.speak(u);
      } catch (e) { res(false); }
    });
  }

  function markSpoken() {
    try {
      var st = loadDay();
      if (!st.spoke) { st.spoke = true; saveDay(st); }
    } catch (e) { }
  }

  function playClip(item, auto) {
    if (!item) return Promise.resolve(false);
    stopVoice();
    paintSpeaking(true);
    var c = ctx();
    function fallback() {
      return playWithAudioElement(item).then(function (ok) { return ok || playWithSpeech(item); });
    }
    if (!c) { lastPath = 'element/speech (no context)'; return fallback().then(function (ok) { paintSpeaking(false); return ok; }); }
    var ready = c.state === 'running' ? Promise.resolve(true) : c.resume().then(function () { return true; }).catch(function () { return false; });
    return ready.then(function (running) {
      if (!running || c.state !== 'running') { lastPath = 'element/speech (suspended)'; return fallback(); }
      return loadSprite().then(function (b) {
        var start = item.s / 1000;
        var dur = Math.min(item.d / 1000, Math.max(0.2, b.duration - start - 0.02));
        var src = c.createBufferSource();
        var g = c.createGain();
        src.buffer = b;
        src.connect(g); g.connect(c.destination);
        var t0 = c.currentTime + 0.04;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(1, t0 + 0.03);
        g.gain.setValueAtTime(1, t0 + Math.max(0.06, dur - 0.12));
        g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
        node = src;
        lastPath = 'webaudio';
        if (auto) markSpoken();
        src.start(t0, start, dur);
        return new Promise(function (res) {
          var mine = ++gen;
          var finished = false;
          function finish() {
            if (finished) return;
            finished = true;
            if (mine === gen) { playing = false; node = null; paintSpeaking(false); }
            res(true);
          }
          src.onended = finish;
          setTimeout(finish, item.d + 800);
          playing = true;
        });
      }).catch(function () { lastPath = 'element/speech (decode failed)'; return fallback(); });
    }).then(function (ok) { paintSpeaking(false); return ok; });
  }

  /* ------------------------------------------------------- the floating mascot */
  /* Islam: the floating Zaghloul is the one that talks, and he must never hide. */
  function mascotEl() { return document.getElementById('zaghloolFloat'); }

  function mascotTalk(on, text) {
    var b = mascotEl();
    if (!b) return;
    b.classList.toggle('zg-talking', !!on);
    var sp = document.getElementById('jwZagSpeech');
    if (!sp) return;
    if (on && text) {
      sp.textContent = text;
      sp.hidden = false;
      sp.setAttribute('data-zg-talking', '1');
    } else if (sp.getAttribute('data-zg-talking') === '1') {
      sp.hidden = true;
      sp.removeAttribute('data-zg-talking');
    }
  }

  /* Phrases for the extra moments. Clips are added to the same sprite; until a
     clip exists the moment stays silent instead of playing the wrong words. */
  var currentLine = '';
  var playedLog = [];   /* what actually got played, so a test can see which clip fired */
  var EVENTS = {
    right: { ar: 'برافو! إجابة صح، كمّل كده.', en: 'Nice! Correct answer, keep going.' },
    wrong: { ar: 'مش مشكلة، غلطة وبتتعلم منها. جرّب تاني.', en: 'No problem. Mistakes teach you. Try again.' },
    celebrate: { ar: 'إنجاز جديد! برافو عليك.', en: 'New achievement! Well done.' },
    level: { ar: 'مستوى جديد! كمّل بنفس الحماس.', en: 'New level! Keep that energy.' },
    task_done: { ar: 'مهمة خلصت، خطوة أحسن.', en: 'Task done. One step further.' },
    streak: { ar: 'يوم ورا يوم وانت ماشي صح.', en: 'Day after day, you are on track.' },
    welcome: { ar: 'أهلًا بيك! يلا نبدأ.', en: 'Welcome back! Let us start.' }
  };

  function playEvent(id) {
    var item = LIB.filter(function (s) { return s.id === id; })[0];
    if (!item) return Promise.resolve(false);
    if (!soundOn()) return Promise.resolve(false);
    playedLog.push(id);
    if (playedLog.length > 30) playedLog.shift();
    var previous = currentLine;
    currentLine = lang() === 'en' ? item.en : item.ar;
    return playClip(item, false).then(function (ok) {
      currentLine = previous;
      return ok;
    });
  }

  /* Hook the app's own mascot reactions so the same moments also speak. */
  var lastLevel = null;
  function levelSnapshot() {
    try {
      var api = window.jadwalyLadderApi;
      if (!api || !api.level) return null;
      var txt = String(api.level() || '');
      var m = /مستواك:\s*([^·]+)/.exec(txt);
      var p = /النقاط:\s*(\d+)/.exec(txt);
      if (!m) return null;
      return { name: m[1].replace(/\s+/g, ' ').trim(), total: p ? Number(p[1]) : null };
    } catch (e) { return null; }
  }

  function hookMascot() {
    var api = window.jadwalyMascot;
    if (!api || api.__zgHooked) return;
    api.__zgHooked = true;
    var original = api.react;
    api.react = function (kind) {
      var r = original && original.apply(this, arguments);
      /* A correct answer can push the student into a new level. The app keeps the
         level in jadwalyLadderApi, so compare it around the answer and play the
         level line instead of the plain «right» one when it goes up. */
      var snap = levelSnapshot();
      var leveled = !!(snap && lastLevel && snap.name !== lastLevel.name &&
        snap.total !== null && lastLevel.total !== null && snap.total > lastLevel.total);
      if (snap) lastLevel = snap;
      if (leveled) playEvent('level');
      else if (kind === 'right') playEvent('right');
      else if (kind === 'wrong') playEvent('wrong');
      else if (kind === 'celebrate') playEvent('celebrate');
      else if (kind === 'streak') playEvent('streak');
      return r;
    };
    var origCelebrate = api.celebrate;
    api.celebrate = function () {
      playEvent('celebrate');
      return origCelebrate && origCelebrate.apply(this, arguments);
    };
  }

  function hookTasks() {
    var toggle = window.toggleTask;
    if (!toggle || toggle.__zgHooked) return;
    var wrapped = function (id) {
      var before = {};
      try { arr('jadwaly_tasks').forEach(function (t) { before[t.id] = !!t.done; }); } catch (e) { }
      var r = toggle.apply(this, arguments);
      try {
        var after = arr('jadwaly_tasks').filter(function (t) { return t.id === id; })[0];
        if (after && after.done && !before[id]) playEvent('task_done');
      } catch (e) { }
      return r;
    };
    wrapped.__zgHooked = true;
    window.toggleTask = wrapped;
  }

  /* --------------------------------------------------------------- the card */
  var card = null, lineEl = null, factsEl = null, hintEl = null;

  function facts(st) {
    var out = [];
    var en = lang() === 'en';
    if (st.todayLessons.length) {
      var first = st.todayLessons[0];
      var now = new Date();
      var nowMin = now.getHours() * 60 + now.getMinutes();
      var next = null;
      for (var i = 0; i < st.todayLessons.length; i++) {
        var p = String(st.todayLessons[i].start).split(':');
        var m = Number(p[0]) * 60 + Number(p[1] || 0);
        if (m >= nowMin) { next = st.todayLessons[i]; break; }
      }
      var lead = next || first;
      var n = st.todayLessons.length;
      var arCount = n === 1 ? 'درس واحد النهارده' : (n === 2 ? 'درسين النهارده' : (n <= 10 ? n + ' دروس النهارده' : n + ' درس النهارده'));
      out.push({
        icon: '📚',
        text: en
          ? (n + (n === 1 ? ' lesson today' : ' lessons today') + ' · ' + (next ? 'next ' : 'first ') + clock(lead.start))
          : (arCount + ' · ' + (next ? 'الجاي ' : 'أول واحد ') + clock(lead.start))
      });
    } else {
      out.push({ icon: '📚', text: en ? 'No lessons today' : 'مفيش دروس النهارده' });
    }
    if (st.nextExam && st.examIn !== null) {
      var who = st.nextExam.subject ? (st.nextExam.subject + ' · ') : '';
      var when = st.examIn === 0
        ? (en ? 'today' : 'النهارده')
        : (en ? ('in ' + st.examIn + (st.examIn === 1 ? ' day' : ' days')) : ('بعد ' + st.examIn + (st.examIn === 1 ? ' يوم' : ' أيام')));
      out.push({ icon: '📝', text: (en ? 'Nearest exam: ' : 'أقرب امتحان: ') + who + when });
    }
    if (st.tasks.length) {
      out.push({
        icon: st.pending.length ? '✅' : '🎉',
        text: st.pending.length
          ? (en ? (st.pending.length + (st.pending.length === 1 ? ' task left' : ' tasks left')) : (st.pending.length + ' مهام ناقصة'))
          : (en ? 'All tasks done' : 'كل مهامك خلصت')
      });
    }
    return out.slice(0, 3);
  }

  function paintSpeaking(on) {
    if (card) card.classList.toggle('is-speaking', !!on);
    mascotTalk(on, currentLine);
  }

  function paintMute() {
    if (!hintEl) return;
    var on = soundOn();
    hintEl.hidden = on;
    hintEl.textContent = on ? '' : T('الصوت مقفول — تقدر تفتحه من الإعدادات', 'Sound is off — you can turn it on in Settings');
  }

  function renderCard() {
    if (!card) return;
    var st = loadDay();
    var item = LIB.filter(function (s) { return s.id === st.id; })[0] || LIB[0];
    var data = readState();
    currentLine = lang() === 'en' ? item.en : item.ar;
    if (lineEl) lineEl.textContent = currentLine;
    if (factsEl) {
      factsEl.innerHTML = facts(data).map(function (f) {
        return '<span class="zg-fact"><b aria-hidden="true">' + f.icon + '</b>' + f.text + '</span>';
      }).join('');
    }
    paintMute();
    paintSpeaking(playing);
  }

  function buildCard() {
    if (document.getElementById('zgDaily')) { card = document.getElementById('zgDaily'); return true; }
    var home = document.getElementById('home');
    if (!home) return false;
    var hero = home.querySelector('.jw-hero');
    var el = document.createElement('section');
    el.id = 'zgDaily';
    el.className = 'zg-daily';
    el.setAttribute('aria-label', T('زغلول النهارده', 'Zaghloul today'));
    el.innerHTML =
      '<div class="zg-daily-bear" aria-hidden="true"><img src="zaghlool-character.png" alt="" loading="lazy" decoding="async"></div>' +
      '<div class="zg-daily-body">' +
      '<span class="zg-daily-kicker">' + T('زغلول النهارده', 'Zaghloul today') + '</span>' +
      '<p class="zg-daily-line" id="zgDailyLine" aria-live="polite">…</p>' +
      '<div class="zg-daily-facts" id="zgDailyFacts"></div>' +
      '<span class="zg-daily-hint" id="zgDailyHint" hidden></span>' +
      '</div>';
    if (hero && hero.parentNode === home) home.insertBefore(el, hero.nextSibling);
    else home.insertBefore(el, home.firstChild);
    card = el;
    lineEl = el.querySelector('#zgDailyLine');
    factsEl = el.querySelector('#zgDailyFacts');
    hintEl = el.querySelector('#zgDailyHint');
    return true;
  }

  /* Once-a-day automatic line. Browsers block sound until the first interaction,
     so when the context is still suspended we wait for that first tap/click/key
     and speak once, then never again that day. */
  function userAlreadyInteracted() {
    try {
      if (navigator.userActivation && typeof navigator.userActivation.hasBeenActive === 'boolean') return navigator.userActivation.hasBeenActive;
    } catch (e) { }
    return false;
  }

  var starting = false;
  function playOnce(item) {
    var st = loadDay();
    if (st.spoke || starting) return;
    starting = true;
    /* first open of the day: greet, then the daily line */
    var greet = LIB.filter(function (s) { return s.id === 'welcome'; })[0];
    playedLog.push('welcome');
    var go = greet ? playClip(greet, false) : Promise.resolve(false);
    go.then(function () {
      playedLog.push(item.id);
      return playClip(item, true);
    }).then(function (ok) {
      starting = false;
      if (!ok) return;                       /* nothing actually played: stay unspoken so the next gesture retries */
      var now = loadDay();
      if (now.day === st.day) { now.spoke = true; saveDay(now); }
    });
  }

  var autoplayArmed = false;
  function tryAutoplay() {
    var st = loadDay();
    if (st.spoke || !soundOn() || document.hidden) return;
    try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) { }
    try { if (navigator.connection && navigator.connection.saveData) return; } catch (e) { }
    var item = LIB.filter(function (s) { return s.id === st.id; })[0];
    if (!item) return;
    var c = ctx();
    if ((c && c.state === 'running') || userAlreadyInteracted()) { playOnce(item); return; }
    if (autoplayArmed) return;
    autoplayArmed = true;
    var once = function () {
      var st2 = loadDay();
      if (st2.spoke) { disarm(); return; }
      playClip(item, true).then(function (ok) {
        if (ok) {
          var now = loadDay();
          if (now.day === st2.day) { now.spoke = true; saveDay(now); }
          disarm();
        }
      });
    };
    var disarm = function () {
      document.removeEventListener('pointerdown', once, true);
      document.removeEventListener('keydown', once, true);
      document.removeEventListener('touchstart', once, true);
      document.removeEventListener('wheel', once, true);
      document.removeEventListener('scroll', once, true);
      document.removeEventListener('click', once, true);
    };
    document.addEventListener('pointerdown', once, true);
    document.addEventListener('keydown', once, true);
    document.addEventListener('touchstart', once, true);
    document.addEventListener('wheel', once, true);
    document.addEventListener('scroll', once, true);
    document.addEventListener('click', once, true);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && !loadDay().spoke && userAlreadyInteracted()) playOnce(item);
    });
  }

  /* Settings: a sound switch inside the existing «زغلول رفيق المذاكرة» panel. */
  function settingsRow() {
    if (document.getElementById('zgDailySoundRow')) return;
    var anchor = document.getElementById('zaghloolVisible');
    var panel = anchor && anchor.closest('.panel');
    if (!panel) return;
    var row = document.createElement('div');
    row.className = 'settings-option';
    row.id = 'zgDailySoundRow';
    row.innerHTML = '<div><b>' + T('صوت زغلول', 'Zaghloul voice') + '</b><small>' +
      T('جملة صوتية واحدة في اليوم لما تفتح التطبيق. لو قفلتها، الصوت مبيشتغلش لوحده.', 'One spoken line a day when you open the app. Turn it off and nothing plays on its own.') +
      '</small></div><label class="notify-toggle"><input type="checkbox" id="zgDailySoundToggle"><span>' + T('مفعّل', 'On') + '</span></label>';
    panel.appendChild(row);
    var cb = row.querySelector('#zgDailySoundToggle');
    cb.checked = soundOn();
    cb.addEventListener('change', function () {
      ls(SOUND_KEY, cb.checked ? 'on' : 'off');
      if (!cb.checked) { stopVoice(); paintSpeaking(false); }
      paintMute();
    });
  }

  /* Pre-cache the sprite when idle so tomorrow works offline too. */
  function warm() {
    if (!soundOn()) return;
    try {
      if (navigator.connection && navigator.connection.saveData) return;
    } catch (e) { }
    var go = function () { try { fetch(SPRITE, { cache: 'force-cache' }).catch(function () { }); } catch (e) { } };
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 4000 });
    else setTimeout(go, 2500);
  }

  function style() {
    if (document.getElementById('zgDailyStyle')) return;
    var s = document.createElement('style'); s.id = 'zgDailyStyle'; s.textContent = CSS;
    document.head.appendChild(s);
  }

  function boot() {
    style();
    if (!buildCard()) { setTimeout(boot, 600); return; }
    renderCard();
    settingsRow();
    hookMascot(); hookTasks();
    setTimeout(function () { hookMascot(); hookTasks(); }, 1500);
    setTimeout(function () { hookMascot(); hookTasks(); }, 4000);
    setTimeout(settingsRow, 1200);
    setTimeout(settingsRow, 3000);
    tryAutoplay();
    setTimeout(function () { if (ctx()) { loadSprite().catch(function () { }); } }, 1500);
    warm();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { renderCard(); } });
    window.addEventListener('storage', function (e) {
      if (!e || !e.key) return;
      if (e.key.indexOf('jadwaly_') === 0) renderCard();
    });
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.mobile-nav button, .sidebar button')) setTimeout(renderCard, 250);
    });
    setInterval(renderCard, 60000);
    var settings = document.getElementById('settings');
    if (settings) settings.addEventListener('click', function () { setTimeout(settingsRow, 120); });
  }

  window.jwZaghloulDaily = {
    refresh: renderCard,
    play: function () { var st = loadDay(); var it = LIB.filter(function (s) { return s.id === st.id; })[0]; return playClip(it, true); },
    state: function () { return { day: loadDay(), data: readState(), sound: soundOn(), playing: playing, spriteLoaded: !!buf, path: lastPath, ctxState: AC ? AC.state : null, played: playedLog.slice() }; },
    lib: LIB,
    stop: stopVoice,
    playEvent: playEvent,
    _choose: choose,
    _readState: readState,
    _chain: categoryChain,
    _recent: recentIds
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
