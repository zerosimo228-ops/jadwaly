
// Jadwaly Plus — first-run flow (replaces the old three onboarding slides).
// One card, four frames, no account, nothing leaves the device.
(function () {
  var FLAG = 'jadwaly_flow_v1';
  var PROFILE = 'jadwaly_profile';
  try {
    if (localStorage.getItem(FLAG) === '1') return;
    // A student who already has a profile, on this phone or pulled from their
    // account, does not answer the same questions on every device.
    try {
      var jwProfile = JSON.parse(localStorage.getItem('jadwaly_profile') || 'null');
      if (jwProfile && jwProfile.name) { localStorage.setItem(FLAG, '1'); return; }
    } catch (e3) {}
    // The account is the door: this flow runs once a student is signed in.
    var jwSession = null;
    try { jwSession = JSON.parse(localStorage.getItem('jadwaly_sb_session') || 'null'); } catch (e2) {}
    var jwLocalOnly = localStorage.getItem('jadwaly_local_only') === '1';
    if ((!jwSession || !jwSession.access_token) && !jwLocalOnly) {
      window.addEventListener('jadwaly:signed-in', function () { window.location.reload(); }, { once: true });
      return;
    }
  } catch (e) {
    return;
  }
  if (document.getElementById('jwFlow')) return;

  var CSS =
    '#jwFlow{position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;padding:26px 18px;' +
    'font-family:Tajawal,Tahoma,Arial,sans-serif;background:#070B16;overflow:hidden;direction:rtl}' +
    '#jwFlow::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:0;background:' +
    'radial-gradient(78% 52% at 50% -6%,#2A3A78 0%,rgba(42,58,120,0) 62%),' +
    'radial-gradient(60% 45% at 8% 104%,#2B1F5C 0%,rgba(43,31,92,0) 70%),' +
    'radial-gradient(45% 40% at 96% 88%,#10254A 0%,rgba(16,37,74,0) 70%),' +
    'linear-gradient(180deg,#080C18 0%,#0B1024 48%,#0A0A1A 100%)}' +
    '#jwFlow .fw-shell{position:relative;z-index:2;width:100%;max-width:400px}' +
    '#jwFlow .fw-brand{display:flex;align-items:center;justify-content:center;gap:7px;margin-bottom:18px}' +
    '#jwFlow .fw-brand i{width:5px;height:5px;border-radius:50%;background:#5B68D8;box-shadow:0 0 12px #5B68D8}' +
    '#jwFlow .fw-brand span{font-size:11.5px;font-weight:700;letter-spacing:.2em;color:#7E88B4}' +
    '#jwFlow .fw-card{position:relative;background:#fff;border-radius:28px;padding:30px 24px 24px;color:#0E1226;' +
    'box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 0 0 1px rgba(255,255,255,.14),0 70px 120px -50px rgba(2,5,18,.95),0 30px 60px -40px rgba(20,30,80,.65)}' +
    '#jwFlow .fw-steps{display:flex;gap:6px;justify-content:center;margin:0 0 16px}' +
    '#jwFlow .fw-steps i{width:22px;height:3px;border-radius:99px;background:#E3E5F0;display:block}' +
    '#jwFlow .fw-steps i.on{background:#2F3BD6}#jwFlow .fw-steps i.done{background:#B9BEF3}' +
    '#jwFlow .fw-eyebrow{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:700;letter-spacing:.14em;color:#8890B0;margin-bottom:11px}' +
    '#jwFlow .fw-eyebrow b{color:#2F3BD6;font-weight:800}' +
    '#jwFlow h2{font-size:28px;line-height:1.28;font-weight:800;letter-spacing:-.5px;color:#0B0F22;margin:0 0 10px}' +
    '#jwFlow .fw-sub{font-size:13.5px;line-height:1.9;color:#6C7294;margin:0 0 22px;max-width:32ch}' +
    '#jwFlow .fw-field{margin-bottom:14px}' +
    '#jwFlow .fw-field label{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:700;color:#6C7294;margin:0 2px 7px}' +
    '#jwFlow .fw-field label em{font-style:normal;color:#A7ADC6;font-size:10px}' +
    '#jwFlow .fw-box{min-height:52px;border-radius:15px;border:1px solid #E6E8F3;background:#FAFAFE;display:flex;align-items:center;padding:0 15px}' +
    '#jwFlow .fw-box input{flex:1;min-width:0;border:0;background:transparent;font-family:inherit;font-size:14px;color:#242A44;' +
    'direction:rtl;text-align:right;outline:none;height:50px}' +
    '#jwFlow .fw-box input::placeholder{color:#A7ADC6;text-align:right;direction:rtl}' +
    '#jwFlow .fw-chips{display:flex;flex-wrap:wrap;gap:8px}' +
    '#jwFlow .fw-chip{font-family:inherit;font-size:12px;font-weight:700;color:#4A5070;background:#F5F6FC;border:1px solid #E6E8F3;' +
    'border-radius:11px;padding:9px 13px;cursor:pointer}' +
    '#jwFlow .fw-chip.on{background:#EDEEFE;border-color:#C3C7F7;color:#2430B8}' +
    '#jwFlow .fw-choices{display:grid;gap:9px;margin-bottom:4px}' +
    '#jwFlow .fw-choice{display:flex;align-items:center;gap:12px;padding:13px 14px;border:1px solid #E6E8F3;border-radius:15px;' +
    'background:#FBFBFE;cursor:pointer;font-family:inherit;text-align:right;width:100%}' +
    '#jwFlow .fw-choice .ico{width:34px;height:34px;border-radius:11px;background:#F0F1F8;display:grid;place-items:center;font-size:15px;flex:0 0 auto;color:#5A608A}' +
    '#jwFlow .fw-choice .t{flex:1;min-width:0}' +
    '#jwFlow .fw-choice .t b{display:block;font-size:13px;font-weight:800;color:#171C33}' +
    '#jwFlow .fw-choice .t small{display:block;font-size:11px;color:#8288A8;margin-top:3px}' +
    '#jwFlow .fw-choice .mark{width:19px;height:19px;border-radius:50%;border:1.6px solid #D6D9E8;flex:0 0 auto}' +
    '#jwFlow .fw-choice.on{border-color:#B9BEF3;background:#F7F8FF;box-shadow:0 10px 24px -18px rgba(47,59,214,.9)}' +
    '#jwFlow .fw-choice.on .ico{background:#EDEEFE;color:#2430B8}' +
    '#jwFlow .fw-choice.on .mark{border-color:#2F3BD6;background:#2F3BD6;box-shadow:0 0 0 3px rgba(47,59,214,.14) inset}' +
    '#jwFlow .fw-primary{width:100%;height:52px;border:0;border-radius:15px;margin-top:8px;font-family:inherit;font-size:15px;font-weight:700;' +
    'background:linear-gradient(180deg,#3A46E2 0%,#2F3BD6 100%);color:#fff;' +
    'box-shadow:0 1px 0 rgba(255,255,255,.28) inset,0 14px 26px -18px rgba(47,59,214,.55);cursor:pointer}' +
    '#jwFlow .fw-divider{height:1px;background:linear-gradient(90deg,rgba(231,232,242,0),#E7E8F2 18%,#E7E8F2 82%,rgba(231,232,242,0));margin:18px 0 2px}' +
    '#jwFlow .fw-quiet{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:4px}' +
    '#jwFlow .fw-quiet button{background:none;border:0;font-family:inherit;font-size:12.5px;font-weight:700;color:#5A608A;padding:8px 0;cursor:pointer}' +
    '#jwFlow .fw-summary{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:4px}' +
    '#jwFlow .fw-summary span{font-size:11.5px;font-weight:700;color:#3A4160;background:#F4F6FF;border-radius:10px;padding:8px 11px}' +
    '#jwFlow .fw-state{display:flex;align-items:center;gap:8px;margin-top:14px;padding:10px 12px;border-radius:12px;background:#F4F6FF;font-size:11.5px;color:#3A4160}' +
    '#jwFlow .fw-state .dot{width:7px;height:7px;border-radius:50%;background:#1F9D62;box-shadow:0 0 0 3px rgba(31,157,98,.16);flex:0 0 auto}' +
    '#jwFlow .fw-state b{font-weight:800;color:#1B7F51}' +
    '#jwFlow .fw-pair{display:flex;gap:9px}#jwFlow .fw-pair .fw-grow{flex:1;min-width:0}#jwFlow .fw-pair .fw-age{flex:0 0 88px}' +
    '#jwFlow .fw-stages{gap:6px}#jwFlow .fw-stages .fw-chip{padding:8px 9px;font-size:11.5px}' +
    '#jwFlow .fw-note{font-size:11.5px;color:#8B90AC;background:#F6F7FC;border-radius:11px;padding:10px 12px;margin-bottom:14px}' +
    '#jwFlow .fw-primary.off{background:linear-gradient(180deg,#B9BEF3,#A9AEEA)!important;box-shadow:none!important}' +
    '#jwFlow .fw-warn{font-size:11px;line-height:1.7;color:#9A6B18;background:#FFF7E6;border:1px solid #F3E3BE;border-radius:11px;padding:9px 11px;margin:0 0 12px}' +
    '#jwFlow .fw-foot{margin-top:18px;text-align:center;font-size:10.5px;line-height:1.9;color:#5A6390}' +
    '@media(max-height:620px){#jwFlow{align-items:flex-start;overflow-y:auto;padding:12px 16px}' +
    '#jwFlow .fw-brand{display:none}#jwFlow .fw-card{padding:18px 20px 16px;border-radius:20px}' +
    '#jwFlow h2{font-size:22px;margin-bottom:6px}#jwFlow .fw-sub{margin-bottom:12px;font-size:12px;line-height:1.7}' +
    '#jwFlow .fw-eyebrow{margin-bottom:6px}#jwFlow .fw-steps{margin-bottom:10px}' +
    '#jwFlow .fw-field{margin-bottom:9px}#jwFlow .fw-box{min-height:46px}#jwFlow .fw-box input{height:44px}' +
    '#jwFlow .fw-chip{padding:7px 11px;font-size:11px}#jwFlow .fw-choice{padding:10px 12px}' +
    '#jwFlow .fw-primary{height:46px;margin-top:6px}#jwFlow .fw-divider{margin:12px 0 2px}#jwFlow .fw-foot{display:none}}' +
    '@media(min-width:760px){#jwFlow .fw-shell{max-width:470px}#jwFlow .fw-card{padding:42px 38px 34px;border-radius:30px}' +
    '#jwFlow h2{font-size:33px;letter-spacing:-.7px}#jwFlow .fw-sub{font-size:14px}}';

  var style = document.createElement('style');
  style.id = 'jwFlowCss';
  style.textContent = CSS;
  document.head.appendChild(style);

  var root = document.createElement('div');
  root.id = 'jwFlow';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'بداية استخدام جدولي بلس');
  document.body.appendChild(root);

  // nothing behind the flow may scroll while it is open
  var prevHtmlOverflow = document.documentElement.style.overflow;
  var prevBodyOverflow = document.body.style.overflow;
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';

  var state = { step: 0, mode: 'new', name: '', age: '', system: 'عام', stage: '', year: '' };
  var systems = ['عام', 'أزهري', 'خاص', 'تعليم عالي'];
  var HIGHER = { id: 'تعليم عالي', years: [], age: [17, 40] };
  // each stage brings its own years, and higher education has none
  var STAGES = [
    { id: 'ابتدائي', years: ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة'], age: [6, 12] },
    { id: 'إعدادي', years: ['الأولى', 'الثانية', 'الثالثة'], age: [12, 15] },
    { id: 'ثانوي', years: ['الأولى', 'الثانية', 'الثالثة'], age: [15, 19] }
  ];
  function stageOf(id) {
    for (var i = 0; i < STAGES.length; i++) if (STAGES[i].id === id) return STAGES[i];
    return null;
  }

  function stepsHtml() {
    var d = state.step;
    return (
      '<div class="fw-steps">' +
      [0, 1, 2].map(function (i) {
        var cls = i < d ? 'done' : i === d ? 'on' : '';
        return '<i class="' + cls + '"></i>';
      }).join('') +
      '</div>'
    );
  }

  function chips(list, active, kind) {
    return list.map(function (v) {
      return '<button type="button" class="fw-chip' + (v === active ? ' on' : '') + '" data-' + kind + '="' + v + '">' + v + '</button>';
    }).join('');
  }

  function screen() {
    var s = state.step;
    if (s === 0) {
      return (
        stepsHtml() +
        '<div class="fw-eyebrow"><b>١</b> من ٣</div>' +
        '<h2>جدولك بيبدأ من هنا</h2>' +
        '<p class="fw-sub">دروسك ومهامك وامتحاناتك في مكان واحد، ويفتح من غير إنترنت.</p>' +
        '<div class="fw-choices">' +
        '<button type="button" class="fw-choice' + (state.mode === 'new' ? ' on' : '') + '" data-mode="new">' +
        '<div class="ico">✦</div><div class="t"><b>أول مرة أستخدم جدولي بلس</b><small>نظّم جدولك في دقيقتين</small></div><span class="mark"></span></button>' +
        '<button type="button" class="fw-choice' + (state.mode === 'restore' ? ' on' : '') + '" data-mode="restore">' +
        '<div class="ico">⤓</div><div class="t"><b>عندي نسخة احتياطية</b><small>استرجع بياناتك من ملف</small></div><span class="mark"></span></button>' +
        '</div>' +
        '<button type="button" class="fw-primary" data-go="next">' + (state.mode === 'restore' ? 'اختار ملف النسخة' : 'يلا نبدأ') + '</button>' +
        '<div class="fw-divider"></div>' +
        '<div class="fw-quiet"><button type="button" data-go="skip">مش عايز أظبط دلوقتي</button></div>' +
        '<div class="fw-foot">حسابك اتفتح. بياناتك بتتزامن على أجهزتك.</div>'
      );
    }
    if (s === 1) {
      var higher = state.system === 'تعليم عالي';
      var st = higher ? HIGHER : stageOf(state.stage);
      var ageNum = parseInt(state.age, 10);
      var odd = false;
      if (st && state.age !== '' && !isNaN(ageNum)) {
        odd = ageNum < st.age[0] - 1 || ageNum > st.age[1] + 3;
      }
      var yearRow = st && st.years.length
        ? '<div class="fw-field"><label>السنة الدراسية</label><div class="fw-chips">' +
          st.years.map(function (y) {
            return '<button type="button" class="fw-chip' + (y === state.year ? ' on' : '') + '" data-year="' + y + '">' + y + '</button>';
          }).join('') + '</div></div>'
        : '';
      // school type belongs to setup: it changes the curriculum for an Azhari student
      var schoolRow = '<div class="fw-field"><label>نوع التعليم</label><div class="fw-chips">' + chips(systems, state.system, 'system') + '</div></div>';
      return (
        stepsHtml() +
        '<div class="fw-eyebrow"><b>٢</b> من ٣</div>' +
        '<h2>نعرّف بيك</h2>' +
        '<p class="fw-sub">عشان نظبّط الجدول على سنتك ومرحلتك.</p>' +
        '<div class="fw-pair">' +
        '<div class="fw-field fw-grow"><label>اسمك</label>' +
        '<div class="fw-box"><input id="fwName" type="text" placeholder="اسمك" value="' + (state.name || '').replace(/"/g, '&quot;') + '" maxlength="40"></div></div>' +
        '<div class="fw-field fw-age"><label>السن</label>' +
        '<div class="fw-box"><input id="fwAge" type="text" inputmode="numeric" placeholder="16" value="' + (state.age || '') + '" maxlength="2"></div></div>' +
        '</div>' +
        schoolRow +
        (higher
          ? ''
          : '<div class="fw-field"><label>المرحلة</label><div class="fw-chips fw-stages">' +
            STAGES.map(function (g) {
              return '<button type="button" class="fw-chip' + (g.id === state.stage ? ' on' : '') + '" data-stage="' + g.id + '">' + g.id + '</button>';
            }).join('') + '</div></div>') +
        (higher ? '<div class="fw-note">تعليم عالي من غير مرحلة ولا سنة دراسية.</div>' : yearRow) +
        (odd ? '<div class="fw-warn">السن ده مش متوقع لمرحلة ' + st.id + '، بس مفيش مشكلة، كمّل عادي.</div>' : '') +
        (state.name.trim() ? '' : '<div class="fw-warn" id="fwNameHint">اكتب اسمك الأول عشان نكمّل.</div>') +
        '<button type="button" class="fw-primary' + (state.name.trim() ? '' : ' off') + '" data-go="next">التالي</button>' +
        '<div class="fw-divider"></div>' +
        '<div class="fw-quiet"><button type="button" data-go="back">رجوع</button><button type="button" data-go="skip">تخطي</button></div>'
      );
    }
    if (s === 2) {
      return (
        stepsHtml() +
        '<div class="fw-eyebrow"><b>٣</b> من ٣</div>' +
        '<h2>أول جدول</h2>' +
        '<p class="fw-sub">اختار نقطة البداية، وتقدر تغيّرها في أي وقت.</p>' +
        '<div class="fw-choices">' +
        '<button type="button" class="fw-choice' + (state.start === 'template' ? ' on' : '') + '" data-start="template">' +
        '<div class="ico">▦</div><div class="t"><b>قالب أسبوعي جاهز</b><small>أبدأ من تصميم جاهز وأعدّله</small></div><span class="mark"></span></button>' +
        '<button type="button" class="fw-choice' + (state.start === 'blank' ? ' on' : '') + '" data-start="blank">' +
        '<div class="ico">＋</div><div class="t"><b>أبدأ من الصفر</b><small>أضيف حصصي بنفسي</small></div><span class="mark"></span></button>' +
        '<button type="button" class="fw-choice' + (state.start === 'print' ? ' on' : '') + '" data-start="print">' +
        '<div class="ico">🖨</div><div class="t"><b>أطبع جدولي الأول</b><small>أظبطه على الورق وأكتبه بإيدي</small></div><span class="mark"></span></button>' +
        '</div>' +
        '<button type="button" class="fw-primary" data-go="next">كمّل</button>' +
        '<div class="fw-divider"></div>' +
        '<div class="fw-quiet"><button type="button" data-go="back">رجوع</button><button type="button" data-go="skip">تخطي</button></div>'
      );
    }
    return (
      stepsHtml() +
      '<div class="fw-eyebrow"><b>✓</b> خلاص</div>' +
      '<h2>جدولك جاهز</h2>' +
      '<p class="fw-sub">افتح دروسك وضيف أول حصة، وبعدها المهام والامتحانات هتلاقيها مستنياك.</p>' +
      '<div class="fw-summary"><span>حفظ تلقائي</span><span>من غير إنترنت</span>' + (state.stage ? '<span>' + state.stage + (state.year ? ' · ' + state.year : '') + '</span>' : '') + '</div>' +
      '<button type="button" class="fw-primary" data-go="finish">افتح جدولي</button>' +
      '<div class="fw-state"><span class="dot"></span><span><b>حفظ تلقائي</b> · على جهازك، من غير إنترنت</span></div>' +
      '<div class="fw-divider"></div>' +
      '<div class="fw-quiet"><button type="button" data-go="back">رجوع</button></div>' +
      '<div class="fw-foot">حسابك بيمشي معاك على أي جهاز تدخل منه، ولو حبيت تسجّل حسابك بعدين، الإعدادات فيها «حسابك في جدولي بلس».</div>'
    );
  }

  function paint() {
    root.innerHTML =
      '<div class="fw-shell"><div class="fw-brand"><i></i><span>جدولي بلس</span></div>' +
      '<div class="fw-card">' + screen() + '</div></div>';
  }

  function saveProfile() {
    try {
      localStorage.setItem(PROFILE, JSON.stringify({
        name: state.name || '',
        age: state.age === '' ? null : Number(state.age),
        system: state.system || '',
        stage: state.system === 'تعليم عالي' ? '' : state.stage || '',
        year: state.system === 'تعليم عالي' ? '' : state.year || ''
      }));
    } catch (e) {}
  }

  function finish() {
    saveProfile();
    try {
      localStorage.setItem(FLAG, '1');
      localStorage.setItem('jadwaly_onboard_v2', '1');
    } catch (e) {}
    document.documentElement.style.overflow = prevHtmlOverflow;
    document.body.style.overflow = prevBodyOverflow;
    root.style.transition = 'opacity .28s ease';
    root.style.opacity = '0';
    setTimeout(function () {
      if (root.parentNode) root.parentNode.removeChild(root);
    }, 300);
    var enter = document.getElementById('enterApp');
    if (enter) enter.click();
    var welcome = document.getElementById('welcomeScreen');
    if (welcome) {
      welcome.hidden = true;
      welcome.classList.remove('show');
    }
    var target = state.start === 'print' ? 'printStudioPage' : 'lessons';
    setTimeout(function () {
      var tab = document.querySelector('[data-tab="' + target + '"]');
      if (tab) tab.click();
    }, 380);
  }

  root.addEventListener('click', function (e) {
    var t = e.target;
    var go = t.closest('[data-go]');
    if (go) {
      var action = go.getAttribute('data-go');
      if (action === 'next') {
        if (state.step === 1 && !state.name.trim()) {
          var hint = document.getElementById('fwNameHint');
          if (hint) hint.style.display = '';
          var nm = document.getElementById('fwName');
          if (nm) nm.focus();
          return;
        }
        if (state.step === 0 && state.mode === 'restore') {
          var input = document.getElementById('importBackup');
          finish(false);
          if (input) setTimeout(function () { input.click(); }, 420);
          return;
        }
        if (state.step < 3) {
          state.step++;
          paint();
        }
        return;
      }
      if (action === 'back') {
        if (state.step > 0) {
          state.step--;
          paint();
        }
        return;
      }
      if (action === 'skip') {
        finish(false);
        return;
      }
      if (action === 'finish') {
        finish(false);
        return;
      }
    }
    var mode = t.closest('[data-mode]');
    if (mode) {
      state.mode = mode.getAttribute('data-mode');
      paint();
      return;
    }
    var chipStage = t.closest('[data-stage]');
    if (chipStage) {
      var next = chipStage.getAttribute('data-stage');
      if (next !== state.stage) {
        state.stage = next;
        state.year = '';
      }
      saveProfile();
      paint();
      return;
    }
    var chipSystem = t.closest('[data-system]');
    if (chipSystem) {
      state.system = chipSystem.getAttribute('data-system');
      saveProfile();
      paint();
      return;
    }
    var chipYear = t.closest('[data-year]');
    if (chipYear) {
      state.year = chipYear.getAttribute('data-year');
      saveProfile();
      paint();
      return;
    }
    var start = t.closest('[data-start]');
    if (start) {
      state.start = start.getAttribute('data-start');
      paint();
    }
  });

  root.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'fwName') {
      state.name = e.target.value;
      saveProfile();
      var hint = document.getElementById('fwNameHint');
      if (hint) hint.style.display = state.name.trim() ? 'none' : '';
      var nextBtn = document.querySelector('#jwFlow .fw-primary[data-go="next"]');
      if (nextBtn) nextBtn.classList.toggle('off', !state.name.trim());
    }
    if (e.target && e.target.id === 'fwAge') {
      state.age = e.target.value.replace(/[^0-9]/g, '').slice(0, 2);
      if (e.target.value !== state.age) e.target.value = state.age;
      saveProfile();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.getElementById('jwFlow')) finish(false);
  });

  paint();
})();

