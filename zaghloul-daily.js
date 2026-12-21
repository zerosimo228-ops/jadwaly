/* ============================================================================
   zaghloul-daily.js — «زغلول النهارده»
   A single daily line from Zaghloul on the home page, tied to the student's real
   data (today's lessons, nearest exam, pending tasks), with a pre-recorded voice
   clip. One line per day, one automatic voice clip per day, no sentence repeats
   within a week. Everything is local: no network call, no live generation.

   Voice: the audio is split into small files, not one big sprite —
   every daily line is its own small mono file (LIB[].f), loaded only when it is
   about to be spoken, and ./zg-e-<moment>.mp3 is one tiny file per extra moment
   (right, wrong, celebrate, level, task-done, streak, welcome).
   Playback: a real <audio> element first (best on weak Android phones), then
   WebAudio, then the phone's own speechSynthesis, then silence.
   ========================================================================== */
(function () {
  'use strict';

  var LANG_KEY = 'jadwaly_lang';
  var SOUND_KEY = 'jadwaly_zaghlool_voice';      // 'on' (default) | 'off'
  var DAY_KEY = 'jadwaly_zaghlool_daily_v1';
  var PLAN_KEY = 'jadwaly_zaghlool_plan_v1';
  var NO_REPEAT_DAYS = 7;

  var LIB = [{"id":"lt1","cat":"lessons_today","ar":"عندك دروس النهارده، خلّينا نخلّص أول واحدة ونبني على كده.","en":"You have lessons today. Let's finish the first one and build on that.","f":"zg-llt1.mp3","f_en":"zg-en-1.mp3","s":0,"d":4032},{"id":"lt2","cat":"lessons_today","ar":"دروس النهارده مستنياك، ابدأ بدري وهتلاقي اليوم سهل.","en":"Today's lessons are waiting. Start early and the day gets easier.","f":"zg-llt2.mp3","f_en":"zg-en-2.mp3","s":0,"d":3840},{"id":"lt3","cat":"lessons_today","ar":"يوم فيه دروس معناه يوم فيه إنجاز، خد كتابك وابدأ.","en":"A day with lessons is a day of progress. Grab your book and start.","f":"zg-llt3.mp3","f_en":"zg-en-3.mp3","s":0,"d":4920},{"id":"lt4","cat":"lessons_today","ar":"قبل ما تخرج، بصّ على مواعيد النهارده وخد معاك اللي محتاجه.","en":"Before you head out, check today's times and take what you need.","f":"zg-llt4.mp3","f_en":"zg-en-4.mp3","s":0,"d":3480},{"id":"nl1","cat":"no_lessons","ar":"النهارده فاضي من الدروس، فرصة تراجع حاجة صغيرة.","en":"No lessons today. A good chance to revise something small.","f":"zg-lnl1.mp3","f_en":"zg-en-5.mp3","s":0,"d":3360},{"id":"nl2","cat":"no_lessons","ar":"مفيش دروس النهارده، خد نص ساعة مراجعة وبعدها ارتاح.","en":"No lessons today. Take half an hour to revise, then rest.","f":"zg-lnl2.mp3","f_en":"zg-en-6.mp3","s":0,"d":3960},{"id":"nl3","cat":"no_lessons","ar":"يوم فاضي؟ خلّيه يوم مراجعة خفيفة بدل ما يعدي كده.","en":"An empty day? Make it a light revision day instead of letting it pass.","f":"zg-lnl3.mp3","f_en":"zg-en-7.mp3","s":0,"d":3864},{"id":"nl4","cat":"no_lessons","ar":"مفيش حصص النهارده، جرّب تحل أسئلة في أضعف مادة عندك.","en":"No classes today. Try some questions in your weakest subject.","f":"zg-lnl4.mp3","f_en":"zg-en-8.mp3","s":0,"d":4152},{"id":"ev1","cat":"exam_very_soon","ar":"الامتحان على الأبواب، ركز في المراجعة وبلاش حاجات جديدة.","en":"The exam is very close. Focus on revision, skip new material.","f":"zg-lev1.mp3","f_en":"zg-en-9.mp3","s":0,"d":4152},{"id":"ev2","cat":"exam_very_soon","ar":"فاضل كام يوم على الامتحان، نام كويس وراجع الأساسيات.","en":"A few days left before the exam. Sleep well and revise the basics.","f":"zg-lev2.mp3","f_en":"zg-en-10.mp3","s":0,"d":3984},{"id":"es1","cat":"exam_soon","ar":"فاضل أيام على الامتحان، راجع حاجة صغيرة كل يوم.","en":"A few days until the exam. Revise something small every day.","f":"zg-les1.mp3","f_en":"zg-en-11.mp3","s":0,"d":3816},{"id":"es2","cat":"exam_soon","ar":"الامتحان قرّب، خلي مراجعتك على الأسئلة مش على القراءة بس.","en":"The exam is near. Revise through questions, not just reading.","f":"zg-les2.mp3","f_en":"zg-en-12.mp3","s":0,"d":4152},{"id":"es3","cat":"exam_soon","ar":"الوقت اللي فاضل قبل الامتحان يكفي، بس محتاج تبدأ النهارده.","en":"There is enough time before the exam, but you need to start today.","f":"zg-les3.mp3","f_en":"zg-en-13.mp3","s":0,"d":3744},{"id":"td1","cat":"tasks_due","ar":"عندك مهام مستنياك النهارده، خلّص واحدة منهم دلوقتي.","en":"You have tasks waiting today. Finish one right now.","f":"zg-ltd1.mp3","f_en":"zg-en-14.mp3","s":0,"d":3792},{"id":"td2","cat":"tasks_due","ar":"مهامك مش هتخلص لوحدها، ابدأ بأصغر واحدة.","en":"Your tasks won't finish themselves. Start with the smallest one.","f":"zg-ltd2.mp3","f_en":"zg-en-15.mp3","s":0,"d":3384},{"id":"td3","cat":"tasks_due","ar":"عندك حاجات ناقصة النهارده، اقفل واحدة وارتاح بعدها.","en":"You have unfinished things today. Close one, then rest.","f":"zg-ltd3.mp3","f_en":"zg-en-16.mp3","s":0,"d":3696},{"id":"ad1","cat":"all_done","ar":"خلّصت مهامك النهارده، برافو عليك، خد راحة تستاهلها.","en":"You finished today's tasks. Well done, take a well-earned rest.","f":"zg-lad1.mp3","f_en":"zg-en-17.mp3","s":0,"d":4032},{"id":"ad2","cat":"all_done","ar":"كل حاجة خلصت النهارده، فخور بيك، بكرة نبدأ غير.","en":"Everything is done today. Proud of you. Tomorrow we start fresh.","f":"zg-lad2.mp3","f_en":"zg-en-18.mp3","s":0,"d":4056},{"id":"ad3","cat":"all_done","ar":"إنجاز النهارده كامل، حافظ على الحماس ده.","en":"Today's work is complete. Keep that momentum.","f":"zg-lad3.mp3","f_en":"zg-en-19.mp3","s":0,"d":2832},{"id":"em1","cat":"empty","ar":"لسه مفيش دروس ولا مهام، ضيف أول درس وهنظّم معاك.","en":"No lessons or tasks yet. Add your first lesson and we'll organize it together.","f":"zg-lem1.mp3","f_en":"zg-en-20.mp3","s":0,"d":4200},{"id":"em2","cat":"empty","ar":"ابدأ بحاجة صغيرة: ضيف مواعيدك وأنا هفكرك.","en":"Start small: add your schedule and I'll remind you.","f":"zg-lem2.mp3","f_en":"zg-en-21.mp3","s":0,"d":3720},{"id":"em3","cat":"empty","ar":"جدولك فاضي، خلّينا نملا بأول خطوة بسيطة.","en":"Your schedule is empty. Let's fill it with one simple step.","f":"zg-lem3.mp3","f_en":"zg-en-22.mp3","s":0,"d":3624},{"id":"g1","cat":"generic","ar":"نص ساعة بتركيز أحسن من ساعتين وانت مش مركز.","en":"Half an hour focused beats two hours distracted.","f":"zg-lg1.mp3","f_en":"zg-en-23.mp3","s":0,"d":3408},{"id":"g2","cat":"generic","ar":"ذاكر وبعدين اختبر نفسك، الاختبار بيثبت المعلومة.","en":"Study, then test yourself. Testing makes it stick.","f":"zg-lg2.mp3","f_en":"zg-en-24.mp3","s":0,"d":4224},{"id":"g3","cat":"generic","ar":"خد راحة خمس دقايق كل ساعة، دماغك هتشتغل أحسن.","en":"Take a five-minute break every hour. Your brain works better.","f":"zg-lg3.mp3","f_en":"zg-en-25.mp3","s":0,"d":3456},{"id":"g4","cat":"generic","ar":"اشرب مياه، وابعد عن الموبايل وانت بتذاكر.","en":"Drink water and keep the phone away while you study.","f":"zg-lg4.mp3","f_en":"zg-en-26.mp3","s":0,"d":2880},{"id":"g5","cat":"generic","ar":"لو حاسس إنك مش قادر تبدأ، ابدأ بخمس دقايق بس.","en":"If starting feels hard, start with just five minutes.","f":"zg-lg5.mp3","f_en":"zg-en-27.mp3","s":0,"d":3840},{"id":"g6","cat":"generic","ar":"راجع اللي ذاكرته امبارح قبل ما تبدأ الجديد.","en":"Review yesterday's work before starting something new.","f":"zg-lg6.mp3","f_en":"zg-en-28.mp3","s":0,"d":2784},{"id":"right","cat":"event","ar":"برافو! إجابة صح، كمّل كده.","en":"Nice! Correct answer, keep going.","f":"zg-e-right.mp3","f_en":"zg-e-en-right.mp3","s":0,"d":2736},{"id":"wrong","cat":"event","ar":"مش مشكلة، غلطة وبتتعلم منها. جرّب تاني.","en":"No problem. Mistakes teach you. Try again.","f":"zg-e-wrong.mp3","f_en":"zg-e-en-wrong.mp3","s":0,"d":3816},{"id":"celebrate","cat":"event","ar":"إنجاز جديد! برافو عليك.","en":"New achievement! Well done.","f":"zg-e-celebrate.mp3","f_en":"zg-e-en-celebrate.mp3","s":0,"d":2256},{"id":"level","cat":"event","ar":"مستوى جديد! كمّل بنفس الحماس.","en":"New level! Keep that energy.","f":"zg-e-level.mp3","f_en":"zg-e-en-level.mp3","s":0,"d":2856},{"id":"task_done","cat":"event","ar":"مهمة خلصت، خطوة أحسن.","en":"Task done. One step further.","f":"zg-e-task-done.mp3","f_en":"zg-e-en-task-done.mp3","s":0,"d":2184},{"id":"streak","cat":"event","ar":"يوم ورا يوم وانت ماشي صح.","en":"Day after day, you are on track.","f":"zg-e-streak.mp3","f_en":"zg-e-en-streak.mp3","s":0,"d":2232},{"id":"welcome","cat":"event","ar":"أهلًا بيك! يلا نبدأ.","en":"Welcome back! Let us start.","f":"zg-e-welcome.mp3","f_en":"zg-e-en-welcome.mp3","s":0,"d":2088}];

    var CSS = ".zg-daily{position:relative;display:flex;gap:14px;align-items:flex-start;background:linear-gradient(135deg,#f4f1ff,#ffffff);border:1px solid #e2dcfb;border-radius:20px;padding:14px 16px;margin:14px 0 4px;box-shadow:0 6px 18px #241a4a0f;overflow:visible}\n.zg-daily *{box-sizing:border-box}\n.zg-daily-bear{flex:0 0 auto;width:64px;height:64px;border-radius:16px;background:#fff;border:1px solid #e6e1fb;display:grid;place-items:center;overflow:hidden}\n.zg-daily-bear img{width:100%;height:100%;object-fit:contain;display:block;transform-origin:50% 85%}\n.zg-daily.is-speaking .zg-daily-bear img{animation:zgTalk .55s ease-in-out infinite}\n@keyframes zgTalk{0%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-3px) rotate(-2deg)}75%{transform:translateY(-2px) rotate(2deg)}}\n.zg-daily-body{flex:1 1 auto;min-width:0}\n.zg-daily-kicker{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.2px;color:#6a53e8;background:#ece8ff;border-radius:999px;padding:2px 9px;margin-bottom:6px}\n.zg-daily-line.zg-live{color:#5b47c8}\n.zg-daily-line{margin:0 0 8px;font-size:15px;line-height:1.85;font-weight:700;color:#1f2340;overflow-wrap:anywhere}\n.zg-daily-facts{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}\n.zg-fact{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;line-height:1.6;color:#4b5170;background:#fff;border:1px solid #e7e4f7;border-radius:999px;padding:3px 9px;max-width:100%;overflow-wrap:anywhere}\n.zg-fact b{font-weight:400}\n.zg-daily-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}\n.zg-daily-hint{display:inline-block;font-size:11px;color:#8a7f5a;background:#fff8e6;border:1px solid #f0e2bd;border-radius:999px;padding:2px 9px;margin-top:2px}\nbody.dark .zg-daily-hint{background:#2a2415;border-color:#4a3f22;color:#d9c98f}\n.zg-daily .zg-play{font:inherit;font-weight:800;font-size:13px;color:#fff;background:linear-gradient(135deg,#8a76ff,#5b47c8);border:0;border-radius:12px;padding:9px 15px;cursor:pointer;box-shadow:0 4px 12px #5b47c833}\n.zg-daily .zg-play:active{transform:translateY(1px)}\n.zg-daily .zg-mute{font:inherit;font-size:11.5px;color:#5a5f7d;background:#fff;border:1px solid #e3e0f3;border-radius:999px;padding:6px 11px;cursor:pointer}\n.zg-daily .zg-mute[aria-pressed=\"false\"]{color:#8a5b00;background:#fff6e2;border-color:#f2dfb2}\nbody.dark .zg-daily{background:linear-gradient(135deg,#1d2340,#171b33);border-color:#2c3260;box-shadow:none}\nbody.dark .zg-daily-bear{background:#12162c;border-color:#2c3260}\nbody.dark .zg-daily-kicker{background:#2a2a5c;color:#b9b0ff}\nbody.dark .zg-daily-line{color:#eef0ff}\nbody.dark .zg-fact{background:#151a33;border-color:#2b3059;color:#b9bedd}\nbody.dark .zg-daily .zg-mute{background:#1b2140;border-color:#333a63;color:#c3c8e6}\n@media(max-width:650px){.zg-daily{gap:10px;padding:12px;border-radius:16px}.zg-daily-bear{width:48px;height:48px;border-radius:13px}.zg-daily-line{font-size:13.5px;line-height:1.8}.zg-daily .zg-play{font-size:12.5px;padding:8px 13px}}\n@media(prefers-reduced-motion:reduce){.zg-daily.is-speaking .zg-daily-bear img{animation:none}}\n/* Zaghloul's plan: 1-3 real steps from the student's own day, each with its own\n   «خلصت» button. Text plus small buttons only, so a weak phone stays fast. */\n.zg-plan{margin-top:10px;padding-top:9px;border-top:1px dashed #e4defb}\n.zg-plan-head{font-size:11.5px;font-weight:800;color:#6a53e8;margin-bottom:6px}\n.zg-plan-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}\n.zg-plan-row{display:flex;align-items:center;gap:8px;justify-content:space-between;background:#faf9ff;border:1px solid #ece8fb;border-radius:12px;padding:7px 9px}\n.zg-plan-txt{font-size:12.5px;line-height:1.6;color:#2a2f4a;font-weight:700;min-width:0;overflow-wrap:anywhere}\n.zg-plan-at{font-weight:700;color:#6a53e8;background:#ece8ff;border-radius:999px;padding:0 7px;margin-inline-start:5px;font-size:11px}\n.zg-plan-done{flex:0 0 auto;font:inherit;font-size:11.5px;font-weight:800;color:#fff;background:linear-gradient(135deg,#8a76ff,#5b47c8);border:0;border-radius:10px;padding:6px 11px;cursor:pointer}\n.zg-plan-done:active{transform:translateY(1px)}\n.zg-plan-empty{margin:0;font-size:12px;line-height:1.7;color:#4b5170;font-weight:700}\n.zg-plan-nudge{margin:8px 0 0;font-size:11.5px;line-height:1.7;color:#8a5b00;background:#fff8e6;border:1px solid #f0e2bd;border-radius:10px;padding:6px 9px}\nbody.dark .zg-plan{border-top-color:#2c3260}\nbody.dark .zg-plan-head{color:#b9b0ff}\nbody.dark .zg-plan-row{background:#151a33;border-color:#2b3059}\nbody.dark .zg-plan-txt{color:#e6e9ff}\nbody.dark .zg-plan-at{background:#2a2a5c;color:#c9c0ff}\nbody.dark .zg-plan-empty{color:#b9bedd}\nbody.dark .zg-plan-nudge{background:#2a2415;border-color:#4a3f22;color:#d9c98f}\n/* Islam: Zaghloul never disappears. Keep him visible on every page and size,\n   even when the layout has no empty spot (he can be dragged away). */\nhtml body #zaghloolFloat.jw-mascot-no-space{opacity:1!important;visibility:visible!important;pointer-events:auto!important}\nhtml body.auth-open #zaghloolFloat{opacity:1!important;pointer-events:auto!important;visibility:visible!important}\nhtml.jw-welcome body #zaghloolFloat{visibility:visible!important;pointer-events:auto!important}\n/* the chat panel, the auth sheet and the \"no room\" layout all try to take him away:\n   Islam wants him on screen at every moment, so those never win. The student's own\n   switch (mascot-hidden) is still his to use. */\nhtml body.jw-chat-open #zaghloolFloat,html body.auth-open #zaghloolFloat{visibility:visible!important;opacity:1!important;display:block!important;pointer-events:auto!important}\nhtml body #zaghloolFloat[style*=\"visibility: hidden\"]{visibility:visible!important}\nhtml body #zaghloolFloat[style*=\"opacity: 0\"]{opacity:1!important}\n/* talking: a small bounce so it is obvious the voice comes from him */\n#zaghloolFloat.zg-talking{animation:zgTalkBounce .38s ease-in-out infinite}\n#zaghloolFloat.zg-talking img,#zaghloolFloat.zg-talking canvas{animation:zgTalkMouth .38s ease-in-out infinite!important}\n@keyframes zgTalkBounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}\n@keyframes zgTalkMouth{0%,100%{transform:scale(1) rotate(0)}30%{transform:scale(1.04,.97) rotate(-1.2deg)}70%{transform:scale(.98,1.03) rotate(1deg)}}\n@media(prefers-reduced-motion:reduce){#zaghloolFloat.zg-talking{animation:none!important}#zaghloolFloat.zg-talking img,#zaghloolFloat.zg-talking canvas{animation:none!important}}\n/* Zaghloul's own speech bubble: stuck to him, flips side when a button or text is\n   in the way, and always stays inside the screen. */\n#zgBubble{position:fixed;z-index:96;display:none;box-sizing:border-box;max-width:min(258px,72vw);\n  background:#fff;color:#1f2340;border:1px solid #e2dcfb;border-radius:14px;padding:8px 11px;\n  box-shadow:0 10px 26px #241a4a26;font:700 12.5px/1.7 system-ui,-apple-system,\"Segoe UI\",Tahoma,Arial,sans-serif;\n  text-align:right;direction:rtl;overflow-wrap:anywhere;pointer-events:none}\n#zgBubble.zg-on{display:block}\nbody.dark #zgBubble{background:#1b2140;color:#eef0ff;border-color:#2c3260;box-shadow:0 10px 26px #0007}\n\n/* the sound read-out next to Zaghloul: loading, playing, or refused */\n#zgVoice{position:fixed;z-index:2147483000;display:none;align-items:center;gap:6px;max-width:min(232px,76vw);background:#1f2340;color:#fff;border-radius:12px;padding:7px 10px;font:700 11.5px/1.5 system-ui,-apple-system,\"Segoe UI\",Tahoma,Arial,sans-serif;box-shadow:0 8px 22px #0003;direction:rtl;text-align:right;pointer-events:none}\n#zgVoice.zg-on{display:flex}\n#zgVoice .zg-voice-dot{width:8px;height:8px;border-radius:50%;background:#ffd166;flex:0 0 auto}\n#zgVoice.zg-voice-on .zg-voice-dot{background:#3ddc84}\n#zgVoice.zg-voice-off .zg-voice-dot{background:#ff6b6b}\n#zgVoice.zg-voice-loading .zg-voice-dot{animation:zgDot 1s ease-in-out infinite}\n@keyframes zgDot{0%,100%{opacity:.35}50%{opacity:1}}\n#zgVoice .zg-voice-txt{min-width:0;overflow-wrap:anywhere}\n#zgVoice .zg-voice-retry{pointer-events:auto;font:inherit;font-size:11px;font-weight:800;color:#1f2340;background:#fff;border:0;border-radius:8px;padding:4px 8px;cursor:pointer;flex:0 0 auto}\n#zgVoice .zg-voice-retry[hidden]{display:none}\n#zgVoiceBtn{position:fixed;z-index:2147483000;width:34px;height:34px;border-radius:50%;border:1px solid #e2dcfb;background:#fff;box-shadow:0 6px 16px #241a4a26;font-size:16px;line-height:1;display:grid;place-items:center;cursor:pointer;padding:0}\n#zgVoiceBtn[hidden]{display:none}\n\n/* the sound switch that stays next to Zaghloul */\n#zgSoundBtn{position:fixed;z-index:2147483000;width:32px;height:32px;border-radius:50%;border:1px solid #e2dcfb;background:#fff;box-shadow:0 6px 16px #241a4a26;font-size:15px;line-height:1;display:grid;place-items:center;cursor:pointer;padding:0}\n#zgSoundBtn.zg-sound-off{background:#ffe9e9;border-color:#ffc9c9}\nbody.dark #zgSoundBtn{background:#1b2140;border-color:#333a63}";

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
  var ELS = {}, unlocked = false, lastFile = '', realPlay = false, lastErr = '', owner = '', lastHits = -1;
  var REMOTE = 'https://raw.githubusercontent.com/zerosimo228-ops/jadwaly/review/zaghloul-daily-voice/';

  function ctx() {
    if (AC) return AC;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { AC = new C(); } catch (e) { AC = null; }
    return AC;
  }

  /* One real <audio> element per file, reused. Small files load instantly and a
     plain element is what actually makes sound on Android Chrome. */
  /* The interface language picks the voice: English UI speaks the English
     recordings, and a missing English file falls back to the Arabic one. */
  function fileFor(item) {
    if (item && lang() === 'en' && item.f_en) return item.f_en;
    return item ? item.f : '';
  }

  function audioEl(file, preload) {
    if (!file) return null;
    if (ELS[file]) {
      if (preload === 'auto' && ELS[file].preload !== 'auto') {
        ELS[file].preload = 'auto';
        try { ELS[file].load(); } catch (e) { }
      }
      return ELS[file];
    }
    try {
      var a = new Audio();
      a.preload = preload || 'none';   /* every line is its own small file: load on demand */
      a.setAttribute('playsinline', '');
      a.setAttribute('webkit-playsinline', '');
      a.src = file;
      a.addEventListener('playing', function () {
        if (owner !== file) { try { a.pause(); } catch (e) { } }
      });
      /* A page that was copied without the audio files (the preview build) still
         speaks: one retry from the review branch, then give up quietly. */
      a.addEventListener('error', function () {
        /* 1) the same file from the review branch, 2) the other language's file */
        if (!a.__zgRemote) {
          a.__zgRemote = true;
          try { a.src = REMOTE + file; a.load(); if (a.__zgWanted) { a.play().catch(function () { }); } } catch (e) { }
          return;
        }
        if (!a.__zgOther && a.__zgAr && a.__zgAr !== file) {
          a.__zgOther = true;
          try { a.src = a.__zgAr; a.load(); if (a.__zgWanted) { a.play().catch(function () { }); } } catch (e) { }
        }
      });
      ELS[file] = a;
      if (preload === 'auto') { try { a.load(); } catch (e) { } }
    } catch (e) { return null; }
    return ELS[file];
  }

  function elReady(a) {
    if (!a) return Promise.resolve(false);
    if (a.readyState >= 1) return Promise.resolve(true);
    return new Promise(function (res) {
      var done = false;
      function ok() { if (!done) { done = true; res(true); } }
      function no() { if (!done) { done = true; res(false); } }
      a.addEventListener('loadedmetadata', ok, { once: true });
      a.addEventListener('canplay', ok, { once: true });
      a.addEventListener('error', no, { once: true });
      setTimeout(no, 6000);
    });
  }

  /* Unlock on the very first touch/click anywhere. Registered at parse time in
     the capture phase, so it runs before anything else on the page: resumes the
     context and primes the element with a muted play. */
  function unlock() {
    var c = ctx();
    if (c && c.state !== 'running') { try { c.resume(); } catch (e) { } }
    if (c && c.state === 'running') unlocked = true;
  }
  (function () {
    var evs = ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown'];
    for (var i = 0; i < evs.length; i++) {
      try { document.addEventListener(evs[i], unlock, { capture: true, passive: true }); }
      catch (e) { try { document.addEventListener(evs[i], unlock, true); } catch (e2) { } }
    }
  })();

  var BUF = {};
  function loadSprite(file) {
    if (!file) return Promise.resolve(null);   /* no sprite to load: never fetch 'undefined' */
    if (BUF[file]) return Promise.resolve(BUF[file]);
    if (loading) return loading;
    var c = ctx();
    if (!c) return Promise.reject(new Error('no-audio-context'));
    loading = fetch(file, { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
      .then(function (b) {
        return new Promise(function (res, rej) {
          var p = c.decodeAudioData(b, res, rej);
          if (p && p.then) p.then(res, rej);
        });
      })
      .then(function (b) { BUF[file] = b; buf = b; loading = null; return b; })
      .catch(function (e) { loading = null; throw e; });
    return loading;
  }

  function stopVoice() {
    gen++;
    playing = false;
    if (node) { try { node.stop(); } catch (e) { } node = null; }
    owner = '';
    for (var k in ELS) { if (ELS[k]) { try { ELS[k].pause(); } catch (e) { } } }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) { } }
    playing = false;
  }

  function playWithAudioElement(item) {
    var f = fileFor(item);
    var a = audioEl(f, 'auto');
    if (a) { a.__zgAr = item.f; }
    if (!a) return Promise.resolve(false);
    return elReady(a).then(function (ok) {
      if (!ok) { lastErr = 'el-not-ready:' + (a ? a.readyState : 'none'); return false; }
      return new Promise(function (res) {
        var start = item.s / 1000, end = (item.s + item.d) / 1000;
        var done = false, started = false, endTimer = 0;
        function cleanup() {
          a.removeEventListener('timeupdate', tick);
          a.removeEventListener('playing', onPlaying);
          a.removeEventListener('error', onErr);
          clearTimeout(startTimer); clearTimeout(endTimer);
        }
        function finish(v) {
          if (done) return;
          done = true; cleanup(); realPlay = false;
          a.__zgWanted = false;
          if (!v) { try { a.pause(); a.currentTime = 0; } catch (e) { } }
          res(v);
        }
        function onPlaying() {
          started = true;
          voiceStarted();
          endTimer = setTimeout(function () { finish(true); }, item.d + 1500);
        }
        function onErr() { lastErr = 'el-error:' + (a.error ? a.error.code : '?'); finish(false); }
        function tick() {
          /* the clock moving past the start is proof that sound is really coming out */
          if (a.currentTime > start + 0.25) started = true;
          if (a.currentTime >= end - 0.02) { try { a.pause(); } catch (e) { } finish(true); }
        }
        /* a slow phone may need a while to buffer the seek: give it 6s to start */
        var startTimer = setTimeout(function () { if (!started) lastErr = 'el-no-start'; finish(started); }, 6000);
        a.addEventListener('timeupdate', tick);
        a.addEventListener('playing', onPlaying);
        a.addEventListener('error', onErr);
        lastFile = f;
        owner = f;
        realPlay = true;
        a.__zgWanted = true;
        try { a.muted = false; a.volume = 1; a.currentTime = start; } catch (e) { }
        var p = a.play();
        if (p && p.then) p.then(function () { started = true; }, function (e) {
          /* Android Chrome sometimes rejects play() with NotAllowedError while the
             audio actually starts; look at the element before giving up on it. */
          setTimeout(function () {
            if (!a.paused && !a.ended) { started = true; lastErr = 'el-reject-but-playing:' + ((e && e.name) || 'x'); }
            else { lastErr = 'el-play-reject:' + ((e && e.name) || 'x'); finish(false); }
          }, 500);
        });
      });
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

  /* One clip: real <audio> element first, then WebAudio, then the phone's own voice. */
  function playClip(item, auto, elementOnly) {
    if (!item) return Promise.resolve(false);
    /* the switch wins over every path: off means no sound at all */
    if (!soundOn()) { stopVoice(); if (voiceBox) voiceHide(); return Promise.resolve(false); }
    stopVoice();
    paintSpeaking(true);
    voiceLoading();
    var steps = [
      function () { lastPath = 'element'; return playWithAudioElement(item); },
      function () { lastPath = 'webaudio'; return playWithWebAudio(item); },
      function () { lastPath = 'speech'; return playWithSpeech(item); }
    ];
    /* the greeting is a bonus: never let it eat the first tap's fallbacks */
    if (elementOnly) steps = steps.slice(0, 1);
    function run(i) {
      if (i >= steps.length) return Promise.resolve(false);
      return steps[i]().then(function (ok) { return ok ? true : run(i + 1); });
    }
    return run(0).then(function (ok) {
      paintSpeaking(false);
      if (ok) voiceStarted();
      else voiceFailed();
      if (ok && auto) markSpoken();
      return ok;
    });
  }

  function playWithWebAudio(item) {
    owner = '';
    /* never let the element and the buffer source speak at the same time */
    for (var k in ELS) { if (ELS[k]) { try { ELS[k].pause(); } catch (e) { } } }
    var c = ctx();
    if (!c) return Promise.resolve(false);
    var ready = c.state === 'running' ? Promise.resolve(true) : c.resume().then(function () { return true; }).catch(function () { return false; });
    return ready.then(function (running) {
      if (!running || c.state !== 'running') return false;
      return loadSprite(item.f).then(function (b) {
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
      }).catch(function (e) { lastErr = 'decode-fail:' + ((e && e.message) || 'x'); return false; });
    });
  }

  /* ------------------------------------------------------- the floating mascot */
  /* Islam: the floating Zaghloul is the one that talks, and he must never hide. */
  function mascotEl() { return document.getElementById('zaghloolFloat'); }

  /* Islam: Zaghloul himself does the talking, so the words live in a bubble stuck
     to him - never in a strip. When that spot would sit on a button or on text, the
     bubble flips to another side of him (above / below / right / left) and is kept
     inside the screen so nothing is cut off. */
  function bubbleEl() {
    var el = document.getElementById('zgBubble');
    if (el) return el;
    try {
      el = document.createElement('div');
      el.id = 'zgBubble';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('dir', 'rtl');
      document.body.appendChild(el);
    } catch (e) { return null; }
    return el;
  }

  /* The home card already prints today's line: never print it twice. */
  function cardShows(text) {
    try {
      var line = document.querySelector('.zg-daily-line');
      if (!line) return false;
      if ((line.textContent || '').replace(/\s+/g, ' ').trim() !== text.replace(/\s+/g, ' ').trim()) return false;
      var r = line.getBoundingClientRect();
      return r.width > 4 && r.height > 4 && r.bottom > 4 && r.top < window.innerHeight - 4;
    } catch (e) { return false; }
  }

  function ownText(el) {
    var t = '';
    for (var k = 0; k < el.childNodes.length; k++) {
      if (el.childNodes[k].nodeType === 3) t += el.childNodes[k].nodeValue;
    }
    return t.replace(/\s+/g, '');
  }

  function pointBusy(x, y) {
    var stack = document.elementsFromPoint(x, y) || [];
    for (var i = 0; i < stack.length; i++) {
      var el = stack[i];
      if (!el || !el.tagName) continue;
      if (el.id === 'zgBubble') continue;
      if (el.closest && (el.closest('#zgBubble') || el.closest('#zaghloolFloat'))) continue;
      var tag = el.tagName;
      if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SELECT' ||
          tag === 'TEXTAREA' || tag === 'IMG' || tag === 'SVG' ||
          (el.getAttribute && el.getAttribute('role') === 'button')) return 1;
      if (ownText(el).length > 0) return 1;
    }
    return 0;
  }

  function rectBusy(r) {
    var n = 0, cols = 5, ys = [r.top + 3, (r.top + r.bottom) / 2, r.bottom - 3];
    for (var c = 0; c < cols; c++) {
      for (var k = 0; k < ys.length; k++) {
        var x = r.left + (r.right - r.left) * (c + 0.5) / cols;
        var y = ys[k];
        if (x < 1 || x > window.innerWidth - 1 || y < 1 || y > window.innerHeight - 1) continue;
        n += pointBusy(x, y);
      }
    }
    return n;
  }

  function placeBubble(el) {
    var m = mascotEl(), vw = window.innerWidth, vh = window.innerHeight;
    var w = el.offsetWidth, h = el.offsetHeight;
    var cands = [];
    function add(l, t) { cands.push({left: l, top: t}); }
    if (m) {
      var r = m.getBoundingClientRect();
      add(r.right - w, r.top - h - 8);
      add(r.left, r.top - h - 8);
      add(r.left - w - 10, r.top + (r.height - h) / 2);
      add(r.right + 10, r.top + (r.height - h) / 2);
      add(r.right - w, r.bottom + 8);
      /* walk up from him, a step at a time, until a free band appears */
      for (var k = 1; k <= 60; k++) add(r.right - w, r.top - h - 8 - k * 14);
      for (var k2 = 1; k2 <= 40; k2++) add(Math.max(8, r.left - w - 10), r.top - h - 8 - k2 * 20);
    }
    for (var k3 = 0; k3 <= 12; k3++) add(12, vh - h - 92 - k3 * 40);
    var best = null, bestHits = 1e9;
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      var left = Math.max(8, Math.min(c.left, vw - w - 8));
      var top = Math.max(8, Math.min(c.top, vh - h - 8));
      var hits = rectBusy({left: left, right: left + w, top: top, bottom: top + h});
      if (hits < bestHits) { bestHits = hits; best = {left: left, top: top}; }
      if (hits === 0) break;
    }
    if (best) { el.style.left = best.left + 'px'; el.style.top = best.top + 'px'; }
    return bestHits;
  }

  function repositionBubble() {
    try {
      var el = bubbleEl();
      if (el && el.classList.contains('zg-on')) placeBubble(el);
    } catch (e) { }
  }

  /* On the home screen his card is on screen: the words go there, in the flow, so
     nothing is covered and nothing is repeated. Elsewhere they ride in the bubble. */
  function cardOnScreen() {
    try {
      if (!lineEl) return false;
      var r = lineEl.getBoundingClientRect();
      return r.width > 40 && r.height > 8 && r.bottom > 40 && r.top < window.innerHeight - 40;
    } catch (e) { return false; }
  }

  function sayInCard(text, ms) {
    liveText = text;
    liveUntil = Date.now() + (ms || 5200);
    if (lineEl) { lineEl.textContent = text; lineEl.classList.add('zg-live'); }
    var mine = liveUntil;
    setTimeout(function () {
      if (Date.now() < mine) return;
      liveText = '';
      if (lineEl) lineEl.classList.remove('zg-live');
      renderCard();
    }, (ms || 5200) + 60);
  }

  function mascotTalk(on, text) {
    var b = mascotEl();
    if (b) b.classList.toggle('zg-talking', !!on);
    var el = bubbleEl();
    if (!el) return;
    if (!on && holdBubble) return;          /* a written line is still on screen */
    if (on && text && cardOnScreen()) {
      el.classList.remove('zg-on');
      sayInCard(text);
      return;
    }
    if (on && text) {
      if (cardShows(text)) { el.classList.remove('zg-on'); lastHits = 0; return; }
      el.textContent = text;
      el.classList.add('zg-on');
      try { lastHits = placeBubble(el); } catch (e) { }
    } else {
      el.classList.remove('zg-on');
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

  /* Islam: a tap on Zaghloul himself always makes him say today's line, even if
     the automatic first-open line already happened (or the phone blocked it). */
  /* Islam: Zaghloul never disappears. If the app left him hidden while the
     student's own switch says «ظاهر», put him back. */
  function ensureVisible() {
    try {
      var b = mascotEl();
      if (!b) return;
      var off = false;
      try { off = localStorage.getItem('jadwaly_zaghlool_hidden') === '1'; } catch (e) { }
      if (off) return;
      if (b.classList.contains('mascot-hidden')) b.classList.remove('mascot-hidden');
      var cs = getComputedStyle(b);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') {
        b.style.setProperty('display', 'block', 'important');
        b.style.setProperty('visibility', 'visible', 'important');
        b.style.setProperty('opacity', '1', 'important');
      }
    } catch (e) { }
  }

  function hookMascotTap() {
    var b = mascotEl();
    if (!b || b.__zgTap) return;
    b.__zgTap = true;
    var sx = 0, sy = 0, moved = false;
    b.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; moved = false; }, true);
    b.addEventListener('pointermove', function (e) {
      if (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8) moved = true;
    }, true);
    b.addEventListener('click', function () {
      if (moved) return;                     /* that was a drag, not a tap */
      var st = loadDay();
      var it = LIB.filter(function (s) { return s.id === st.id; })[0];
      if (it) tapSpeak(it);
    }, true);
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
  var card = null, lineEl = null, factsEl = null, hintEl = null, planEl = null;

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

  /* --------------------------------------------------- the sound read-out
     Islam could not tell whether the sound was loading, playing or refused by
     the browser. This shows exactly that, next to Zaghloul, for at least three
     seconds, and offers a retry when the browser says no. */
  var voiceBox = null, voiceBtn = null, voiceTimer = 0, voiceArmed = false, tapMode = false;

  function voiceEl() {
    if (voiceBox) return voiceBox;
    var d = document.createElement('div');
    d.id = 'zgVoice';
    d.setAttribute('role', 'status');
    d.setAttribute('aria-live', 'polite');
    d.innerHTML = '<span class="zg-voice-dot"></span><span class="zg-voice-txt"></span>' +
      '<button type="button" class="zg-voice-retry" hidden>' + T('شغّل الصوت', 'Play the sound') + '</button>';
    document.body.appendChild(d);
    var r = d.querySelector('.zg-voice-retry');
    r.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      voiceHide();
      retryVoice();
    });
    voiceBox = d;
    return d;
  }

  function mascotRect() {
    var b = mascotEl();
    if (!b) return null;
    var r = b.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    return r;
  }

  function voicePlace() {
    var r = mascotRect();
    if (voiceBox) {
      var w = voiceBox.offsetWidth || 170, h = voiceBox.offsetHeight || 32;
      if (r) {
        var left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
        var top = r.top - h - 8;
        if (top < 8) top = Math.min(innerHeight - h - 8, r.bottom + 8);
        voiceBox.style.left = Math.round(left) + 'px';
        voiceBox.style.top = Math.round(top) + 'px';
      } else {
        voiceBox.style.left = '8px';
        voiceBox.style.top = '8px';
      }
    }
    if (voiceBtn && r) {
      var bl = Math.min(innerWidth - 42, Math.max(8, r.left - 40));
      var bt = Math.min(innerHeight - 42, Math.max(8, r.top + r.height - 40));
      voiceBtn.style.left = Math.round(bl) + 'px';
      voiceBtn.style.top = Math.round(bt) + 'px';
    }
    /* the switch lives at the top of every page, not beside the mascot */
    if (soundBtn) {
      soundBtn.style.top = '6px';
      soundBtn.style.left = '6px';
      soundBtn.style.right = 'auto';
    }
  }

  function voiceState(kind, text) {
    var d = voiceEl();
    d.className = 'zg-on zg-voice-' + kind;
    d.querySelector('.zg-voice-txt').textContent = text;
    d.querySelector('.zg-voice-retry').hidden = kind !== 'off';
    voicePlace();
  }

  function voiceHide() {
    clearTimeout(voiceTimer);
    if (voiceBox) voiceBox.className = '';
  }

  function voiceLoading() {
    clearTimeout(voiceTimer);
    voiceArmed = true;
    voiceState('loading', T('بحمّل الصوت…', 'Loading the sound…'));
  }

  /* the clock moving inside the element is proof that sound is really coming out */
  function voiceStarted() {
    if (!voiceArmed) return;
    voiceArmed = false;
    clearTimeout(voiceTimer);
    voiceState('on', T('الصوت شغال ✓', 'Sound is on ✓'));
    voiceTimer = setTimeout(voiceHide, 3400);
    if (voiceBtn) voiceBtn.hidden = true;
  }

  function voiceFailed() {
    voiceArmed = false;
    if (!tapMode) { voiceHide(); return; }   /* only a real tap promises a sound */
    clearTimeout(voiceTimer);
    voiceState('off', T('المتصفح رفض يشغل الصوت', 'The browser refused to play the sound'));
    voiceTimer = setTimeout(voiceHide, 14000);
    voiceBtnShow();
  }

  function retryVoice() {
    var st = loadDay();
    var it = LIB.filter(function (s) { return s.id === st.id; })[0];
    if (it) tapSpeak(it);
  }

  /* Islam: the sound switch has to stay on screen. A small speaker next to
     Zaghloul, always there, showing whether the sound is on or off. */
  var soundBtn = null;
  function soundBtnEl() {
    if (soundBtn) return soundBtn;
    var b = document.createElement('button');
    b.id = 'zgSoundBtn';
    b.type = 'button';
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var on = !soundOn();
      ls(SOUND_KEY, on ? 'on' : 'off');
      if (!on) { stopVoice(); paintSpeaking(false); if (voiceBox) voiceHide(); }
      paintSoundBtn();
      ensureVisible();                     /* muting the sound must never hide him */
      var cb = document.getElementById('zgDailySoundToggle');
      if (cb) cb.checked = on;
      if (on) { try { playEvent('welcome'); } catch (err) { } }
    });
    document.body.appendChild(b);
    soundBtn = b;
    paintSoundBtn();
    return b;
  }
  function paintSoundBtn() {
    var b = soundBtnEl();
    var on = soundOn();
    b.textContent = on ? '🔊' : '🔇';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.title = on ? T('صوت زغلول شغال — اضغط للكتم', 'Zaghloul sound on — tap to mute')
      : T('صوت زغلول مكتوم — اضغط للتشغيل', 'Zaghloul sound muted — tap to turn on');
    b.setAttribute('aria-label', b.title);
    b.className = on ? 'zg-sound-on' : 'zg-sound-off';
    voicePlace();
  }

  function voiceBtnShow() {
    if (!voiceBtn) {
      var b = document.createElement('button');
      b.id = 'zgVoiceBtn';
      b.type = 'button';
      b.title = T('شغّل الصوت', 'Play the sound');
      b.setAttribute('aria-label', T('شغّل الصوت', 'Play the sound'));
      b.textContent = '🔊';
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        b.hidden = true;
        retryVoice();
      });
      document.body.appendChild(b);
      voiceBtn = b;
    }
    voiceBtn.hidden = false;
    voicePlace();
  }

  /* A tap: the 8 KB greeting first, so sound is proved instantly even on a slow
     connection, then the day's line once it is ready. */
  function tapSpeak(it) {
    if (!it) return Promise.resolve(false);
    tapMode = true;
    var greet = LIB.filter(function (s) { return s.id === 'welcome'; })[0];
    var first = greet ? playClip(greet, false, true) : Promise.resolve(false);
    return first.then(function () { return playClip(it, false); });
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

  /* ---------------------------------------------- Zaghloul's plan for today */
  /* Real lessons and real tasks, turned into 1-3 small concrete steps. Nothing is
     invented: every row comes from the student's own data. */
  function planStore() {
    var today = isoDay(new Date());
    var v = null;
    try { v = JSON.parse(ls(PLAN_KEY) || 'null'); } catch (e) { v = null; }
    if (!v || typeof v !== 'object' || v.d !== today) v = { d: today, done: {}, nudged: false };
    if (!v.done || typeof v.done !== 'object') v.done = {};
    return v;
  }

  function planSave(v) { try { ls(PLAN_KEY, JSON.stringify(v)); } catch (e) { } }

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function planRows(st) {
    var en = lang() === 'en';
    var p = planStore();
    var rows = [];
    st.todayLessons.forEach(function (l) {
      if (rows.length >= 2) return;
      var key = 'L:' + (l.subject || '') + ':' + (l.start || '');
      if (p.done[key]) return;
      rows.push({ key: key, kind: 'lesson', id: '', name: l.subject || (en ? 'a lesson' : 'درس'),
                  at: l.start ? clock(l.start) : '', mins: 25 });
    });
    var pend = st.dueNow.length ? st.dueNow : st.pending;
    pend.forEach(function (t) {
      if (rows.length >= 3) return;
      var key = 'T:' + t.id;
      if (p.done[key]) return;
      rows.push({ key: key, kind: 'task', id: String(t.id), name: t.title || (en ? 'a task' : 'مهمة'),
                  at: '', mins: 15 });
    });
    return rows.slice(0, 3);
  }

  function planLabel(row, en) {
    return '«' + row.name + '» ' + row.mins + (en ? ' min' : ' دقيقة');
  }

  function nextSuggestion(rows, en) {
    if (!rows.length) return '';
    return (en ? 'Next: ' : 'وبعدها: ') + planLabel(rows[0], en);
  }

  /* late in the day and none of today's steps has been ticked yet */
  function behindPlan(rows) {
    if (!rows || !rows.length) return false;
    if (new Date().getHours() < 17) return false;
    var p = planStore(), doneCount = 0;
    for (var k in p.done) { if (p.done[k]) doneCount++; }
    return doneCount === 0;
  }

  function planHtml(st) {
    var en = lang() === 'en';
    var rows = planRows(st);
    var head = '<div class="zg-plan-head">' + (en ? "Zaghloul's plan for today" : 'خطة زغلول النهارده') + '</div>';
    if (!rows.length) {
      return head + '<p class="zg-plan-empty">' + (en ? 'No plan for today, take a rest \u{1F642}' : '\u0645\u0641\u064a\u0634 \u062e\u0637\u0629 \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0647\u060c \u0627\u0631\u062a\u0627\u062d \u{1F642}') + '</p>';
    }
    var lis = rows.map(function (r) {
      var icon = r.kind === 'lesson' ? '📚' : '✅';
      var when = (r.kind === 'lesson' && r.at) ? (' <b class="zg-plan-at">' + esc(r.at) + '</b>') : '';
      return '<li class="zg-plan-row">' +
        '<span class="zg-plan-txt"><b aria-hidden="true">' + icon + '</b>' + esc(planLabel(r, en)) + when + '</span>' +
        '<button type="button" class="zg-plan-done" data-zg-done="' + esc(r.key) + '" data-zg-id="' + esc(r.id) +
        '" data-zg-kind="' + r.kind + '">' + (en ? 'Done' : 'خلصت') + '</button>' +
        '</li>';
    }).join('');
    var nudge = behindPlan(rows)
      ? '<p class="zg-plan-nudge">' + (en ? "Today's plan has not started yet. Pick the smallest one and finish it."
                                          : 'لسه مبدأتش خطة النهارده. ابدأ بأصغر واحدة وخلّصها، والباقي يبقى أسهل.') + '</p>'
      : '';
    return head + '<ul class="zg-plan-list">' + lis + '</ul>' + nudge;
  }

  /* show words in the bubble without a recorded clip (plan lines are live text) */
  var speechTimer = 0, holdBubble = false, liveText = '', liveUntil = 0;
  function speakText(text, ms) {
    if (!text) return;
    holdBubble = true;
    mascotTalk(true, text);
    setTimeout(repositionBubble, 120);   /* the card may have grown: re-check the spot */
    setTimeout(repositionBubble, 420);
    clearTimeout(speechTimer);
    speechTimer = setTimeout(function () { holdBubble = false; mascotTalk(false); }, ms || 5200);
  }

  /* ticking a step: a task goes through the app's own toggle so the app updates,
     a lesson is remembered for today here */
  function completePlanRow(key, id, kind) {
    var en = lang() === 'en';
    var before = planRows(readState());
    var row = null;
    for (var i = 0; i < before.length; i++) { if (before[i].key === key) row = before[i]; }
    if (kind === 'task' && id) { try { if (window.toggleTask) window.toggleTask(id); } catch (e) { } }
    var p = planStore();
    p.done[key] = 1;
    planSave(p);
    var after = planRows(readState());
    var name = row ? row.name : (en ? 'that' : 'دي');
    renderCard();                       /* lay the card out first, then speak over it */
    if (!after.length) {
      playEvent('celebrate');
      speakText(en ? ('You finished «' + name + '». That is the whole plan for today, well done.')
                   : ('خلّصت «' + name + '». كده خلّصت خطة النهارده، برافو عليك.'), 6500);
    } else {
      playEvent('task_done');
      speakText(en ? ('You finished «' + name + '». ' + nextSuggestion(after, true))
                   : ('خلّصت «' + name + '». ' + nextSuggestion(after, false)), 6500);
    }
    renderCard();
  }

  /* one calm nudge a day, and only on a later open - never right after the daily line */
  function nudgeOnOpen() {
    try {
      var st = readState();
      var rows = planRows(st);
      var p = planStore();
      if (p.nudged || !rows.length || !behindPlan(rows)) return;
      if (!loadDay().spoke) return;
      p.nudged = true;
      planSave(p);
      speakText(lang() === 'en'
        ? "Today's plan has not started yet. Pick the smallest one and finish it."
        : 'لسه مبدأتش خطة النهارده. ابدأ بأصغر واحدة وخلّصها، والباقي يبقى أسهل.', 6000);
    } catch (e) { }
  }

  /* ------------------------------------------------- the student's own data
     Lessons and tasks are saved by the app itself, straight into localStorage.
     A write in this tab fires no «storage» event, and the card used to be built
     once at load, so a lesson added a minute ago still read as «مفيش دروس».
     Watch the app's own saves and its re-render, and rebuild the card the
     moment the data really changes (a length compare, so it stays cheap on a
     weak phone). */
  var dataSig = '';
  var sigTimer = 0;
  function sigOf() {
    return (ls('jadwaly_lessons') || '').length + ':' + (ls('jadwaly_tasks') || '').length + ':' +
      (ls(PLAN_KEY) || '').length + ':' + (ls(LANG_KEY) || '');
  }
  function refreshIfChanged() {
    var s = sigOf();
    if (s === dataSig) return;
    dataSig = s;
    renderCard();
  }
  function queueRefresh() {
    clearTimeout(sigTimer);
    sigTimer = setTimeout(refreshIfChanged, 140);
  }
  function hookData() {
    dataSig = sigOf();
    try {
      var set = localStorage.setItem;
      localStorage.setItem = function (k, v) {
        var r = set.call(localStorage, k, v);
        if (String(k).indexOf('jadwaly_') === 0) queueRefresh();
        return r;
      };
    } catch (e) { }
    try {
      if (window.MutationObserver) {
        var mo = new MutationObserver(queueRefresh);
        ['todayLessons', 'weekGrid', 'allLessons'].forEach(function (id) {
          var el = document.getElementById(id);
          if (el) mo.observe(el, { childList: true, subtree: true, characterData: true });
        });
      }
    } catch (e) { }
  }

  function renderCard() {
    if (!card) return;
    var st = loadDay();
    var item = LIB.filter(function (s) { return s.id === st.id; })[0] || LIB[0];
    var data = readState();
    currentLine = lang() === 'en' ? item.en : item.ar;
    if (lineEl) {
      var quiet = saidToday(st, item.id) && !(liveText && Date.now() < liveUntil);
      lineEl.hidden = !!quiet;              /* said once today: keep the card quiet */
      if (factsEl) factsEl.hidden = !!quiet;
      lineEl.textContent = quiet ? '' : ((liveText && Date.now() < liveUntil) ? liveText : currentLine);
    }
    if (factsEl) {
      factsEl.innerHTML = facts(data).map(function (f) {
        return '<span class="zg-fact"><b aria-hidden="true">' + f.icon + '</b>' + f.text + '</span>';
      }).join('');
    }
    if (planEl) {
      planEl.innerHTML = planHtml(data);
      var btns = planEl.querySelectorAll('[data-zg-done]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          completePlanRow(this.getAttribute('data-zg-done'), this.getAttribute('data-zg-id'), this.getAttribute('data-zg-kind'));
        });
      }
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
      '<div class="zg-plan" id="zgPlan"></div>' +
      '</div>';
    if (hero && hero.parentNode === home) home.insertBefore(el, hero.nextSibling);
    else home.insertBefore(el, home.firstChild);
    card = el;
    lineEl = el.querySelector('#zgDailyLine');
    factsEl = el.querySelector('#zgDailyFacts');
    hintEl = el.querySelector('#zgDailyHint');
    planEl = el.querySelector('#zgPlan');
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
  function saidToday(st, id) {
    try { return !!(st && st.said && st.said[id]); } catch (e) { return false; }
  }

  function markSaid(id) {
    try {
      var st = loadDay();
      if (!st.said || typeof st.said !== 'object') st.said = {};
      st.said[id] = 1;
      st.spoke = true;
      saveDay(st);
    } catch (e) { }
  }

  function playOnce(item) {
    if (!soundOn()) return;
    var st = loadDay();
    if (st.spoke || starting) return;
    if (saidToday(st, item.id)) { markSpoken(); return; }   /* already said today: stay quiet */
    starting = true;
    /* first open of the day: greet, then the daily line */
    var greet = LIB.filter(function (s) { return s.id === 'welcome'; })[0];
    playedLog.push('welcome');
    var go = greet ? playClip(greet, false, true) : Promise.resolve(false);
    go.then(function () {
      playedLog.push(item.id);
      return playClip(item, true);
    }).then(function (ok) {
      starting = false;
      if (!ok) return;                       /* nothing actually played: stay unspoken so the next gesture retries */
      var now = loadDay();
      if (now.day === st.day) {
        if (!now.said || typeof now.said !== 'object') now.said = {};
        now.said[item.id] = 1;
        now.spoke = true;
        saveDay(now);
      }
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
    tapMode = false;
    var c = ctx();
    if ((c && c.state === 'running') || userAlreadyInteracted()) { playOnce(item); return; }
    if (autoplayArmed) return;
    autoplayArmed = true;
    var once = function () {
      var st2 = loadDay();
      if (st2.spoke) { disarm(); return; }
      playOnce(item);
      disarm();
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
      if (!document.hidden && soundOn() && !loadDay().spoke && userAlreadyInteracted()) playOnce(item);
    });
  }

  /* The app rebuilds its settings panel now and then, which used to take the
     sound switch away with it. Put it back whenever it goes missing. */
  function keepSoundRow() {
    if (keepSoundRow.__on) return;
    keepSoundRow.__on = true;
    setInterval(function () {
      if (document.getElementById('zgDailySoundRow')) return;
      var anchor = document.getElementById('zaghloolVisible');
      var panel = anchor && anchor.closest('.panel');
      if (panel) settingsRow();
    }, 1500);
  }

  /* Settings: a sound switch inside the existing «زغلول رفيق المذاكرة» panel. */
  function settingsRow() {
    if (document.getElementById('zgDailySoundRow')) return;
    keepSoundRow();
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
      ensureVisible();
    });
  }

  /* Pre-cache the sprite when idle so tomorrow works offline too. */
  /* Only what today needs: the 8 KB greeting and today's own line. Every other
     sentence is its own small file and stays unloaded until it is spoken, so a
     weak phone on a slow connection is not pulling a big sprite. */
  function warm() {
    if (!soundOn()) return;
    try {
      if (navigator.connection && navigator.connection.saveData) return;
    } catch (e) { }
    try { audioEl('zg-e-welcome.mp3', 'auto'); } catch (e) { }
    var st = loadDay();
    var cur = LIB.filter(function (s) { return s.id === st.id; })[0];
    if (cur && cur.f) { try { audioEl(cur.f, 'auto'); } catch (e) { } }
  }

  /* Islam: Zaghloul must stay put while the page scrolls. The app re-writes his
     inset on scroll, so pin the place he was in when the scroll started and put
     it back on every scroll event. The drag position is what gets pinned. */
  var pinTop = null, pinLeft = null, pinTimer = 0, pinning = false, downOnHim = false;
  function hookDown() {
    try {
      document.addEventListener('pointerdown', function (e) {
        var b = mascotEl();
        if (b && (e.target === b || (b.contains && b.contains(e.target)))) downOnHim = true;
      }, true);
      document.addEventListener('pointerup', function () { downOnHim = false; setTimeout(captureAnchor, 400); }, true);
      document.addEventListener('pointercancel', function () { downOnHim = false; }, true);
    } catch (e) { }
  }
  /* the place he stands in is captured once — at boot, after a drag, or on a
     resize — and a scroll never changes it, whatever the app writes */
  function captureAnchor() {
    var b = mascotEl();
    if (!b) return;
    if (b.classList.contains('dragging')) return;
    var r = b.getBoundingClientRect();
    if (!r.width && !r.height) return;
    pinTop = Math.round(r.top);
    pinLeft = Math.round(r.left);
  }

  function pinMascot() {
    var b = mascotEl();
    if (!b) return;
    if (pinTop == null) captureAnchor();
    if (pinTop == null) return;
    if (b.classList.contains('dragging') || downOnHim) return;
    pinning = true;
    b.style.setProperty('inset', pinTop + 'px auto auto ' + pinLeft + 'px', 'important');
    /* no glide while the page moves: he is either where he stands or nowhere */
    b.style.setProperty('transition', 'none', 'important');
    clearTimeout(pinTimer);
    pinTimer = setTimeout(function () { pinning = false; try { b.style.removeProperty('transition'); } catch (e) { } }, 600);
    /* the app writes his place on scroll too; answer it a couple of times */
    setTimeout(function () { if (pinning && !b.classList.contains('dragging')) b.style.setProperty('inset', pinTop + 'px auto auto ' + pinLeft + 'px', 'important'); }, 120);
    setTimeout(function () { if (pinning && !b.classList.contains('dragging')) b.style.setProperty('inset', pinTop + 'px auto auto ' + pinLeft + 'px', 'important'); }, 380);
  }
  /* The app re-writes his inset on scroll and sometimes a beat later, so watch
     the style attribute too: while a scroll is running, any change that moves
     him goes straight back to the place he was in when the scroll started. */
  function hookScroll() {
    try {
      window.addEventListener('scroll', function () { pinMascot(); if (soundBtn) voicePlace(); }, { passive: true });
      setTimeout(captureAnchor, 1500);
      setTimeout(captureAnchor, 4000);
      hookDown();
      /* no capture on resize: a mobile scroll fires resize when the URL bar hides */
      document.addEventListener('scroll', pinMascot, { passive: true, capture: true });
      window.addEventListener('touchmove', function () { if (!pinning) pinMascot(); }, { passive: true });
    } catch (e) { }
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
    hookData();
    hookScroll();
    setTimeout(soundBtnEl, 600);
    hookMascot(); hookTasks(); hookMascotTap(); audioEl(); ensureVisible();
    setTimeout(function () { hookMascot(); hookTasks(); hookMascotTap(); }, 1500);
    setTimeout(function () { hookMascot(); hookTasks(); hookMascotTap(); }, 4000);
    setTimeout(settingsRow, 1200);
    setTimeout(settingsRow, 3000);
    tryAutoplay();
    setTimeout(nudgeOnOpen, 2600);
    setTimeout(function () { if (ctx()) { loadSprite().catch(function () { }); } }, 1500);
    warm();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { renderCard(); } });
    window.addEventListener('storage', function (e) {
      if (!e || !e.key) return;
      if (e.key.indexOf('jadwaly_') === 0) renderCard();
    });
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.mobile-nav button, .sidebar button')) {
        setTimeout(renderCard, 250);
        setTimeout(ensureVisible, 320);
      }
      queueRefresh();
      setTimeout(ensureVisible, 600);
    }, true);
    setTimeout(ensureVisible, 1200);
    setTimeout(ensureVisible, 3000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(ensureVisible, 200); });
    setInterval(refreshIfChanged, 15000);
    var settings = document.getElementById('settings');
    if (settings) settings.addEventListener('click', function () { setTimeout(settingsRow, 120); });
  }

  window.jwZaghloulDaily = {
    refresh: renderCard,
    play: function () { var st = loadDay(); var it = LIB.filter(function (s) { return s.id === st.id; })[0]; return playClip(it, true); },
    state: function () { var L = ELS[lastFile] || ELS['zg-e-welcome.mp3']; return { day: loadDay(), data: readState(), sound: soundOn(), playing: playing, buffers: Object.keys(BUF).length, path: lastPath, file: lastFile, ctxState: AC ? AC.state : null, played: playedLog.slice(), unlocked: unlocked, elReady: L ? L.readyState : null, elPaused: L ? L.paused : null, elTime: L ? L.currentTime : null, els: Object.keys(ELS).length, lastErr: lastErr, barHits: lastHits }; },
    lib: LIB,
    stop: stopVoice,
    playEvent: playEvent,
    _els: ELS,
    _replace: repositionBubble,
    _hits: function () { return lastHits; },
    _choose: choose,
    _readState: readState,
    _chain: categoryChain,
    _recent: recentIds
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
