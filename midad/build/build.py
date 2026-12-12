# -*- coding: utf-8 -*-
"""يبني موقع مِداد الثابت من ملفات المحتوى."""
import os, re, sys, json, html, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from highlight import highlight, esc

SITE = {
    'name': 'مِداد',
    'tagline': 'تعلّم البرمجة بالعربي',
    'desc': 'مسار عربي متكامل لتعلّم البرمجة من الصفر: HTML و CSS، ثم JavaScript، ثم Python. دروس مكتوبة، أمثلة كود، تمارين، وتقدّم محفوظ في متصفحك.',
}

ICON = {
    'check': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    'arrow': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>',
    'moon': '<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>',
    'sun': '<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    'copy': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    'book': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg>',
    'code': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/></svg>',
    'target': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
    'phone': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/></svg>',
    'save': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/></svg>',
}

def head(title, desc, root, extra_class=''):
    return '''<!DOCTYPE html>
<html lang="ar" dir="rtl" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%s</title>
<meta name="description" content="%s">
<meta name="theme-color" content="#F6F5F1">
<meta property="og:title" content="%s">
<meta property="og:description" content="%s">
<meta property="og:type" content="website">
<link rel="icon" href="%sassets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="%sassets/css/style.css">
<script>
(function(){try{var s=JSON.parse(localStorage.getItem('midad.progress.v1')||'{}');
var t=s&&s.theme?s.theme:(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
document.documentElement.setAttribute('data-theme',t);}catch(e){}})();
</script>
</head>
<body class="%s">''' % (esc(title), esc(desc), esc(title), esc(desc), root, root, extra_class)

def header(root, active=''):
    def cls(k):
        return ' class="is-active"' if k == active else ''
    return '''<header class="site-header">
  <div class="wrap">
    <a class="brand" href="%sindex.html">
      <span class="mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7-4-4-7 7-1 4 4 1z"/><path d="M18 13l-4-4 1.5-1.5a2.1 2.1 0 0 1 3 0l1 1a2.1 2.1 0 0 1 0 3L18 13z"/></svg></span>
      <span>%s<small>%s</small></span>
    </a>
    <nav class="nav">
      <a href="%sindex.html#path"%s>المسار</a>
      <a href="%sindex.html#courses"%s>الدورات</a>
      <a href="%sindex.html#how"%s>كيف يعمل</a>
      <a class="nav-cta btn btn-primary btn-sm" href="%slessons/html-css/01.html">ابدأ التعلّم</a>
      <button class="icon-btn" id="themeToggle" type="button" aria-label="تبديل الوضع الليلي">%s%s</button>
    </nav>
  </div>
</header>''' % (root, SITE['name'], SITE['tagline'], root, cls('path'), root, cls('courses'), root, cls('how'), root, ICON['moon'], ICON['sun'])

def footer(root):
    return '''<footer class="site-footer">
  <div class="wrap">
    <div>%s — %s. كل الدروس مكتوبة لتفهم، لا لتحفظ.</div>
    <div class="links">
      <a href="%sindex.html">الرئيسية</a>
      <a href="%scourses/html-css.html">HTML و CSS</a>
      <a href="%scourses/javascript.html">JavaScript</a>
      <a href="%scourses/python.html">Python</a>
    </div>
  </div>
</footer>
<script src="%sassets/js/app.js"></script>
</body>
</html>''' % (SITE['name'], SITE['tagline'], root, root, root, root, root)

CODE_RE = re.compile(r'\[\[code:([a-z]+)(?:[ \t]+([^\]\n]+))?\n(.*?)\n\]\]', re.S)

def codeblock(lang, name, code):
    label = {'html':'html','css':'css','js':'javascript','py':'python','bash':'terminal'}.get(lang, lang)
    name_html = ('<span class="cb-name">%s</span>' % esc(name)) if name else ''
    return ('<div class="codeblock" dir="ltr"><div class="cb-head">'
            '<span class="cb-lang">%s</span>%s'
            '<button class="copy" type="button" aria-label="نسخ الكود">%s نسخ</button>'
            '</div><pre><code>%s</code></pre></div>') % (label, name_html, ICON['copy'], highlight(code, lang))

AR_RE = re.compile(r'[\u0600-\u06FF\u0750-\u077F]')
LAT_RE = re.compile(r'[A-Za-z0-9<>=/*#!{}\[\]()]')

def bidi(text):
    """يعزل المقاطع اللاتينية والرموز، ويحوّل {{...}} إلى كود مضمّن."""
    out = []
    for chunk in re.split(r'(\{\{.*?\}\})', text):
        if chunk.startswith('{{') and chunk.endswith('}}'):
            out.append('<code class="iq" dir="ltr">%s</code>' % esc(chunk[2:-2]))
            continue
        for part in re.split(r'(\s+)', chunk):
            if part.strip() and not AR_RE.search(part) and LAT_RE.search(part):
                out.append('<bdi dir="ltr">%s</bdi>' % esc(part))
            else:
                out.append(esc(part))
    return ''.join(out)

def render_body(body):
    def repl(m):
        return codeblock(m.group(1), (m.group(2) or '').strip(), m.group(3))
    return CODE_RE.sub(repl, body)

def sidebar(course, root, current=None):
    total = len(course['lessons'])
    items = []
    for i, l in enumerate(course['lessons'], 1):
        lid = '%s-%02d' % (course['id'], i)
        cls = ' class="is-current"' if current == i else ''
        items.append('<li><a href="%slessons/%s/%02d.html" data-lesson="%s"%s><span class="n">%02d</span><span>%s</span></a></li>'
                     % (root, course['id'], i, lid, cls, i, esc(l['title'])))
    return '''<aside class="side">
  <div class="side-card collapsible">
    <button class="side-toggle" type="button" aria-expanded="false">
      <span>دروس الدورة</span>
      <span class="tr"><span class="chip">%d درس</span><svg class="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>
    </button>
    <div class="side-progress" style="margin-bottom:14px">
      <div class="progress-note"><span>تقدّمك</span><span data-count>0 من %d</span></div>
      <div class="bar" data-progress="%s"><i></i></div>
    </div>
    <h4>دروس الدورة <b>%02d/%02d</b></h4>
    <ul class="lesson-list">%s</ul>
    <div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--line-2)">
      <a href="%scourses/%s.html" style="font-size:13px;color:var(--ink-3)">← صفحة الدورة</a>
    </div>
  </div>
</aside>''' % (total, total, course['id'], (current or 0), total, ''.join(items), root, course['id'])

def quiz_html(lesson, cid, idx):
    qs = []
    for n, q in enumerate(lesson['quiz'], 1):
        opts = []
        for oi, o in enumerate(q['options']):
            opts.append('<label><input type="radio" name="q%d-%d" value="%d"><span>%s</span></label>'
                        % (idx, n, oi, bidi(o)))
        qs.append('''<div class="q" data-correct="%d" data-explain="%s">
  <p>%d. %s</p>
  %s
  <div class="fb"></div>
</div>''' % (q['correct'], esc(q['explain']), n, bidi(q['q']), '\n  '.join(opts)))
    return '''<div class="quiz" data-lesson-id="%s-%02d">
  <div class="qz-head"><span class="tag">اختبار قصير</span><h3>هل فهمت الدرس؟</h3></div>
  <p class="qz-sub">%d أسئلة. اختر إجابة واحدة لكل سؤال — ستظهر لك النتيجة والشرح فورًا.</p>
  %s
  <div class="qz-foot">
    <span class="qz-score" data-score></span>
    <button class="btn btn-ghost btn-sm" type="button" data-retry style="display:none">أعد المحاولة</button>
  </div>
</div>''' % (cid, idx, len(lesson['quiz']), '\n  '.join(qs))

def lesson_page(course, idx, lesson):
    root = '../../'
    total = len(course['lessons'])
    lid = '%s-%02d' % (course['id'], idx)
    prev_l = course['lessons'][idx - 2] if idx > 1 else None
    next_l = course['lessons'][idx] if idx < total else None
    exercises = ''.join('<li>%s</li>' % e for e in lesson['exercises'])
    pager = ['<div class="pager">']
    if prev_l:
        pager.append('<a href="%02d.html"><span>الدرس السابق</span><b>%s</b></a>' % (idx - 1, esc(prev_l['title'])))
    else:
        pager.append('<a href="%scourses/%s.html"><span>السابق</span><b>صفحة الدورة</b></a>' % (root, course['id']))
    if next_l:
        pager.append('<a class="next-item" href="%02d.html"><span>الدرس التالي</span><b>%s</b></a>' % (idx + 1, esc(next_l['title'])))
    else:
        pager.append('<a class="next-item" href="%scourses/%s.html"><span>انتهت الدورة</span><b>مراجعة الدورة</b></a>' % (root, course['id']))
    pager.append('</div>')
    body = render_body(lesson['body'])
    return head('%s — %s | %s' % (lesson['title'], course['title'], SITE['name']), lesson['summary'], root, 'lesson-page') + header(root) + '''
<main>
  <div class="wrap">
    <div class="layout" data-course="%s" data-total="%d">
      %s
      <article class="article" data-current-lesson="%s">
        <div class="crumbs">
          <a href="%sindex.html">الرئيسية</a><span class="sep">/</span>
          <a href="%scourses/%s.html">%s</a><span class="sep">/</span>
          <span>الدرس %02d</span>
        </div>
        <h1>%s</h1>
        <div class="lesson-meta">
          <span class="chip soft">الدرس %02d من %02d</span>
          <span class="chip">%d دقيقة</span>
          <span>%s</span>
        </div>
        <div class="prose">%s</div>
        <div class="exercise">
          <div class="ex-head"><span class="tag">تمارين</span><h3>طبّق ما تعلّمته</h3></div>
          <ol>%s</ol>
        </div>
        %s
        <div class="lesson-foot">
          <button class="btn btn-primary btn-sm" type="button" id="markDone">%s إكمال الدرس</button>
          <span class="done-badge">%s تم إكمال الدرس</span>
          <a class="btn btn-ghost btn-sm next" id="nextLink" href="%s">%s</a>
        </div>
        %s
      </article>
    </div>
  </div>
</main>
''' % (course['id'], total, sidebar(course, root, idx), lid,
       root, root, course['id'], esc(course['title']), idx,
       esc(lesson['title']), idx, total, lesson['minutes'], esc(course['title']),
       body, exercises, quiz_html(lesson, course['id'], idx),
       ICON['check'], ICON['check'],
       ('%02d.html' % (idx + 1)) if next_l else ('%scourses/%s.html' % (root, course['id'])),
       ('الدرس التالي: ' + esc(next_l['title'])) if next_l else 'العودة إلى الدورة',
       ''.join(pager)) + footer(root)

def course_page(course):
    root = '../'
    total = len(course['lessons'])
    minutes = sum(l['minutes'] for l in course['lessons'])
    rows = []
    for i, l in enumerate(course['lessons'], 1):
        rows.append('''<a class="lesson-row" href="%slessons/%s/%02d.html" data-lesson="%s-%02d">
  <span class="n">%02d</span>
  <span class="body"><h3>%s</h3><p>%s</p></span>
  <span class="tm">%d min</span>
</a>''' % (root, course['id'], i, course['id'], i, i, esc(l['title']), esc(l['summary']), l['minutes']))
    outcomes = ''.join('<li>%s%s</li>' % (ICON['check'], o) for o in course['outcomes'])
    return head('%s | %s' % (course['title'], SITE['name']), course['desc'], root, 'course-page') + header(root) + '''
<main>
  <section class="course-hero">
    <div class="wrap">
      <div class="course-icon %s">%s</div>
      <div class="course-body">
        <h1>%s</h1>
        <div class="en">%s</div>
        <p>%s</p>
        <div class="course-meta">
          <span class="chip soft">%d دروس</span>
          <span class="chip">%d دقيقة</span>
          <span class="chip">%s</span>
          <span class="chip">%s</span>
        </div>
      </div>
    </div>
  </section>
  <div class="wrap">
    <div class="layout" data-course="%s" data-total="%d">
      %s
      <div class="course-main">
        <div class="panel">
          <h2>ماذا ستتعلّم في هذه الدورة</h2>
          <ul class="learn-list">%s</ul>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin:26px 0 14px">
          <h2 style="margin:0">الدروس</h2>
          <span class="chip">%d درسًا</span>
        </div>
        <div class="lesson-rows">%s</div>
        <div class="panel" style="margin-top:24px;display:flex;align-items:center;gap:16px;flex-wrap:wrap">
          <div style="flex:1;min-width:200px">
            <b style="display:block;font-size:16px">جاهز للبدء؟</b>
            <span style="font-size:14px;color:var(--ink-2)">ابدأ من الدرس الأول، وتقدّمك سيُحفظ تلقائيًا في هذا المتصفح.</span>
          </div>
          <a class="btn btn-primary" href="%slessons/%s/01.html">ابدأ الدرس الأول %s</a>
        </div>
      </div>
    </div>
  </div>
</main>
''' % (course['icon'], esc(course['icon_label']), esc(course['title']), esc(course['en']), course['desc'],
       total, minutes, course['level'], esc(course['tools']),
       course['id'], total, sidebar(course, root, None), outcomes, total, ''.join(rows),
       root, course['id'], ICON['arrow']) + footer(root)

def index_page(courses):
    cards = []
    for c in courses:
        cards.append('''<a class="course-card" href="courses/%s.html" data-course="%s" data-total="%d" data-card-course="%s">
  <div class="top">
    <span class="course-icon %s">%s</span>
    <span class="chip" data-card-state>لم تبدأ بعد</span>
  </div>
  <h3>%s</h3>
  <div class="en">%s</div>
  <p>%s</p>
  <div class="foot">
    <span>%d دروس · ~%d دقيقة</span>
    <span class="go">ابدأ الدورة %s</span>
  </div>
</a>''' % (c['id'], c['id'], len(c['lessons']), c['id'], c['icon'], esc(c['icon_label']),
           esc(c['title']), esc(c['en']), c['card_desc'], len(c['lessons']),
           sum(l['minutes'] for l in c['lessons']), ICON['arrow']))
    steps = [
        ('01', 'أساسيات الويب', 'HTML · CSS', 'تبني صفحات حقيقية: بنية، تنسيق، تخطيط، وتصميم يعمل على الجوال. هذه الدورة وحدها تكفي لتصنع موقعًا كاملًا.'),
        ('02', 'لغة التفاعل', 'JavaScript', 'تجعل الصفحة تفكّر وتتفاعل: متغيّرات، دوال، DOM، أحداث، ثم تطبيق مهام كامل يعمل في المتصفح.'),
        ('03', 'البرمجة العامة', 'Python', 'تتعلّم المنطق البرمجي نفسه بلغة تُستخدم في السكربتات والبيانات والخدمات الخلفية. هنا تبدأ البرمجة الحقيقية.'),
    ]
    path_html = ''.join('''<div class="path-step">
  <div class="path-num">%s</div>
  <h3>%s</h3>
  <div class="meta">%s</div>
  <p>%s</p>
</div>''' % (n, t, m, d) for n, t, m, d in steps)

    sample = '''// مسارك يبدأ من هنا
const track = ["HTML", "CSS", "JS", "Python"];

function nextStep(track) {
  return track[0] + " ← ابدأ";
}

console.log(nextStep(track));'''
    lesson_map = {}
    for c in courses:
        for i, l in enumerate(c['lessons'], 1):
            lesson_map['%s-%02d' % (c['id'], i)] = {'title': l['title'], 'href': 'lessons/%s/%02d.html' % (c['id'], i)}
    out = head('%s — %s' % (SITE['name'], SITE['tagline']), SITE['desc'], '', 'home') + header('', '') + '''
<main>
  <section class="hero">
    <div class="wrap">
      <div>
        <span class="eyebrow"><span class="dot"></span> 24 درسًا · 3 دورات · من الصفر</span>
        <h1 class="display">تعلّم البرمجة <em>بالطريقة التي يعمل بها المطوّرون</em></h1>
        <p class="lead">مسار عربي متكامل: HTML و CSS، ثم JavaScript، ثم Python. شرح مكتوب بعناية، كود حقيقي تنسخه وتجرّبه، تمارين، واختبار قصير في نهاية كل درس. تقدّمك محفوظ في متصفحك — بلا حساب ولا تسجيل.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="lessons/html-css/01.html">ابدأ من الدرس الأول %s</a>
          <a class="btn btn-ghost" href="#path">شاهد المسار كاملًا</a>
        </div>
        <div class="hero-stats">
          <div><b>24</b><span>درسًا مكتوبًا</span></div>
          <div><b>3</b><span>دورات متتابعة</span></div>
          <div><b>{HOURS}</b><span>ساعات تعلّم</span></div>
          <div><b>0</b><span>حسابات أو تسجيل</span></div>
        </div>
      </div>
      <div>
        <div class="codewin">
          <div class="codewin-bar"><i></i><i></i><i></i><span>lesson-01.js</span></div>
          <pre>%s</pre>
        </div>
        <div class="float-card">
          <div class="row"><span>تقدّمك في المسار</span><span data-count>0 من 24</span></div>
          <div class="bar" data-progress="html-css"><i></i></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px">
            <b>HTML و CSS</b><a href="courses/html-css.html" style="font-size:12.5px;color:var(--accent)">افتح الدورة</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="band" id="continueSection">
    <div class="wrap">
      <div class="continue" id="continueCard" data-first="lessons/html-css/01.html" style="display:none">
        <div class="ring" style="--p:0"><span>0%%</span></div>
        <div class="txt">
          <span>أكمل من حيث توقفت</span>
          <b data-continue-title>الدرس الأول</b>
          <small data-continue-sub>تقدّمك محفوظ في هذا المتصفح، ويعود كما تركته.</small>
        </div>
        <a class="btn btn-primary btn-sm" href="lessons/html-css/01.html">متابعة الدرس %s</a>
      </div>
    </div>
  </section>

  <section class="band" id="path">
    <div class="wrap">
      <div class="sec-head">
        <div class="kicker">المسار</div>
        <h2>ثلاث دورات، بترتيب واحد واضح</h2>
        <p>الترتيب مقصود: كل دورة تبني على التي قبلها. لا تقفز إلى JavaScript قبل أن تفهم الصفحة، ولا إلى Python قبل أن تعرف كيف يفكّر الكود.</p>
      </div>
      <div class="path">%s</div>
    </div>
  </section>

  <section class="band" id="courses">
    <div class="wrap">
      <div class="sec-head">
        <div class="kicker">الدورات</div>
        <h2>ابدأ بالدورة التي تناسب مكانك</h2>
        <p>ثمانية دروس مكتوبة في كل دورة، لا قوائم عناوين فارغة. كل درس: شرح، أمثلة، تمارين، واختبار.</p>
      </div>
      <div class="cards">%s</div>
    </div>
  </section>

  <section class="band" id="how">
    <div class="wrap">
      <div class="sec-head">
        <div class="kicker">كيف يعمل</div>
        <h2>مبني لتفهم، لا لتحفظ</h2>
      </div>
      <div class="feats">
        <div class="feat"><span class="ic">%s</span><div><h4>شرح مكتوب بهدوء</h4><p>كل مفهوم يشرح لماذا وُجد قبل كيف يُكتب، مع أمثلة من كود حقيقي ستكتبه فعلًا.</p></div></div>
        <div class="feat"><span class="ic">%s</span><div><h4>كود تنسخه وتجرّبه</h4><p>كل مثال فيه زر نسخ، وتلوين للأكواد يجعله مقروءًا. لا صور للكود ولا لقطات شاشة.</p></div></div>
        <div class="feat"><span class="ic">%s</span><div><h4>تمارين واختبار قصير</h4><p>في نهاية كل درس تمارين عملية واختبار من ثلاثة أسئلة يخبرك فورًا لماذا إجابتك صحيحة أو خاطئة.</p></div></div>
        <div class="feat"><span class="ic">%s</span><div><h4>تقدّمك محفوظ ويعمل على جوالك</h4><p>يُحفظ تقدّمك في متصفح جهازك، فتعود لتكمل من الدرس الذي توقفت عنده بضغطة واحدة.</p></div></div>
      </div>
    </div>
  </section>
</main>
<script>window.__LESSONS__ = %s; window.__COURSES__ = %s;</script>
''' % (ICON['arrow'], highlight(sample, 'js'), ICON['arrow'], path_html, ''.join(cards),
       ICON['book'], ICON['code'], ICON['target'], ICON['save'], json.dumps(lesson_map, ensure_ascii=False), json.dumps([{'id': c['id'], 'title': c['title'], 'lessons': ['%s-%02d' % (c['id'], i) for i in range(1, len(c['lessons']) + 1)]} for c in courses], ensure_ascii=False)) + footer('')
    return out.replace('{HOURS}', str(sum(sum(l['minutes'] for l in c['lessons']) for c in courses) // 60))

def load_lessons(cid):
    out = []
    base = os.path.join(ROOT, 'content')
    files = sorted(f for f in os.listdir(base) if f.startswith(cid + '-') and f.endswith('.py'))
    for f in files:
        spec = importlib.util.spec_from_file_location(f[:-3], os.path.join(base, f))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        out.extend(mod.LESSONS)
    return out

def main():
    courses = []
    for meta in COURSE_META:
        c = dict(meta)
        c['lessons'] = load_lessons(c['id'])
        courses.append(c)
    os.makedirs(os.path.join(ROOT, 'courses'), exist_ok=True)
    with open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(index_page(courses))
    for c in courses:
        with open(os.path.join(ROOT, 'courses', c['id'] + '.html'), 'w', encoding='utf-8') as f:
            f.write(course_page(c))
        d = os.path.join(ROOT, 'lessons', c['id'])
        os.makedirs(d, exist_ok=True)
        for i, l in enumerate(c['lessons'], 1):
            with open(os.path.join(d, '%02d.html' % i), 'w', encoding='utf-8') as f:
                f.write(lesson_page(c, i, l))
    n = sum(len(c['lessons']) for c in courses)
    print('built %d courses, %d lessons' % (len(courses), n))

COURSE_META = [
    {
        'id': 'html-css', 'icon': 'html', 'icon_label': '</>',
        'title': 'أساسيات الويب: HTML و CSS',
        'en': 'HTML & CSS — the structure and style of the web',
        'level': 'مبتدئ تمامًا', 'tools': 'محرر نصوص + متصفح',
        'desc': 'تبدأ من الصفر: كيف يعمل الويب، ثم تبني صفحات حقيقية بالعناصر والنصوص والصور والنماذج، وتنسّقها بـ CSS حتى تصل إلى تخطيط متجاوب يعمل على الجوال.',
        'card_desc': 'من أول ملف HTML إلى صفحة كاملة متجاوبة. الأساس الذي تقوم عليه كل صفحة على الويب.',
        'outcomes': [
            'تفهم ما يحدث بين المتصفح والخادم عند فتح أي موقع.',
            'تكتب صفحة HTML صحيحة البنية بعنوان ونصوص وروابط وصور.',
            'تبني نماذج إدخال وقوائم وجداول بلا أخطاء شائعة.',
            'تستخدم CSS للمحدّدات والألوان والخطوط والمسافات.',
            'تتحكم في صندوق العنصر وتخطيط الصفحة بـ Flexbox و Grid.',
            'تجعل الصفحة تعمل على الجوال بالـ media queries.',
        ],
    },
    {
        'id': 'javascript', 'icon': 'js', 'icon_label': 'JS',
        'title': 'JavaScript: لغة تفاعل الويب',
        'en': 'JavaScript — variables, functions, the DOM',
        'level': 'بعد HTML و CSS', 'tools': 'المتصفح + console',
        'desc': 'تجعل الصفحة تفكّر: متغيّرات، أنواع، شروط، حلقات، دوال، كائنات، ثم التعامل مع الصفحة والأحداث، وتنتهي بتطبيق مهام كامل يعمل ويحفظ بياناته.',
        'card_desc': 'من أول console.log إلى تطبيق مهام يعمل في المتصفح ويحفظ بياناته.',
        'outcomes': [
            'تكتب JavaScript وتشغّلها وتقرأ أخطاءها في console.',
            'تتعامل مع المتغيّرات والأنواع والتحويل بينها بثقة.',
            'تتحكم في مسار البرنامج بالشروط والحلقات.',
            'تكتب دوالًا نظيفة وتفهم النطاق (scope).',
            'تخزّن البيانات في المصفوفات والكائنات وتعالجها.',
            'تعدّل DOM وتستجيب للأحداث وتبني تطبيقًا كاملًا.',
        ],
    },
    {
        'id': 'python', 'icon': 'py', 'icon_label': 'Py',
        'title': 'Python: البرمجة العامة',
        'en': 'Python — logic, data, files, objects',
        'level': 'متوسط', 'tools': 'Python 3 + محرر',
        'desc': 'لغة تُستخدم في السكربتات والبيانات والخدمات. تتعلّم فيها منطق البرمجة نفسه: أنواع، شروط، حلقات، دوال، ملفات، كائنات، وتنهي بأداة سطر أوامر حقيقية.',
        'card_desc': 'منطق البرمجة الحقيقي بلغة واضحة: بيانات، دوال، ملفات، كائنات، وأداة تعمل من الطرفية.',
        'outcomes': [
            'تثبّت Python وتشغّل ملفاتك من الطرفية.',
            'تتعامل مع النصوص والأرقام والقوائم والقواميس.',
            'تتحكم في التدفق بالشروط والحلقات بلا تعقيد.',
            'تكتب دوالًا وتقسّم برنامجك إلى وحدات.',
            'تقرأ الملفات وتعالج الأخطاء بـ try/except.',
            'تبني كلاسات وأداة سطر أوامر كاملة.',
        ],
    },
]

if __name__ == '__main__':
    main()
