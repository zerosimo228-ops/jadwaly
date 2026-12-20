/*!
 * جدولي بلس · «اسأل جدولي» 2.0
 * ------------------------------------------------------------------
 * محرك إجابات محلي بالكامل: بيقرا بيانات الطالب من localStorage
 * ويردّ من بياناته هو (دروسه، مهامه، امتحاناته، درجاته، مواده، ملاحظاته)،
 * وبيضيف أزرار ردود تفاعلية تحت كل إجابة.
 *
 * خصوصية: مفيش أي طلب شبكة. مفيش أي مفتاح API. مفيش أي بيانات بتخرج من الجهاز.
 * مكان التركيب: بدل بلوك البوت القديم ( <script> ... const knowledge=[ ... ) في index.html
 * ------------------------------------------------------------------
 */
(() => {
  'use strict';
  if (window.__jwBot2) return;
  window.__jwBot2 = true;

  /* ============================== 1. أدوات مساعدة ============================== */

  const DAYS = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

  const readJSON = (k, fb) => {
    try {
      const v = JSON.parse(localStorage.getItem(k) || 'null');
      return v == null ? fb : v;
    } catch (e) { return fb; }
  };
  const arr = k => { const v = readJSON(k, []); return Array.isArray(v) ? v : []; };
  const obj = k => { const v = readJSON(k, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };

  // تطبيع عربي: همزات، تاء مربوطة، ياء، تشكيل، أرقام عربية، علامات ترقيم
  const norm = v => String(v || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, d => AR_DIGITS.indexOf(d))
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const minutes = t => {
    const [h, m] = String(t || '0:0').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const fmtTime = t => {
    const [h, m] = String(t || '').split(':').map(Number);
    if (!isFinite(h)) return '';
    const amp = h >= 12 ? 'م' : 'ص';
    const hh = h % 12 || 12;
    return `${hh}:${String(m || 0).padStart(2, '0')} ${amp}`;
  };
  const todayIdx = () => (new Date().getDay() + 1) % 7; // 0 = السبت
  const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dateText = s => {
    if (!s) return '';
    const d = new Date(s + 'T00:00:00');
    if (isNaN(d.getTime())) return s;
    try {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
    } catch (e) { return s; }
  };
  const daysUntil = s => {
    if (!s) return null;
    const t = new Date(s + 'T00:00:00');
    if (isNaN(t.getTime())) return null;
    const n = new Date();
    const a = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    return Math.round((t - a) / 86400000);
  };
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const plural = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : (n >= 3 && n <= 10) ? few : many;
  const countdown = n => {
    if (n === 0) return 'النهارده';
    if (n === 1) return 'بكرة';
    if (n === 2) return 'بعد بكرة';
    const a = Math.abs(n);
    const unit = plural(a, 'يوم', 'يومين', 'أيام', 'يوم');
    return n > 0 ? `فاضل ${a} ${unit}` : `فات من ${a} ${unit}`;
  };
  const uniq = a => [...new Set(a.filter(Boolean))];
  // عدّ عربي سليم: 1 / 2 / 3+
  const count = (n, one, two, few) => n === 1 ? one : n === 2 ? two : `${n} ${few}`;
  const spanText = m => {
    const h = Math.floor(m / 60), mm = m % 60;
    const hs = h ? (h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h + ' ساعات') : '';
    const ms = mm ? (mm === 1 ? 'دقيقة' : mm === 2 ? 'دقيقتين' : mm + ' دقيقة') : '';
    return [hs, ms].filter(Boolean).join(' و') || 'نص ساعة';
  };
  const lines = a => a.filter(Boolean).join('\n');

  /* ============================== 2. قراءة بيانات التطبيق ============================== */

  const state = () => ({
    lessons: arr('jadwaly_lessons').filter(l => l && l.subject),
    tasks: arr('jadwaly_tasks').filter(t => t && t.title),
    subjects: arr('jadwaly_subjects').filter(s => s && s.name),
    // exams live in two places in the app: the exams list, and the custom
    // appointments the home countdown uses. Read both, as one list.
    exams: [
      ...arr('jadwaly_exams').filter(x => x && x.date),
      ...arr('jadwaly_exam_appointments').filter(x => x && x.date).map(x => ({
        id: x.id,
        // keep the title out of subject: subject matching would then treat
        // «امتحان فيزياء» as a subject name and filter other exams away
        subject: x.subject || '',
        name: x.title || '',
        label: x.title || x.subject || x.type || 'امتحان',
        type: x.type || '',
        date: x.date,
        time: x.time || '',
        fromAppointment: true,
      })),
    ],
    grades: arr('jadwaly_grades').filter(g => g && g.max > 0),
    notes: arr('jadwaly_notes').filter(n => n && (n.title || n.body)),
    planner: obj('jadwaly_plan_settings'),
  });

  // كل أسماء المواد اللي التطبيق عارفها (من المواد والجدول والامتحانات والدرجات)
  const subjectNames = st => uniq([
    ...st.subjects.map(s => s.name),
    ...st.lessons.map(l => l.subject),
    ...st.exams.map(e => e.subject),
    ...st.grades.map(g => g.subject),
  ].map(String));

  // اسم المادة المذكور في السؤال (بيدي مساحة للعامية: «الفيزيا» تطابق «الفيزياء»)
  const subjectIn = (n, st) => {
    const names = subjectNames(st);
    const hits = [];
    names.forEach(name => {
      const nn = norm(name).replace(/^ال/, '');
      if (nn.length < 3) return;
      const tokens = n.split(' ');
      tokens.forEach(tk => {
        const tt = tk.replace(/^ال/, '');
        if (tt.length < 3) return;
        if (tt === nn || (nn.length >= 4 && (tt.startsWith(nn) || nn.startsWith(tt)))) hits.push(name);
      });
      if (n.includes(norm(name))) hits.push(name);
    });
    return hits[0] || null;
  };

  const lessonsOf = (st, day) => st.lessons
    .filter(l => Number(l.day) === day)
    .sort((a, b) => minutes(a.start) - minutes(b.start));

  // الفراغات في يوم معيّن بين 8:00 و 22:00، ومن «دلوقتي» لو اليوم هو النهارده
  const gapsOf = (st, day) => {
    const ls = lessonsOf(st, day);
    const from = day === todayIdx() ? Math.max(8 * 60, nowMin()) : 8 * 60;
    const out = [];
    let cursor = from;
    ls.forEach(l => {
      const s = minutes(l.start), e = minutes(l.end);
      if (s > cursor) out.push([cursor, s]);
      cursor = Math.max(cursor, e);
    });
    if (cursor < 22 * 60) out.push([cursor, 22 * 60]);
    return out.filter(([a, b]) => b - a >= 30);
  };

  // an exam with no time recorded sorts last within its day, so a timed
  // appointment at 08:00 still leads the same day
  const examMoment = e => e.date + 'T' + (e.time || '23:59');
  const upcomingExams = st => st.exams
    .map(e => ({ ...e, left: daysUntil(e.date) }))
    .filter(e => e.left !== null && e.left >= 0)
    .sort((a, b) => examMoment(a).localeCompare(examMoment(b)));

  const openTasks = st => st.tasks.filter(t => !t.done);
  const overdueTasks = st => openTasks(st).filter(t => t.dueDate && daysUntil(t.dueDate) < 0);
  const dueTodayTasks = st => openTasks(st).filter(t => t.dueDate && daysUntil(t.dueDate) === 0);

  const PRIORITY = { 'عاجلة': 0, 'مهمة': 1, 'عادية': 2 };
  const rankTasks = st => openTasks(st).slice().sort((a, b) =>
    (PRIORITY[a.priority || 'عادية'] ?? 2) - (PRIORITY[b.priority || 'عادية'] ?? 2) ||
    String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31')));

  // متوسط الدرجات لكل مادة بالنسبة المئوية
  const gradeStats = st => {
    const map = new Map();
    st.grades.forEach(g => {
      const k = g.subject || 'بدون مادة';
      const cur = map.get(k) || { subject: k, score: 0, max: 0, count: 0 };
      cur.score += Number(g.score) || 0;
      cur.max += Number(g.max) || 0;
      cur.count += 1;
      map.set(k, cur);
    });
    return [...map.values()]
      .map(x => ({ ...x, pct: x.max ? Math.round((x.score / x.max) * 100) : 0 }))
      .sort((a, b) => a.pct - b.pct);
  };

  // دقّة المعلومة: بنقول للطالب إن الرقم من بياناته هو
  /* ============================== 3. بناء الإجابات ============================== */
  // كل إجابة = { text: نص عربي، chips: [{ t: نص الزر، q: سؤال يُرسل } أو { t، act: فعل }] }

  const chip = (t, q) => ({ t, q });
  const act = (t, a) => ({ t, act: a });
  const NAV = { home: 'الرئيسية', lessons: 'دروسي', study: 'مهام المذاكرة', planner: 'المنظّم اليومي', exams: 'الامتحانات', grades: 'درجاتي', notes: 'دفتر الملاحظات', calendar: 'التقويم', subjects: 'خطة المواد', printStudioPage: 'طباعة الجداول' };
  const navChip = (tab, label) => act(label || ('افتح ' + (NAV[tab] || tab)), 'nav:' + tab);

  const lessonLine = l => `• ${fmtTime(l.start)} – ${fmtTime(l.end)} · ${l.subject}${l.teacher ? ' · ' + l.teacher : ''}${l.location ? ' · ' + l.location : ''}`;
  const taskLine = t => {
    const d = t.dueDate ? daysUntil(t.dueDate) : null;
    const days = a => plural(a, 'يوم', 'يومين', 'أيام', 'يوم');
    const when = d === null ? '' : d < 0 ? ` · متأخرة ${-d} ${days(-d)}` : d === 0 ? ' · مستحقة النهارده' : d === 1 ? ' · بكرة' : d === 2 ? ' · بعد بكرة' : ` · بعد ${d} ${days(d)}`;
    return `• ${t.priority && t.priority !== 'عادية' ? t.priority + ' · ' : ''}${t.title}${t.subject ? ' (' + t.subject + ')' : ''}${when}`;
  };

  const B = {};

  /* ---- يومي ---- */
  B.today = st => {
    const day = todayIdx();
    const ls = lessonsOf(st, day);
    const tasks = dueTodayTasks(st);
    const gaps = gapsOf(st, day);
    const parts = [`النهارده ${DAYS[day]} ${dateText(isoDay(new Date())).replace(/^[^ ]+ /, '')}:`];
    parts.push(ls.length ? `عندك ${ls.length} ${ls.length === 1 ? 'درس' : ls.length === 2 ? 'درسين' : 'دروس'}:\n${ls.map(lessonLine).join('\n')}` : 'مفيش دروس مسجلة النهارده.');
    if (tasks.length) parts.push(`مستحق النهارده من مهامك:\n${tasks.map(taskLine).join('\n')}`);
    else {
      const open = openTasks(st).length;
      parts.push(open ? `مفيش مهمة مستحقة النهارده، بس عندك ${open} مهمة لسه مفتوحة.` : 'مفيش مهام مفتوحة. لو عايز، أضف مهمة من «مهام المذاكرة».');
    }
    if (gaps.length) {
      const g = gaps[0];
      parts.push(`أقرب فراغ ليك: ${fmtTime(hhmm(g[0]))} – ${fmtTime(hhmm(g[1]))}.`);
    } else if (ls.length) parts.push('يومك مليان دروس، مفيش فراغ كبير قبل 10 بالليل.');
    const chips = [chip('وقتي الفاضي', 'فاضي امتى؟')];
    if (upcomingExams(st).length) chips.push(chip('أقرب امتحان', 'امتى أقرب امتحان؟'));
    if (openTasks(st).length) chips.push(chip('ابدأ بإيه؟', 'ابدأ بإيه؟'));
    chips.push(navChip('lessons', 'افتح جدول دروسي'));
    return { text: parts.join('\n\n'), chips };
  };

  /* ---- جدول مادة معيّنة ---- */
  B.subject = (st, subject) => {
    if (!subject) return null;
    const ls = st.lessons.filter(l => l.subject === subject)
      .sort((a, b) => a.day - b.day || minutes(a.start) - minutes(b.start));
    const next = st.exams.filter(e => e.subject === subject && daysUntil(e.date) >= 0)
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    const gs = gradeStats(st).find(g => g.subject === subject);
    const chips = [];
    if (!ls.length) {
      chips.push(navChip('lessons', 'أضف حصة في دروسي'));
      if (gs) chips.push(chip(`درجاتي في ${subject}`, `درجاتي في ${subject}`));
      return {
        text: `مفيش حصص مسجلة لمادة «${subject}» في جدولك.\nلو عندك حصص ليها، ضيفها من «دروسي» وهتظهر هنا في الجدول.`,
        chips,
      };
    }
    const out = [`${subject}: عندك ${ls.length === 1 ? 'حصة واحدة' : ls.length === 2 ? 'حصتين' : ls.length + ' حصص'} في الأسبوع.`];
    out.push(ls.map(l => `• ${DAYS[l.day]} ${fmtTime(l.start)} – ${fmtTime(l.end)}${l.teacher ? ' · ' + l.teacher : ''}${l.location ? ' · ' + l.location : ''}`).join('\n'));
    const todayLs = ls.filter(l => l.day === todayIdx() && minutes(l.end) > nowMin());
    if (todayLs.length) out.push(`أقرب حصة: النهارده ${fmtTime(todayLs[0].start)}.`);
    else {
      const order = ls.slice().sort((a, b) => ((a.day - todayIdx() + 7) % 7) - ((b.day - todayIdx() + 7) % 7))[0];
      out.push(`أقرب حصة: ${DAYS[order.day]} ${fmtTime(order.start)}.`);
    }
    if (next) out.push(`وعندك ${next.name || 'امتحان'} في ${subject}: ${dateText(next.date)} (${countdown(daysUntil(next.date))}).`);
    if (gs) out.push(`متوسط درجاتك فيها ${gs.pct}% من ${gs.count === 1 ? 'اختبار واحد' : gs.count === 2 ? 'اختبارين' : gs.count + ' اختبارات'}.`);
    chips.push(chip('امتحاناتي', 'امتحاناتي امتى؟'));
    if (gs && gs.pct < 70) chips.push(chip(`إزاي أذاكر ${subject}؟`, `ازاي اذاكر ${subject}`));
    chips.push(chip('وقتي الفاضي', 'فاضي امتى؟'));
    chips.push(navChip('lessons'));
    return { text: out.join('\n\n'), chips };
  };

  /* ---- الامتحانات ---- */
  B.exams = (st, subject) => {
    const all = upcomingExams(st).filter(e => !subject || e.subject === subject);
    if (!all.length) {
      return {
        text: st.exams.length
          ? `كل الامتحانات المسجلة عندك فاتت مواعيدها. لو عندك امتحان جديد، سجّله من «الامتحانات» وهعدّ لك الأيام.`
          : `مفيش امتحانات مسجلة عندك.\nسجّل أول امتحان من صفحة «الامتحانات» (المادة والتاريخ)، وبعدها أقدر أقولك فاضل كام يوم وأجهّزلك خطة مراجعة على الأساس ده.`,
        chips: [navChip('exams', 'افتح الامتحانات'), chip('يومي النهارده', 'عندي ايه النهارده؟')],
      };
    }
    const e = all[0];
    const label = e.label || e.subject || 'امتحان';
    const out = [`أقرب امتحان: ${label}${e.name && e.name !== label ? ' · ' + e.name : ''}`, `${dateText(e.date)} · ${countdown(e.left)}`];
    if (e.notes) out.push(`ملاحظتك عليه: ${e.notes}`);
    // مهام مرتبطة بالمادة قبل الامتحان
    const same = openTasks(st).filter(t => t.subject === e.subject);
    const soon = openTasks(st)
      .filter(t => t.subject !== e.subject && t.dueDate && daysUntil(t.dueDate) <= e.left)
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))
      .slice(0, 2);
    if (same.length) out.push(`مهام ${e.subject} اللي عليك:\n${same.map(taskLine).join('\n')}`);
    if (soon.length) out.push(`وكمان قريب الاستحقاق:\n${soon.map(taskLine).join('\n')}`);
    if (all.length > 1) out.push(`وبعد كده: ${all.slice(1, 3).map(x => `${x.label || x.subject} ${dateText(x.date)} (${countdown(x.left)})`).join(' · ')}`);
    const chips = [chip('خطة مراجعة 3 أيام', 'ازاي اذاكر للامتحان؟')];
    if (e.left <= 10) chips.push(chip('ابدأ بإيه؟', 'ابدأ بإيه؟'));
    chips.push(chip('درجاتي', 'درجاتي ايه؟'), navChip('exams'));
    return { text: out.join('\n\n'), chips };
  };

  /* ---- الدرجات ---- */
  B.grades = (st, subject) => {
    const stats = gradeStats(st);
    if (!stats.length) {
      return {
        text: 'مسجلش درجات لسه.\nمن صفحة «درجاتي» سجّل درجة أي اختبار (المادة، الدرجة، النهاية العظمى)، وأنا أحسبلك النسبة وأقولك أضعف مادة وأقواها.',
        chips: [navChip('grades', 'افتح درجاتي')],
      };
    }
    if (subject) {
      const g = stats.find(x => x.subject === subject);
      const items = st.grades.filter(x => x.subject === subject).sort((a, b) => String(b.date).localeCompare(String(a.date)));
      if (!g) return { text: `مفيش درجات مسجلة في «${subject}».`, chips: [chip('درجاتي كلها', 'درجاتي ايه؟'), navChip('grades')] };
      return {
        text: `درجاتك في ${subject}: متوسط ${g.pct}%.\n${items.map(x => `• ${x.name || 'اختبار'}: ${x.score} من ${x.max} (${x.date ? dateText(x.date) : 'بدون تاريخ'})`).join('\n')}`,
        chips: [chip('أضعف مادة عندي', 'ايه أضعف مادة عندي؟'), navChip('grades')],
      };
    }
    const total = stats.reduce((a, x) => ({ s: a.s + x.score, m: a.m + x.max }), { s: 0, m: 0 });
    const overall = total.m ? Math.round((total.s / total.m) * 100) : 0;
    const out = [`متوسطك العام ${overall}% من ${st.grades.length} ${st.grades.length === 1 ? 'درجة' : 'درجات'} سجلتها.`];
    out.push(stats.slice().sort((a, b) => b.pct - a.pct).map(g => `• ${g.subject}: ${g.pct}% (${g.count === 1 ? 'اختبار واحد' : g.count === 2 ? 'اختبارين' : g.count + ' اختبارات'})`).join('\n'));
    const chips = [];
    if (stats.length > 1) chips.push(chip('أضعف مادة عندي', 'ايه أضعف مادة عندي؟'));
    chips.push(chip('خطة مذاكرة', 'ازاي أنظم مذاكرتي؟'), navChip('grades'));
    return { text: out.join('\n\n'), chips };
  };

  /* ---- أضعف / أقوى مادة ---- */
  B.weakest = st => {
    const stats = gradeStats(st);
    const weakFlag = st.subjects.filter(s => s.level === 'weak').map(s => s.name);
    const strongFlag = st.subjects.filter(s => s.level === 'strong').map(s => s.name);
    if (!stats.length && !weakFlag.length) {
      return {
        text: 'مقدرش أحدد أضعف مادة من غير بيانات.\nسجّل درجاتك في «درجاتي» أو علّم مستوى كل مادة في «خطة المواد»، وبعدها أقولك تركز على إيه.',
        chips: [navChip('grades', 'افتح درجاتي'), navChip('subjects', 'افتح خطة المواد')],
      };
    }
    const out = [];
    if (stats.length) {
      const w = stats[0], s2 = stats[1];
      out.push(`أضعف مادة عندك دلوقتي: ${w.subject} · متوسط ${w.pct}% من اللي سجلته.`);
      if (s2 && stats.length > 1) out.push(`بعدها ${s2.subject} بـ${s2.pct}%.`);
      if (stats.length > 1) out.push(`أقوى مادة: ${stats[stats.length - 1].subject} (${stats[stats.length - 1].pct}%).`);
    }
    if (weakFlag.length) out.push(`ومن إعدادات موادك، معلّم دول «محتاج تركيز أكتر»: ${weakFlag.join('، ')}.`);
    if (strongFlag.length && !stats.length) out.push(`ومعلّم دول «متمكن»: ${strongFlag.join('، ')}.`);
    const focus = stats.length ? stats[0].subject : weakFlag[0];
    const chips = [];
    if (focus) chips.push(chip(`إزاي أذاكر ${focus}؟`, `ازاي اذاكر ${focus}`));
    chips.push(chip('خطة 3 أيام', 'ازاي أنظم مذاكرتي؟'), navChip('grades'));
    return { text: out.join('\n\n'), chips };
  };
  /* ---- المهام ---- */
  B.tasks = (st, mode) => {
    let list = openTasks(st);
    if (!list.length) {
      return {
        text: st.tasks.length
          ? `كل مهامك خلصت (${st.tasks.length} مهمة). فاضي تحدد اللي بعده؟`
          : 'مفيش مهام مسجلة عندك.\nاكتب أول مهمة في «مهام المذاكرة» · مثال: «حل مسائل صفحة 42» · وأنا أرتّبلك اللي عليك.',
        chips: [navChip('study', 'افتح مهام المذاكرة'), chip('يومي النهارده', 'عندي ايه النهارده؟')],
      };
    }
    if (mode === 'overdue') list = overdueTasks(st);
    if (mode === 'today') list = dueTodayTasks(st);
    if (mode === 'tomorrow') list = list.filter(t => t.dueDate && daysUntil(t.dueDate) === 1);
    if (!list.length) {
      const msg = mode === 'overdue' ? 'مفيش مهام متأخرة عندك. تمام.'
        : mode === 'tomorrow' ? 'مفيش مهام مستحقة بكرة.'
        : 'مفيش مهام مستحقة النهارده.';
      return { text: msg, chips: [chip('كل مهامي', 'مهامي ايه؟'), chip('ابدأ بإيه؟', 'ابدأ بإيه؟')] };
    }
    const ranked = rankTasks({ ...st, tasks: list.map(t => ({ ...t, done: false })) });
    const label = mode === 'overdue' ? 'متأخرة' : mode === 'today' ? 'مستحقة النهارده' : mode === 'tomorrow' ? 'مستحقة بكرة' : 'لسه مفتوحة';
    const out = [`عليك ${count(list.length, 'مهمة واحدة', 'مهمتين', 'مهام')} ${label}:`];
    out.push(ranked.slice(0, 5).map(taskLine).join('\n'));
    if (ranked.length > 5) out.push(`و${ranked.length - 5} كمان.`);
    const chips = [chip('ابدأ بإيه؟', 'ابدأ بإيه؟')];
    const top = ranked[0];
    if (top && typeof window.toggleTask === 'function') chips.push(act(`✓ خلّصت «${top.title.slice(0, 18)}»`, 'done:' + top.id));
    if (overdueTasks(st).length) chips.push(chip('المتأخرة', 'المهام المتأخرة'));
    chips.push(navChip('study'));
    return { text: out.join('\n\n'), chips };
  };

  /* ---- ابدأ بإيه ---- */
  B.next = st => {
    const ranked = rankTasks(st);
    if (!ranked.length) {
      return {
        text: 'مفيش مهام مفتوحة، فمفيش حاجة أقولك ابدأ بيها.\nلو عايز تستغل الوقت: راجع مادة قريبة من امتحان، أو سجّل مهمة جديدة.',
        chips: [chip('خطة مذاكرة', 'ازاي أنظم مذاكرتي؟'), navChip('study', 'أضف مهمة')],
      };
    }
    const t = ranked[0];
    const ex = upcomingExams(st)[0];
    const out = [`ابدأ بـ«${t.title}»${t.subject ? ' (' + t.subject + ')' : ''} · ${t.priority && t.priority !== 'عادية' ? t.priority : 'مفتوحة'}${t.dueDate ? ' و' + countdown(daysUntil(t.dueDate)) : ''}.`];
    if (ranked[1]) out.push(`وبعدها: «${ranked[1].title}».`);
    const why = [];
    const late = overdueTasks(st).length;
    if (late) why.push(`عندك ${late} ${late === 1 ? 'مهمة متأخرة' : 'مهام متأخرة'}`);
    if (ex) why.push(`${ex.subject} امتحانه ${countdown(ex.left)}`);
    if (why.length) out.push('السبب: ' + why.join('، ') + '.');
    const chips = [];
    if (typeof window.toggleTask === 'function') chips.push(act('✓ خلّصتها', 'done:' + t.id));
    chips.push(chip('كل مهامي', 'مهامي ايه؟'), chip('يومي النهارده', 'عندي ايه النهارده؟'));
    return { text: out.join('\n\n'), chips };
  };

  /* ---- الوقت الفاضي ---- */
  B.free = st => {
    const day = todayIdx();
    let gaps = gapsOf(st, day);
    let label = `من دلوقتي (${fmtTime(hhmm(nowMin()))}) لحد 10 بالليل`;
    if (!gaps.length) {
      const t = (day + 1) % 7;
      gaps = gapsOf(st, t);
      label = `النهارده مفيش فراغ كفاية. بكرة ${DAYS[t]}`;
    }
    if (!gaps.length) {
      return {
        text: 'مفيش فراغ 30 دقيقة أو أكتر في يومك.\nلو الجدول مزنوق، قلّل مدة الجلسة من إعدادات المنظّم، أو راجع الدروس المتداخلة.',
        chips: [navChip('planner', 'افتح المنظّم'), chip('مهامي', 'مهامي ايه؟')],
      };
    }
    const out = [`${label} عندك ${count(gaps.length, 'فراغ واحد', 'فراغين', 'فراغات')}:`];
    out.push(gaps.map(([a, b]) => `• ${fmtTime(hhmm(a))} – ${fmtTime(hhmm(b))} (${spanText(b - a)})`).join('\n'));
    if (gaps.length > 1) {
      const best = gaps.slice().sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0];
      out.push(`أطول فراغ: ${fmtTime(hhmm(best[0]))} – ${fmtTime(hhmm(best[1]))} (${spanText(best[1] - best[0])}).`);
    }
    return {
      text: out.join('\n\n'),
      chips: [chip('خطة مذاكرة', 'ازاي أنظم مذاكرتي؟'), chip('ابدأ بإيه؟', 'ابدأ بإيه؟'), navChip('planner')],
    };
  };

  /* ---- خطة مذاكرة مولّدة من بياناته ---- */
  B.plan = (st, subject) => {
    const len = Math.max(20, Math.min(90, Number(st.planner && st.planner.length) || 50));
    const stats = gradeStats(st);
    const exams = upcomingExams(st);
    const order = uniq([
      subject,
      ...stats.map(s => s.subject),
      ...st.subjects.filter(s => s.level === 'weak').map(s => s.name),
      ...exams.map(e => e.subject),
      ...st.lessons.map(l => l.subject),
    ]);
    if (!order.length) {
      return {
        text: 'مفيش بيانات كفاية أبنى عليها خطة.\nضيف دروسك أو موادك الأول، وبعدها أعملك خطة على مقاس أوقاتك الفاضية.',
        chips: [navChip('lessons', 'أضف دروسي'), navChip('subjects', 'افتح خطة المواد')],
      };
    }
    const reasonFor = sub => {
      const ex = exams.find(e => e.subject === sub);
      if (ex && ex.left <= 14) return `امتحان ${countdown(ex.left)}`;
      const g = stats.find(s => s.subject === sub);
      if (g && g.pct < 70) return `متوسط ${g.pct}%`;
      if (st.subjects.some(s => s.name === sub && s.level === 'weak')) return 'محتاجة تركيز';
      return 'مراجعة';
    };
    const out = [`خطة 3 أيام على أساس اللي مسجّل عندك (جلسة ${len} دقيقة):`];
    const dayLines = [];
    let total = 0, n = 0;
    for (let i = 0; i < 3; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const idx = (d.getDay() + 1) % 7;
      const slots = [];
      gapsOf(st, idx).forEach(g => {
        let t = g[0];
        while (slots.length < 2 && t + 40 <= g[1]) {
          const end = Math.min(t + len, g[1]);
          slots.push([t, end]);
          t = end + 10;
        }
      });
      const picks = [];
      slots.forEach(([start, end]) => {
        const sub = order[n % order.length];
        if (!sub) return;
        picks.push(`${fmtTime(hhmm(start))}–${fmtTime(hhmm(end))} ${sub} (${reasonFor(sub)})`);
        n++;
      });
      total += picks.length;
      dayLines.push(`• ${i === 0 ? 'النهارده' : i === 1 ? 'بكرة' : 'بعد بكرة'} ${DAYS[idx]}: ${picks.length ? picks.join(' · ') : 'مفيش فراغ كفاية'}`);
    }
    out.push(dayLines.join('\n'));
    out.push(total
      ? 'الفترات دي كلها جوه أوقاتك الفاضية، ومش فوق أي درس. عدّل الجلسة أو الأوقات من «المنظّم اليومي».'
      : 'أيامك الجاية مزنوقة بالدروس. افتح «المنظّم اليومي» وقلّل مدة الجلسة أو وسّع وقت المذاكرة.');
    const chips = [navChip('planner', 'افتح المنظّم اليومي')];
    if (exams.length) chips.push(chip('أقرب امتحان', 'امتى أقرب امتحان؟'));
    chips.push(chip('أضعف مادة عندي', 'ايه أضعف مادة عندي؟'));
    return { text: out.join('\n\n'), chips };
  };

  /* ---- الملاحظات ---- */
  B.notes = (st, subject) => {
    if (!st.notes.length) {
      return {
        text: 'دفتر الملاحظات فاضي.\nاكتب أي حاجة عايز ترجع لها (قانون، قاعدة، فكرة) في «دفتر الملاحظات»، وأنا ألاقيها لك بعد كده.',
        chips: [navChip('notes', 'افتح دفتر الملاحظات')],
      };
    }
    const list = subject ? st.notes.filter(n => n.subject === subject) : st.notes;
    if (!list.length) return { text: `مفيش ملاحظات مربوطة بـ«${subject}».`, chips: [chip('كل الملاحظات', 'ملاحظاتي'), navChip('notes')] };
    const out = [`${subject ? 'ملاحظاتك في ' + subject : 'عندك ' + (list.length === 1 ? 'ملاحظة واحدة' : list.length === 2 ? 'ملاحظتين' : list.length + ' ملاحظات')}:`];
    out.push(list.slice(0, 4).map(n => `• ${n.title || 'بدون عنوان'}${n.subject && !subject ? ' (' + n.subject + ')' : ''}${n.body ? '\n  ' + String(n.body).replace(/\s+/g, ' ').slice(0, 90) + (String(n.body).length > 90 ? '…' : '') : ''}`).join('\n'));
    return { text: out.join('\n\n'), chips: [navChip('notes', 'افتح دفتر الملاحظات'), chip('خطة مذاكرة', 'ازاي أنظم مذاكرتي؟')] };
  };

  /* ---- أرقام سريعة ---- */
  B.counts = st => {
    const done = st.tasks.filter(t => t.done).length;
    const out = [
      `عندك ${count(st.subjects.length, 'مادة واحدة', 'مادتين', 'مواد')} مسجلة، و${count(st.lessons.length, 'حصة واحدة', 'حصتين', 'حصص')} في الأسبوع، و${count(st.tasks.length, 'مهمة واحدة', 'مهمتين', 'مهام')}${done ? ` (${done} خلصوا)` : ''}.`,
      `${st.exams.length ? count(st.exams.length, 'امتحان واحد مسجل', 'امتحانين مسجلين', 'امتحانات مسجلة') : 'مفيش امتحانات مسجلة'}، و${st.grades.length ? count(st.grades.length, 'درجة واحدة', 'درجتين', 'درجات') : 'مفيش درجات مسجلة'}.`,
    ];
    return {
      text: out.join('\n'),
      chips: [chip('يومي النهارده', 'عندي ايه النهارده؟'), chip('مهامي', 'مهامي ايه؟'), chip('درجاتي', 'درجاتي ايه؟')],
    };
  };
  /* ---- متأخر في إيه (مهام + مواد في إجابة واحدة) ---- */
  B.behind = st => {
    const late = overdueTasks(st);
    const stats = gradeStats(st);
    const out = [];
    if (late.length) out.push(`مهام فات موعدها:\n${late.map(taskLine).join('\n')}`);
    if (stats.length) {
      const w = stats[0];
      out.push(`${late.length ? 'وفي المذاكرة' : 'في المذاكرة'}: ${w.subject} أضعف مادة عندك بمتوسط ${w.pct}%.`);
    }
    if (!out.length) out.push('مفيش حاجة متأخرة عندك حاليًا: مفيش مهام فات موعدها، ومفيش درجات ضعيفة مسجلة.');
    const chips = [];
    if (late.length) chips.push(chip('ابدأ بإيه؟', 'ابدأ بإيه؟'));
    if (stats.length) chips.push(chip(`إزاي أذاكر ${stats[0].subject}؟`, `ازاي اذاكر ${stats[0].subject}`));
    chips.push(chip('خطة 3 أيام', 'ازاي أنظم مذاكرتي؟'));
    return { text: out.join('\n\n'), chips };
  };

  /* ---- بكرة ---- */
  B.tomorrow = st => {
    const day = (todayIdx() + 1) % 7;
    const ls = lessonsOf(st, day);
    const tasks = openTasks(st).filter(t => t.dueDate && daysUntil(t.dueDate) === 1);
    const out = [`بكرة ${DAYS[day]}:`];
    out.push(ls.length ? `عندك ${ls.length} ${ls.length === 1 ? 'درس' : 'دروس'}:\n${ls.map(lessonLine).join('\n')}` : 'مفيش دروس مسجلة بكرة.');
    if (tasks.length) out.push(`ومهام مستحقة بكرة:\n${tasks.map(taskLine).join('\n')}`);
    const gaps = gapsOf(st, day);
    if (gaps.length) out.push(`أطول فراغ بكرة: ${fmtTime(hhmm(gaps[0][0]))} – ${fmtTime(hhmm(gaps[0][1]))}.`);
    return { text: out.join('\n\n'), chips: [chip('يومي النهارده', 'عندي ايه النهارده؟'), chip('خطة مذاكرة', 'ازاي أنظم مذاكرتي؟'), navChip('lessons')] };
  };

  /* ---- أقرب حصة ---- */
  B.nextLesson = st => {
    const day = todayIdx(), now = nowMin();
    let hit = null;
    for (let i = 0; i < 7 && !hit; i++) {
      const d = (day + i) % 7;
      const ls = lessonsOf(st, d).filter(l => i > 0 || minutes(l.start) > now);
      if (ls.length) hit = { d, i, l: ls[0] };
    }
    if (!hit) {
      return {
        text: 'مفيش حصص مسجلة في جدولك، فمفيش حصة جاية أقولك عليها.\nضيف حصصك من «دروسي» وأنا أتابعلك أقربها.',
        chips: [navChip('lessons', 'أضف دروسي'), chip('امتحاناتي', 'امتحاناتي امتى؟')],
      };
    }
    const { d, i, l } = hit;
    const when = i === 0 ? `النهارده ${fmtTime(l.start)}` : i === 1 ? `بكرة ${DAYS[d]} ${fmtTime(l.start)}` : `${DAYS[d]} ${fmtTime(l.start)}`;
    const out = [`أقرب حصة: ${l.subject} · ${when}.`];
    const meta = [l.teacher, l.location].filter(Boolean).join(' · ');
    if (meta) out.push(meta);
    if (i === 0) out.push(`فاضل ${spanText(minutes(l.start) - now)} على بدايتها.`);
    const chips = [chip('باقي يومي', 'عندي ايه النهارده؟'), chip(`جدول ${l.subject}`, `امتى ${l.subject}؟`)];
    chips.push(navChip('lessons'));
    return { text: out.join('\n\n'), chips };
  };

  /* ---- كلام عادي ---- */
  B.social = kind => {
    if (kind === 'thanks') return { text: 'العفو. لو حابب، أقدر أقولك يومك أو ترتيب مهامك في أي وقت.', chips: [chip('يومي النهارده', 'عندي ايه النهارده؟'), chip('مهامي', 'مهامي ايه؟')] };
    if (kind === 'who') return {
      text: 'أنا مساعد جدولي: بشتغل جوه التطبيق على جهازك.\nبشوف دروسك ومهامك وامتحاناتك ودرجاتك وملاحظاتك اللي انت مسجلها هنا، وبجاوب من البيانات دي بس. بياناتك بتتبعت لسيرفر حسابك بس لو انت سجلت حساب للمزامنة، والشات نفسه بيشتغل من غير إنترنت.',
      chips: [chip('يومي النهارده', 'عندي ايه النهارده؟'), chip('امتحاناتي', 'امتحاناتي امتى؟'), chip('درجاتي', 'درجاتي ايه؟')],
    };
    return {
      text: 'أهلًا بيك.\nاسألني عن يومك أو دروسك أو امتحاناتك أو مهامك، وأقدر أجهّزلك خطة مذاكرة من بياناتك.',
      chips: [chip('يومي النهارده', 'عندي ايه النهارده؟'), chip('أقرب امتحان', 'امتى أقرب امتحان؟'), chip('عليا ايه', 'مهامي ايه؟'), chip('خطة مذاكرة', 'ازاي أنظم مذاكرتي؟')],
    };
  };

  /* ---- المساعدة ---- */
  B.help = () => ({
    text: 'أقدر أجاوبك من بياناتك في التطبيق على:\n• يومك: دروسك ومهامك ووقتك الفاضي\n• الدروس: ميعاد أي مادة، وحصصها في الأسبوع\n• الامتحانات: أقرب امتحان وفاضل كام يوم\n• الدرجات: متوسطك وأضعف مادة\n• المهام: اللي عليك والمتأخر، وأبدأ بإيه\n• خطة مذاكرة: 3 أيام على مقاس أوقاتك\n• الملاحظات: أي حاجة كتبتها\nوكمان أشرح أي ميزة في الموقع خطوة بخطوة.',
    chips: [chip('يومي النهارده', 'عندي ايه النهارده؟'), chip('امتحاناتي', 'امتحاناتي امتى؟'), chip('خطة مذاكرة', 'ازاي أنظم مذاكرتي؟'), chip('دليل الموقع', 'شرح استخدام الموقع')],
  });

  /* ---- بره نطاق التطبيق (بحث على النت، معلومات عامة) ---- */
  B.outside = () => ({
    text: 'مش بشتغل على الإنترنت، ومش هخترع إجابة من غير مصدر.\nأنا مساعد جوه جدولي بلس: بجاوب من بياناتك اللي انت مسجلها هنا (دروسك، مهامك، امتحاناتك، درجاتك، ملاحظاتك)، ومن شرح أقسام الموقع.\nلو عايز تدور على حاجة على النت، افتح المتصفح أو استخدم مربع البحث في التطبيق لو بتدور على حاجة جواه.',
    chips: [chip('بتعرف تجاوب على ايه؟', 'بتعرف تجاوب على ايه؟'), chip('يومي النهارده', 'عندي ايه النهارده؟')],
  });

  /* ---- مش فاهم ---- */
  B.unknown = () => ({
    text: 'مش متأكد إني فهمت السؤال ده، ومش هخمّن.\nاللي أقدر أجاوبه من بياناتك: يومك، دروسك، امتحاناتك، درجاتك، مهامك، وخطة مذاكرة.',
    chips: [chip('يومي النهارده', 'عندي ايه النهارده؟'), chip('أقرب امتحان', 'امتى أقرب امتحان؟'), chip('أضعف مادة', 'ايه أضعف مادة عندي؟'), chip('المساعدة', 'بتعرف تجاوب على ايه؟')],
  });

  /* ---- شرح ميزة من الموقع (القاموس الأصلي) ---- */
  const KB = [

  {id:'dictionary',keys:['قاموس','معنى مصطلح','مصطلحات','يعني ايه','ما معنى','تعريف','نسخ احتياطي','استرجاع','تخزين محلي','وضع ليلي','وضع فاتح','اشعار','اشعارات','pdf','pwa','تطبيق ويب','متصفح','ذاكره التخزين المؤقت','كاش','رابط'],title:'قاموس جدولي والمصطلحات',answer:'قاموس جدولي بلس: النسخ الاحتياطي = ملف مستقل تنزّله من «الأدوات والنسخ الاحتياطي» وتسترجع منه بياناتك على أي جهاز؛ التخزين المحلي = بياناتك محفوظة على نفس الجهاز والمتصفح، والحساب هو اللي بيخليها تتزامن بين أجهزتك؛ الوضع الليلي = ألوان داكنة مريحة؛ الإشعارات = تنبيهات يرسلها المتصفح بعد منح الإذن؛ PDF = ملف ثابت مناسب للطباعة والمشاركة؛ PWA = موقع يمكن تثبيته كتطبيق على الجهاز؛ ذاكرة التخزين المؤقت (الكاش) = ملفات مؤقتة تسرّع فتح الموقع. اسألني عن أي مصطلح باسمه.'},

  {id:'home',keys:['الرئيسيه','الصفحه الرئيسيه','البدايه','الرئيسية','ملخص'],title:'الرئيسية',answer:'الرئيسية هي لوحة التحكم: بتجمع ملخص دروسك ومهامك ومواعيدك المهمة في مكان واحد. فائدتها إنك تعرف تبدأ منين بدل ما تتنقل بين الصفحات. افتحها يوميًا لمراجعة يومك.'},
  {id:'lessons',keys:['دروسي','درس','اضافه درس','تعديل درس','حذف درس','مواعيد الدروس','المدرس','الحصص'],title:'دروسي',answer:'قسم «دروسي» لإدارة حصصك ومواعيدها. اضغط «إضافة درس»، اكتب المادة، وأضف المدرس والمكان واليوم ووقت البداية والنهاية، ثم احفظ. تقدر تعدّل أو تحذف أي درس. أهميته إنه يمنع نسيان المواعيد ويساعدك تشوف وقتك المتاح.'},
  {id:'study',keys:['مهام المذاكره','المهام','مهمه','مذاكره','انجاز','قائمه المهام','خلصت','تمت'],title:'مهام المذاكرة',answer:'قسم «مهام المذاكرة» يحوّل المطلوب منك لخطوات واضحة. اكتب المهمة وحدد المادة والموعد لو متاح، وبعد ما تخلص علّمها كمكتملة. فائدته متابعة الإنجاز ومعرفة اللي لسه عليك بدل الاعتماد على الذاكرة.'},
  {id:'planner',keys:['منظم يومي','التنظيم اليومي','خطة يوم','تخطيط اليوم','جدول يومي','المنظم','رتب يومي'],title:'المنظّم اليومي',answer:'«المنظّم اليومي الذكي» يساعدك توزّع أنشطة اليوم بين المذاكرة والدروس والراحة. أضف الأنشطة ورتّبها حسب وقتك، وبعدها راجع الخطة وعدّلها. الهدف خطة واقعية قابلة للتنفيذ، مش جدول مزدحم.'},
  {id:'print',keys:['طباعه','طباعة','قالب','pdf','اطبع','الجدول المطبوع','يومي اسبوعي شهري'],title:'طباعة الجداول',answer:'من «طباعة الجداول» اختار نوع الجدول: يومي أو أسبوعي أو شهري، وبعدها اختار القالب وعدّل البيانات والتنسيق من المعاينة، ثم اطبع أو احفظ PDF. دي لطباعة جدول المذاكرة نفسه، مش مواعيد الدروس. لو عايز أسبوعي أو شهري هتشوف الأيام منفصلة بشكل منظم.'},
  {id:'subjects',keys:['خطة المواد','المواد','ماده','المواد الدراسيه','تقدم المادة'],title:'خطة المواد',answer:'قسم «خطة المواد» لمتابعة المواد وتنظيم خطتك لكل مادة. أضف المادة وسجّل تفاصيل خطتك، وارجع للقسم لمراجعة اللي أنجزته. فائدته إن كل مادة يبقى لها مسار واضح بدل المذاكرة العشوائية.'},
  {id:'exams',keys:['الامتحانات','امتحان','ميدتيرم','نهايه العام','عداد الامتحان','موعد امتحان','اختبار'],title:'الامتحانات',answer:'في صفحة «الامتحانات» سجّل امتحاناتك ومواعيدها. تقدر تختار نوع الامتحان أو تضيف موعدًا مخصصًا بالتاريخ والساعة، وتعدّل الموعد أو تحذفه. أقرب امتحان قادم يظهر عداده في الرئيسية؛ وده يساعدك تخطط للمراجعة بدري.'},
  {id:'grades',keys:['درجاتي','درجات','نتيجه','النسبه','تقدير','النتائج'],title:'درجاتي',answer:'قسم «درجاتي» لتسجيل نتيجة كل اختبار: المادة واسم الاختبار والدرجة والنهاية العظمى. الموقع يحسب النسبة ويعرض إحصائيات المواد حسب البيانات اللي تدخلها. فائدته تعرف مستواك وتلاحظ المواد اللي محتاجة مراجعة.'},
  {id:'calendar',keys:['التقويم','تقويم','الشهر','التاريخ','مواعيد الشهر'],title:'التقويم',answer:'«التقويم» يعرض الشهر وأيامه، ويساعدك تراجع الأحداث المرتبطة بكل يوم مثل الدروس والمهام والامتحانات. تنقّل بين الشهور واضغط على اليوم لعرض التفاصيل.'},
  {id:'tools',keys:['الادوات','نسخ احتياطي','نسخه احتياطيه','استعاده','النسخ الاحتياطي','backup'],title:'الأدوات والنسخ الاحتياطي',answer:'قسم «الأدوات والنسخ الاحتياطي» فيه أدوات مساعدة وخيارات تصدير نسخة من بياناتك واستعادتها. النسخة الاحتياطية مهمة لو هتغيّر جهازك أو المتصفح. احتفظ بالملف في مكان آمن وما تبعتوش لحد.'},
  {id:'notes',keys:['دفتر الملاحظات','ملاحظات','ملاحظه','نوتس','اكتب ملاحظه'],title:'دفتر الملاحظات',answer:'«دفتر الملاحظات» لحفظ أفكارك ومعلوماتك. اكتب عنوانًا ومحتوى، وأضف المادة لو حابب، ثم احفظ. هتقدر ترجع للمعلومة بدل ما تضيع وسط المحادثات أو الورق.'},
  {id:'guide',keys:['شرح الموقع','دليل الاستخدام','المساعد','كيف استخدم الموقع','شرح جدولي'],title:'شرح استخدام الموقع',answer:'صفحة «شرح استخدام الموقع» فيها دليل سريع لأقسام جدولي بلس. ومن نفس الصفحة تقدر تتواصل مع المطوّر لو عندك مشكلة أو اقتراح. وأنا هنا أقدر أشرح أي زر أو خطوة بالتفصيل.'},
  {id:'account',keys:['الحساب','المزامنة','مزامنه','تسجيل الدخول','دخول','حساب جديد','انشاء حساب','كلمه المرور','الباسورد','نسيت الباسورد','استرجاع','سحابي','حفظ بيانات','نسخه احتياطيه'],title:'حسابك في جدولي بلس',answer:'من «الإعدادات» → «حسابك في جدولي بلس» تسجّل دخولك أو تعمل حساب جديد. أول ما تدخل، بياناتك بتتزامن لوحدها بين أجهزتك. ولو نسيت كلمة المرور، اضغط «نسيت كلمة المرور؟» وهتلاقي رابط في إيميلك تختار منه واحدة جديدة. التطبيق شغال من غير حساب كمان، وبياناتك بتفضل على جهازك.'},
  {id:'theme',keys:['الوضع الليلي','الوضع النهاري','الالوان','المظهر','داكن','فاتح'],title:'المظهر',answer:'افتح صفحة «الإعدادات» وبدّل بين الوضع الفاتح والداكن. اختار الشكل المريح لك، والاختيار بيتحفظ محليًا على الجهاز.'},
  {id:'search',keys:['البحث','بحث','ادور على','ابحث عن','مش لاقي'],title:'البحث',answer:'استخدم مربع البحث أعلى الصفحة للبحث عن مادة أو درس أو مهمة. اكتب جزءًا من الاسم، وهتظهر النتائج المطابقة المتاحة.'},
  {id:'support',keys:['دعم المطور','ادعم','الدعم','تبرع'],title:'دعم المطوّر',answer:'زر «دعم المطوّر» اختياري لمساندة تطوير الموقع. استخدام جدولي بلس وتنظيم دروسك مش مشروط بالدفع.'},
  {id:'developer',keys:['التحدث مع المطور','كلم المطور','تواصل مع المطور','مشكله في الموقع','اقتراح','ابلغ عن خطا'],title:'التحدث مع المطوّر',answer:'من صفحة «شرح استخدام الموقع» هتلاقي قسم «التحدث مع المطوّر». اكتب عنوان رسالتك ووصف المشكلة أو الاقتراح، وحدد وسيلة الرد المناسبة.'}
  ];

  const KB_TAB = { home: 'home', lessons: 'lessons', study: 'study', planner: 'planner', print: 'printStudioPage', subjects: 'subjects', exams: 'exams', grades: 'grades', calendar: 'calendar', tools: 'tools', notes: 'notes', guide: 'helpGuide', account: 'settings', theme: 'settings' };

  const STEPS = {
    lessons: 'من «دروسي» اضغط «إضافة درس»، واكتب المادة والمدرس والمكان، واختار اليوم ووقت البداية والنهاية، وبعدها احفظ.',
    study: 'من «مهام المذاكرة» اكتب المهمة، وحدد المادة لو حابب، واضغط إضافة، وبعد ما تخلص علّم عليها ✓.',
    exams: 'من «الامتحانات» اكتب المادة واسم الامتحان والتاريخ، واضغط حفظ، وهتلاقي عدّاد الأيام في الرئيسية.',
    grades: 'من «درجاتي» اختار المادة واكتب اسم الاختبار والدرجة والنهاية العظمى، والتطبيق يحسب النسبة.',
    print: 'من «طباعة الجداول» اختار يومي أو أسبوعي أو شهري، وبعدها اختار القالب، وعدّل المعاينة، واضغط طباعة أو حفظ PDF.',
    notes: 'من «دفتر الملاحظات» اكتب عنوان ومحتوى، واربطه بمادة لو حابب، والتطبيق بيحفظ أول ما تكتب.',
    tools: 'من «الأدوات والنسخ الاحتياطي» اضغط تصدير نسخة، وهتنزل لك ملف، وتحتفظ بيه في مكان آمن، وترجّع منه على أي جهاز.',
    account: 'من «الإعدادات» افتح «حسابك في جدولي بلس»، وسجّل دخولك أو اعمل حساب جديد. بعد كده أي تعديل بيتزامن لوحده مع أجهزتك التانية.',
    planner: 'من «المنظّم اليومي» حدّد بداية ونهاية يومك ومدة الجلسة، والتطبيق يوزّع الجلسات على أوقاتك الفاضية.',
  };

  const kbAnswer = (entry, mode) => {
    const chips = [];
    if (STEPS[entry.id] && mode !== 'steps') chips.push(chip('خطوة بخطوة', 'خطوة بخطوة: ' + entry.title));
    if (KB_TAB[entry.id]) chips.push(navChip(KB_TAB[entry.id]));
    chips.push(chip('سؤال تاني', 'بتعرف تجاوب على ايه؟'));
    let text = entry.answer;
    if (mode === 'steps') text = STEPS[entry.id] || entry.answer;
    return { text, chips, entry };
  };
  /* ============================== 4. توجيه السؤال ============================== */
  const RE = {
    greet: /^(السلام عليكم|سلام عليكم|سلام|هاي|هلا|اهلا|صباح الخير|مساء الخير|ازيك|اخبارك|عامل ايه|ايه الاخبار|hello|hi)/,
    thanks: /(شكرا|متشكر|تسلم|جزاك الله|ميرسي)/,
    who: /(مين انت|انت مين|اسمك ايه|انت بوت|بتعمل ايه|انت مين يا|انت ايه)/,
    behind: /(متاخر|متاخره|ورايا|متلخبط|مضغوط|مش لاحق)/,
    weakest: /(اضعف|اصعب|اقوي ماده|ضعيف في|فاشل في|مش فاهم ماده)/,
    grades: /(درجات|درجتي|نسبه|نسبتي|متوسط|تقدير|نتيجتي|جبت كام|معدلي|النتائج)/,
    howStudy: /(ازاي|كيف|ازاى).*(اذاكر|اراجع|احفظ|انظم|نظم|ارتب|خطه)/,
    exams: /(امتحان|امتحانات|ميدتيرم|اختبار|فاضل كام يوم|باقي كام يوم)/,
    tasks: /(مهام|مهمه|واجب|عليا ايه|عليا ايش|باقي عليا|لسه عليا|قائمه المهام)/,
    next: /(ابدا بايه|ابدأ بايه|اعمل ايه|اول حاجه|ابدأ منين|ابدا منين|ابدأ باي)/,
    plan: /(خطه|انظم|تنظيم|مراجعه|برنامج|جدول مذاكره|ازاي اذاكر|اذاكر ازاي)/,
    free: /(فاضي|فراغ|وقت متاح|وقت فاضي|مشغول|مزنوق)/,
    tomorrow: /(بكره|غدا|بكره الصبح)/,
    today: /(النهارده|اليوم|دلوقتي|عندي ايه|جدول اليوم|ايه ورايا|ورايا ايه)/,
    notes: /(ملاحظ|نوتس|دفتر)/,
    counts: /(كام ماده|كام درس|كام مهمه|عدد المواد|عدد الدروس|كام حصه)/,
    subjectTime: /(امتي|وقت|ميعاد|فين|حصه|درس|بتبدا|بتبدأ)/,
    outside: /(جوجل|google|انترنت|النت|على النت|في النت|افضل كتاب|كتب عن|اسعار|اخبار|فيديو|يوتيوب|ترجم|ملخص كتاب|ابحث لي|دور لي)/,
    how: /(ازاي|كيف|ازاى|ايه هو|يعني ايه|بيشتغل|بتشتغل|شغال|شرح|فايدته|فايدتها|اهميته)/,
    nextLesson: /(الحصه الجايه|الحصه القادمه|اقرب حصه|الدرس الجاي|الحصه اللي جايه|محاضره جايه|الحصه بكره)/,
  };

  const scoreKB = (n, k) => {
    let best = 0;
    const title = norm(k.title);
    if (title && n.includes(title)) best = 90;
    k.keys.forEach(w => {
      const z = norm(w);
      if (!z) return;
      let s = 0;
      if (n === z) s = 100;
      else if (n.includes(z) && z.length >= 4) s = 65;
      else if (z.includes(n) && n.length >= 4) s = 45;
      if (s > best) best = s;
    });
    return best;
  };

  function answer(raw) {
    const q = String(raw || '').trim();
    const n = norm(q);
    const st = state();
    if (!n) return B.help();

    const steps = /^خطوه بخطوه (.+)$/.exec(n);
    if (steps) {
      const e = KB.find(k => norm(k.title) === norm(steps[1]));
      if (e) return kbAnswer(e, 'steps');
    }
    const subj = subjectIn(n, st);

    if (RE.greet.test(n)) return B.social('hi');
    if (RE.thanks.test(n)) return B.social('thanks');
    if (RE.who.test(n)) return B.social('who');
    if (RE.behind.test(n)) return B.behind(st);
    if (RE.weakest.test(n)) return B.weakest(st);
    if (RE.grades.test(n)) return B.grades(st, subj);
    if (RE.howStudy.test(n)) return B.plan(st, subj);
    // سؤال عن قسم من أقسام الموقع بالاسم: «المنظّم اليومي بيشتغل ازاي؟»
    if (RE.how.test(n)) {
      const page = KB.find(k => norm(k.title) && n.includes(norm(k.title)));
      if (page) return kbAnswer(page);
    }
    if (RE.nextLesson.test(n)) return B.nextLesson(st);
    if (RE.exams.test(n)) return B.exams(st, subj);
    if (RE.tasks.test(n)) return B.tasks(st, /متاخر/.test(n) ? 'overdue' : /بكره|غدا/.test(n) ? 'tomorrow' : null);
    if (RE.next.test(n)) return B.next(st);
    if (RE.plan.test(n)) return B.plan(st, subj);
    if (RE.free.test(n)) return B.free(st);
    if (RE.notes.test(n)) return B.notes(st, subj);
    if (RE.counts.test(n)) return B.counts(st);
    if (RE.today.test(n)) return B.today(st);
    if (RE.tomorrow.test(n)) return B.tomorrow(st);
    if (subj && RE.subjectTime.test(n)) {
      const a = B.subject(st, subj);
      if (a) return a;
    }

    if (RE.outside.test(n)) return B.outside();

    let best = null;
    KB.forEach(k => { const s = scoreKB(n, k); if (!best || s > best.s) best = { k, s }; });
    if (best && best.s >= 25) return kbAnswer(best.k);

    const unknown = B.unknown();
    unknown.__intent = 'unknown';
    return unknown;
  }

  function respond(raw) {
    try {
      const a = answer(raw);
      if (!a || !a.text) return B.unknown();
      return a;
    } catch (e) {
      return {
        text: 'حصلت مشكلة وأنا بجمع الإجابة. جرّب تسأل بطريقة تانية، أو افتح القسم من القائمة على الشمال.',
        chips: [chip('المساعدة', 'بتعرف تجاوب على ايه؟')],
      };
    }
  }

  /* ============================== 5. الواجهة ============================== */
  const CSS = `
#jadwalyHelpBox{width:min(384px,calc(100vw - 22px))!important;height:min(560px,78vh)!important}
.jw2-who{display:flex;align-items:center;gap:9px;min-width:0}
.jw2-avatar{width:30px;height:30px;flex:0 0 30px;border-radius:50%;background:#ffffff22;display:grid;place-items:center;font-weight:800;font-size:14px}
.jw2-who b{display:block;font-size:13.5px;line-height:1.25}
.jw2-who small{display:block;font-size:9.5px;opacity:.75;margin-top:2px;line-height:1.4}
#jadwalyHelpBox .jh-head{padding:11px 13px!important;gap:8px}
#jadwalyHelpBox .jh-messages{padding:12px 12px 6px!important;gap:8px!important}
#jadwalyHelpBox .jh-msg{max-width:93%!important;font-size:12.5px!important;line-height:1.9!important;white-space:pre-line;word-break:break-word;border-radius:14px!important;padding:10px 13px!important}
#jadwalyHelpBox .jh-msg.user{border-radius:14px 14px 4px 14px!important;background:#7564dc!important;color:#fff!important}
#jadwalyHelpBox .jh-msg.bot{border-radius:14px 14px 14px 4px!important}
.jw2-chips{display:flex;flex-wrap:wrap;gap:6px;max-width:95%;align-self:flex-start;margin:0 0 6px}
.jw2-chip{font:inherit;font-size:11.5px;line-height:1.2;border:1px solid var(--line,#e2e2f0);background:var(--card,#fff);color:var(--purple,#6b57d8);border-radius:999px;padding:8px 11px;cursor:pointer;text-align:start;transition:background .15s ease,transform .15s ease}
.jw2-chip:active{transform:scale(.97)}
.jw2-chip[data-act^="nav"]{background:#f1eeff;border-color:#ded6ff}
.jw2-chip[data-act^="done"]{background:#eefaf5;border-color:#bfe8da;color:#0c7a5a}
.jw2-chip[disabled]{opacity:.4;cursor:default}
.jw2-typing{display:inline-flex;gap:4px;align-items:center;padding:13px 15px!important}
.jw2-typing i{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.45;animation:jw2dot 1s infinite ease-in-out}
.jw2-typing i:nth-child(2){animation-delay:.15s}.jw2-typing i:nth-child(3){animation-delay:.3s}
@keyframes jw2dot{0%,80%,100%{transform:translateY(0);opacity:.35}40%{transform:translateY(-3px);opacity:.9}}
body.dark #jadwalyHelpBox .jh-head,.dark #jadwalyHelpBox .jh-head{background:#1b1f3a!important;color:#f3f4ff!important}
body.dark #jadwalyHelpBox .jh-head button,.dark #jadwalyHelpBox .jh-head button{background:#ffffff26!important;color:#fff!important}
@media(min-width:651px){#jadwalyHelpBox{width:min(420px,calc(100vw - 48px))!important}}
body.dark .jw2-chip,.dark .jw2-chip{background:#1d2240;border-color:#333a5c;color:#c3b8ff}
body.dark .jw2-chip[data-act^="nav"],.dark .jw2-chip[data-act^="nav"]{background:#26214a;border-color:#3d3670}
body.dark .jw2-chip[data-act^="done"],.dark .jw2-chip[data-act^="done"]{background:#122a24;border-color:#1f4d3f;color:#6fe0bb}
@media(prefers-reduced-motion:reduce){.jw2-chip,.jw2-typing i{transition:none;animation:none}}
`;

  function injectCSS() {
    if (document.getElementById('jw-bot2-css')) return;
    const s = document.createElement('style');
    s.id = 'jw-bot2-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  /* ============================== 6. التركيب والتشغيل ============================== */
  function init() {
    const host = document.getElementById('jadwalyHelpBox');
    if (!host || !document.getElementById('jadwalyHelpForm') || !document.getElementById('jadwalyHelpMessages')) return;
    injectCSS();

    // نقصّ أي مستمعين قديمين على البوت (لو بلوك النسخة القديمة لسه موجود)
    const fresh = host.cloneNode(true);
    host.replaceWith(fresh);

    const box = document.getElementById('jadwalyHelpBox');
    const messages = document.getElementById('jadwalyHelpMessages');
    const form = document.getElementById('jadwalyHelpForm');
    const input = document.getElementById('jadwalyHelpInput');

    const head = box.querySelector('.jh-head');
    if (head) {
      head.innerHTML = '<div class="jw2-who"><span class="jw2-avatar" aria-hidden="true">ج</span><div><b>مساعد جدولي</b><small>بيقرا بياناتك من جهازك · من غير إنترنت</small></div></div><button id="jadwalyHelpClose" type="button" aria-label="إغلاق المساعد">✕</button>';
    }
    if (input) input.setAttribute('placeholder', 'اسألني عن يومك أو امتحاناتك...');

    const close = document.getElementById('jadwalyHelpClose');
    const openPanel = () => { box.classList.add('show'); if (input) setTimeout(() => input.focus(), 60); };
    const closePanel = () => box.classList.remove('show');
  
    const scroll = () => { messages.scrollTop = messages.scrollHeight; };
    const trim = () => { while (messages.children.length > 80) messages.removeChild(messages.firstChild); };

    const chipsRow = chips => {
      const row = document.createElement('div');
      row.className = 'jw2-chips';
      chips.slice(0, 4).forEach(c => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'jw2-chip';
        b.textContent = c.t;
        b.setAttribute('data-jw-chip', '1');
        if (c.act) b.setAttribute('data-act', c.act);
        else b.setAttribute('data-q', c.q || c.t);
        row.appendChild(b);
      });
      return row;
    };

    const addMsg = (text, who, chips) => {
      const d = document.createElement('div');
      d.className = 'jh-msg ' + (who === 'user' ? 'user' : 'bot');
      d.textContent = text;
      messages.appendChild(d);
      if (chips && chips.length) messages.appendChild(chipsRow(chips));
      trim();
      scroll();
      return d;
    };

    const typing = () => {
      const d = document.createElement('div');
      d.className = 'jh-msg bot jw2-typing';
      d.innerHTML = '<i></i><i></i><i></i>';
      messages.appendChild(d);
      scroll();
      return d;
    };

    // لو صاحب التطبيق عرّف window.JadwalyBotLLM (اختياري بالكامل) بيتنادى بس
    // لما البوت ميعرفش السؤال، وبيقدر يرجّع نص أو Promise. غير كده مفيش أي اتصال.
    const snapshot = () => {
      const st = state();
      return {
        today: DAYS[todayIdx()],
        lessonsToday: lessonsOf(st, todayIdx()),
        openTasks: openTasks(st),
        nextExam: upcomingExams(st)[0] || null,
        grades: gradeStats(st),
        subjects: st.subjects.map(s => s.name),
      };
    };

    const resolve = q => new Promise(done => {
      setTimeout(() => {
        const a = respond(q);
        if (a.__intent === 'unknown' && typeof window.JadwalyBotLLM === 'function') {
          let settled = false;
          const finish = v => {
            if (settled) return;
            settled = true;
            done(typeof v === 'string' && v.trim() ? { text: v.trim(), chips: a.chips } : a);
          };
          const timer = setTimeout(() => finish(a), 9000);
          Promise.resolve()
            .then(() => window.JadwalyBotLLM({ question: q, context: snapshot() }))
            .then(v => { clearTimeout(timer); finish(v); })
            .catch(() => { clearTimeout(timer); finish(a); });
        } else done(a);
      }, 280);
    });

    const ask = q => {
      q = String(q || '').trim();
      if (!q) return;
      addMsg(q, 'user');
      if (input) input.value = '';
      const t = typing();
      resolve(q)
        .then(a => { t.remove(); addMsg(a.text, 'bot', a.chips); })
        .catch(() => { t.remove(); const u = B.unknown(); addMsg(u.text, 'bot', u.chips); });
    };

    const doAct = (code, btn) => {
      const i = String(code || '').indexOf(':');
      const kind = i < 0 ? code : code.slice(0, i);
      const val = i < 0 ? '' : code.slice(i + 1);
      if (btn) btn.disabled = true;

      if (kind === 'nav') {
        const label = NAV[val] || val;
        if (typeof window.openTab === 'function') { try { window.openTab(val); } catch (e) {} }
        else { const b = document.querySelector('[data-tab="' + val + '"]'); if (b) b.click(); }
        addMsg('فتحت «' + label + '».', 'bot', [chip('رجّعني للمساعد', 'بتعرف تجاوب على ايه؟')]);
        if (window.matchMedia && window.matchMedia('(max-width:650px)').matches) closePanel();
        return;
      }

      if (kind === 'done') {
        if (typeof window.toggleTask !== 'function') {
          addMsg('مقدرتش أعلّمها من هنا. افتح «مهام المذاكرة» وعلّمها بنفسك.', 'bot', [navChip('study')]);
          return;
        }
        try { window.toggleTask(val); } catch (e) {}
        const next = rankTasks(state())[0];
        if (next) {
          addMsg('تمام، علّمتها كخلصت ✓\nاللي بعدها: «' + next.title + '»' + (next.subject ? ' (' + next.subject + ')' : '') + '.', 'bot', [
            act('✓ خلّصتها', 'done:' + next.id),
            chip('كل مهامي', 'مهامي ايه؟'),
            navChip('study'),
          ]);
        } else {
          addMsg('تمام، علّمتها كخلصت ✓\nمفيش مهام مفتوحة تانية عليك.', 'bot', [chip('يومي النهارده', 'عندي ايه النهارده؟'), navChip('study', 'أضف مهمة')]);
        }
      }
    };

    const greetingChips = st => {
      const out = [];
      const ex = upcomingExams(st)[0];
      if (ex) out.push(chip('أقرب امتحان: ' + ex.subject, 'امتى أقرب امتحان؟'));
      if (overdueTasks(st).length) out.push(chip('عليا ايه؟', 'مهامي ايه؟'));
      out.push(chip('يومي النهارده', 'عندي ايه النهارده؟'));
      if (gradeStats(st).length) out.push(chip('درجاتي', 'درجاتي ايه؟'));
      else out.push(chip('خطة مذاكرة', 'ازاي أنظم مذاكرتي؟'));
      return out;
    };

    let greeted = false;
    const greet = () => {
      if (greeted) return;
      greeted = true;
      messages.innerHTML = '';
      const st = state();
      const ex = upcomingExams(st)[0];
      const headText = 'أهلًا بيك. أنا مساعد جدولي · بشوف دروسك ومهامك وامتحاناتك ودرجاتك من على جهازك، وبياناتك بتتبعت بس لو سجلت حساب للمزامنة.'
        + (ex ? '\nأقرب امتحان: ' + ex.subject + ' ' + countdown(ex.left) + '.' : '');
      addMsg(headText, 'bot', greetingChips(st));
    };

    messages.addEventListener('click', e => {
      const b = e.target.closest('[data-jw-chip]');
      if (!b || b.disabled) return;
      const a = b.getAttribute('data-act');
      if (a) return doAct(a, b);
      ask(b.getAttribute('data-q') || b.textContent);
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      ask(input ? input.value : '');
    });

    // مدخل البوت بيتغيّر مع تحديثات الواجهة (زر «المزيد» بيبعت ضغطة على زر مخفي،
    // والشريط الجانبي على الديسكتوب ليه زرار تاني)، فبنسمع على مستوى الصفحة كلها.
    let lastToggle = 0;
    const onNavAsk = () => {
      const t = Date.now();
      if (t - lastToggle < 180) return; // الضغطة الواحدة بتوصل من مكانين
      lastToggle = t;
      if (box.classList.contains('show')) { closePanel(); return; }
      greet();
      openPanel();
    };
    if (close) close.addEventListener('click', closePanel);
    document.addEventListener('click', e => {
      const t = e.target && e.target.closest
        ? e.target.closest('[data-jw-proxy="mobileAskJadwaly"], #mobileAskJadwaly, #desktopAskJadwaly, [data-jw-bot-open]')
        : null;
      if (t) onNavAsk();
    }, true);

    greet();
    window.jadwalyBot = { ask, answer: respond };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
