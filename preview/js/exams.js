/* jw-exams-tab-js */
(function () {
  'use strict';
  var CSS =
    '#exams .jw-xchoice{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 14px}' +
    '#exams .jw-xcard{display:grid;justify-items:center;gap:3px;padding:15px 10px 13px;border:1px solid var(--line,#e6e4f5);border-radius:16px;background:var(--card,#fff);cursor:pointer;font-family:inherit;text-align:center;transition:transform .15s ease,border-color .15s ease,box-shadow .15s ease}' +
    '#exams .jw-xcard:active{transform:scale(.985)}' +
    '#exams .jw-xcard b{font-size:13.5px;font-weight:800}' +
    '#exams .jw-xcard small{font-size:10.5px;color:var(--muted,#6b7080);line-height:1.5}' +
    '#exams .jw-xico{font-size:22px;line-height:1.2}' +
    '#exams .jw-xcard.on{border-color:var(--brand,#5a45bd);background:var(--brand-soft,#f4f1ff);box-shadow:0 8px 20px -18px #5a45bd}' +
    '#exams .jw-xold{margin:6px 0 18px;border:1px solid var(--line,#e6e4f5);border-radius:14px;padding:10px 12px;background:var(--surface-2,#faf9ff)}' +
    '#exams .jw-xold>summary{cursor:pointer;font-size:12.5px;font-weight:800;color:var(--muted,#6b7080)}' +
    '#exams .jw-xold[open]>summary{margin-bottom:8px}' +
    '#exams .jw-xold .panel{margin:10px 0 0;box-shadow:none;background:transparent;border:0;padding:0}' +
    '#jwExHidden{display:none!important}' +
    '#jwExamsHome .jw-eh-row{display:flex;align-items:center;gap:12px}' +
    '#jwExamsHome .jw-eh-ico{width:44px;height:44px;border-radius:14px;background:var(--brand-soft,#f0edff);display:grid;place-items:center;font-size:21px;flex:0 0 44px}' +
    '#jwExamsHome h2{margin:0 0 3px;font-size:16px}' +
    '#jwExamsHome p{margin:0;font-size:12px;color:var(--muted,#6b7080);line-height:1.7}' +
    '#jwExamsHome button{margin-top:12px;width:100%;border:0;border-radius:12px;padding:11px;font-weight:800;font-size:13px;font-family:inherit;cursor:pointer;background:var(--brand,#5a45bd);color:#fff}' +
    'body.dark #exams .jw-xcard,body.dark #jwExamsHome{background:var(--card,#1b1f36)}' +
    'body.dark #exams .jw-xold{background:#191d30}';
  function css() {
    if (document.getElementById('jw-exams-css')) return;
    var st = document.createElement('style'); st.id = 'jw-exams-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }
  function $(id) { return document.getElementById(id) }
  function buildChoices() {
    var exams = $('exams');
    if (!exams || $('jwExamChoices')) return;
    var bar = document.createElement('div');
    bar.id = 'jwExamChoices'; bar.className = 'jw-xchoice';
    bar.innerHTML =
      '<button type="button" class="jw-xcard" id="jwXCreate"><span class="jw-xico">📝</span><b>إنشاء امتحان</b><small>من سنة ومادة وفصل ودرس</small></button>' +
      '<button type="button" class="jw-xcard" id="jwXMistakes"><span class="jw-xico">🧩</span><b>غلطاتي</b><small>امتحان على اللي غلطت فيه</small></button>';
    var intro = exams.querySelector('.page-intro');
    if (intro && intro.parentNode === exams) exams.insertBefore(bar, intro.nextSibling);
    else exams.insertBefore(bar, exams.firstChild);
    var hidden = document.createElement('div'); hidden.id = 'jwExHidden';
    exams.appendChild(hidden);
    $('jwXCreate').addEventListener('click', function () {
      mark('jwXCreate');
      if (window.jwExamOpen) { window.jwExamOpen(); return }
      var b = $('jwExamOpenBtn') || $('jwExamHomeBtn'); if (b) b.click();
    });
    $('jwXMistakes').addEventListener('click', function () {
      mark('jwXMistakes');
      try {
        if (window.jwExamHistory && window.jwExamHistory.list && window.jwExamHistory.list().length) {
          window.jwExamHistory.open(); return;
        }
      } catch (e) {}
      var b = $('jwMistakesOpenBtn'); if (b) { b.click(); return }
      if (window.jwMistakesOpen) window.jwMistakesOpen();
    });
  }
  function mark(id) {
    ['jwXCreate', 'jwXMistakes'].forEach(function (x) {
      var e = $(x); if (e) e.classList.toggle('on', x === id);
    });
  }
  function grab() {
    var hidden = $('jwExHidden');
    if (!hidden) return;
    ['jwExamCard', 'jwMistakes'].forEach(function (id) {
      var e = $(id);
      if (e && e.parentNode !== hidden) hidden.appendChild(e);
    });
  }
  function collapseOld() {
    var exams = $('exams');
    if (!exams || $('jwExOldWrap')) return;
    var panels = [].slice.call(exams.querySelectorAll(':scope > .panel'));
    if (!panels.length) return;
    var d = document.createElement('details');
    d.id = 'jwExOldWrap'; d.className = 'jw-xold';
    var sm = document.createElement('summary');
    sm.textContent = 'سجّل موعد امتحان في التقويم وتابعه (اختياري)';
    d.appendChild(sm);
    exams.insertBefore(d, panels[0]);
    panels.forEach(function (p) { d.appendChild(p) });
  }
  function homeCard() {
    if ($('jwExamsHome')) return;
    var home = $('home');
    if (!home) return;
    var card = document.createElement('section');
    card.id = 'jwExamsHome'; card.className = 'panel';
    card.innerHTML = '<div class="jw-eh-row"><span class="jw-eh-ico">📝</span><div><h2>الامتحانات</h2>' +
      '<p>اعمل امتحان من أي فصل أو درس في المنهج، أو امتحان على الأسئلة اللي غلطت فيها.</p></div></div>' +
      '<button type="button" id="jwExamsHomeGo">افتح الامتحانات</button>';
    var anchor = home.querySelector('.panel, .stats, .page-intro');
    if (anchor && anchor.parentNode === home) home.insertBefore(card, anchor);
    else home.insertBefore(card, home.firstChild);
    $('jwExamsHomeGo').addEventListener('click', function () {
      if (window.openTab) window.openTab('exams');
      else { var b = document.querySelector('[data-tab="exams"]'); if (b) b.click() }
    });
  }
  function init() {
    css(); buildChoices(); collapseOld(); homeCard(); grab();
    var mo = new MutationObserver(function () { grab() });
    try { mo.observe(document.body, { childList: true, subtree: true }) } catch (e) {}
    setTimeout(grab, 800); setTimeout(grab, 2500); setTimeout(grab, 5000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
/* jw-exam-paper-js */
(function () {
  'use strict';
  var AR = ['أ', 'ب', 'ج', 'د'];
  var SIGN = 'assets/img-07.png';
  var STAMP = 'assets/img-08.png';
  window.jwExamBrand = { sign: SIGN, stamp: STAMP };
  function ltrNum(s){ return '<span dir="ltr" style="unicode-bidi:isolate;white-space:nowrap">'+s+'</span>' }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  function today() { var d = new Date(); return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear() }
  var CSS =
    '#jwPaper{position:fixed;inset:0;z-index:2147483002;background:#eef0f6;overflow:auto;display:none}' +
    '#jwPaper.show{display:block}' +
    '#jwPaper,#jweBody .jwp-bar{position:sticky;top:0;z-index:3;display:flex;gap:8px;justify-content:center;padding:10px;background:#fff;border-bottom:1px solid #e3e4ee;font-family:Tajawal,Tahoma,Arial,sans-serif}' +
    '#jwPaper,#jweBody .jwp-bar button{border:0;border-radius:12px;padding:11px 18px;font:800 13px Tajawal,Tahoma,Arial,sans-serif;cursor:pointer}' +
    '#jwPaper,#jweBody .jwp-bar .go{background:#5a45bd;color:#fff}' +
    '#jwPaper,#jweBody .jwp-bar .x{background:#f0eff8;color:#3c3f5c}' +
    '#jwPaper,#jweBody .jwp-page{width:210mm;min-height:297mm;margin:14px auto;background:#fff;box-sizing:border-box;padding:14mm 13mm;font-family:Tajawal,Tahoma,Arial,sans-serif;color:#12131c;box-shadow:0 10px 30px -22px #000}' +
    '#jwPaper,#jweBody .jwp-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;border-bottom:2px solid #1d1f33;padding-bottom:8px;margin-bottom:12px}' +
    '#jwPaper,#jweBody .jwp-brand{font-size:13px;font-weight:800;color:#5a45bd;letter-spacing:.3px}' +
    '#jwPaper,#jweBody .jwp-brand small{display:block;font-size:9.5px;color:#6b6f8c;font-weight:700;letter-spacing:0}' +
    '#jwPaper,#jweBody .jwp-h{font-size:16px;font-weight:800;margin:0;text-align:center;line-height:1.6}' +
    '#jwPaper,#jweBody .jwp-sub{font-size:10.5px;color:#4c5070;text-align:center;margin:2px 0 0}' +
    '#jwPaper,#jweBody .jwp-fields{display:flex;gap:10px;flex-wrap:wrap;font-size:11px;font-weight:700;color:#2a2d44;margin:0 0 14px}' +
    '#jwPaper,#jweBody .jwp-fields span{flex:1 1 40%;border-bottom:1px dotted #9aa0bb;padding-bottom:3px;min-width:120px}' +
    '#jwPaper,#jweBody .jwp-q{margin:0 0 11px;page-break-inside:avoid;font-size:11.5px;line-height:1.85}' +
    '#jwPaper,#jweBody .jwp-qn{font-weight:800;color:#5a45bd;margin-inline-end:4px}' +
    '#jwPaper,#jweBody .jwp-mini{display:flex;justify-content:space-between;align-items:center;gap:10px;border-bottom:1.5px solid #1d1f33;padding-bottom:6px;margin-bottom:12px;font-size:10.5px;font-weight:800;color:#2a2d44}' +
    '#jwPaper,#jweBody .jwp-mini small{font-size:9.5px;color:#6b6f8c;font-weight:700}' +
    '#jwPaper,#jweBody .jwp-sec{font-size:12.5px;font-weight:800;color:#5a45bd;border-bottom:1px dashed #c9cbe0;padding-bottom:5px;margin:0 0 12px}' +
    '#jwPaper,#jweBody .jwp-mk{font-size:9.5px;color:#6b6f8c;font-weight:700;margin-inline-start:5px}' +
    '#jwPaper,#jweBody .jwp-write{margin:6px 0 0}' +
    '#jwPaper,#jweBody .jwp-wline{border-bottom:1px dotted #b9bdd4;height:9mm}' +
    '#jwPaper,#jweBody .jwp-page.jwp-ans{width:210mm;height:297mm;min-height:0;padding:0}' +
    '#jwPaper,#jweBody .jwp-omr .ol{left:34mm!important}' +
    '#jwPaper.jw-pdf .jwp-ans{transform:none!important;margin-bottom:0!important}' +
    '#jwPaper,#jweBody .jwp-page.jwp-ans{width:210mm;height:297mm;min-height:0;padding:0}' +
    '#jwPaper.jw-pdf .jwp-ans{transform:none!important;margin-bottom:0!important}' +
    '#jwPaper,#jweBody .jwp-pgno{margin-top:10mm;padding-top:4px;border-top:1px solid #e6e4f5;text-align:center;font-size:9.5px;color:#6b6f8c;font-weight:700}' +
    '#jwPaper,#jweBody .jwp-qt{font-weight:700}' +
    '#jwPaper,#jweBody .jwp-opts{display:grid;grid-template-columns:repeat(4,1fr);gap:2px 10px;margin-top:3px}' +
    '#jwPaper,#jweBody .jwp-opt{font-size:11px;color:#22243a}' +
    '#jwPaper,#jweBody .jwp-opt b{color:#6b6f8c;font-weight:800;margin-inline-end:3px}' +
    '#jwPaper,#jweBody .jwp-foot{margin-top:16px;display:flex;justify-content:space-between;align-items:flex-end;border-top:1px solid #d9dbe8;padding-top:10px;page-break-inside:avoid}' +
    '#jwPaper,#jweBody .jwp-foot .who{font-size:10px;color:#4c5070;line-height:1.8}' +
    '#jwPaper,#jweBody .jwp-foot .who b{display:block;font-size:11.5px;color:#1d1f33}' +
    '#jwPaper,#jweBody .jwp-stamp img{width:23mm;opacity:.92}' +
    '#jwPaper,#jweBody .jwp-stamp svg{width:23mm;height:23mm;display:block;opacity:.95}' +
    '#jwPaper,#jweBody .jwp-sign{text-align:center}' +
    '#jwPaper,#jweBody .jwp-sign img{width:30mm;display:block}' +
    '#jwPaper,#jweBody .jwp-sign span{font-size:9px;color:#6b6f8c}' +
    '#jwPaper,#jweBody .jwp-ans{font-size:11px}' +
    '#jwPaper,#jweBody .jwp-ans table{width:100%;border-collapse:collapse;margin-top:8px}' +
    '#jwPaper,#jweBody .jwp-ans th,#jwPaper .jwp-ans td{border:1px solid #cfd2e2;padding:5px 4px;text-align:center;font-size:10.5px}' +
    '#jwPaper,#jweBody .jwp-ans th{background:#f4f3fb;font-weight:800}' +
    '#jwPaper,#jweBody .jwp-ans .bub{display:inline-block;width:11px;height:11px;border:1px solid #9aa0bb;border-radius:50%}' +
    '#jwPaper,#jweBody .jwp-omr{position:relative;width:210mm;height:297mm;background:#fff;box-sizing:border-box;overflow:hidden;font-family:Tajawal,Tahoma,Arial,sans-serif;color:#12131c}' +
    '#jwPaper,#jweBody .jwp-omr .mk{position:absolute;width:7mm;height:7mm;background:#dfe3ef;border-radius:1.2mm}' +
    '#jwPaper,#jweBody .jwp-omr .oh{position:absolute;right:34mm;top:16mm;font-size:13px;font-weight:900}' +
    '#jwPaper,#jweBody .jwp-omr .oh small{display:block;font-size:9px;font-weight:600;color:#6b6f8c;margin-top:2px}' +
    '#jwPaper,#jweBody .jwp-omr .ol{position:absolute;right:34mm;top:26mm;font-size:10.5px;color:#33364d}' +
    '#jwPaper,#jweBody .jwp-omr .oc{position:absolute;width:9mm;height:9mm;border:1.6px solid #8b90ad;border-radius:50%;box-sizing:border-box}' +
    '#jwPaper,#jweBody .jwp-omr .olab{position:absolute;font-size:11px;font-weight:800;color:#33364d;text-align:center;width:9mm}' +
    '#jwPaper,#jweBody .jwp-omr .on{position:absolute;font-size:11px;font-weight:800;color:#33364d;width:10mm;text-align:center}' +
    '@media print{#jwPaper,#jweBody .jwp-omr{width:auto;height:auto;min-height:270mm}}' +
    '@media screen and (max-width:820px){#jwPaper,#jweBody .jwp-page{width:100%;min-height:0;margin:8px 0;padding:16px 14px;box-shadow:none;border-radius:0}}' +
    '@media print{@page{size:A4;margin:10mm}' +
      'body>*:not(#jwPaper){display:none!important}' +
      '#jwPaper{position:static;background:#fff;overflow:visible}' +
      '#jwPaper,#jweBody .jwp-bar{display:none!important}' +
      '#jwPaper,#jweBody .jwp-page{width:auto;min-height:0;margin:0;padding:0;box-shadow:none;page-break-after:always}' +
      '#jwPaper,#jweBody .jwp-page:last-child{page-break-after:auto}' +
      '#jwPaper,#jweBody .jwp-q{margin:0 0 8px;font-size:11px;line-height:1.7}' +
      '#jwPaper,#jweBody .jwp-foot{margin-top:10px;padding-top:8px}}';
  function css() {
    if (document.getElementById('jw-paper-css')) return;
    var st = document.createElement('style'); st.id = 'jw-paper-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }
  function qHtml(it, i, qi) {
    var live = (qi != null);
    var opts = (it.o || []).slice(0, 4).map(function (v, k) {
      if (live) {
        return '<button type="button" class="jwp-opt jwe-opt" data-q="' + qi + '" data-k="' + k + '">' +
          '<b>' + AR[k] + ')</b><span class="ot">' + esc(v) + '</span></button>';
      }
      return '<div class="jwp-opt"><b>' + AR[k] + ')</b>' + esc(v) + '</div>';
    }).join('');
    return '<div class="jwp-q"' + (live ? ' data-q="' + qi + '"' : '') + '>' +
      '<span class="jwp-qn">' + (i + 1) + '.</span><span class="jwp-qt">' + esc(it.q) + '</span>' +
      '<div class="jwp-opts">' + opts + '</div></div>';
  }
  function essayHtml(it, i) {
    var m = Number(it.marks) || 5;
    var lines = Math.max(3, Math.min(12, Math.round(m * 1.2)));
    var w = '';
    for (var k = 0; k < lines; k++) w += '<div class="jwp-wline"></div>';
    return '<div class="jwp-q jwp-eq"><span class="jwp-qn">' + (i + 1) + '.</span>' +
      '<span class="jwp-qt">' + esc(it.q) + '</span>' +
      '<span class="jwp-mk">(' + m + ' درجات)</span>' +
      '<div class="jwp-write">' + w + '</div></div>';
  }
  function miniHead(data) {
    return '<div class="jwp-mini"><span>امتحان ' + esc(data.subject || '') + ' · ' + esc(data.title || '') + '</span>' +
      '<small>الاسم: ....................</small></div>';
  }
  var OMR_GEO = {
    marks: [[10,10],[200,10],[10,287],[200,287]],
    colX: [158,130,102,74],
    rowY0: 62, rowH: 15, r: 4.5,
    maxRows: 15
  };
  function answerSheet(items, code) {
    var G = OMR_GEO, i, k, out = '', all = '';
    var per = G.maxRows, sheets = Math.max(1, Math.ceil(items.length / per)), sh;
    for (sh = 0; sh < sheets; sh++) {
      var from = sh * per, to = Math.min(items.length, from + per), n = to - from;
      out = '';
      for (k = 0; k < 4; k++) out += '<div class="olab" style="right:' + (210 - G.colX[k] - 4.5) + 'mm;top:' + (G.rowY0 - 24) + 'mm">' + AR[k] + '</div>';
      for (i = 0; i < n; i++) {
        var y = G.rowY0 + i * G.rowH;
        out += '<div class="on" style="right:34mm;top:' + (y - 4.5) + 'mm">' + (from + i + 1) + '</div>';
        for (k = 0; k < 4; k++) {
          out += '<div class="oc" data-q="' + (from + i) + '" data-k="' + k + '" style="right:' + (210 - G.colX[k] - 4.5) + 'mm;top:' + (y - 4.5) + 'mm"></div>';
        }
      }
    all += '<section class="jwp-page jwp-ans" style="padding:0">' +
      '<div class="jwp-omr"' + (sh === 0 ? ' id="jwOmrSheet"' : '') + '>' +
        '<div class="mk" style="left:10mm;top:10mm"></div><div class="mk" style="right:10mm;top:10mm"></div>' +
        '<div class="mk" style="left:10mm;bottom:10mm"></div><div class="mk" style="right:10mm;bottom:10mm"></div>' +
        '<div class="oh">جدولي بلس<small>ورقة إجابة · علّم بالقلم جوه الدايرة</small></div>' +
        '<div class="ol">الاسم: ..............................    الفصل: ............    التاريخ: ' + today() + '    الدرجة: ...... / ' + items.length + (sheets > 1 ? ('    ورقة ' + (sh + 1) + ' من ' + sheets) : '') + '</div>' +
        out +
        '<div class="ol" style="top:auto;bottom:34mm;right:22mm;font-size:9.5px;color:#6b6f8c">ظلّل الدايرة كلها بالقلم — علامة واحدة لكل سؤال. اللي مش عارفه سيبه فاضي.</div>' +
        '<div class="jwp-ans-foot">' +
          '<div class="who"><b>جدولي بلس</b>ورقة إجابة' + (code ? ' · <span dir="ltr">' + esc(code) + '</span>' : '') + '</div>' +
          '<div style="display:flex;align-items:flex-end;gap:12px">' +
            '<div class="jwp-sign"><img src="' + ((window.jwExamSeal && window.jwExamSeal.sign) || SIGN) + '" alt=""><span>التوقيع</span></div>' +
            '<div class="jwp-stamp">' + ((window.jwExamSeal && window.jwExamSeal.svg) ? window.jwExamSeal.svg() : '') + '</div>' +
          '</div>' +
        '</div>' +
      '</div></section>';
    }
    return all;
  }
  window.jwOmrGeo = function(){ return OMR_GEO };
  function headHtml(data, items, essays) {
    var totalQ = items.length + essays.length;
    return '<div class="jwp-head">' +
      '<div class="jwp-brand">جدولي بلس<small>jadwaly · منصّة المذاكرة</small></div>' +
      '<div><h1 class="jwp-h">امتحان ' + esc(data.subject || '') + '</h1>' +
      '<p class="jwp-sub">' + esc(data.title || '') + ' · ' + totalQ + ' سؤال' + (essays.length ? (' · فيهم ' + essays.length + ' مقالي') : '') + '</p></div>' +
      '<div style="width:34px"></div></div>' +
      '<div class="jwp-fields"><span>الاسم: </span><span>الفصل: </span>' +
      '<span>التاريخ: ' + today() + '</span><span>الدرجة: ......... / ' + items.length + '</span></div>' +
      (data.code ? ('<div class="jwp-code">' + ((window.jwExamQr && window.jwExamQr('JADWALY:EXAM:' + data.code, 78)) || '') +
        '<div><b>كود الامتحان</b><span dir="ltr">' + esc(data.code) + '</span></div></div>') : '');
  }
  function footHtml(data) {
    var SEAL = window.jwExamSeal || null;
    var sealSign = (SEAL && SEAL.sign) || SIGN;
    var sealMark = (SEAL && SEAL.svg) ? SEAL.svg() : ('<img src="' + STAMP + '" alt="ختم جدولي بلس">');
    return '<div class="jwp-foot"><div class="who"><b>جدولي بلس</b>ورقة امتحان مولّدة من بنك الأسئلة · ' +
      esc(data.stage || '') + ' · ' + esc(data.subject || '') + '</div>' +
      '<div style="display:flex;align-items:flex-end;gap:14px">' +
      '<div class="jwp-sign"><img src="' + sealSign + '" alt=""><span>التوقيع</span></div>' +
      '<div class="jwp-stamp">' + sealMark + '</div>' +
      '</div></div>';
  }
  function build(data) {
    css();
    var SEAL = window.jwExamSeal || null;
    var sealSign = (SEAL && SEAL.sign) || SIGN;
    var sealMark = (SEAL && SEAL.svg) ? SEAL.svg() : ('<img src="' + STAMP + '" alt="ختم جدولي بلس">');
    var host = document.getElementById('jwPaper');
    if (!host) {
      host = document.createElement('div'); host.id = 'jwPaper'; host.setAttribute('dir', 'rtl');
      document.body.appendChild(host);
    }
    var items = data.items || [];
    var essays = data.essays || [];
    var totalQ = items.length + essays.length;
    var pages = [], MCQ_PAGES = items.length > 20 ? 3 : 2, pgPer = Math.ceil(items.length / MCQ_PAGES), pi;
    if (items.length) for (pi = 0; pi < items.length; pi += pgPer) pages.push({ kind: 'mcq', items: items.slice(pi, pi + pgPer) });
    if (essays.length) pages.push({ kind: 'essay', items: essays });
    var head = headHtml(data, items, essays);
    var foot = footHtml(data);
    var qn = 0;
    var pagesHtml = pages.map(function (p, k) {
      var body;
      if (p.kind === 'essay') {
        body = '<div class="jwp-sec">الأسئلة المقالية</div>' +
          p.items.map(function (it, j) { return essayHtml(it, j) }).join('');
      } else {
        body = p.items.map(function (it) { qn++; return qHtml(it, qn - 1) }).join('');
      }
      return '<section class="jwp-page' + (p.kind === 'essay' ? ' jwp-essayp' : '') + '">' +
        (k === 0 ? head : miniHead(data)) + body + (k === pages.length - 1 ? foot : '') + '</section>';
    }).join('');
    host.innerHTML = '<div class="jwp-bar"><button type="button" class="go" id="jwpPrint">نزّل ورقة الامتحان PDF</button>' +
      '<button type="button" class="x" id="jwpClose">إغلاق</button></div>' +
      pagesHtml + answerSheet(items, data.code);
    (function () {
      var ans = host.querySelectorAll('.jwp-ans'), A4W = 210 * 96 / 25.4, A4H = 297 * 96 / 25.4;
      for (var k = 0; k < ans.length; k++) {
        var box = (ans[k].parentNode && ans[k].parentNode.getBoundingClientRect().width) || window.innerWidth;
        var sc = Math.min(1, (box - 2) / A4W);
        ans[k].style.transformOrigin = 'top right';
        ans[k].style.transform = 'scale(' + sc + ')';
        ans[k].style.marginBottom = (Math.round(A4H * (1 - sc)) + 12) + 'px';
      }
    })();
    (function () {
      var ans = host.querySelectorAll('.jwp-ans'), A4W = 210 * 96 / 25.4, A4H = 297 * 96 / 25.4;
      for (var k = 0; k < ans.length; k++) {
        var box = (ans[k].parentNode && ans[k].parentNode.getBoundingClientRect().width) || window.innerWidth;
        var sc = Math.min(1, (box - 2) / A4W);
        ans[k].style.transformOrigin = 'top right';
        ans[k].style.transform = 'scale(' + sc + ')';
        ans[k].style.marginBottom = (Math.round(A4H * (1 - sc)) + 12) + 'px';
      }
    })();
    (function () {
      var secs = host.querySelectorAll('.jwp-page'), k, t = secs.length;
      for (k = 0; k < t; k++) {
        if (secs[k].className.indexOf('jwp-ans') > -1) continue;
        var d = document.createElement('div');
        d.className = 'jwp-pgno';
        d.textContent = 'صفحة ' + (k + 1) + ' من ' + t;
        secs[k].appendChild(d);
      }
    })();
    host.classList.add('show');
    document.documentElement.style.overflow = 'hidden';
    document.getElementById('jwpPrint').addEventListener('click', function () {
      var btn = this, old = btn.textContent;
      btn.disabled = true; btn.textContent = 'بنجهّز الـPDF…';
      host.classList.add('jw-pdf');
      jwSheetPdf(host.querySelectorAll('.jwp-page'), 'jadwaly-exam' + (data.code ? '-' + data.code : '') + '.pdf')
        .then(function (name) { host.classList.remove('jw-pdf'); btn.textContent = 'نزل الملف: ' + name; setTimeout(function () { btn.textContent = old; btn.disabled = false }, 3000) })
        .catch(function () { host.classList.remove('jw-pdf'); btn.textContent = 'مش قدرنا نجهّز الملف — جرّب تاني'; btn.disabled = false; setTimeout(function () { btn.textContent = old }, 3000) });
    });
    document.getElementById('jwpClose').addEventListener('click', function () {
      host.classList.remove('show'); document.documentElement.style.overflow = '';
    });
  }
  function durlBytes(u) {
    var b = atob(String(u).split(',')[1] || ''), a = new Uint8Array(b.length), i;
    for (i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a;
  }
  function jpegPdf(imgs) {
    var enc = new TextEncoder(), out = [], pos = 0, xref = [], i;
    function w(x) { var b = (typeof x === 'string') ? enc.encode(x) : x; out.push(b); pos += b.length }
    function obj(num, body) { xref[num] = pos; w(num + ' 0 obj\n' + body + '\nendobj\n') }
    w('%PDF-1.4\n');
    var n = imgs.length, pageIds = [], contIds = [], imgIds = [];
    for (i = 0; i < n; i++) { pageIds.push(3 + i * 3); contIds.push(4 + i * 3); imgIds.push(5 + i * 3) }
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Count ' + n + ' /Kids [' + pageIds.map(function (x) { return x + ' 0 R' }).join(' ') + '] >>');
    for (i = 0; i < n; i++) {
      var im = imgs[i], pw = 595.28, ph = Math.min(841.89, pw * im.h / im.w);
      obj(pageIds[i], '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw.toFixed(2) + ' ' + ph.toFixed(2) +
        '] /Resources << /XObject << /Im0 ' + imgIds[i] + ' 0 R >> >> /Contents ' + contIds[i] + ' 0 R >>');
      var stream = 'q ' + pw.toFixed(2) + ' 0 0 ' + ph.toFixed(2) + ' 0 0 cm /Im0 Do Q';
      obj(contIds[i], '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream');
      xref[imgIds[i]] = pos;
      w(imgIds[i] + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.bytes.length + ' >>\nstream\n');
      w(im.bytes); w('\nendstream\nendobj\n');
    }
    var xrefPos = pos, max = 2 + 3 * n, table = 'xref\n0 ' + (max + 1) + '\n0000000000 65535 f \n';
    for (i = 1; i <= max; i++) table += ('0000000000' + xref[i]).slice(-10) + ' 00000 n \n';
    w(table + 'trailer\n<< /Size ' + (max + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF');
    var total = 0; for (i = 0; i < out.length; i++) total += out[i].length;
    var buf = new Uint8Array(total), off = 0;
    for (i = 0; i < out.length; i++) { buf.set(out[i], off); off += out[i].length }
    return new Blob([buf], { type: 'application/pdf' });
  }
  function saveBlob(blob, name) {
    var FS = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem;
    if (FS && FS.writeFile) {
      return blob.arrayBuffer().then(function (ab) {
        var u8 = new Uint8Array(ab), bin = '', i;
        for (i = 0; i < u8.length; i += 8192) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
        return FS.writeFile({ path: name, data: btoa(bin), directory: 'DOCUMENTS' });
      }).then(function () { return name });
    }
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a) }, 4000);
    return Promise.resolve(name);
  }
  function jwSheetPdf(pages, name) {
    if (!window.html2canvas) {
      if (window.__jwH2C) return window.__jwH2C().then(function () { return jwSheetPdf(pages, name) });
      return Promise.reject(new Error('no html2canvas'));
    }
    if (!pages || !pages.length) return Promise.reject(new Error('no pages'));
    var imgs = [];
    function step(k) {
      if (k >= pages.length) return Promise.resolve();
      return window.html2canvas(pages[k], { scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true })
        .then(function (cv) {
          imgs.push({ bytes: durlBytes(cv.toDataURL('image/jpeg', 0.92)), w: cv.width, h: cv.height });
          return step(k + 1);
        });
    }
    return step(0).then(function () { return saveBlob(jpegPdf(imgs), name) });
  }
  window.jwSheetPdf = jwSheetPdf;
  /* نفس الورقة بالحرف — الخيارات أزرار للمس/القلم */
  window.jwExamPages = function (d) {
    css();
    var items = d.items || [], essays = d.essays || [];
    var pages = [], MCQ = items.length > 20 ? 3 : 2, per = Math.ceil(items.length / MCQ), i;
    if (items.length) for (i = 0; i < items.length; i += per) pages.push({ kind: 'mcq', items: items.slice(i, i + per), from: i });
    if (essays.length) pages.push({ kind: 'essay', items: essays });
    var out = '';
    pages.forEach(function (p, k) {
      var body;
      if (p.kind === 'essay') {
        body = '<div class="jwp-sec">الأسئلة المقالية</div>' +
          p.items.map(function (it, j) { return essayHtml(it, j) }).join('');
      } else {
        body = p.items.map(function (it, j) { return qHtml(it, p.from + j, p.from + j) }).join('');
      }
      out += '<section class="jwp-page' + (p.kind === 'essay' ? ' jwp-essayp' : '') + '">' +
        (k === 0 ? headHtml(d, items, essays) : miniHead(d)) + body +
        (k === pages.length - 1 ? footHtml(d) : '') + '</section>';
    });
    out += answerSheet(items, d.code);
    return out;
  };
  window.jwExamPaper = build;
})();
/* jw-exam-history-js */
(function () {
  'use strict';
  var KEY = 'jadwaly_exam_log_v1', MAX = 60;
  function rd() { try { var v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : [] } catch (e) { return [] } }
  function wr(v) { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch (e) {} }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  var AR = ['أ', 'ب', 'ج', 'د'];
  function letter(k) { k = Number(k); return k >= 0 && k < 4 ? AR[k] : '—' }
  function when(e) {
    var d = null;
    if (e && e.at) d = new Date(Number(e.at));
    else if (e && e.date) { d = new Date(String(e.date) + 'T00:00:00'); }
    if (!d || isNaN(d.getTime())) return { date: (e && e.date) || '', time: '' };
    var pad = function (x) { return ('0' + x).slice(-2) };
    return {
      date: d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(),
      time: pad(d.getHours()) + ':' + pad(d.getMinutes())
    };
  }
  function add(e) {
    if (!e || !e.id) return;
    var l = rd().filter(function (x) { return x && x.id !== e.id });
    l.unshift(e);
    wr(l.slice(0, MAX));
    try { document.dispatchEvent(new CustomEvent('jadwaly:exam-logged')) } catch (err) {}
  }
  function list() { return rd() }
  var CSS =
    '#jwExLog{position:fixed;inset:0;z-index:2147483003;background:#0f1222cc;display:none;align-items:center;justify-content:center;padding:14px}' +
    '#jwExLog.show{display:flex}' +
    '#jwExLog .jx{width:min(560px,100%);max-height:86vh;overflow:auto;background:var(--card,#fff);border-radius:18px;padding:16px;font-family:Tajawal,Tahoma,Arial,sans-serif}' +
    '#jwExLog h3{margin:0 0 4px;font-size:16px}' +
    '#jwExLog .jx-sub{font-size:11.5px;color:var(--muted,#6b7080);margin:0 0 12px}' +
    '#jwExLog .jx-row{border:1px solid var(--line,#e6e4f5);border-radius:14px;padding:11px;margin-bottom:10px}' +
    '#jwExLog .jx-q{font-size:12.5px;font-weight:800;line-height:1.8;margin-bottom:6px}' +
    '#jwExLog .jx-o{font-size:11.5px;line-height:1.8;padding:3px 8px;border-radius:9px;margin-bottom:3px}' +
    '#jwExLog .jx-o.bad{background:#fdecef;color:#a3243b}' +
    '#jwExLog .jx-o.good{background:#e9f7ef;color:#1f7a4d}' +
    '#jwExLog .jx-x{font-size:11px;color:#4c5070;background:var(--surface-2,#f7f6fd);border-radius:9px;padding:7px 9px;margin-top:6px;line-height:1.8}' +
    '#jwExLog .jx-tag{font-size:10.5px;font-weight:800;color:#6b5fd6}' +
    '#jwExLog .jx-close{width:100%;margin-top:6px;border:0;border-radius:12px;padding:11px;font:800 13px Tajawal,Tahoma,Arial,sans-serif;background:var(--brand,#5a45bd);color:#fff;cursor:pointer}' +
    '#jwExLog .jx-list button{display:block;width:100%;text-align:right;border:1px solid var(--line,#e6e4f5);background:var(--card,#fff);border-radius:12px;padding:10px 12px;margin-bottom:8px;font:inherit;cursor:pointer}' +
    '#jwExLog .jx-list b{display:block;font-size:12.5px}' +
    '#jwExLog .jx-list small{font-size:11px;color:var(--muted,#6b7080)}' +
    '#jwMistakesExams{border:1px solid var(--line,#e6e4f5);border-radius:14px;padding:10px 11px;margin:0 0 12px;background:var(--surface-2,#faf9ff)}' +
    '#jwMistakesExams b.jme-t{display:block;font-size:12.5px;margin-bottom:7px}' +
    '#jwMistakesExams button{display:block;width:100%;text-align:right;border:1px solid var(--line,#e6e4f5);background:#fff;border-radius:11px;padding:8px 10px;margin-bottom:6px;font:inherit;font-size:12px;cursor:pointer}' +
    '#jwMistakesExams button span{display:block;font-size:10.5px;color:var(--muted,#6b7080);margin-top:2px}' +
    '#jwExLog .jx-o.mine{background:#eef0ff;color:#3b2f8f;font-weight:800}' +
    '#jwExLog .jx-o.good{background:#e9f7ef;color:#1f7a4d}' +
    '#jwExLog .jx-close.ghost{background:transparent;color:var(--brand,#5a45bd);border:1px solid var(--line,#e6e4f5);margin-top:6px}' +
    '#jwExLog .jx-x[hidden]{display:none}';
  function css() {
    if (document.getElementById('jw-exlog-css')) return;
    var st = document.createElement('style'); st.id = 'jw-exlog-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }
  function overlay() {
    css();
    var host = document.getElementById('jwExLog');
    if (!host) { host = document.createElement('div'); host.id = 'jwExLog'; document.body.appendChild(host) }
    return host;
  }
  function close() { var h = document.getElementById('jwExLog'); if (h) h.classList.remove('show') }
  function showList() {
    var host = overlay(), l = list();
    host.innerHTML = '<div class="jx" role="dialog" aria-modal="true" aria-label="امتحاناتي">' +
      '<h3>امتحاناتي</h3><p class="jx-sub">كل امتحان عملته من بنك الأسئلة، وافتح أي واحد تشوف غلطاته.</p>' +
      '<div class="jx-list">' + (l.length ? l.map(function (e) {
        var d = when(e);
        return '<button type="button" data-ex="' + esc(e.id) + '"><b>' + esc(e.title || 'امتحان') + ' · ' + esc(e.subject || '') + '</b>' +
          '<small>' + esc(d.date) + ' · ' + esc(d.time) + ' · ' + e.right + ' من ' + e.total + '</small></button>';
      }).join('') : '<p class="jx-sub">لسه معملتش امتحان من البنك. اعمل واحد من «إنشاء امتحان».</p>') + '</div>' +
      '<button type="button" class="jx-close" id="jxClose">إغلاق</button></div>';
    host.classList.add('show');
    host.querySelector('#jxClose').addEventListener('click', close);
    Array.prototype.forEach.call(host.querySelectorAll('[data-ex]'), function (b) {
      b.addEventListener('click', function () { showExam(b.getAttribute('data-ex')) });
    });
  }
  function showExam(id) {
    var e = null, l = list();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) e = l[i];
    if (!e) return;
    var host = overlay(), wrong = e.wrong || [], items = e.items || [], picks = e.picks || [];
    if (items.length) {
      var d0 = when(e);
      var rows = items.map(function (it, idx) {
        var pick = (picks[idx] === undefined) ? null : picks[idx];
        var opts = (it.o || []).map(function (v, k) {
          return '<div class="jx-o' + (Number(k) === Number(pick) ? ' mine' : '') + '" data-ans="' + (Number(k) === Number(it.c)) + '">' +
            letter(k) + ') ' + esc(v) + (Number(k) === Number(pick) ? ' ← إجابتك' : '') + '</div>';
        }).join('');
        return '<div class="jx-row" data-i="' + idx + '"><div class="jx-q">' + (idx + 1) + '. ' + esc(it.q) + '</div>' + opts +
          '<div class="jx-x" hidden><b>الصح:</b> ' + letter(it.c) + (it.o && it.o[it.c] ? ' — ' + esc(it.o[it.c]) : '') +
          (it.x ? '<br><b>الشرح:</b> ' + esc(it.x) : '') + '</div></div>';
      }).join('');
      host.innerHTML = '<div class="jx" role="dialog" aria-modal="true" aria-label="امتحان">' +
        '<h3>' + esc(e.title || 'امتحان') + '</h3>' +
        '<p class="jx-sub">' + esc(e.subject || '') + ' · ' + esc(d0.date) + ' · ' + esc(d0.time) + ' · ' + e.right + ' من ' + e.total + ' صح</p>' +
        rows +
        '<button type="button" class="jx-close" id="jxReveal">اظهر الإجابة</button>' +
        '<button type="button" class="jx-close ghost" id="jxClose">إغلاق</button></div>';
      host.classList.add('show');
      host.querySelector('#jxClose').addEventListener('click', close);
      host.querySelector('#jxReveal').addEventListener('click', function () {
        var open = this.getAttribute('data-open') === '1';
        Array.prototype.forEach.call(host.querySelectorAll('.jx-x'), function (x) { x.hidden = open });
        Array.prototype.forEach.call(host.querySelectorAll('.jx-o'), function (o) {
          if (o.getAttribute('data-ans') === 'true') o.classList.toggle('good', !open);
        });
        this.setAttribute('data-open', open ? '0' : '1');
        this.textContent = open ? 'اظهر الإجابة' : 'اخفي الإجابة';
      });
      return;
    }
    var body = wrong.length ? wrong.map(function (w) {
      var opts = (w.o || []).map(function (v, k) {
        var cls = Number(k) === Number(w.c) ? ' good' : (Number(k) === Number(w.p) ? ' bad' : '');
        return '<div class="jx-o' + cls + '">' + letter(k) + ') ' + esc(v) + '</div>';
      }).join('');
      return '<div class="jx-row"><div class="jx-q">' + esc(w.q) + '</div>' + opts +
        '<div class="jx-x"><b>إجابتك:</b> ' + letter(w.p) + (w.p >= 0 && w.o && w.o[w.p] ? ' — ' + esc(w.o[w.p]) : '') +
        '<br><b>الصح:</b> ' + letter(w.c) + (w.o && w.o[w.c] ? ' — ' + esc(w.o[w.c]) : '') +
        (w.x ? '<br><b>الشرح:</b> ' + esc(w.x) : '') + '</div></div>';
    }).join('') : '<p class="jx-sub">الامتحان ده كله صح — مفيش غلطات 👌</p>';
    host.innerHTML = '<div class="jx" role="dialog" aria-modal="true" aria-label="غلطات الامتحان">' +
      '<h3>' + esc(e.title || 'امتحان') + '</h3>' +
      '<p class="jx-sub">' + esc(e.subject || '') + ' · ' + esc(e.date || '') + ' · ' + e.right + ' من ' + e.total + ' صح</p>' +
      '<span class="jx-tag">' + wrong.length + ' سؤال غلط</span>' + body +
      '<button type="button" class="jx-close" id="jxClose">إغلاق</button></div>';
    host.classList.add('show');
    host.querySelector('#jxClose').addEventListener('click', close);
  }
  function injectIntoMistakes() {
    var box = document.getElementById('jwMistakesTitle');
    if (!box) return;
    var dlg = box.closest ? box.closest('.jwm-dlg') : null;
    if (!dlg || dlg.querySelector('#jwMistakesExams')) return;
    var l = list();
    if (!l.length) return;
    css();
    var sec = document.createElement('div');
    sec.id = 'jwMistakesExams';
    sec.innerHTML = '<b class="jme-t">امتحاناتي (' + l.length + ')</b>' + l.slice(0, 6).map(function (e) {
      return '<button type="button" data-ex="' + esc(e.id) + '">' + esc(e.title || 'امتحان') +
        '<span>' + esc(e.date || '') + ' · ' + (e.wrong || []).length + ' غلطة</span></button>';
    }).join('');
    var anchor = dlg.querySelector('.jwm-list') || dlg.querySelector('.jwm-body') || dlg.lastElementChild;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec, anchor);
    else dlg.appendChild(sec);
    Array.prototype.forEach.call(sec.querySelectorAll('[data-ex]'), function (b) {
      b.addEventListener('click', function () { showExam(b.getAttribute('data-ex')) });
    });
  }
  var mo = new MutationObserver(function () { injectIntoMistakes() });
  try { mo.observe(document.body, { childList: true, subtree: true }) } catch (e) {}
  document.addEventListener('jadwaly:exam-logged', function () { setTimeout(injectIntoMistakes, 300) });
  window.jwExamHistory = { add: add, list: list, open: showList, openExam: showExam, inject: injectIntoMistakes };
})();
/* jw-exam-js */
(function(){
  'use strict';
  function $(id){ return document.getElementById(id) }
  function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] }) }
  /* ltrNum و today كانوا معرّفين في IIFE تانية (فوق عند سطر 117)، فكانوا بيترموا
     ReferenceError وقت «سلّم الامتحان» (paperHead) والدرجة كانت بتتحفظ من غير شاشة نتيجة. */
  function ltrNum(s){ return '<span dir="ltr" style="unicode-bidi:isolate;white-space:nowrap">'+s+'</span>' }
  function today(){ var d=new Date(); return d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear() }
  function isLatin(t){ t=String(t||''); return /[A-Za-z]/.test(t) && !/[\u0600-\u06FF]/.test(t) }
  function dirOf(t){ return isLatin(t)?' dir="ltr" style="text-align:left"':' dir="auto"' }
  var LVNAME={easy:'سهل',medium:'متوسط',hard:'صعب'};
  var bank=null, packs=[], loading=null;
  var back=null, card=null, view='pick', exam=null;
  var st={stage:'',subj:'',level:'',pack:-1,lesson:-1,size:10,year:'',system:'',track:''};
  function years(){ return (bank&&bank.years)||[] }
  function systems(){ return (bank&&bank.systems)||[] }
  function trackName(k){ return (bank&&bank.trackNames&&bank.trackNames[k])||k }
  function yearObj(k){ var y=years(); for(var i=0;i<y.length;i++) if(y[i].key===k) return y[i]; return null }
  var IDX={packs:[],subjects:[],flat:[]}, loadedSubj={}, loadingSubj={};
  var BANK_BASE='../data/exam-bank/';
  var BANK_FALLBACK='https://cdn.jsdelivr.net/gh/zerosimo228-ops/jadwaly@main/data/exam-bank/';
  function jget(u){ return fetch(u,{cache:'no-store'}).then(function(r){ return r.ok?r.json():null }).catch(function(){ return null }) }
  function jbank(file){
    return jget(BANK_BASE+file).then(function(d){
      if(d) return d;
      return jget(BANK_FALLBACK+file);
    });
  }
  function load(){
    if(loading) return loading;
    loading=jbank('index.json').then(function(a){
      if(!a){ bank=null; loading=null; throw new Error('BANK_UNAVAILABLE') }
      bank=a; IDX={packs:a.packs||[],subjects:a.subjects||[],flat:[]};
      packs=[]; FLAT=null;
      return true;
    });
    return loading;
  }
  function subjMeta(name){
    var k=nm(name);
    for(var i=0;i<IDX.subjects.length;i++){ if(nm(IDX.subjects[i].name)===k) return IDX.subjects[i] }
    return null;
  }
  function ensureSubj(name){
    var m=subjMeta(name);
    if(!m) return Promise.resolve(false);
    var k=nm(name);
    if(loadedSubj[k]) return Promise.resolve(true);
    if(loadingSubj[k]) return loadingSubj[k];
    loadingSubj[k]=jbank(m.file).then(function(d){
      if(!d){ delete loadingSubj[k]; return false }
      if(d.packs&&d.packs.length){ packs=packs.concat(d.packs) }
      if(d.q&&d.q.length){ if(!bank) bank={}; bank.q=(bank.q||[]).concat(d.q); FLAT=null }
      loadedSubj[k]=true; delete loadingSubj[k];
      return true;
    });
    return loadingSubj[k];
  }
  function B(){ return {stages:(bank&&(bank.s||bank.stages))||[], subjects:(bank&&(bank.u||bank.subjects))||[], levels:(bank&&(bank.l||bank.levels))||[]} }
  function flat(){
    var out=[], q=(bank&&bank.q)||[], b=B(), i, x;
    for(i=0;i<q.length;i++){
      x=q[i];
      if(!x||!x[3]||!x[4]||!x[4].length) continue;
      out.push({
        q:String(x[3]),
        o:x[4].map(function(v){ return String(v==null?'':v) }),
        c:Number(x[5]),
        x:String(x[6]==null?'':x[6]),
        st:b.stages[x[0]]||'',
        s:b.subjects[x[1]]||'',
        l:b.levels[x[2]]||'',
        raw:x
      });
    }
    return out;
  }
  var FLAT=null;
  function allFlat(){ if(!FLAT) FLAT=flat(); return FLAT }
  function stages(){  /* المراحل اللي فيها أسئلة فعلًا */
    var seen={}, out=[], i;
    for(i=0;i<IDX.subjects.length;i++){ var sg=IDX.subjects[i].stage; if(sg&&!seen[sg]){ seen[sg]=1; out.push(sg) } }
    var a=allFlat();
    for(i=0;i<a.length;i++){ if(a[i].st && !seen[a[i].st]){ seen[a[i].st]=1; out.push(a[i].st) } }
    return out;
  }
  function trackWords(){
    var w=(bank&&bank.trackWords)||{};
    return (st.track&&w[st.track])?w[st.track]:null;
  }
  function subjectsOf(stage){
    var out=[], seen={}, i, j, tw=trackWords();
    function add(name){ var k=nm(name); if(!name||seen[k]) return; seen[k]=1; out.push(name) }
    function coversPack(k){
      for(var x=0;x<out.length;x++){ var o=nm(out[x]); if(o.indexOf(k)===0||k.indexOf(o)===0) return true }
      return false;
    }
    for(i=0;i<IDX.packs.length;i++){
      var t=IDX.packs[i].taxonomy||{}, g=t.grade||{}, su=t.subject||{}, sy=t.system||{};
      if(nm(g.stage)!==nm(stage)) continue;
      if(st.year && g.key && g.key!==st.year) continue;
      /* نظام الطالب (عام/أزهر) بيتطبّق دايمًا، حتى لو شاشة الاختيار مصفّرة st.system */
      var wantSys=st.system||studentSystem();
      if(sy.key && wantSys && sy.key!==wantSys) continue;
      if(st.track && t.tracks && t.tracks.length){
        var ok=false;
        for(j=0;j<t.tracks.length;j++) if(t.tracks[j].key===st.track) ok=true;
        if(!ok) continue;
      }
      add(su.name||'');
    }
    for(i=0;i<IDX.subjects.length;i++){
      var m=IDX.subjects[i];
      if(m.packs) continue;
      if(nm(m.stage)!==nm(stage)) continue;
      var name=m.name;
      if(seen[nm(name)]) continue;
      if(st.track && tw){
        var hit=false;
        for(j=0;j<tw.length;j++){ if(nm(name).indexOf(nm(tw[j]))>-1||nm(tw[j]).indexOf(nm(name))>-1){ hit=true; break } }
        if(!hit) continue;
      }
      if(coversPack(nm(name))) continue;
      add(name);
    }
    return out;
  }
  function countOf(stage,subj,level){
    if(!loadedSubj[nm(subj)]){
      var m0=subjMeta(subj);
      if(m0) return m0.count||0;
    }
    var pl=packsFor(stage,subj), n0=0, k;
    if(pl.length){ for(k=0;k<pl.length;k++) n0+=packQuestions(pl[k],0,level).length; return n0 }
    var a=allFlat(), n=0, i;
    for(i=0;i<a.length;i++){
      if(a[i].st!==stage||a[i].s!==subj) continue;
      if(level && a[i].l!==level) continue;
      n++;
    }
    return n;
  }
  function nm(v){ return String(v==null?'':v).replace(/\s+/g,'').replace(/^ال/,'') }
  function packsFor(stage,subj){
    var out=[];
    for(var i=0;i<packs.length;i++){
      var t=packs[i].taxonomy||{}, g=t.grade||{}, su=t.subject||{}, sy=t.system||{};
      if(nm(g.stage)!==nm(stage) || nm(su.name)!==nm(subj)) continue;
      if(st.year && g.key && g.key!==st.year) continue;
      /* نظام الطالب (عام/أزهر) بيتطبّق دايمًا، حتى لو شاشة الاختيار مصفّرة st.system */
      var wantSys=st.system||studentSystem();
      if(sy.key && wantSys && sy.key!==wantSys) continue;
      if(st.track && t.tracks && t.tracks.length){
        var ok=false;
        for(var j=0;j<t.tracks.length;j++) if(t.tracks[j].key===st.track) ok=true;
        if(!ok) continue;
      }
      out.push(i);
    }
    return out;
  }
  function packFor(stage,subj){ var a=packsFor(stage,subj); return a.length?a[0]:-1 }
  function packLessons(pi){
    var p=packs[pi], t=p.taxonomy||{}, ls=(t.lessons||[]).slice(), out=[], i, j, n;
    for(i=0;i<ls.length;i++){
      n=0;
      for(j=0;j<p.questions.length;j++){ if(Number(p.questions[j].lesson)===Number(ls[i].no)) n++ }
      if(n) out.push({no:ls[i].no, name:ls[i].name, n:n});
    }
    return out;
  }
  function packQuestions(pi,lesson,level){
    var p=packs[pi], out=[], i, x;
    for(i=0;i<p.questions.length;i++){
      x=p.questions[i];
      if(lesson && Number(x.lesson)!==Number(lesson)) continue;
      if(level && LVNAME[x.level]!==level) continue;
      var lsn='';
      var _ls=(p.taxonomy||{}).lessons||[];
      for(var li=0;li<_ls.length;li++){ if(Number(_ls[li].no)===Number(x.lesson)) lsn=_ls[li].name }
      out.push({
        rev:(x.rev===false?false:true),
        q:String(x.q||''),
        o:(x.options||[]).map(function(v){ return String(v==null?'':v) }),
        c:Number(x.answer),
        x:String(x.explain==null?'':x.explain),
        st:String(st.stage||((p.taxonomy||{}).grade||{}).stage||''),
        s:String(st.subj||((p.taxonomy||{}).subject||{}).name||''),
        l:LVNAME[x.level]||'',
        lessonName:lsn,
        tagged:{lesson:Number(x.lesson)||0}
      });
    }
    return out;
  }
  function essayItems(pi,lesson,level){
    var src=[], k, i, out=[];
    if(pi>=0&&packs[pi]) src=[packs[pi]];
    else{
      var pls=packsFor(st.stage,st.subj);
      for(k=0;k<pls.length;k++) if(packs[pls[k]]) src.push(packs[pls[k]]);
    }
    for(k=0;k<src.length;k++){
      var es=(src[k].essays)||[];
      for(i=0;i<es.length;i++){
        var e=es[i]||{};
        if(!e.q) continue;
        if(lesson && Number(e.lesson)!==Number(lesson)) continue;
        if(level && e.level && LVNAME[e.level]!==level) continue;
        out.push({
          type:'essay',
          q:String(e.q),
          a:String(e.model_answer==null?'':e.model_answer),
          rubric:(e.rubric&&e.rubric.length)?e.rubric.map(function(r){ return {text:String((r&&r.text)||''), marks:Number((r&&r.marks)||0)} }):[],
          marks:Number(e.marks)||0,
          l:LVNAME[e.level]||String(e.level||'')
        });
      }
    }
    if(out.length>3) out=out.sort(function(){ return Math.random()-0.5 }).slice(0,3);
    return out;
  }
  function pool0(skipLevel){
    var lv=skipLevel?'':st.level;
    if(st.pack>=0){
      return packQuestions(st.pack, st.lesson>0?st.lesson:0, lv);
    }
    var pls=packsFor(st.stage,st.subj);
    if(pls.length){
      var all=[], z;
      for(z=0;z<pls.length;z++) all=all.concat(packQuestions(pls[z],0,lv));
      return all;
    }
    var a=allFlat(), out=[], i;
    for(i=0;i<a.length;i++){
      if(a[i].st!==st.stage||a[i].s!==st.subj) continue;
      if(lv && a[i].l!==lv) continue;
      out.push(a[i]);
    }
    return out;
  }
  var SEEN_KEY='jadwaly_exam_seen_v1';
  function seenMap(){ try{ var v=JSON.parse(localStorage.getItem(SEEN_KEY)||'{}'); return (v&&typeof v==='object'&&!Array.isArray(v))?v:{} }catch(e){ return {} } }
  function markSeen(items){
    var m=seenMap(), now=Date.now(), i, changed=0;
    for(i=0;i<items.length;i++){ var q=items[i]&&items[i].q; if(q==null) continue; m[String(q)]=now; changed++ }
    if(!changed) return;
    var keys=Object.keys(m);
    if(keys.length>4000){
      keys.sort(function(x,y){ return m[x]-m[y] });
      var drop=keys.length-4000;
      for(i=0;i<drop;i++) delete m[keys[i]];
    }
    try{ localStorage.setItem(SEEN_KEY, JSON.stringify(m)) }catch(e){}
  }
  function pool(skipLevel){
    var a=pool0(skipLevel)||[], m=seenMap(), fresh=[], old=[], i;
    /* الأسئلة غير المراجَعة مش بتدخل الامتحان إلا لو الطالب طلب «الكل» */
    if(st.revOnly!==false){
      var rv=[];
      for(i=0;i<a.length;i++) if(a[i].rev!==false) rv.push(a[i]);
      a=rv;
    }
    for(i=0;i<a.length;i++){ var k=String(a[i].q); (m[k]!=null?old:fresh).push(a[i]) }
    old.sort(function(x,y){ return (m[String(x.q)]||0)-(m[String(y.q)]||0) });
    return fresh.concat(old);
  }
  var CODE_KEY='jadwaly_exam_codes_v1';
  function examCode(){
    var d=new Date(), pad=function(x){ return ('0'+x).slice(-2) };
    var r=Math.random().toString(36).slice(2,6).toUpperCase();
    return 'JAD-'+String(d.getFullYear()).slice(2)+pad(d.getMonth()+1)+pad(d.getDate())+'-'+r;
  }
  function saveCode(exam){
    if(!exam||!exam.code) return;
    try{
      var l=JSON.parse(localStorage.getItem(CODE_KEY)||'[]'); if(!Array.isArray(l)) l=[];
      l=l.filter(function(x){ return x&&x.code!==exam.code });
      l.unshift({code:exam.code, ts:Date.now(), subject:exam.subject||'', title:exam.title||'',
        stage:exam.stageLabel||'', count:(exam.items||[]).length,
        ids:(exam.items||[]).map(function(it){ return it.q })});
      localStorage.setItem(CODE_KEY, JSON.stringify(l.slice(0,60)));
    }catch(e){}
  }
  function qrSvg(text,size){
    try{
      var q=(window.qrcode||(typeof qrcode!=='undefined'?qrcode:null));
      if(!q) return '';
      var c=q(0,'M'); c.addData(String(text)); c.make();
      var tag=c.createSvgTag({cellSize:3, margin:0, scalable:true});
      tag=String(tag).replace(/<svg([^>]*)>/,'<svg$1 width="'+size+'" height="'+size+'" style="display:block;width:'+size+'px;height:'+size+'px">');
      return tag;
    }catch(e){ return '' }
  }
  window.jwExamQr=qrSvg;
  function codeHtml(exam,size){
    if(!exam||!exam.code) return '';
    var q=qrSvg('JADWALY:EXAM:'+exam.code,size||84);
    return '<div class="jwe-code">'+(q?'<div class="jwe-qr">'+q+'</div>':'')+
      '<div class="jwe-codetxt"><b>كود الامتحان</b><span dir="ltr">'+esc(exam.code)+'</span>'+
      '<small>امسح الكود أو اكتبه لو حبيت ترجّع الورقة للموقع بعدين</small></div></div>';
  }
  function availCount(){ return pool(true).length }
  function pathText(){
    var p=[];
    if(st.year){ var yo2=yearObj(st.year); p.push((yo2&&yo2.name)||st.year) }
    if(st.system){ p.push(st.system==='azhar'?'أزهر':'عام') }
    if(st.track){ p.push(trackName(st.track)) }
    if(st.stage && !st.year) p.push(st.stage);
    if(st.subj) p.push(st.subj);
    if(st.pack>=0){
      var t=packs[st.pack].taxonomy||{};
      if(t.chapter&&t.chapter.name) p.push(t.chapter.name);
      if(st.lesson>0){
        var ls=(t.lessons||[]);
        for(var i=0;i<ls.length;i++){ if(Number(ls[i].no)===Number(st.lesson)) p.push(ls[i].name) }
      }
    }
    if(st.level) p.push('مستوى '+st.level);
    return p.join(' ← ');
  }
  function chip(label,count,on,attrs,dis){
    return '<button type="button" class="jwe-chip'+(on?' on':'')+'" '+attrs+(dis?' disabled':'')+'>'+esc(label)+
      (count!=null?' <small>'+count+'</small>':'')+'</button>';
  }
  function renderPick(body){
    var dl=body&&body.parentNode; if(dl&&dl.className!==undefined) dl.className='jwe-dlg';
    var html='<p class="jwe-path">'+(pathText()||'اختار الجزء اللي عايز تمتحن فيه')+'</p>';
    var ys=years();
    if(ys.length){
      html+='<div class="jwe-step"><span class="jwe-steplbl">السنة</span><div class="jwe-chips">';
        /* الأعداد من فهرس البنك — الباكجات المحمّلة بتكون فاضية أول ما تفتح،
           والسنين اللي مفيهاش ولا سؤال مش بتظهر */
        var yc={}, anyY=0, pi2, pg;
        for(pi2=0;pi2<IDX.packs.length;pi2++){
          pg=(IDX.packs[pi2].taxonomy||{}).grade||{};
          if(!pg.key) continue;
          yc[pg.key]=(yc[pg.key]||0)+(IDX.packs[pi2].q!=null?Number(IDX.packs[pi2].q):((IDX.packs[pi2].questions||[]).length));
        }
        for(pi2=0;pi2<ys.length;pi2++){ if(yc[ys[pi2].key]>0){ anyY=1; break } }
        for(i=0;i<ys.length;i++){
          var ylab=ys[i].name, ycnt=yc[ys[i].key]||0;
          if(anyY && !ycnt) continue;
          html+=chip(ylab,ycnt||null,(st.year===ys[i].key),'data-year="'+esc(ys[i].key)+'"');
        }
      html+='</div></div>';
      if(st.year){
        html+='<div class="jwe-step"><span class="jwe-steplbl">النظام</span><div class="jwe-chips">';
        var sys=systems();
        for(i=0;i<sys.length;i++){
          html+=chip(sys[i].name,null,(st.system===sys[i].key),'data-system="'+esc(sys[i].key)+'"');
        }
        html+='</div>';
        if(st.system==='azhar'){
          html+='<p class="jwe-note">مفيش ولا سؤال متصنّف <b>أزهر</b> في البنك لحد دلوقتي — الشجرة موجودة، والأسئلة لسه.</p>';
        }
        html+='</div>';
      }
      if(st.year&&st.system){
        var yo=yearObj(st.year), tr=(yo&&yo.tracks)||[];
        html+='<div class="jwe-step"><span class="jwe-steplbl">الشعبة</span><div class="jwe-chips">';
        if(!tr.length){
          html+='<p class="jwe-note">السنة دي مفيش فيها شعب في المنهج الحالي (نفس نموذج المكتبة: الشعب لثانية بكالوريا وتالتة ثانوي بس).</p>';
        }else{
          for(i=0;i<tr.length;i++){
            var tcnt=0;
            for(var pj=0;pj<packs.length;pj++){
              var tt=(packs[pj].taxonomy||{}).tracks||[];
              for(var k2=0;k2<tt.length;k2++) if(tt[k2].key===tr[i]) tcnt+=packs[pj].questions.length;
            }
            html+=chip(trackName(tr[i]),tcnt||null,(st.track===tr[i]),'data-track="'+esc(tr[i])+'"');
          }
        }
        html+='</div></div>';
      }
    }
    var sg=stages(), i, on;
    if(!st.year){
      html+='<div class="jwe-step"><span class="jwe-steplbl">المرحلة</span><div class="jwe-chips">';
      for(i=0;i<sg.length;i++){
        on=(sg[i]===st.stage);
        html+=chip(sg[i],null,on,'data-stage="'+esc(sg[i])+'"');
      }
      html+='</div></div>';
    }
    if(st.stage){
      var sb=subjectsOf(st.stage);
      html+='<div class="jwe-step"><span class="jwe-steplbl">المادة</span><div class="jwe-chips">';
      for(i=0;i<sb.length;i++){
        on=(sb[i]===st.subj);
        html+=chip(sb[i],countOf(st.stage,sb[i],''),on,'data-subj="'+esc(sb[i])+'"');
      }
      html+='</div></div>';
    }
    if(st.stage&&st.subj){
      var plist=packsFor(st.stage,st.subj), pi=(st.pack>=0&&plist.indexOf(st.pack)>-1)?st.pack:-1;
      html+='<div class="jwe-step"><span class="jwe-steplbl">الجزء</span>';
      if(plist.length){
        var t=packs[pi>=0?pi:plist[0]].taxonomy||{}, ch=(t.chapter||{});
        html+='<div class="jwe-chips">';
        for(i=0;i<plist.length;i++){
          var pp=packs[plist[i]], tt=pp.taxonomy||{}, cc=(tt.chapter||{});
          var trm=(tt.term&&tt.term.no)?('ت'+tt.term.no+' · '):'';
          html+=chip(trm+'الفصل '+(cc.no||(i+1))+': '+(cc.name||''),pp.questions.length,(st.pack===plist[i]),'data-pack="'+plist[i]+'"');
        }
        html+=chip('المادة كلها',null,(st.pack<0),'data-pack="-1"')+
          '</div>';
        if(pi>=0){
          var ls=packLessons(pi);
          html+='<div class="jwe-steplbl" style="margin-top:10px">الدرس</div><div class="jwe-chips">'+
            chip('كل الدروس',packs[pi].questions.length,(st.lesson<=0),'data-lesson="0"');
          for(i=0;i<ls.length;i++) html+=chip(ls[i].name,ls[i].n,(Number(st.lesson)===Number(ls[i].no)),'data-lesson="'+ls[i].no+'"');
          html+='</div>';
          html+='<p class="jwe-note">دروس الفصل ده متصنّلة في <b>'+esc(((t.grade||{}).name||''))+' — '+esc(((t.subject||{}).name||''))+'</b>.</p>';
        }
      }else{
        html+='<p class="jwe-note">البنك متصنّف بالمادة والمستوى بس — <b>مفيش فصول ولا دروس</b> للمادة دي، فمش هينفع امتحان على فصل معيّن. الامتحان هنا على المادة كلها.</p>';
      }
      html+='</div>';
      var lv=['','سهل','متوسط','صعب'], LN=['المستوى: الكل','سهل','متوسط','صعب'];
      html+='<div class="jwe-step"><span class="jwe-steplbl">المستوى</span><div class="jwe-chips">';
      for(i=0;i<lv.length;i++) html+=chip(LN[i],null,(st.level===lv[i]),'data-level="'+esc(lv[i])+'"');
      html+='</div></div>';
      html+='<div class="jwe-step"><span class="jwe-steplbl">حالة المراجعة</span><div class="jwe-chips">'+
        chip('المراجَعة بس',null,(st.revOnly!==false),'data-rev="1"')+
        chip('كل الأسئلة',null,(st.revOnly===false),'data-rev="0"')+
        '</div><p class="jwe-note" id="jweRevNote"></p></div>';
      html+=aiStepHtml();
      var n=pool().length, avail=availCount();
      if(st.size) st.size=0;
      html+='<div class="jwe-step"><p class="jwe-note">امتحان بنك الأسئلة عدد أسئلته بيختاره التطبيق كل مرة (<b>١٥ لـ٣٠ سؤال</b>)، والورقة بتتقسم على صفحتين أو تلاتة. حد الأسئلة اليومي حاجة تانية خالص. '+
        'متاح في الاختيار ده: <b>'+avail+' سؤال</b>'+
        (avail>n?' (فيهم <b>'+n+'</b> على المستوى المختار، والباقي من مستويات تانية)':'')+'.</p></div>';
      if(avail<5){
        var wideLbl=st.lesson>0?'وسّع للفصل كله':(st.pack>=0?'وسّع للمادة كلها':'');
        html+='<button type="button" class="primary jwe-go" id="jweGo" disabled>الجزء ده فيه '+avail+' سؤال بس</button>';
        html+='<p class="jwe-note">محتاجين <b>٥ أسئلة على الأقل</b> عشان الامتحان يبقى مفيد. '+
          (wideLbl?('تحب '+wideLbl+'؟'):'اختار جزء أكبر.')+'</p>';
        if(wideLbl) html+='<div class="jwe-chips" style="margin-top:8px"><button type="button" class="jwe-chip" id="jweWiden">'+wideLbl+'</button></div>';
      }else{
        html+='<button type="button" class="primary jwe-go" id="jweGo">ابدأ الامتحان</button>';
        html+='<button type="button" class="secondary jwe-go" id="jwePaper" style="margin-top:8px">نزّل ورقة الامتحان (PDF)</button>';
      }
    }
    body.innerHTML=html;
    wireAiStep(body);
    Array.prototype.forEach.call(body.querySelectorAll('[data-year]'),function(b){
      b.addEventListener('click',function(){
        st.year=b.getAttribute('data-year'); st.system=''; st.track='';
        st.stage='ثانوي'; st.subj=''; st.pack=-1; st.lesson=-1; st.level='';
        renderPick(body);
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-system]'),function(b){
      b.addEventListener('click',function(){
        st.system=b.getAttribute('data-system'); st.track='';
        st.subj=''; st.pack=-1; st.lesson=-1; st.level='';
        renderPick(body);
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-track]'),function(b){
      b.addEventListener('click',function(){
        st.track=b.getAttribute('data-track');
        st.subj=''; st.pack=-1; st.lesson=-1; st.level='';
        renderPick(body);
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-stage]'),function(b){
      b.addEventListener('click',function(){
        st.stage=b.getAttribute('data-stage'); st.subj=''; st.pack=-1; st.lesson=-1; st.level='';
        st.year=''; st.system=''; st.track='';
        renderPick(body);
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-subj]'),function(b){
      b.addEventListener('click',function(){
        st.subj=b.getAttribute('data-subj'); st.pack=-1; st.lesson=-1; st.level='';
        if(loadedSubj[nm(st.subj)]){
          var pi=packFor(st.stage,st.subj);
          if(pi<0) st.pack=-1;
          renderPick(body);
          return;
        }
        body.innerHTML='<p class="jwe-note">بنجهّز أسئلة '+esc(st.subj)+'…</p>';
        ensureSubj(st.subj).then(function(){
          var pi=packFor(st.stage,st.subj);
          if(pi<0) st.pack=-1;
          renderPick(body);
        });
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-pack]'),function(b){
      b.addEventListener('click',function(){
        st.pack=Number(b.getAttribute('data-pack')); st.lesson=-1;
        renderPick(body);
      });
    });
    (function(){
      var pl=packsFor(st.stage,st.subj);
      if(st.pack>=0 && pl.indexOf(st.pack)<0){ st.pack=-1; st.lesson=-1 }
    })();
    Array.prototype.forEach.call(body.querySelectorAll('[data-lesson]'),function(b){
      b.addEventListener('click',function(){
        st.lesson=Number(b.getAttribute('data-lesson'));
        renderPick(body);
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-level]'),function(b){
      b.addEventListener('click',function(){
        st.level=b.getAttribute('data-level');
        renderPick(body);
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-rev]'),function(b){
      b.addEventListener('click',function(){
        st.revOnly=b.getAttribute('data-rev')==='1';
        renderPick(body);
      });
    });
    (function(){
      var note=document.getElementById('jweRevNote');
      if(!note) return;
      var all=pool0(false)||[], un=0, i;
      for(i=0;i<all.length;i++) if(all[i].rev===false) un++;
      note.innerHTML=(un?('فيه <b>'+un+'</b> سؤال غير مراجَع في الجزء ده — مش بيظهر في الامتحان غير لما تختار «كل الأسئلة».'):'كل أسئلة الجزء ده مراجَعة.')+' <span style="opacity:.6">('+all.length+' سؤال في الجزء)</span>';
    })();
    Array.prototype.forEach.call(body.querySelectorAll('[data-size]'),function(b){
      b.addEventListener('click',function(){
        if(b.disabled) return;
        st.size=Number(b.getAttribute('data-size'));
        renderPick(body);
      });
    });
    var go=$('jweGo');
    if(go) go.addEventListener('click',startExam);
    var pp=$('jwePaper');
    if(pp) pp.addEventListener('click',function(){
      var items=buildItems();
      if(!items.length) return;
      if(!window.jwExamPaper){ alert('مش قادر أجهّز الورقة دلوقتي.'); return }
      var cd=examCode();
      window.jwExamPaper({subject:st.subj, title:paperTitle(), items:items, level:st.level, stage:stageText(), code:cd,
        essays:essayItems(st.pack, st.lesson>0?st.lesson:0, st.level)});
      try{ saveCode({code:cd, subject:st.subj, title:paperTitle(), stageLabel:stageText(), items:items}) }catch(e){}
    });
    var wd=$('jweWiden');
    if(wd) wd.addEventListener('click',function(){
      if(st.lesson>0) st.lesson=-1;
      else if(st.pack>=0) st.pack=-1;
      renderPick(body);
    });
  }
  function shuffle(a){
    for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t }
    return a;
  }
  var RAND_MIN=15, RAND_MAX=30;
  function wantCount(){ return RAND_MIN+Math.floor(Math.random()*(RAND_MAX-RAND_MIN+1)) }
  function buildItems(){
    var need=wantCount();
    var p=pool().slice();
    if(need && p.length<need){
      var seen={}, extra=[], i, LVORD=['سهل','متوسط','صعب','ممتاز'], base=LVORD.indexOf(st.level);
      for(i=0;i<p.length;i++) seen[p[i].q]=1;
      var wide=pool(true);
      for(i=0;i<wide.length;i++){
        if(seen[wide[i].q]) continue;
        seen[wide[i].q]=1;
        extra.push({it:wide[i], d:Math.abs(LVORD.indexOf(wide[i].l)-base)});
      }
      extra.sort(function(a,b){ return a.d-b.d });
      for(i=0;i<extra.length && p.length<need;i++) p.push(extra[i].it);
    }
    var n=need?Math.min(need,p.length):p.length;
    if(n<5) return [];   /* مفيش امتحان أقل من ٥ أسئلة */
    return shuffle(p).slice(0,n);
  }
  function paperTitle(){
    if(st.pack<0) return 'المادة كلها';
    var tx=packs[st.pack]&&packs[st.pack].taxonomy||{}, out=tx.chapter&&tx.chapter.name?tx.chapter.name:'المادة كلها';
    if(st.lesson>0){ var ls=tx.lessons||[]; for(var i=0;i<ls.length;i++){ if(Number(ls[i].no)===Number(st.lesson)) out=out+' — '+ls[i].name } }
    return out;
  }

  /* ===== الامتحان بالذكاء الاصطناعي + تصحيح الغلطات ===== */
  var AIQ_KEY='jadwaly_ai_exam_quota';
  var AIPOOL_KEY='jadwaly_ai_pool_v1';
  var AI_CHUNK=12;          /* أقصى عدد أسئلة في النداء الواحد */
  function ar(v){ return String(v==null?'':v).replace(/[0-9]/g,function(d){ return '٠١٢٣٤٥٦٧٨٩'[d] }) }
  function aiPool(){
    try{ var v=JSON.parse(localStorage.getItem(AIPOOL_KEY)||'{}'); return (v&&typeof v==='object'&&!Array.isArray(v))?v:{} }catch(e){ return {} }
  }
  function aiPoolSave(p){ try{ localStorage.setItem(AIPOOL_KEY, JSON.stringify(p)) }catch(e){} }
  function aiKey(){ return [st.year||st.stage||'', st.system||'', st.track||'', st.subj||'', st.pack, st.lesson||0].join('|') }
  function aiQuota(){ try{ var v=JSON.parse(localStorage.getItem(AIQ_KEY)||'null'); return (v&&typeof v==='object')?v:null }catch(e){ return null } }
  function aiQuotaSave(d){ try{ localStorage.setItem(AIQ_KEY, JSON.stringify(d)) }catch(e){} }
  /* العدد عشوائي: مجاني ١٠–٣٠، بلس ١٥–٦٠ */
  function aiRange(){
    var on=!!(window.jwPremiumOpen && window.jwPremiumOpen());
    return on?[15,60]:[10,30];
  }
  function aiWant(){ var r=aiRange(); return r[0]+Math.floor(Math.random()*(r[1]-r[0]+1)) }
  function aiLessonName(){
    if(st.pack>=0){
      var t=(packs[st.pack]||{}).taxonomy||{};
      if(st.lesson>0){ var ls=t.lessons||[]; for(var i=0;i<ls.length;i++){ if(Number(ls[i].no)===Number(st.lesson)) return ls[i].name } }
      if(t.chapter&&t.chapter.name) return t.chapter.name;
    }
    return st.subj||'';
  }
  function aiScopeText(){
    var p=[];
    if(st.year){ var yo=yearObj(st.year); p.push((yo&&yo.name)||st.year) }
    else if(st.stage) p.push(st.stage);
    if(st.system) p.push(st.system==='azhar'?'الأزهر الشريف':'التعليم العام');
    if(st.track) p.push(trackName(st.track));
    if(st.subj) p.push(st.subj);
    if(st.pack>=0){
      var t=(packs[st.pack]||{}).taxonomy||{};
      if(t.chapter&&t.chapter.name) p.push(t.chapter.name);
      if(st.lesson>0){ var ls=t.lessons||[]; for(var i=0;i<ls.length;i++){ if(Number(ls[i].no)===Number(st.lesson)) p.push(ls[i].name) } }
    }
    return p.join(' · ');
  }
  function aiCtx(){ return {grade:(st.year?(yearObj(st.year)||{}).name||st.year:(st.stage||'')), subject:st.subj||'', lesson:aiLessonName()} }
  function aiPrompt(n,seedText){
    return 'أنت واضع امتحانات في مدرسة مصرية. اكتب '+n+' سؤال اختيار من متعدد على: '+aiScopeText()+'.\n'+
      'الشروط: كل سؤال 4 اختيارات وإجابة واحدة صح؛ عربي فصحى بسيط؛ الأسئلة من المنهج المقرر على '+
      (st.system==='azhar'?'الأزهر الشريف':'التعليم العام')+' بالظبط ومن الجزء المحدد بس؛ ممنوع أي سؤال من برّه الجزء؛ '+
      'نوّع الأفكار والصيغ ومتكررش نفس السؤال'+(seedText?('؛ خُد بالك إن فيه أسئلة اتولدت قبل كده على نفس الجزء زي: '+seedText):'')+'.\n'+
      'رجّع JSON فقط بدون أي كلام قبله أو بعده، بالشكل ده بالظبط: '+
      '[{"q":"نص السؤال","o":["اختيار 1","اختيار 2","اختيار 3","اختيار 4"],"c":0,"x":"شرح مختصر ليه الإجابة دي صح"}] '+
      'و c رقم الاختيار الصح من 0 لـ3.';
  }
  function aiParse(txt){
    var s=String(txt||'').replace(/```json/gi,'').replace(/```/g,'');
    var a=s.indexOf('['), b=s.lastIndexOf(']');
    if(a<0||b<=a) return [];
    var raw=null;
    try{ raw=JSON.parse(s.slice(a,b+1)) }catch(e){ raw=null }
    if(!raw){
      /* الموديل أحيانًا بيرجّع JSON فيه علامة اقتباس مش مهروبة — بنسلّم اللي سليم ونسيب الباقي */
      var objs=s.match(/\{[^{}]*\}/g)||[];
      raw=[];
      for(var z=0;z<objs.length;z++){ try{ raw.push(JSON.parse(objs[z])) }catch(e2){} }
    }
    if(!raw||!raw.length) return [];
    var L={'أ':0,'ا':0,'ب':1,'ج':2,'د':3,'a':0,'b':1,'c':2,'d':3}, out=[], i;
    for(i=0;i<raw.length;i++){
      var it=raw[i]; if(!it||typeof it!=='object') continue;
      var q=String(it.q||it.question||'').trim();
      var o=it.o||it.options||[]; o=(Array.isArray(o)?o:[]).map(function(v){ return String(v==null?'':v).trim() });
      var c=(it.c!=null?it.c:(it.answer!=null?it.answer:0));
      if(typeof c==='string'){ var k=c.trim(); c=(L[k]!=null?L[k]:Number(k)) }
      c=Number(c); if(!isFinite(c)||c<0||c>3) c=0;
      if(!q||o.length<4) continue;
      out.push({q:q,o:o.slice(0,4),c:c,x:String(it.x||it.explain||'').trim(),
        st:st.stage||'', s:st.subj||'', l:'متوسط', lessonName:aiLessonName(), ai:1});
    }
    return out;
  }
  function aiText(t){
    var s=String(t==null?'':t).trim();
    if(!s) return '';
    return esc(s).replace(/\n{2,}/g,'<br><br>').replace(/\n/g,'<br>');
  }
  function aiCss(){
    if(document.getElementById('jweAiCss')) return;
    var stl=document.createElement('style'); stl.id='jweAiCss';
    stl.textContent=
      '.jwe-ai{border:1px solid #dfe6f5;background:#f6f8ff;border-radius:14px;padding:12px;margin-top:10px}'+
      '.jwe-ai-h{display:flex;align-items:center;gap:6px;font-weight:800;font-size:14px;color:#1d3f7a;margin-bottom:4px}'+
      '.jwe-ai-p{font-size:12.5px;color:#4b5b76;line-height:1.7;margin:0 0 8px}'+
      '.jwe-ai-q{font-size:11.5px;color:#6b7a94;margin-top:6px;line-height:1.7}'+
      '.jwe-fixes{margin-top:14px;border-top:1px dashed #d8dfec;padding-top:12px}'+
      '.jwe-fixes-h{display:block;font-size:15px;margin-bottom:8px;color:#1d3f7a}'+
      '.jwe-fix{border:1px solid #e6ebf5;border-radius:12px;padding:10px;margin-bottom:10px;background:#fff}'+
      '.jwe-fix-q{font-size:13.5px;font-weight:700;line-height:1.8;margin-bottom:6px}'+
      '.jwe-fix-a{display:flex;flex-direction:column;gap:3px;font-size:12.5px;margin-bottom:6px}'+
      '.jwe-fix-a .bad{color:#b3261e}'+
      '.jwe-fix-a .good{color:#1a7f37}'+
      '.jwe-fix-x{font-size:12.5px;line-height:1.8;color:#41506a;background:#f6f8ff;border-radius:8px;padding:8px;margin:6px 0}'+
      '.jwe-fix-out{font-size:12.5px;line-height:1.9;color:#25324a;margin-top:6px}'+
      '.jwe-fix-btn{margin-top:6px}';
    document.head.appendChild(stl);
  }
  function aiStepHtml(){
    aiCss();
    var on=!!(window.jwPremiumOpen && window.jwPremiumOpen()), r=aiRange();
    var q=aiQuota(), quotaLine='';
    if(q&&q.limit!=null&&q.used!=null){
      var rem=Math.max(0,Number(q.limit)-Number(q.used));
      quotaLine='<p class="jwe-ai-q">حد الأسئلة اليومي: استخدمت '+ar(q.used)+' من '+ar(q.limit)+' (فاضل '+ar(rem)+'). الحد اليومي ده غير عدد أسئلة الامتحان — عدد أسئلة الامتحان بيتطلع عشوائي.</p>';
    }
    return '<div class="jwe-step"><span class="jwe-steplbl">الذكاء الاصطناعي</span>'+
      '<div class="jwe-ai"><div class="jwe-ai-h">امتحان جديد من المنهج</div>'+
      '<p class="jwe-ai-p">الذكاء الاصطناعي بيكتب أسئلة جديدة على «'+esc(aiScopeText())+'» — مش من بنك الأسئلة. عدد الأسئلة بيتطلع <b>عشوائي</b> كل مرة: '+
      (on?('من '+ar(r[0])+' لـ'+ar(r[1])+' سؤال (بلس) — الأسئلة نفسها عشوائية كمان.'):('من '+ar(r[0])+' لـ'+ar(r[1])+' سؤال.'))+
      ' والتصحيح بيشرحلك كل غلطة.</p>'+
      '<button type="button" class="secondary jwe-go" id="jweAiGo">اعمل امتحان بالذكاء الاصطناعي</button>'+
      '<div class="jwe-ai-q" id="jweAiMsg"></div>'+quotaLine+'</div></div>';
  }
  function aiMsg(t){ var m=document.getElementById('jweAiMsg'); if(m) m.innerHTML=t }
  function aiErrMsg(m){
    m=String(m||'');
    if(m==='no_session') return 'سجّل دخول الأول عشان تستخدم الامتحان بالذكاء الاصطناعي.';
    if(/limit|quota|exceed|خلاص|انته/i.test(m)) return 'خلص عدّاد الأسئلة بتاع النهارده — جرّب تاني بكرة.';
    if(m==='short') return 'الذكاء الاصطناعي رجّع أسئلة ناقصة — جرّب تاني.';
    return 'معرفناش نجهّز الأسئلة دلوقتي — جرّب تاني بعد شوية.';
  }
  /* بيكمّل بنك الدرس لحد ما يبقى فيه أسئلة كفاية، وبعدين بياخد منه عشوائي */
  function aiFill(need, pool, key, tries){
    if(pool.length>=need || tries<=0) return Promise.resolve(pool);
    var sample=pool.slice(0,6).map(function(x){ return x.q }).join(' | ');
    return window.jwAiCall({q:aiPrompt(AI_CHUNK, sample), ctx:aiCtx(), history:[]}).then(function(d){
      if(d&&d.used!=null) aiQuotaSave({used:d.used, limit:d.limit, at:Date.now()});
      var got=aiParse(d&&d.answer);
      if(got.length){
        var seen={}, add=[], i;
        for(i=0;i<pool.length;i++) seen[String(pool[i].q).replace(/\s+/g,' ').trim()]=1;
        for(i=0;i<got.length;i++){ var k2=String(got[i].q).replace(/\s+/g,' ').trim(); if(!seen[k2]){ seen[k2]=1; add.push(got[i]) } }
        pool=pool.concat(add);
        var all=aiPool(); all[key]=pool.slice(0,240); aiPoolSave(all);
      }
      return aiFill(need, pool, key, tries-1);
    });
  }
  function aiExam(btn){
    if(!window.jwAiCall){ aiMsg('مش قادر أوصل للذكاء الاصطناعي دلوقتي — حدّث الصفحة وجرّب.'); return }
    if(window.jwAiHasSession && !window.jwAiHasSession()){ aiMsg('سجّل دخول الأول عشان تستخدم الامتحان بالذكاء الاصطناعي.'); return }
    var need=aiWant(), key=aiKey(), all=aiPool(), pool=(all[key]&&all[key].length)?all[key].slice():[];
    var old=btn.textContent; btn.disabled=true;
    btn.textContent=pool.length>=need?'بنجهّز '+ar(need)+' سؤال…':'بنجهّز أسئلة جديدة ('+ar(need)+')…';
    aiMsg('');
    aiFill(need, pool, key, 3).then(function(pool2){
      if(!pool2.length) throw new Error('short');
      var items=shuffle(pool2.slice()).slice(0,Math.min(need,pool2.length));
      if(items.length<5) throw new Error('short');
      exam={items:items, i:0, right:0, picks:[], size:items.length, essays:[],
        subject:st.subj||'', title:aiLessonName()||'امتحان ذكاء اصطناعي', stageLabel:stageText(),
        heading:'امتحان '+(st.subj||'')+' — ذكاء اصطناعي', showMark:false, ai:true};
      exam.code=examCode(); exam.ts=Date.now();
      try{ saveCode(exam) }catch(e){}
      view='exam'; paint();
    }).catch(function(err){
      btn.disabled=false; btn.textContent=old;
      aiMsg(aiErrMsg(err&&err.message));
    });
  }
  function wireAiStep(body){
    var go=document.getElementById('jweAiGo');
    if(go) go.addEventListener('click',function(){ aiExam(go) });
  }

  /* ===== تصحيح ورقة مصوّرة (المرحلة التانية) ===== */
  function scanCss(){
    if(document.getElementById('jweScanCss')) return;
    var st=document.createElement('style'); st.id='jweScanCss';
    st.textContent=
      '.jwe-scan{border:1px solid #dfe6f5;background:#f7f9ff;border-radius:14px;padding:12px;margin-top:14px}'+
      '.jwe-scan-h{font-weight:800;font-size:14.5px;color:#1d3f7a;margin-bottom:4px}'+
      '.jwe-scan-p{font-size:12.5px;color:#4b5b76;line-height:1.7;margin:0 0 8px}'+
      '.jwe-scan-out{margin-top:10px;font-size:13px}'+
      '.jwe-scan-row{border:1px solid #e6ebf5;border-radius:10px;padding:8px 10px;margin-bottom:8px;background:#fff}'+
      '.jwe-scan-row b{font-size:13px}'+
      '.jwe-scan-ok{color:#1a7f37}.jwe-scan-bad{color:#b3261e}'+
      '.jwe-scan-note{display:block;font-size:12px;color:#41506a;margin-top:4px;line-height:1.8}'+
      '.jwe-scan-score{font-weight:900;font-size:16px;color:#1d3f7a;margin:6px 0}';
    document.head.appendChild(st);
  }
  function shrinkImage(file, maxSide, quality){
    return new Promise(function(res, rej){
      try{
        var fr=new FileReader();
        fr.onload=function(){
          var img=new Image();
          img.onload=function(){
            var w=img.width, h=img.height, k=Math.min(1, maxSide/Math.max(w,h));
            var cw=Math.round(w*k), ch=Math.round(h*k);
            var cv=document.createElement('canvas'); cv.width=cw; cv.height=ch;
            var cx=cv.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,cw,ch); cx.drawImage(img,0,0,cw,ch);
            res(cv.toDataURL('image/jpeg', quality||0.82));
          };
          img.onerror=function(){ rej(new Error('image')) };
          img.src=fr.result;
        };
        fr.onerror=function(){ rej(new Error('read')) };
        fr.readAsDataURL(file);
      }catch(e){ rej(e) }
    });
  }
  function scanHtml(){
    scanCss();
    return '<div class="jwe-scan"><div class="jwe-scan-h">عندك الورقة محلولة على ورق؟</div>'+
      '<p class="jwe-scan-p">صوّر ورقتك وارفعها، والذكاء الاصطناعي يقرا إجاباتك ويصححها ويقولك غلطاتك.</p>'+
      '<input type="file" id="jweScanFile" accept="image/*" capture="environment" hidden>'+
      '<button type="button" class="secondary" id="jweScanBtn">ارفع صورة الورقة المحلولة</button>'+
      '<div class="jwe-scan-out" id="jweScanOut"></div></div>';
  }
  function scanWire(body){
    var btn=document.getElementById('jweScanBtn'), file=document.getElementById('jweScanFile'), outBox=document.getElementById('jweScanOut');
    if(!btn||!file||!outBox) return;
    btn.addEventListener('click',function(){ file.click() });
    file.addEventListener('change',function(){
      var f=file.files&&file.files[0]; if(!f) return;
      if(!window.jwExamCorrect){ outBox.innerHTML='<span class="jwe-scan-bad">التصحيح مش متاح دلوقتي.</span>'; return }
      if(window.jwAiHasSession && !window.jwAiHasSession()){ outBox.innerHTML='<span class="jwe-scan-bad">سجّل دخول الأول عشان نصحّح ورقتك.</span>'; return }
      btn.disabled=true; btn.textContent='بنقرا الورقة…'; outBox.innerHTML='<p class="jwe-scan-p">بنجهّز الصورة ونقراها…</p>';
      var items=(exam&&exam.items)||[];
      var qs=items.map(function(it,i){ return {n:i+1, q:it.q, o:it.o, c:Number(it.c)} });
      shrinkImage(f,1400,0.82).then(function(dataUrl){
        return window.jwExamCorrect({code:(exam&&exam.code)||'', subject:(exam&&exam.subject)||'', questions:qs, image:dataUrl});
      }).then(function(d){
        if(!d||!d.ok||!d.results||!d.results.length) throw new Error((d&&d.error)||'failed');
        var rows=d.results.map(function(r){
          var it=items[r.n-1]||{};
          var your=r.picked==null?'مش محلول':(OPT_LETTERS[r.picked]+') '+(it.o?it.o[r.picked]:''));
          var right=OPT_LETTERS[r.correct]+') '+(it.o?it.o[r.correct]:'');
          return '<div class="jwe-scan-row"><b>'+r.n+'. '+esc(it.q||'')+'</b>'+
            '<div class="'+(r.right?'jwe-scan-ok':'jwe-scan-bad')+'">'+(r.right?'✓ صح':'✗ غلط')+' — إجابتك: '+esc(your)+' · الصح: '+esc(right)+'</div>'+
            (r.note?'<span class="jwe-scan-note">'+esc(r.note)+'</span>':'')+'</div>';
        }).join('');
        outBox.innerHTML='<div class="jwe-scan-score">النتيجة من الورقة: '+ltrNum(d.right+' / '+d.total)+'</div>'+rows;
        btn.disabled=false; btn.textContent='ارفع صورة تانية';
        try{
          var wrong=d.results.filter(function(r){ return !r.right }).map(function(r){
            var it=items[r.n-1]||{}; return {q:it.q, o:it.o, c:Number(it.c), p:(r.picked==null?-1:r.picked), x:(it.x||r.note||''), l:it.l||'', ln:it.lessonName||''};
          });
          if(wrong.length && window.jwExamHistory && window.jwExamHistory.add){
            window.jwExamHistory.add({id:'scan-'+Date.now(), title:'تصحيح ورقة مصوّرة', subject:(exam&&exam.subject)||'',
              date:today(), at:Date.now(), total:d.total, right:d.right, wrong:wrong, items:items, picks:[]});
          }
        }catch(e){}
      }).catch(function(err){
        btn.disabled=false; btn.textContent='ارفع صورة الورقة المحلولة';
        var m=String((err&&err.message)||'');
        outBox.innerHTML='<span class="jwe-scan-bad">'+(m==='no_session'?'سجّل دخول الأول.':'معرفناش نقرا الصورة — جرّب صورة أوضح.')+'</span>';
      });
    });
  }
  function corrHtml(){
    if(!exam||!exam.items) return '';
    aiCss();
    var items=exam.items, picks=exam.picks||[], rows=[], i;
    for(i=0;i<items.length;i++){
      var it=items[i], pk=picks[i];
      if(pk==null||Number(pk)===Number(it.c)) continue;
      rows.push('<div class="jwe-fix"><div class="jwe-fix-q">'+(i+1)+'. '+esc(it.q)+'</div>'+
        '<div class="jwe-fix-a"><span class="bad">إجابتك: '+OPT_LETTERS[pk]+') '+esc(it.o[pk]||'')+'</span>'+
        '<span class="good">الصح: '+OPT_LETTERS[it.c]+') '+esc(it.o[it.c]||'')+'</span></div>'+
        (it.x?'<p class="jwe-fix-x">'+esc(it.x)+'</p>':'')+
        '<button type="button" class="secondary jwe-fix-btn" data-why="'+i+'">'+(it.x?'اشرحلي أكتر':'اشرحلي الغلطة')+'</button>'+
        '<div class="jwe-fix-out" id="jweFixOut'+i+'"></div>'+
        '</div>');
    }
    if(!rows.length) return '';
    return '<div class="jwe-fixes"><b class="jwe-fixes-h">صحّح غلطاتك ('+rows.length+')</b>'+rows.join('')+'</div>';
  }
  function wireCorrections(body){
    var op=document.getElementById('jweFixOpen');
    if(op) op.addEventListener('click',function(){ if(window.jwOpenPremSheet) window.jwOpenPremSheet() });
    Array.prototype.forEach.call(body.querySelectorAll('[data-why]'),function(b){
      b.addEventListener('click',function(){
        var i=Number(b.getAttribute('data-why')), it=(exam&&exam.items)?exam.items[i]:null;
        var out=document.getElementById('jweFixOut'+i);
        if(!it||!out) return;
        if(!window.jwAiCall){ out.textContent='مش قادر أوصل للذكاء الاصطناعي دلوقتي.'; return }
        if(window.jwAiHasSession && !window.jwAiHasSession()){ out.textContent='سجّل دخول الأول عشان نشرحلك الغلطة.'; return }
        var pk=(exam.picks||[])[i];
        b.disabled=true; var old=b.textContent; b.textContent='بشرح…';
        var pr='طالب في '+aiScopeText()+' جاوب غلط على السؤال ده: "'+it.q+'". الاختيارات: '+
          it.o.map(function(t,k){ return OPT_LETTERS[k]+') '+t }).join(' | ')+
          '. الإجابة الصح: '+OPT_LETTERS[it.c]+') '+it.o[it.c]+'. هو اختار: '+OPT_LETTERS[pk]+') '+(it.o[pk]||'')+
          '. اشرحله بالعربي في 3 أو 4 سطور: ليه الصح صح، وليه اختياره غلط، وإيه الفكرة اللي لازم يفتكرها. من غير مقدمات.';
        window.jwAiCall({q:pr, ctx:{grade:(aiCtx().grade), subject:it.s||st.subj||'', lesson:it.lessonName||''}, history:[]})
          .then(function(d){ var t=aiText(d&&d.answer); if(!t) throw new Error('empty'); out.innerHTML=t; b.hidden=true })
          .catch(function(){ b.disabled=false; b.textContent=old; out.textContent='معرفناش نجيب الشرح دلوقتي — جرّب تاني.' });
      });
    });
  }
  function startExam(){
    try{ setTimeout(saveSession,60) }catch(e){}
    var p=buildItems();
    if(!p.length) return;
    var ttl='المادة كلها';
    if(st.pack>=0){ var tx=packs[st.pack]&&packs[st.pack].taxonomy||{}; if(tx.chapter&&tx.chapter.name) ttl=tx.chapter.name }
    exam={items:p, i:0, right:0, picks:[], size:p.length,
      essays:essayItems(st.pack, st.lesson>0?st.lesson:0, st.level), subject:st.subj, title:ttl,
      stageLabel:stageText(), heading:'امتحان '+(st.subj||''), showMark:false};
    exam.code=examCode(); exam.ts=Date.now();
    try{ markSeen(p); saveCode(exam); }catch(e){}
    view='exam';
    paint();
  }
  function todayText(){ var d=new Date(); return d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear() }
  function stageText(){
    var p=[];
    if(st.year){ var yo=yearObj(st.year); p.push((yo&&yo.name)||st.year) }
    else if(st.stage) p.push(st.stage);
    if(st.system) p.push(st.system==='azhar'?'أزهر':'عام');
    if(st.track) p.push(trackName(st.track));
    return p.join(' · ');
  }
  var OPT_LETTERS=['أ','ب','ج','د'];
  var SEAL_SIGN='assets/img-09.png';
  function sealSvg(){
    return '<svg class="jwe-seal" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ختم جدولي بلس">'+
      '<defs>'+
        '<path id="jwSealArcT" d="M100,100 m-78,0 a78,78 0 0 1 156,0"/>'+
        '<path id="jwSealArcB" d="M100,100 m-78,0 a78,78 0 0 0 156,0"/>'+
      '</defs>'+
      '<g fill="none" stroke="#2f5f9e">'+
        '<circle cx="100" cy="100" r="95.5" stroke-width="3"/>'+
        '<circle cx="100" cy="100" r="87" stroke-width="6"/>'+
        '<circle cx="100" cy="100" r="63" stroke-width="3"/>'+
      '</g>'+
      '<line x1="45" y1="104" x2="155" y2="104" stroke="#2f5f9e" stroke-width="2.2"/>'+
      '<g fill="#2f5f9e" font-family="Tajawal,Tahoma,Arial,sans-serif" font-weight="900" text-anchor="middle">'+
        '<text x="100" y="113" font-size="26">معتمدة</text>'+
        '<text x="100" y="152" font-size="15">★ ★ ★</text>'+
      '</g>'+
      '<g fill="#2f5f9e" font-family="Tajawal,Tahoma,Arial,sans-serif" font-weight="800">'+
        '<text font-size="16" letter-spacing=".2"><textPath href="#jwSealArcT" startOffset="50%" text-anchor="middle">جدولي بلس Plus</textPath></text>'+
        '<text font-size="15"><textPath href="#jwSealArcB" startOffset="50%" text-anchor="middle">إدارة جدولي بلس Plus</textPath></text>'+
      '</g>'+
    '</svg>';
  }
  window.jwExamSeal = { sign: SEAL_SIGN, svg: sealSvg };
  function brandImg(which){
    var b=window.jwExamBrand||{};
    return (which==='stamp'?b.stamp:b.sign)||'';
  }
  function paperHead(){
    var n=(exam&&exam.items)?exam.items.length:0, sub=[];
    sub.push((exam.title&&exam.title!=='المادة كلها')?exam.title:'امتحان شامل');
    if(st.level) sub.push('مستوى '+st.level);
    sub.push(n+' أسئلة');
    return '<div class="jwe-paper-head">'+
        '<div class="jwe-brand">جدولي بلس<small>jadwaly · منصّة المذاكرة</small></div>'+
        (exam.stageLabel?'<div class="jwe-stage">'+esc(exam.stageLabel)+'</div>':'')+
      '</div>'+
      '<h3 class="jwe-paper-h">'+esc(exam.heading||'')+'</h3>'+
      '<p class="jwe-paper-sub">'+esc(sub.join(' · '))+'</p>'+
      '<div class="jwe-fields"><span>الاسم: </span><span>الفصل: </span>'+
        '<span>التاريخ: '+todayText()+'</span>'+
        '<span>الدرجة: '+(exam.showMark?ltrNum(exam.right+' / '+n):ltrNum('......... / '+n))+'</span></div>';
  }
  function paperFoot(){
    return '<div class="jwe-paper-foot">'+
      '<div class="who"><b>جدولي بلس</b>ورقة امتحان من بنك الأسئلة<br>'+esc(exam.subject||'')+(exam.stageLabel?' · '+esc(exam.stageLabel):'')+'</div>'+
      '<div class="jwe-cred">'+
        '<div class="jwe-sign"><img src="'+SEAL_SIGN+'" alt="التوقيع"><span>التوقيع</span></div>'+
        '<div class="jwe-stamp">'+sealSvg()+'</div>'+
      '</div>'+codeHtml(exam,84)+'</div>';
  }
  var INK=[], inkMode=false, inkTool='pen', inkDraw=false, inkLast=null, inkCanvas=null, inkPaper=null, inkRO=null, inkBody=null, inkSeq=0;
  var PENPICK={};
  var INK_STYLE={
    pen:{color:'#1d3f7a',w:2.4,alpha:1},
    hl:{color:'#f3cf3f',w:15,alpha:.38},
    er:{color:'#000',w:22,alpha:1}
  };
  function effPick(q){
    var v=PENPICK[String(q)];
    if(v!==undefined && v!==null) return v;
    var p=(exam&&exam.picks)?exam.picks[q]:null;
    return (p===undefined)?null:p;
  }
  function inkPaperEl(){ return document.querySelector('#jweBody .jwe-paper') }
  function inkCvEl(){ return document.querySelector('#jweBody .jwe-ink') }
  function inkSize(){
    var cv=inkCvEl(); if(!cv) return null;
    var r=cv.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
    if(!r.width||!r.height) return null;
    var w=Math.max(1,Math.round(r.width*dpr)), h=Math.max(1,Math.round(r.height*dpr));
    if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h }
    cv.__dpr=dpr; cv.__w=r.width; cv.__h=r.height;
    return cv;
  }
  function inkStrokePath(ctx,st,w,h,upto){
    var S=INK_STYLE[st.t]||INK_STYLE.pen, p=st.p||[], i, n=Math.min(p.length,upto==null?p.length:upto);
    if(!n) return;
    ctx.globalAlpha=S.alpha; ctx.strokeStyle=S.color; ctx.fillStyle=S.color;
    ctx.lineWidth=S.w; ctx.lineCap='round'; ctx.lineJoin='round';
    if(n===1){ ctx.beginPath(); ctx.arc(p[0].x*w,p[0].y*h,Math.max(.8,S.w/2),0,6.2832); ctx.fill(); return }
    ctx.beginPath(); ctx.moveTo(p[0].x*w,p[0].y*h);
    for(i=1;i<n;i++) ctx.lineTo(p[i].x*w,p[i].y*h);
    ctx.stroke();
  }
  function inkReplay(){
    var cv=inkCvEl(); if(!cv) return;
    var ctx=cv.getContext('2d'); if(!ctx) return;
    if(!cv.__w){ if(!inkSize()) return }
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,cv.width,cv.height);
    ctx.setTransform(cv.__dpr,0,0,cv.__dpr,0,0);
    for(var i=0;i<INK.length;i++) inkStrokePath(ctx,INK[i],cv.__w,cv.__h);
  }
  function inkPt(e){
    var cv=inkCvEl(), r=cv.getBoundingClientRect();
    return {x:Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y:Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))};
  }
  function inkHit(st){
    var paper=inkPaperEl(), cv=inkCvEl(); if(!paper||!cv) return null;
    var pr=paper.getBoundingClientRect(), p=cv.__w||pr.width, ph=cv.__h||pr.height;
    var minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9,i;
    for(i=0;i<st.p.length;i++){ var q=st.p[i]; if(q.x<minx)minx=q.x; if(q.x>maxx)maxx=q.x; if(q.y<miny)miny=q.y; if(q.y>maxy)maxy=q.y }
    var cx=((minx+maxx)/2)*p, cy=((miny+maxy)/2)*ph, bw=(maxx-minx)*p, bh=(maxy-miny)*ph;
    var opts=paper.querySelectorAll('.jwe-opt'), best=null;
    for(i=0;i<opts.length;i++){
      var o=opts[i], r=o.getBoundingClientRect();
      var ox=r.left-pr.left, oy=r.top-pr.top;
      if(cx>=ox-2&&cx<=ox+r.width+2&&cy>=oy-2&&cy<=oy+r.height+2){
        if(bw<=r.width*1.6+14 && bh<=r.height*2.6+14){
          best={q:Number(o.getAttribute('data-q')),k:Number(o.getAttribute('data-k'))};
        }
      }
    }
    return best;
  }
  function refreshQ(q){
    var paper=inkPaperEl(); if(!paper) return;
    var pk=effPick(q), opts=paper.querySelectorAll('.jwe-opt[data-q="'+q+'"]'), i;
    for(i=0;i<opts.length;i++){
      var k=Number(opts[i].getAttribute('data-k'));
      opts[i].classList.toggle('sel', pk!=null && Number(pk)===k);
    }
    var block=paper.querySelector('.jwp-q[data-q="'+q+'"]');
    if(block) block.classList.toggle('picked', pk!=null);
    updateCount();
  }
  function updateCount(){
    var el=document.getElementById('jweCount'); if(!el||!exam) return;
    var n=0,sk=0,i;
    for(i=0;i<exam.items.length;i++){ var v=effPick(i); if(v==null) sk++; else n++ }
    el.textContent='جاوبت '+n+' من '+exam.items.length+(sk?' · محلوش '+sk:'');
  }
  function inkRecalc(q){
    var latest=null,i;
    for(i=0;i<INK.length;i++){ var s=INK[i]; if(s.q===q && (!latest||s.ts>latest.ts)) latest=s }
    if(latest) PENPICK[String(q)]=latest.k; else delete PENPICK[String(q)];
  }
  function inkEraseAt(pt){
    var cv=inkCvEl(), w=cv?cv.__w:390, h=cv?cv.__h:600, changed=false, touched={}, i, j;
    for(i=INK.length-1;i>=0;i--){
      var p=INK[i].p||[];
      for(j=0;j<p.length;j++){
        if(Math.abs(p[j].x*w-pt.x*w)<16 && Math.abs(p[j].y*h-pt.y*h)<16){
          if(INK[i].q!=null) touched[INK[i].q]=1;
          INK.splice(i,1); changed=true; break;
        }
      }
    }
    if(changed){
      inkReplay();
      for(var q in touched){ if(touched.hasOwnProperty(q)){ inkRecalc(Number(q)); refreshQ(Number(q)) } }
    }
  }
  var inkPtrs={}, inkScroll=null;
  function inkPtrCount(){ var n=0,k; for(k in inkPtrs){ if(inkPtrs.hasOwnProperty(k)&&inkPtrs[k]) n++ } return n }
  function inkPtrY(){ var n=0,sum=0,k; for(k in inkPtrs){ if(inkPtrs.hasOwnProperty(k)&&inkPtrs[k]){ sum+=inkPtrs[k]; n++ } } return n?sum/n:0 }
  function inkSetup(){
    var paper=inkPaperEl(), cv=paper?paper.querySelector('.jwe-ink'):null;
    if(!paper||!cv) return;
    inkPaper=paper; inkCanvas=cv; inkBody=document.querySelector('#jwExamModal .jwe-dlg')||document.getElementById('jweBody');
    if(!inkSize()) return;
    inkReplay();
    paper.classList.toggle('ink-on',!!inkMode);
    if(window.ResizeObserver){
      try{ if(inkRO) inkRO.disconnect(); inkRO=new ResizeObserver(function(){ if(inkSize()) inkReplay() }); inkRO.observe(paper) }catch(_e){}
    }
    cv.addEventListener('pointerdown',function(e){
      if(!inkMode) return;
      e.preventDefault();
      inkPtrs[e.pointerId]=e.clientY;
      try{ cv.setPointerCapture(e.pointerId) }catch(_e){}
      if(inkPtrCount()>=2){
        if(inkDraw&&INK.length){ INK.pop(); inkReplay() }
        inkDraw=false;
        inkScroll={y:inkPtrY(),top:(inkBody||document.getElementById('jweBody')).scrollTop};
        return;
      }
      inkSize();
      var pt=inkPt(e);
      inkDraw=true; inkLast=pt;
      if(inkTool==='er'){ inkEraseAt(pt); return }
      var st={t:inkTool,p:[pt],ts:++inkSeq};
      INK.push(st);
      var ctx=cv.getContext('2d');
      ctx.setTransform(cv.__dpr,0,0,cv.__dpr,0,0);
      inkStrokePath(ctx,st,cv.__w,cv.__h,1);
    },{passive:false});
    cv.addEventListener('pointermove',function(e){
      if(!inkMode) return;
      if(inkPtrs[e.pointerId]!=null) inkPtrs[e.pointerId]=e.clientY;
      if(inkScroll){
        e.preventDefault();
        var body=inkBody||document.getElementById('jweBody');
        body.scrollTop=inkScroll.top+(inkScroll.y-inkPtrY());
        return;
      }
      if(!inkDraw) return;
      e.preventDefault();
      var evs=(e.getCoalescedEvents&&e.getCoalescedEvents().length)?e.getCoalescedEvents():[e];
      for(var i=0;i<evs.length;i++){
        var pt=inkPt(evs[i]);
        if(inkTool==='er'){ inkEraseAt(pt); continue }
        var st=INK[INK.length-1]; if(!st) continue;
        st.p.push(pt);
        var ctx=cv.getContext('2d');
        ctx.setTransform(cv.__dpr,0,0,cv.__dpr,0,0);
        var S=INK_STYLE[st.t]||INK_STYLE.pen;
        ctx.globalAlpha=S.alpha; ctx.strokeStyle=S.color; ctx.lineWidth=S.w; ctx.lineCap='round'; ctx.lineJoin='round';
        ctx.beginPath(); ctx.moveTo(inkLast.x*cv.__w,inkLast.y*cv.__h); ctx.lineTo(pt.x*cv.__w,pt.y*cv.__h); ctx.stroke();
        inkLast=pt;
      }
    },{passive:false});
    var end=function(e){
      if(e&&e.pointerId!=null) delete inkPtrs[e.pointerId];
      if(inkPtrCount()<2) inkScroll=null;
      if(inkDraw && inkTool!=='er' && INK.length){
        var st=INK[INK.length-1];
        var hit=inkHit(st);
        if(hit){ st.q=hit.q; st.k=hit.k; PENPICK[String(hit.q)]=hit.k; refreshQ(hit.q) }
      }
      inkDraw=false; inkLast=null;
      try{ if(e&&e.pointerId!=null) cv.releasePointerCapture(e.pointerId) }catch(_e){}
    };
    cv.addEventListener('pointerup',end);
    cv.addEventListener('pointercancel',end);
    cv.addEventListener('pointerleave',function(e){ if(inkDraw&&e.pointerType==='mouse') end(e) });
  }
  function inkToolbar(){
    var el=document.getElementById('jweInkTools');
    if(el) return el;
    el=document.createElement('div'); el.id='jweInkTools'; el.className='jwe-inktools'; el.hidden=true;
    var sb=document.getElementById('jweSticky');
    if(sb&&sb.parentNode){ sb.parentNode.insertBefore(el,sb.nextSibling) }
    el.innerHTML='<button type="button" id="jweInkPause">✋ ارفع القلم</button>'+
      '<button type="button" data-tool="pen" class="on">✏️ قلم</button>'+
      '<button type="button" data-tool="hl">🖍️ تظليل</button>'+
      '<button type="button" data-tool="er">🧽 ممحاة</button>'+
      '<button type="button" id="jweInkClear">🗑️ مسح</button>'+
      '<button type="button" id="jweInkDone">تم</button>';
    document.body.appendChild(el);
    el.addEventListener('click',function(e){
      var b=e.target&&e.target.closest?e.target.closest('button'):null; if(!b) return;
      if(b.id==='jweInkPause'){
        var paper=document.querySelector('#jweBody .jwe-paper');
        var paused=paper?paper.classList.toggle('ink-paused'):false;
        b.classList.toggle('on',paused);
        b.textContent=paused?'✋ القلم مرفوع — المس للرسم':'✋ ارفع القلم';
        return;
      }
      var t=b.getAttribute('data-tool');
      if(t){ inkTool=t; Array.prototype.forEach.call(el.querySelectorAll('[data-tool]'),function(x){ x.classList.toggle('on',x===b) }); return }
      if(b.id==='jweInkClear'){
        var qs={},i; for(i=0;i<INK.length;i++){ if(INK[i].q!=null) qs[INK[i].q]=1 }
        INK.length=0; PENPICK={}; inkReplay();
        for(var q in qs){ if(qs.hasOwnProperty(q)) refreshQ(Number(q)) }
        return;
      }
      if(b.id==='jweInkDone'){ setInkMode(false) }
    });
    return el;
  }
function setInkMode(on){
    inkMode=!!on;
    var tb=inkToolbar();
    if(tb){
      var sb=document.getElementById('jweSticky');
      if(sb&&sb.parentNode&&tb.parentNode!==sb.parentNode){ sb.parentNode.insertBefore(tb,sb.nextSibling) }
      tb.hidden=!inkMode;
    }
    var paper=inkPaperEl(); if(paper) paper.classList.toggle('ink-on',inkMode);
    var pb=document.getElementById('jwePen');
    if(pb){ pb.classList.toggle('on',inkMode); pb.textContent=inkMode?'✏️ القلم شغّال — تم':'✏️ علّم بالقلم' }
    try{ document.body.classList.toggle('jwe-ink-open',inkMode) }catch(_e){}
    if(inkMode) inkReplay();
  }
  function recordMistake(it,pick,ok,skip){
    try{
      if(!window.jwMistakesRecord) return;
      if(it.raw){
        var bb=B();
        window.jwMistakesRecord({src:'bank', it:it.raw, bank:{subjects:bb.subjects,levels:bb.levels,stages:bb.stages}, pick:pick, ok:ok, skip:!!skip});
      }else{
        var b={subjects:[it.s],levels:['سهل','متوسط','صعب'],stages:[it.st]};
        var row=[0,0,Math.max(0,['سهل','متوسط','صعب'].indexOf(it.l)),it.q,it.o,it.c,it.x];
        window.jwMistakesRecord({src:'bank', it:row, bank:b, pick:pick, ok:ok, skip:!!skip});
      }
    }catch(e){}
  }
  function paintExam(body){
    if(!exam||!exam.items||!exam.items.length){ view='done'; paint(); return }
    var pages = window.jwExamPages ? window.jwExamPages({
      subject: exam.subject, title: exam.title, stage: exam.stageLabel,
      items: exam.items, essays: exam.essays || [], code: exam.code
    }) : '';
    body.innerHTML = '<div class="jwe-sticky" id="jweSticky">' +
      '<span class="jwe-st-title">' + esc(exam.heading || '') + '</span>' +
      '<span id="jweCount"></span>' +
      '<button type="button" class="jwe-penbtn' + (inkMode ? ' on' : '') + '" id="jwePen">' + (inkMode ? '✏️ القلم شغّال' : '✏️ علّم بالقلم') + '</button>' +
      '</div>' +
      '<div class="jwe-paper jwe-paper-sheet">' + pages +
        '<div class="jwe-submitrow"><button type="button" class="primary" id="jweSubmit">سلّم الامتحان</button></div>' +
        '<canvas class="jwe-ink" id="jweInk" aria-hidden="true"></canvas></div>';
    Array.prototype.forEach.call(body.querySelectorAll('.jwe-opt'), function (b) {
      b.addEventListener('click', function () { choose(Number(b.getAttribute('data-q')), Number(b.getAttribute('data-k'))) });
    });
    var sub = document.getElementById('jweSubmit');
    if (sub) sub.addEventListener('click', function () { submit() });
    var pen = document.getElementById('jwePen');
    if (pen) pen.addEventListener('click', function () { setInkMode(!inkMode) });
    for (var z = 0; z < exam.items.length; z++) refreshQ(z);
    updateCount();
    inkSetup();
    fitOmr();
  }
  function fitOmr(){
    try{
      var body=document.getElementById('jweBody'); if(!body) return;
      var host=body.querySelector('.jwe-paper-sheet')||body;
      var avail=(host.clientWidth||body.clientWidth)-10;
      Array.prototype.forEach.call(body.querySelectorAll('.jwp-omr'),function(o){
        var rows=o.querySelectorAll('.on').length||1;
        o.style.height=(62+rows*15+44)+'mm';
        o.style.minHeight='0';
        o.style.zoom='1';
        var w=o.getBoundingClientRect().width||794;
        o.style.zoom=(w>avail?Math.max(0.3,avail/w):1).toFixed(3);
      });
    }catch(_e){}
  }
  if(!window.__jwOmrFit){ window.__jwOmrFit=1; window.addEventListener('resize',function(){ if(document.getElementById('jweBody')) fitOmr(); }); }
  function choose(q,k){
    var __save=true;
    if(!exam||!exam.items||!exam.items[q]) return;
    exam.picks=exam.picks||[];
    var cur=effPick(q);
    var next=(cur!=null && Number(cur)===Number(k))?null:k;
    delete PENPICK[String(q)];
    for(var i=INK.length-1;i>=0;i--){ if(INK[i].q===q) INK.splice(i,1) }
    inkReplay();
    exam.picks[q]=next;
    refreshQ(q);
    saveSession();
  }
  function submit(){
    var items=exam.items||[], picks=[], i, right=0, wrong=0, skipped=0;
    for(i=0;i<items.length;i++) picks[i]=effPick(i);
    exam.picks=picks;
    for(i=0;i<items.length;i++){
      var skip=(picks[i]==null);
      var ok=(!skip && Number(picks[i])===Number(items[i].c));
      if(ok) right++; else if(skip) skipped++; else wrong++;
      recordMistake(items[i], (skip?-1:picks[i]), ok, skip);
    }
    exam.right=right; exam.wrong=wrong; exam.skipped=skipped;
    try{ if(exam.code&&window.jwPoints) window.jwPoints.award('exam_score', exam.code, {correct:right, total:items.length}) }catch(e){}
    view='done';
    paint();
  }
  function saveGrade(){
    if(!exam || exam.saved) return;
    exam.saved=true;
    try{
      var g=JSON.parse(localStorage.getItem('jadwaly_grades')||'[]');
      if(!Array.isArray(g)) g=[];
      var t=exam.items.length, r=exam.right, d=new Date();
      var pad=function(x){ return ('0'+x).slice(-2) };
      g.push({
        id:'x'+d.getTime().toString(36)+Math.random().toString(36).slice(2,6),
        subject: exam.subject || st.subj || 'امتحان',
        name: exam.title || 'امتحان من البنك',
        score: r, max: t,
        date: d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),
        src: 'exam-builder'
      });
      localStorage.setItem('jadwaly_grades', JSON.stringify(g));
      try{ if(typeof grades!=='undefined' && grades && grades.push){ grades.push(g[g.length-1]) } }catch(e){}
      if(window.jwExamHistory && exam.items){
        var wrong=[], picks=exam.picks||[];
        for(var i=0;i<exam.items.length;i++){
          var it=exam.items[i];
          if(Number(picks[i])===Number(it.c)) continue;
          wrong.push({q:it.q, o:it.o, c:it.c, p:(picks[i]==null?-1:picks[i]), x:it.x, l:it.l, ln:(it.lessonName||'')});
        }
        window.jwExamHistory.add({
          id:g[g.length-1].id, title:exam.title||'امتحان', subject:exam.subject||'',
          date:g[g.length-1].date, at:Date.now(), total:exam.items.length, right:exam.right, wrong:wrong,
          items:(exam.items||[]).map(function(it){ return {q:it.q,o:it.o,c:it.c,x:it.x,l:it.l,s:it.s} }),
          picks:(exam.picks||[]).slice(0, exam.items.length)
        });
      }
    }catch(e){}
  }
  function analyse(){
    var items=exam.items||[], picks=exam.picks||[], by={}, order=[], i;
    for(i=0;i<items.length;i++){
      var it=items[i], key=String(it.lessonName||it.tagged&&it.tagged.lesson||'الجزء ده');
      if(!by[key]){ by[key]={name:key,total:0,wrong:0}; order.push(key) }
      by[key].total++;
      if(Number(picks[i])!==Number(it.c)) by[key].wrong++;
    }
    order.sort(function(a,b){ return by[b].wrong-by[a].wrong });
    var weak=[];
    for(i=0;i<order.length;i++){ if(by[order[i]].wrong>0 && weak.length<2) weak.push(by[order[i]]) }
    return weak;
  }
  function paintDone(body){
    var total=exam.items.length, right=exam.right;
    var wrong=(exam.wrong==null?Math.max(0,total-right):exam.wrong);
    var skipped=exam.skipped||0;
    var pct=total?Math.round(right/total*100):0;
    var grade=pct>=90?'ممتاز':pct>=80?'جيد جدًا':pct>=65?'جيد':pct>=50?'مقبول':'محتاج مراجعة';
    var msg=(right===total)?'كلهم صح، عاش 👏'
      :(right>=Math.round(total*0.6)?'تمام، والباقي راح لـ«غلطاتي» وترجع له تاني.'
      :'خد وقتك في اللي فاتك، وهو محفوظ في «غلطاتي».');
    exam.heading='نتيجة امتحان '+(exam.subject||'');
    exam.showMark=true;
    var w=analyse();
    body.innerHTML='<div class="jwe-paper">'+paperHead()+
      '<div class="jwe-result">'+
        '<div class="jwe-result-score" dir="ltr" style="unicode-bidi:isolate">'+right+'<span> / '+total+'</span></div>'+
        '<div class="jwe-result-lbl">جاوبت '+(total-skipped)+' من '+total+' · محلوش '+skipped+' · غلط '+wrong+'</div>'+
        '<div class="jwe-result-lbl">صح '+right+' من '+total+' · '+pct+'% · التقدير: '+grade+'</div>'+
        '<p class="jwe-note2">'+esc(msg)+'</p>'+
      '</div>'+
      (function(){
        var es=exam.essays||[];
        if(!es.length) return '';
        var m=0; for(var i=0;i<es.length;i++) m+=Number(es[i].marks)||0;
        return '<div class="jwe-pending"><b>المقالي: في انتظار التصحيح</b>'+
          '<span>'+es.length+' سؤال'+(m?(' · '+m+' درجة'):'')+' — المقالي مش بيتصحح آلي، فدرجته لسه معلّقة. '+
          'ورقة الإجابة في آخر ورقة الامتحان.</span></div>';
      })()+
      (w.length?'<div class="jwe-weak"><b>راجع إيه قبل الامتحان الجاي</b>'+
        w.map(function(x){ return '<span>'+esc(x.name)+' — محتاج مراجعة '+x.wrong+' من '+x.total+'</span>' }).join('')+'</div>'
        :'<p class="jwe-note2">مفيش جزء ضعيف في الامتحان ده — كمّل كده 👌</p>')+
      paperFoot()+'</div>'+corrHtml()+scanHtml()+
      '<div class="jwe-acts"><button type="button" class="primary" id="jweAgain">امتحان تاني</button>'+
      '<button type="button" class="secondary" id="jweBackPick">غيّر الاختيار</button></div>';
    $('jweAgain').addEventListener('click',function(){ startExam() });
    $('jweBackPick').addEventListener('click',function(){ view='pick'; exam=null; paint() });
    wireCorrections(body);
    scanWire(body);
    /* الحفظ بعد ما شاشة النتيجة تترسم فعلًا: قبل كده لو الرسم وقع كانت الدرجة بتتحفظ لوحدها */
    try{ saveGrade() }catch(e){}
    try{ clearSession() }catch(e){}
  }
  function paint(){
    try{ setTimeout(saveSession,60) }catch(e){}
    var body=$('jweBody');
    if(!body) return;
    var dlg=body.parentNode;
    if(dlg) dlg.className='jwe-dlg'+(view==='pick'?'':' jwe-on-paper');
    try{ document.body.classList.toggle('jwe-paper-open', view!=='pick') }catch(e){}
    if(view==='exam') paintExam(body);
    else if(view==='done') paintDone(body);
    else renderPick(body);
    if(view!=='exam' && typeof setInkMode==='function') setInkMode(false);
    body.scrollTop=0;
  }
  function ensureModal(){
    if(back) return back;
    back=document.createElement('div');
    back.id='jwExamModal';
    back.hidden=true;
    back.innerHTML='<div class="jwe-dlg" role="dialog" aria-modal="true" aria-label="إنشاء امتحان">'+
      '<div class="jwe-top"><div><span class="jwe-kicker">إنشاء امتحان</span><b class="jwe-ttl">امتحان على الجزء اللي تختاره</b></div>'+
      '<button type="button" class="jwe-x" id="jweClose" aria-label="إغلاق">×</button></div>'+
      '<div id="jweBody"><p class="jwe-note">بنجهّز الأسئلة…</p></div></div>';
    document.body.appendChild(back);
    $('jweClose').addEventListener('click',close);
    back.addEventListener('click',function(e){ if(e.target===back) close() });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&back&&!back.hidden) close() });
    return back;
  }
  /* لو الصفحة اتعملها reload والطالب في نص امتحان: نرجّع الورقة والإجابات زي ما هي */
  var SESS_KEY='jadwaly_exam_session';
  function saveSession(){
    try{
      if(!exam || view!=='exam'){ try{ sessionStorage.removeItem(SESS_KEY) }catch(e){}; return }
      sessionStorage.setItem(SESS_KEY, JSON.stringify({v:1,st:st,exam:exam,at:Date.now()}));
    }catch(e){}
  }
  function clearSession(){ try{ sessionStorage.removeItem(SESS_KEY) }catch(e){} }
  function restoreSession(){
    var raw=null;
    try{ raw=sessionStorage.getItem(SESS_KEY) }catch(e){}
    if(!raw) return false;
    var d=null; try{ d=JSON.parse(raw) }catch(e){}
    if(!d || d.v!==1 || !d.exam || !d.exam.items || !d.exam.items.length){ clearSession(); return false }
    if(Date.now()-(d.at||0) > 6*3600*1000){ clearSession(); return false }
    try{
      ensureModal();
      st=d.st||st; exam=d.exam; view='exam';
      back.hidden=false;
      document.documentElement.style.overflow='hidden';
      paint();
      return true;
    }catch(e){ return false }
  }
  function studentSystem(){
    try{
      var tr=localStorage.getItem('jadwaly_track')||'عام';
      return String(tr).indexOf('أزهر')>-1?'azhar':'aam';
    }catch(e){ return 'aam' }
  }
  function open(){
    /* الطالب العام ميشوفش مواد الأزهر والعكس: النظام بيجي من نوع دراسته */
    try{ if(!st.system) st.system=studentSystem(); }catch(e){}
    ensureModal();
    back.hidden=false;
    document.documentElement.style.overflow='hidden';
    view='pick';
    var body=$('jweBody');
    body.innerHTML='<p class="jwe-note">بنجهّز الأسئلة…</p>';
    load().then(function(){ paint() }).catch(function(){
      body.innerHTML='<div class="jwe-note" style="text-align:center;padding:14px 4px">⚠️ <b>تعذّر تحميل بنك الأسئلة.</b><br>اتأكد إن النت شغال وجرّب تاني.</div>'+
        '<button type="button" class="primary jwe-go" id="jweRetry">حاول تاني</button>';
      var rb=$('jweRetry');
      if(rb) rb.addEventListener('click',function(){ body.innerHTML='<p class="jwe-note">بنجهّز الأسئلة…</p>'; open() });
    });
  }
  function close(){
    if(!back) return;
    try{ if(typeof setInkMode==='function') setInkMode(false) }catch(e){}
    var tb=document.getElementById('jweInkTools'); if(tb){ tb.hidden=true; if(tb.parentNode) tb.parentNode.removeChild(tb) }
    back.hidden=true;
    document.documentElement.style.overflow='';
    try{ document.body.classList.remove('jwe-paper-open','jwe-ink-open') }catch(e){}
    clearSession();
  }
  function renderCard(){
    if(!card) return;
    var tt=(bank&&bank.totals)||{}, n=tt.questions||0, tp=tt.flat||0;
    var chipTxt=n?(n+' سؤال جاهز'+(tp?' + '+tp+' في البنك العام':'')):'بيتحمّل';
    card.innerHTML='<div class="jwe-head"><span class="jwe-title">📝 إنشاء امتحان</span>'+
      '<span class="jwe-chip">'+chipTxt+'</span></div>'+
      '<p class="jwe-line">اختار المرحلة والمادة، ولو فيه فصول متصنّلة تختار الفصل والدرس كمان — ويطلعلك امتحان على الجزء ده.</p>'+
      '<div class="jwe-row"><button class="primary" type="button" id="jwExamHomeBtn">اعمل امتحان</button></div>';
    var b=$('jwExamHomeBtn');
    if(b) b.addEventListener('click',open);
  }
  function ensureCard(){
    if(card) return;
    var home=null;
    var els=document.querySelectorAll('main, #home, .home, body');
    for(var i=0;i<els.length;i++){ if(els[i].id==='home'||els[i].tagName==='MAIN'){ home=els[i]; break } }
    if(!home) home=document.body;
    card=document.createElement('div');
    card.id='jwExamCard';
    var after=$('jwMistakes')||$('jwDayQ')||$('jwLadder')||null;
    if(after&&after.parentNode) after.parentNode.insertBefore(card,after.nextSibling);
    else home.insertBefore(card,home.firstChild);
    renderCard();
  }
  function proxyButton(){
    if($('jwExamOpenBtn')) return;
    var b=document.createElement('button');
    b.type='button'; b.id='jwExamOpenBtn'; b.hidden=true;
    b.addEventListener('click',open);
    document.body.appendChild(b);
  }
  function boot(){
    proxyButton();
    ensureCard(); renderCard();
    load().then(function(){ renderCard() }).catch(function(){});
    /* لو الصفحة اتعملها reload والطالب في نص امتحان، رجّع الورقة والإجابات */
    setTimeout(function(){ try{ restoreSession() }catch(e){} }, 700);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot);
  else boot();
  window.jwExamOpen=open;
})();
/* jw-mistakes-js */
(function(){
  'use strict';
  function jwMistakesCore(deps){
    var KEY='jadwaly_mistakes_v1', MAX=600;
    var rd=deps.read, wr=deps.write;
    var now=deps.now||function(){ return Date.now() };
    function h32(str){ var h=5381,i; str=String(str==null?'':str); for(i=0;i<str.length;i++) h=((h*33)^str.charCodeAt(i))>>>0; return h.toString(36) }
    function list(){
      var v=rd(KEY,[]), out=[], i, x;
      if(!Array.isArray(v)) return out;
      for(i=0;i<v.length;i++){ x=v[i]; if(x && typeof x==='object' && x.id) out.push(x) }
      return out;
    }
    function save(v){
      if(v.length>MAX){
        v=v.slice().sort(function(a,b){ return (Number(a.updatedAt)||0)-(Number(b.updatedAt)||0) });
        v=v.slice(v.length-MAX);
      }
      wr(KEY,v);
      try{ if(deps.changed) deps.changed() }catch(e){}
    }
    function norm(src,it,bank){
      if(!it || !bank) return null;
      var text=String(it[3]==null?'':it[3]);
      if(!text) return null;
      var opts=[];
      if(Array.isArray(it[4])) opts=it[4].map(function(o){ return String(o==null?'':o) });
      var c=Number(it[5]);
      if(!(c>=0)) return null;
      var sub='', st='', yr='', lv='';
      sub=(bank.subjects && bank.subjects[it[1]]) || '';
      lv=(bank.levels && bank.levels[it[2]]) || '';
      if(src==='dayq'){
        var y=(bank.years && bank.years[it[0]]) || [];
        yr=y[0]||''; st=y[1]||'';
      }else{
        st=(bank.stages && bank.stages[it[0]]) || '';
      }
      return {src:String(src||'dayq'), q:text, o:opts, c:c, x:String(it[6]==null?'':it[6]), s:String(sub||''), st:String(st||''), yr:String(yr||''), l:String(lv||'')};
    }
    function idOf(n){ return String(n.src||'q').charAt(0)+h32([n.src,n.s,n.q,n.c].join('|')) }
    function find(all,id){ for(var i=0;i<all.length;i++){ if(all[i] && all[i].id===id) return all[i] } return null }
    function record(src,it,bank,pick,ok,skip){
      var n=norm(src,it,bank);
      if(!n) return null;
      var id=idOf(n), all=list(), cur=find(all,id), t=now();
      var chosen=Number(pick); if(!(chosen>=0)) chosen=(skip?-1:0);
      if(!cur){
        if(ok) return null;
        cur={id:id, src:n.src, q:n.q, o:n.o, c:n.c, x:n.x, s:n.s, st:n.st, yr:n.yr, l:n.l, p:chosen, sk:(skip?1:0), n:1, w:t, f:0, updatedAt:t};
        all.push(cur);
      }else if(ok){
        if(cur.f && !cur.sk) return cur;
        cur.f=1; cur.sk=0; cur.updatedAt=t;
      }else{
        cur.p=chosen; cur.sk=(skip?1:0);
        cur.n=(Number(cur.n)||0)+1;
        cur.w=t;
        cur.f=0;
        cur.updatedAt=t;
        cur.q=n.q; cur.o=n.o; cur.c=n.c; cur.x=n.x; cur.s=n.s; cur.st=n.st; cur.yr=n.yr; cur.l=n.l;
      }
      save(all);
      return cur;
    }
    function mark(id,ok,pick){
      var all=list(), cur=find(all,id);
      if(!cur) return null;
      var t=now(), chosen=Number(pick); if(!(chosen>=0)) chosen=0;
      if(ok){ cur.f=1 }
      else { cur.p=chosen; cur.n=(Number(cur.n)||0)+1; cur.w=t; cur.f=0 }
      cur.updatedAt=t;
      save(all);
      return cur;
    }
    function get(id){ return find(list(),id) }
    function stats(){
      var all=list(), fixed=0, map={}, order=[], i, k;
      for(i=0;i<all.length;i++){
        if(all[i].f) fixed++;
        k=String(all[i].s||'—');
        if(!map[k]){ map[k]={name:k, total:0, open:0}; order.push(k) }
        map[k].total++;
        if(!all[i].f) map[k].open++;
      }
      order.sort(function(a,b){ return (map[b].open-map[a].open) || (map[b].total-map[a].total) });
      return {total:all.length, open:all.length-fixed, fixed:fixed, subjects:order.map(function(k){ return map[k] })};
    }
    function examPool(){
      var open=list().filter(function(x){ return !x.f });
      open.sort(function(a,b){
        var d=(Number(b.n)||0)-(Number(a.n)||0);
        if(d) return d;
        return (Number(a.w)||0)-(Number(b.w)||0);
      });
      return open;
    }
    return {KEY:KEY, list:list, record:record, mark:mark, get:get, stats:stats, examPool:examPool};
  }
  var core=jwMistakesCore({
    read:function(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)); return v==null?d:v }catch(e){ return d } },
    write:function(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)) }catch(e){} },
    now:function(){ return Date.now() },
    changed:function(){ try{ if(window.jadwalyCloudScheduleSave) window.jadwalyCloudScheduleSave() }catch(e){} }
  });
  window.jwMistakesCore=core;
  function $(id){ return document.getElementById(id) }
  function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] }) }
  function isLatin(t){ t=String(t||''); return /[A-Za-z]/.test(t) && !/[\u0600-\u06FF]/.test(t) }
  function dirOf(t){ return isLatin(t)?' dir="ltr" style="text-align:left"':' dir="auto"' }
  function fmtDay(ms){
    var d=new Date(Number(ms)||0);
    if(isNaN(d.getTime())) return '';
    try{ return d.toLocaleDateString('ar-EG',{day:'numeric',month:'long'}) }catch(e){ return '' }
  }
  function count(n,one,two,few,many){
    n=Number(n)||0;
    if(n===1) return one;
    if(n===2) return two;
    if(n>=3 && n<=10) return n+' '+few;
    return n+' '+many;
  }
  var card=null, back=null, view='list', exam=null, lastScroll=0, openIds={};
  function subjectLine(st){
    return st.subjects.filter(function(s){ return s.open>0 }).slice(0,3).map(function(s){
      return '<span>'+esc(s.name)+'</span> '+s.open;
    }).join(' · ');
  }
  function renderCard(){
    if(!card) return;
    var st=core.stats(), chip='', line='', cls='';
    if(!st.total){
      chip='فاضية';
      cls='zero';
      line='<p class="jwm-line">أول ما تغلط في سؤال في «أسئلة اليوم» هيظهر هنا، وتقدر تعمل عليه امتحان.</p>';
    }else if(!st.open){
      chip='اتظبطت';
      cls='zero';
      line='<p class="jwm-line">كل غلطاتك اتظبطت ✓ — راجعهم وقت ما تحب.</p>';
    }else{
      chip=count(st.open,'غلطة واحدة','غلطتين','غلطات','غلطة');
      line='<p class="jwm-line" dir="auto">'+subjectLine(st)+'</p>'+
        '<p class="jwm-line">امتحان على غلطاتك يثبّتها.</p>';
    }
    card.innerHTML='<div class="jwm-head"><span class="jwm-title">🧩 غلطاتي</span>'+
      (chip?'<span class="jwm-chip '+cls+'">'+esc(chip)+'</span>':'')+
      '</div>'+ line +
      '<div class="jwm-row"><button class="primary" type="button" id="jwMistakesHomeBtn">مراجعة الغلطات</button>'+
        (st.open?'<button class="secondary" type="button" id="jwMistakesExamBtn">امتحن فيهم</button>':'')+'</div>';
    var eb=$('jwMistakesExamBtn');
    if(eb) eb.addEventListener('click',function(){ open(); view='list'; paint(); setTimeout(function(){ var ex=document.querySelector('#jwMistakesModal .jwm-exam'); if(ex&&ex.scrollIntoView) ex.scrollIntoView({block:'center'}) },60); });
    var b=$('jwMistakesHomeBtn');
    if(b) b.addEventListener('click',open);
  }
  function orderCard(){
    var dq=$('jwDayQ');
    if(!card || !dq || !card.parentNode) return;
    if(dq.parentNode===card.parentNode && card.previousSibling!==dq) dq.parentNode.insertBefore(card, dq.nextSibling);
  }
  function mountCard(){
    var home=$('home');
    if(!home) return;
    if(card && document.body.contains(card)){ orderCard(); return }
    card=document.createElement('div');
    card.id='jwMistakes';
    var after=$('jwDayQ') || $('jwLadder') || null;
    if(after && after.parentNode) after.parentNode.insertBefore(card, after.nextSibling);
    else home.insertBefore(card, home.firstChild);
    renderCard();
  }
  function ensureModal(){
    if(back) return back;
    back=document.createElement('div');
    back.id='jwMistakesModal';
    back.hidden=true;
    back.innerHTML='<div class="jwm-dlg" role="dialog" aria-modal="true" aria-label="غلطاتي">'+
      '<div class="jwm-top"><div><span class="jwm-kicker">غلطاتي</span><b class="jwm-ttl" id="jwMistakesTitle"></b></div>'+
      '<button type="button" class="jwm-x" id="jwMistakesClose" aria-label="إغلاق">×</button></div>'+
      '<div id="jwMistakesBody"></div></div>';
    document.body.appendChild(back);
    back.addEventListener('click',function(e){ if(e.target===back) close() });
    $('jwMistakesClose').addEventListener('click',close);
    document.addEventListener('keydown',function(e){ if(e.key==='Escape' && back && !back.hidden) close() });
    return back;
  }
  function open(){
    ensureModal();
    lastScroll=window.pageYOffset||document.documentElement.scrollTop||0;
    back.hidden=false;
    document.documentElement.style.overflow='hidden';
    document.body.style.overflow='hidden';
    view='list';
    exam=null;
    paint();
    try{ window.scrollTo(0,lastScroll) }catch(e){}
  }
  function close(){
    if(!back) return;
    back.hidden=true;
    document.documentElement.style.overflow='';
    document.body.style.overflow='';
    exam=null;
    view='list';
    window.scrollTo(0,lastScroll);
    renderCard();
  }
  function refresh(){
    renderCard();
    if(back && !back.hidden && view==='list') paint();
  }
  window.jwMistakesOpen=open;
  window.jwMistakesRecord=function(p){
    if(!p) return null;
    var r=null;
    try{ r=core.record(p.src,p.it,p.bank,p.pick,p.ok,p.skip) }catch(e){ r=null }
    refresh();
    return r;
  };
  function paint(){
    var body=$('jwMistakesBody');
    if(!body) return;
    var t=$('jwMistakesTitle');
    if(t) t.textContent=(view==='exam'||view==='done')?'امتحان على غلطاتك':'مراجعة الغلطات';
    if(view==='exam' && exam) paintExam(body);
    else if(view==='done' && exam) paintDone(body);
    else paintList(body);
  }
  function paintList(body){
    var st=core.stats(), all=core.list();
    if(!all.length){
      body.innerHTML='<div class="jwm-empty"><div class="jwm-big">🧩</div><b>لسه مفيش غلطات</b>'+
        '<p class="jwm-note">أول ما تغلط في سؤال في «أسئلة اليوم» هيظهر هنا لوحده، وتقدر تعمل عليه امتحان.</p>'+
        '<div class="jwm-row"><button type="button" class="primary" id="jwMistakesGoDayq">روح لأسئلة اليوم</button></div></div>';
      var go=$('jwMistakesGoDayq');
      if(go) go.addEventListener('click',function(){
        close();
        try{ if(window.jadwalyDayQ && window.jadwalyDayQ.open) window.jadwalyDayQ.open() }catch(e){}
      });
      return;
    }
    var pool=core.examPool();
    var sizes=[5,10].filter(function(n){ return pool.length>n }).map(function(n){
      return '<button type="button" data-size="'+n+'">'+n+' أسئلة</button>';
    });
    sizes.push('<button type="button" data-size="all">'+((sizes.length?'الكل':pool.length+' أسئلة'))+'</button>');
    sizes=sizes.join('');
    var html='<div class="jwm-stats">'+
      '<span class="jwm-stat warn"><b>'+st.open+'</b> مفتوحة</span>'+
      '<span class="jwm-stat good"><b>'+st.fixed+'</b> اتظبطت</span>'+
      '</div>'+
      '<p class="jwm-note" style="margin:0 0 10px">دوس «اعرف الإجابة» تحت أي غلطة تشوف الإجابة الصح وليه هي صح — ولو مش عايز، عادي، كمّل عادي.</p>';
    st.subjects.forEach(function(s){
      var rows=all.filter(function(x){ return String(x.s||'—')===s.name });
      rows.sort(function(a,b){
        if(!!a.f!==!!b.f) return a.f?1:-1;
        return (Number(b.w)||0)-(Number(a.w)||0);
      });
      html+='<div class="jwm-subj">'+esc(s.name)+'<span>'+esc(count(s.total,'غلطة واحدة','غلطتين','غلطات','غلطة'))+'</span></div>';
      rows.forEach(function(x){
        var openIt=!!openIds[x.id];
        var mine=(x.o && x.o[x.p]!=null)?String(x.o[x.p]):'';
        var right=(x.o && x.o[x.c]!=null)?String(x.o[x.c]):'';
        html+='<div class="jwm-item'+(openIt?' open':'')+'" data-id="'+esc(x.id)+'">'+
          '<button type="button" class="jwm-qbtn" data-toggle="'+esc(x.id)+'" aria-expanded="'+(openIt?'true':'false')+'">'+
            '<span class="jwm-qt"'+dirOf(x.q)+'>'+esc(x.q)+'</span>'+
            (x.f?'<span class="jwm-badge good">اتظبط</span>':'<span class="jwm-badge">'+esc('×'+(Number(x.n)||1))+'</span>')+
            '<span class="jwm-arrow">'+(openIt?'▴':'▾')+'</span>'+
          '</button>'+
          '<div class="jwm-knowrow"><button type="button" class="jwm-know" data-toggle="'+esc(x.id)+'">'+
            (openIt?'اخفي الإجابة':'اعرف الإجابة')+'</button></div>'+
          '<div class="jwm-detail">'+
            (x.sk?'<p class="jwm-ans mine">محلهوش</p>':(mine?'<p class="jwm-ans mine">إجابتك: '+esc(mine)+'</p>':''))+
            (right?'<p class="jwm-ans right">الإجابة الصح: '+esc(right)+'</p>':'')+
            (x.x?'<p class="jwm-exp"'+dirOf(x.x)+'>'+esc(x.x)+'</p>':'')+
            '<p class="jwm-when">آخر غلطة: '+esc(fmtDay(x.w))+'</p>'+
            (x.f?'':'<button type="button" class="jwm-fixbtn" data-fix="'+esc(x.id)+'">علّمها اتظبطت</button>')+
          '</div></div>';
      });
    });
    html+='<div class="jwm-exam" style="margin:16px 0 2px"><b>امتحن فيهم</b>'+
      '<p>'+(pool.length?'امتحان على الغلطات اللي فوق بس — اختار عدد الأسئلة.':'مفيش غلطات مفتوحة — امتحان جديد لما تغلط في سؤال تاني.')+'</p>'+
      '<div class="jwm-exam-btns">'+sizes+'</div></div>';
    body.innerHTML=html;
    Array.prototype.forEach.call(body.querySelectorAll('[data-toggle]'),function(b){
      b.addEventListener('click',function(){
        var id=b.getAttribute('data-toggle');
        var row=b.closest('.jwm-item');
        var openIt=!openIds[id];
        openIds[id]=openIt;
        if(row) row.classList.toggle('open',openIt);
        b.setAttribute('aria-expanded',openIt?'true':'false');
        var ar=b.querySelector('.jwm-arrow');
        if(ar) ar.textContent=openIt?'▴':'▾';
        var kn=row?row.querySelector('.jwm-know'):null;
        if(kn) kn.textContent=openIt?'اخفي الإجابة':'اعرف الإجابة';
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-fix]'),function(b){
      b.addEventListener('click',function(){
        core.mark(b.getAttribute('data-fix'),true,0);
        paint();
        renderCard();
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-size]'),function(b){
      b.addEventListener('click',function(){
        if(b.disabled) return;
        startExam(b.getAttribute('data-size'));
      });
    });
  }
  function startExam(size){
    var pool=core.examPool();
    if(!pool.length) return;
    var n=(size==='all')?pool.length:Math.min(Number(size)||5,pool.length);
    exam={items:pool.slice(0,n), i:0, ans:[], right:0, fixed:0, size:size};
    view='exam';
    paint();
  }
  function paintExam(body){
    var it=exam.items[exam.i];
    if(!it){ view='done'; paint(); return }
    var total=exam.items.length, idx=exam.i;
    var latin=isLatin(it.q);
    body.innerHTML='<div class="jwm-prog"><span>السؤال <b>'+(idx+1)+'</b> / '+total+'</span>'+
      '<span class="jwm-rscore"><b>'+exam.right+'</b> صح</span></div>'+
      '<div class="jwm-bar"><i style="width:'+Math.round((idx/total)*100)+'%"></i></div>'+
      '<div><span class="jwm-tag"><span>'+esc(it.s||'')+'</span>'+(it.l?' · <span>'+esc(it.l)+'</span>':'')+'</span></div>'+
      '<div class="jwm-qq" dir="'+(latin?'ltr':'auto')+'">'+esc(it.q)+'</div>'+
      '<div class="jwm-opts">'+it.o.map(function(o,k){
        return '<button type="button" class="jwm-opt" data-k="'+k+'" dir="'+(isLatin(o)?'ltr':'auto')+'">'+esc(o)+'</button>';
      }).join('')+'</div>'+
      '<div class="jwm-fb" hidden></div>'+
      '<div class="jwm-exp" hidden></div>'+
      '<div class="jwm-row"><button type="button" class="primary" id="jwMistakesNext" hidden>السؤال اللي بعده</button></div>';
    Array.prototype.forEach.call(body.querySelectorAll('.jwm-opt'),function(b){
      b.addEventListener('click',function(){ answerExam(Number(b.getAttribute('data-k'))) });
    });
    $('jwMistakesNext').addEventListener('click',nextExam);
  }
  function answerExam(k){
    var it=exam.items[exam.i];
    if(!it) return;
    var body=$('jwMistakesBody');
    var ok=(k===Number(it.c));
    exam.ans[exam.i]={k:k, ok:ok};
    if(ok){ exam.right++; exam.fixed++ }
    core.mark(it.id, ok, k);
    renderCard();
    Array.prototype.forEach.call(body.querySelectorAll('.jwm-opt'),function(b){
      var bk=Number(b.getAttribute('data-k'));
      b.disabled=true;
      if(bk===Number(it.c)) b.className='jwm-opt ok';
      else if(bk===k) b.className='jwm-opt no';
    });
    var fb=body.querySelector('.jwm-fb');
    fb.hidden=false;
    fb.className='jwm-fb '+(ok?'ok':'no');
    fb.textContent=ok?'صح ✓':'الإجابة الصح اتعلّمت بالأخضر';
    var ex=body.querySelector('.jwm-exp');
    if(it.x){ ex.hidden=false; ex.textContent=it.x; ex.setAttribute('dir',isLatin(it.x)?'ltr':'auto') }
    body.querySelector('.jwm-bar i').style.width=Math.round(((exam.i+1)/exam.items.length)*100)+'%';
    body.querySelector('.jwm-rscore').innerHTML='<b>'+exam.right+'</b> صح';
    var nx=$('jwMistakesNext');
    nx.hidden=false;
    nx.textContent=(exam.i+1>=exam.items.length)?'شوف النتيجة':'السؤال اللي بعده';
    try{ window.jadwalyMascot && window.jadwalyMascot.react && window.jadwalyMascot.react(ok?'right':'wrong'); }catch(e){}
  }
  function nextExam(){
    if(!exam) return;
    exam.i++;
    if(exam.i>=exam.items.length){ view='done'; paint(); return }
    paint();
  }
  function paintDone(body){
    var total=exam.items.length, right=exam.right;
    var msg=(right===total)?'كلهم صح، عاش 👏'
      :(right>=Math.round(total*0.6)?'تمام، والباقي هيرجع لك في امتحان تاني.'
      :'خد وقتك في اللي فاتك، وارجع لهم تاني.');
    body.innerHTML='<div class="jwm-done"><b>خلصت امتحان غلطاتك</b>'+
      '<p class="jwm-score">'+right+' من '+total+' صح</p>'+
      '<p class="jwm-note">اتظبط '+exam.fixed+' من '+total+' — والباقي لسه في غلطاتك.</p>'+
      '<p class="jwm-note">'+esc(msg)+'</p>'+
      '<div class="jwm-row"><button type="button" class="primary" id="jwMistakesAgain">امتحان تاني</button></div>'+
      '<div class="jwm-row"><button type="button" class="secondary" id="jwMistakesBack">رجّعني لغلطاتي</button></div></div>';
    var again=$('jwMistakesAgain');
    if(again) again.addEventListener('click',function(){
      var pool=core.examPool();
      if(!pool.length){ view='list'; paint(); return }
      startExam(exam.size);
    });
    var b=$('jwMistakesBack');
    if(b) b.addEventListener('click',function(){ view='list'; exam=null; paint() });
  }
  function proxyButton(){
    if($('jwMistakesOpenBtn')) return;
    var b=document.createElement('button');
    b.type='button';
    b.id='jwMistakesOpenBtn';
    b.hidden=true;
    b.setAttribute('aria-hidden','true');
    b.addEventListener('click',open);
    document.body.appendChild(b);
  }
  function boot(){
    try{ proxyButton() }catch(e){}
    try{ mountCard() }catch(e){}
    [150,450,1100,2200,4000].forEach(function(t){ setTimeout(function(){ try{ mountCard() }catch(e){} },t) });
    window.setInterval(function(){ try{ mountCard() }catch(e){} },4000);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
  window.addEventListener('load',function(){ try{ mountCard() }catch(e){} });
})();
/* jw-exam-screen-guard */
(function(){
  'use strict';
  if(window.__jwExamScreenGuard) return; window.__jwExamScreenGuard=1;
  function sync(){
    var on = !!document.querySelector('#exams.active') || !!document.querySelector('#jwExLog.show');
    document.body.classList.toggle('jw-exam-screen', on);
  }
  function watch(){
    var tabs=document.querySelectorAll('.tab');
    for(var i=0;i<tabs.length;i++){
      (function(t){
        new MutationObserver(sync).observe(t,{attributes:true,attributeFilter:['class']});
      })(tabs[i]);
    }
    var log=document.getElementById('jwExLog');
    if(log) new MutationObserver(sync).observe(log,{attributes:true,attributeFilter:['class']});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){ watch(); sync(); });
  else { watch(); sync(); }
  try{ new MutationObserver(function(){ if(!document.getElementById('jwExLog')) return; watch(); sync(); }).observe(document.body,{childList:true}); }catch(e){}
})();
/* jw-qr-lib */
var qrcode=(function(){var P=function(x,w){var g=236,l=17,n=x,s=O[w],t=null,r=0,h=null,i=[],v={},_=function(a,f){r=n*4+17,t=(function(e){for(var u=new Array(e),o=0;o<e;o+=1){u[o]=new Array(e);for(var d=0;d<e;d+=1)u[o][d]=null}return u})(r),B(0,0),B(r-7,0),B(0,r-7),E(),T(),m(a,f),n>=7&&N(a),h==null&&(h=nr(n,s,i)),U(h,f)},B=function(a,f){for(var e=-1;e<=7;e+=1)if(!(a+e<=-1||r<=a+e))for(var u=-1;u<=7;u+=1)f+u<=-1||r<=f+u||(0<=e&&e<=6&&(u==0||u==6)||0<=u&&u<=6&&(e==0||e==6)||2<=e&&e<=4&&2<=u&&u<=4?t[a+e][f+u]=!0:t[a+e][f+u]=!1)},y=function(){for(var a=0,f=0,e=0;e<8;e+=1){_(!0,e);var u=k.getLostPoint(v);(e==0||a>u)&&(a=u,f=e)}return f},T=function(){for(var a=8;a<r-8;a+=1)t[a][6]==null&&(t[a][6]=a%2==0);for(var f=8;f<r-8;f+=1)t[6][f]==null&&(t[6][f]=f%2==0)},E=function(){for(var a=k.getPatternPosition(n),f=0;f<a.length;f+=1)for(var e=0;e<a.length;e+=1){var u=a[f],o=a[e];if(t[u][o]==null)for(var d=-2;d<=2;d+=1)for(var c=-2;c<=2;c+=1)d==-2||d==2||c==-2||c==2||d==0&&c==0?t[u+d][o+c]=!0:t[u+d][o+c]=!1}},N=function(a){for(var f=k.getBCHTypeNumber(n),e=0;e<18;e+=1){var u=!a&&(f>>e&1)==1;t[Math.floor(e/3)][e%3+r-8-3]=u}for(var e=0;e<18;e+=1){var u=!a&&(f>>e&1)==1;t[e%3+r-8-3][Math.floor(e/3)]=u}},m=function(a,f){for(var e=s<<3|f,u=k.getBCHTypeInfo(e),o=0;o<15;o+=1){var d=!a&&(u>>o&1)==1;o<6?t[o][8]=d:o<8?t[o+1][8]=d:t[r-15+o][8]=d}for(var o=0;o<15;o+=1){var d=!a&&(u>>o&1)==1;o<8?t[8][r-o-1]=d:o<9?t[8][15-o-1+1]=d:t[8][15-o-1]=d}t[r-8][8]=!a},U=function(a,f){for(var e=-1,u=r-1,o=7,d=0,c=k.getMaskFunction(f),p=r-1;p>0;p-=2)for(p==6&&(p-=1);;){for(var b=0;b<2;b+=1)if(t[u][p-b]==null){var C=!1;d<a.length&&(C=(a[d]>>>o&1)==1);var A=c(u,p-b);A&&(C=!C),t[u][p-b]=C,o-=1,o==-1&&(d+=1,o=7)}if(u+=e,u<0||r<=u){u-=e,e=-e;break}}},H=function(a,f){for(var e=0,u=0,o=0,d=new Array(f.length),c=new Array(f.length),p=0;p<f.length;p+=1){var b=f[p].dataCount,C=f[p].totalCount-b;u=Math.max(u,b),o=Math.max(o,C),d[p]=new Array(b);for(var A=0;A<d[p].length;A+=1)d[p][A]=255&a.getBuffer()[A+e];e+=b;var R=k.getErrorCorrectPolynomial(C),I=K(d[p],R.getLength()-1),S=I.mod(R);c[p]=new Array(R.getLength()-1);for(var A=0;A<c[p].length;A+=1){var X=A+S.getLength()-c[p].length;c[p][A]=X>=0?S.getAt(X):0}}for(var Z=0,A=0;A<f.length;A+=1)Z+=f[A].totalCount;for(var J=new Array(Z),Q=0,A=0;A<u;A+=1)for(var p=0;p<f.length;p+=1)A<d[p].length&&(J[Q]=d[p][A],Q+=1);for(var A=0;A<o;A+=1)for(var p=0;p<f.length;p+=1)A<c[p].length&&(J[Q]=c[p][A],Q+=1);return J},nr=function(a,f,e){for(var u=Y.getRSBlocks(a,f),o=G(),d=0;d<e.length;d+=1){var c=e[d];o.put(c.getMode(),4),o.put(c.getLength(),k.getLengthInBits(c.getMode(),a)),c.write(o)}for(var p=0,d=0;d<u.length;d+=1)p+=u[d].dataCount;if(o.getLengthInBits()>p*8)throw"code length overflow. ("+o.getLengthInBits()+">"+p*8+")";for(o.getLengthInBits()+4<=p*8&&o.put(0,4);o.getLengthInBits()%8!=0;)o.putBit(!1);for(;!(o.getLengthInBits()>=p*8||(o.put(g,8),o.getLengthInBits()>=p*8));)o.put(l,8);return H(o,u)};v.addData=function(a,f){f=f||"Byte";var e=null;switch(f){case"Numeric":e=$(a);break;case"Alphanumeric":e=W(a);break;case"Byte":e=V(a);break;case"Kanji":e=q(a);break;default:throw"mode:"+f}i.push(e),h=null},v.isDark=function(a,f){if(a<0||r<=a||f<0||r<=f)throw a+","+f;return t[a][f]},v.getModuleCount=function(){return r},v.make=function(){if(n<1){for(var a=1;a<40;a++){for(var f=Y.getRSBlocks(a,s),e=G(),u=0;u<i.length;u++){var o=i[u];e.put(o.getMode(),4),e.put(o.getLength(),k.getLengthInBits(o.getMode(),a)),o.write(e)}for(var d=0,u=0;u<f.length;u++)d+=f[u].dataCount;if(e.getLengthInBits()<=d*8)break}n=a}_(!1,y())},v.createTableTag=function(a,f){a=a||2,f=typeof f>"u"?a*4:f;var e="";e+='<table style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: "+f+"px;",e+='">',e+="<tbody>";for(var u=0;u<v.getModuleCount();u+=1){e+="<tr>";for(var o=0;o<v.getModuleCount();o+=1)e+='<td style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: 0px;",e+=" width: "+a+"px;",e+=" height: "+a+"px;",e+=" background-color: ",e+=v.isDark(u,o)?"#000000":"#ffffff",e+=";",e+='"/>';e+="</tr>"}return e+="</tbody>",e+="</table>",e},v.createSvgTag=function(a,f,e,u){var o={};typeof arguments[0]=="object"&&(o=arguments[0],a=o.cellSize,f=o.margin,e=o.alt,u=o.title),a=a||2,f=typeof f>"u"?a*4:f,e=typeof e=="string"?{text:e}:e||{},e.text=e.text||null,e.id=e.text?e.id||"qrcode-description":null,u=typeof u=="string"?{text:u}:u||{},u.text=u.text||null,u.id=u.text?u.id||"qrcode-title":null;var d=v.getModuleCount()*a+f*2,c,p,b,C,A="",R;for(R="l"+a+",0 0,"+a+" -"+a+",0 0,-"+a+"z ",A+='<svg version="1.1" xmlns="http://www.w3.org/2000/svg"',A+=o.scalable?"":' width="'+d+'px" height="'+d+'px"',A+=' viewBox="0 0 '+d+" "+d+'" ',A+=' preserveAspectRatio="xMinYMin meet"',A+=u.text||e.text?' role="img" aria-labelledby="'+F([u.id,e.id].join(" ").trim())+'"':"",A+=">",A+=u.text?'<title id="'+F(u.id)+'">'+F(u.text)+"</title>":"",A+=e.text?'<description id="'+F(e.id)+'">'+F(e.text)+"</description>":"",A+='<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>',A+='<path d="',b=0;b<v.getModuleCount();b+=1)for(C=b*a+f,c=0;c<v.getModuleCount();c+=1)v.isDark(b,c)&&(p=c*a+f,A+="M"+p+","+C+R);return A+='" stroke="transparent" fill="black"/>',A+="</svg>",A},v.createDataURL=function(a,f){a=a||2,f=typeof f>"u"?a*4:f;var e=v.getModuleCount()*a+f*2,u=f,o=e-f;return er(e,e,function(d,c){if(u<=d&&d<o&&u<=c&&c<o){var p=Math.floor((d-u)/a),b=Math.floor((c-u)/a);return v.isDark(b,p)?0:1}else return 1})},v.createImgTag=function(a,f,e){a=a||2,f=typeof f>"u"?a*4:f;var u=v.getModuleCount()*a+f*2,o="";return o+="<img",o+=' src="',o+=v.createDataURL(a,f),o+='"',o+=' width="',o+=u,o+='"',o+=' height="',o+=u,o+='"',e&&(o+=' alt="',o+=F(e),o+='"'),o+="/>",o};var F=function(a){for(var f="",e=0;e<a.length;e+=1){var u=a.charAt(e);switch(u){case"<":f+="&lt;";break;case">":f+="&gt;";break;case"&":f+="&amp;";break;case'"':f+="&quot;";break;default:f+=u;break}}return f},ar=function(a){var f=1;a=typeof a>"u"?f*2:a;var e=v.getModuleCount()*f+a*2,u=a,o=e-a,d,c,p,b,C,A={"\u2588\u2588":"\u2588","\u2588 ":"\u2580"," \u2588":"\u2584","  ":" "},R={"\u2588\u2588":"\u2580","\u2588 ":"\u2580"," \u2588":" ","  ":" "},I="";for(d=0;d<e;d+=2){for(p=Math.floor((d-u)/f),b=Math.floor((d+1-u)/f),c=0;c<e;c+=1)C="\u2588",u<=c&&c<o&&u<=d&&d<o&&v.isDark(p,Math.floor((c-u)/f))&&(C=" "),u<=c&&c<o&&u<=d+1&&d+1<o&&v.isDark(b,Math.floor((c-u)/f))?C+=" ":C+="\u2588",I+=a<1&&d+1>=o?R[C]:A[C];I+=`
`}return e%2&&a>0?I.substring(0,I.length-e-1)+Array(e+1).join("\u2580"):I.substring(0,I.length-1)};return v.createASCII=function(a,f){if(a=a||1,a<2)return ar(f);a-=1,f=typeof f>"u"?a*2:f;var e=v.getModuleCount()*a+f*2,u=f,o=e-f,d,c,p,b,C=Array(a+1).join("\u2588\u2588"),A=Array(a+1).join("  "),R="",I="";for(d=0;d<e;d+=1){for(p=Math.floor((d-u)/a),I="",c=0;c<e;c+=1)b=1,u<=c&&c<o&&u<=d&&d<o&&v.isDark(p,Math.floor((c-u)/a))&&(b=0),I+=b?C:A;for(p=0;p<a;p+=1)R+=I+`
`}return R.substring(0,R.length-1)},v.renderTo2dContext=function(a,f){f=f||2;for(var e=v.getModuleCount(),u=0;u<e;u++)for(var o=0;o<e;o++)a.fillStyle=v.isDark(u,o)?"black":"white",a.fillRect(o*f,u*f,f,f)},v};P.stringToBytesFuncs={default:function(x){for(var w=[],g=0;g<x.length;g+=1){var l=x.charCodeAt(g);w.push(l&255)}return w}},P.stringToBytes=P.stringToBytesFuncs.default,P.createStringToBytes=function(x,w){var g=(function(){for(var n=rr(x),s=function(){var T=n.read();if(T==-1)throw"eof";return T},t=0,r={};;){var h=n.read();if(h==-1)break;var i=s(),v=s(),_=s(),B=String.fromCharCode(h<<8|i),y=v<<8|_;r[B]=y,t+=1}if(t!=w)throw t+" != "+w;return r})(),l=63;return function(n){for(var s=[],t=0;t<n.length;t+=1){var r=n.charCodeAt(t);if(r<128)s.push(r);else{var h=g[n.charAt(t)];typeof h=="number"?(h&255)==h?s.push(h):(s.push(h>>>8),s.push(h&255)):s.push(l)}}return s}};var D={MODE_NUMBER:1,MODE_ALPHA_NUM:2,MODE_8BIT_BYTE:4,MODE_KANJI:8},O={L:1,M:0,Q:3,H:2},L={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7},k=(function(){var x=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],w=1335,g=7973,l=21522,n={},s=function(t){for(var r=0;t!=0;)r+=1,t>>>=1;return r};return n.getBCHTypeInfo=function(t){for(var r=t<<10;s(r)-s(w)>=0;)r^=w<<s(r)-s(w);return(t<<10|r)^l},n.getBCHTypeNumber=function(t){for(var r=t<<12;s(r)-s(g)>=0;)r^=g<<s(r)-s(g);return t<<12|r},n.getPatternPosition=function(t){return x[t-1]},n.getMaskFunction=function(t){switch(t){case L.PATTERN000:return function(r,h){return(r+h)%2==0};case L.PATTERN001:return function(r,h){return r%2==0};case L.PATTERN010:return function(r,h){return h%3==0};case L.PATTERN011:return function(r,h){return(r+h)%3==0};case L.PATTERN100:return function(r,h){return(Math.floor(r/2)+Math.floor(h/3))%2==0};case L.PATTERN101:return function(r,h){return r*h%2+r*h%3==0};case L.PATTERN110:return function(r,h){return(r*h%2+r*h%3)%2==0};case L.PATTERN111:return function(r,h){return(r*h%3+(r+h)%2)%2==0};default:throw"bad maskPattern:"+t}},n.getErrorCorrectPolynomial=function(t){for(var r=K([1],0),h=0;h<t;h+=1)r=r.multiply(K([1,M.gexp(h)],0));return r},n.getLengthInBits=function(t,r){if(1<=r&&r<10)switch(t){case D.MODE_NUMBER:return 10;case D.MODE_ALPHA_NUM:return 9;case D.MODE_8BIT_BYTE:return 8;case D.MODE_KANJI:return 8;default:throw"mode:"+t}else if(r<27)switch(t){case D.MODE_NUMBER:return 12;case D.MODE_ALPHA_NUM:return 11;case D.MODE_8BIT_BYTE:return 16;case D.MODE_KANJI:return 10;default:throw"mode:"+t}else if(r<41)switch(t){case D.MODE_NUMBER:return 14;case D.MODE_ALPHA_NUM:return 13;case D.MODE_8BIT_BYTE:return 16;case D.MODE_KANJI:return 12;default:throw"mode:"+t}else throw"type:"+r},n.getLostPoint=function(t){for(var r=t.getModuleCount(),h=0,i=0;i<r;i+=1)for(var v=0;v<r;v+=1){for(var _=0,B=t.isDark(i,v),y=-1;y<=1;y+=1)if(!(i+y<0||r<=i+y))for(var T=-1;T<=1;T+=1)v+T<0||r<=v+T||y==0&&T==0||B==t.isDark(i+y,v+T)&&(_+=1);_>5&&(h+=3+_-5)}for(var i=0;i<r-1;i+=1)for(var v=0;v<r-1;v+=1){var E=0;t.isDark(i,v)&&(E+=1),t.isDark(i+1,v)&&(E+=1),t.isDark(i,v+1)&&(E+=1),t.isDark(i+1,v+1)&&(E+=1),(E==0||E==4)&&(h+=3)}for(var i=0;i<r;i+=1)for(var v=0;v<r-6;v+=1)t.isDark(i,v)&&!t.isDark(i,v+1)&&t.isDark(i,v+2)&&t.isDark(i,v+3)&&t.isDark(i,v+4)&&!t.isDark(i,v+5)&&t.isDark(i,v+6)&&(h+=40);for(var v=0;v<r;v+=1)for(var i=0;i<r-6;i+=1)t.isDark(i,v)&&!t.isDark(i+1,v)&&t.isDark(i+2,v)&&t.isDark(i+3,v)&&t.isDark(i+4,v)&&!t.isDark(i+5,v)&&t.isDark(i+6,v)&&(h+=40);for(var N=0,v=0;v<r;v+=1)for(var i=0;i<r;i+=1)t.isDark(i,v)&&(N+=1);var m=Math.abs(100*N/r/r-50)/5;return h+=m*10,h},n})(),M=(function(){for(var x=new Array(256),w=new Array(256),g=0;g<8;g+=1)x[g]=1<<g;for(var g=8;g<256;g+=1)x[g]=x[g-4]^x[g-5]^x[g-6]^x[g-8];for(var g=0;g<255;g+=1)w[x[g]]=g;var l={};return l.glog=function(n){if(n<1)throw"glog("+n+")";return w[n]},l.gexp=function(n){for(;n<0;)n+=255;for(;n>=256;)n-=255;return x[n]},l})();function K(x,w){if(typeof x.length>"u")throw x.length+"/"+w;var g=(function(){for(var n=0;n<x.length&&x[n]==0;)n+=1;for(var s=new Array(x.length-n+w),t=0;t<x.length-n;t+=1)s[t]=x[t+n];return s})(),l={};return l.getAt=function(n){return g[n]},l.getLength=function(){return g.length},l.multiply=function(n){for(var s=new Array(l.getLength()+n.getLength()-1),t=0;t<l.getLength();t+=1)for(var r=0;r<n.getLength();r+=1)s[t+r]^=M.gexp(M.glog(l.getAt(t))+M.glog(n.getAt(r)));return K(s,0)},l.mod=function(n){if(l.getLength()-n.getLength()<0)return l;for(var s=M.glog(l.getAt(0))-M.glog(n.getAt(0)),t=new Array(l.getLength()),r=0;r<l.getLength();r+=1)t[r]=l.getAt(r);for(var r=0;r<n.getLength();r+=1)t[r]^=M.gexp(M.glog(n.getAt(r))+s);return K(t,0).mod(n)},l}var Y=(function(){var x=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],w=function(n,s){var t={};return t.totalCount=n,t.dataCount=s,t},g={},l=function(n,s){switch(s){case O.L:return x[(n-1)*4+0];case O.M:return x[(n-1)*4+1];case O.Q:return x[(n-1)*4+2];case O.H:return x[(n-1)*4+3];default:return}};return g.getRSBlocks=function(n,s){var t=l(n,s);if(typeof t>"u")throw"bad rs block @ typeNumber:"+n+"/errorCorrectionLevel:"+s;for(var r=t.length/3,h=[],i=0;i<r;i+=1)for(var v=t[i*3+0],_=t[i*3+1],B=t[i*3+2],y=0;y<v;y+=1)h.push(w(_,B));return h},g})(),G=function(){var x=[],w=0,g={};return g.getBuffer=function(){return x},g.getAt=function(l){var n=Math.floor(l/8);return(x[n]>>>7-l%8&1)==1},g.put=function(l,n){for(var s=0;s<n;s+=1)g.putBit((l>>>n-s-1&1)==1)},g.getLengthInBits=function(){return w},g.putBit=function(l){var n=Math.floor(w/8);x.length<=n&&x.push(0),l&&(x[n]|=128>>>w%8),w+=1},g},$=function(x){var w=D.MODE_NUMBER,g=x,l={};l.getMode=function(){return w},l.getLength=function(t){return g.length},l.write=function(t){for(var r=g,h=0;h+2<r.length;)t.put(n(r.substring(h,h+3)),10),h+=3;h<r.length&&(r.length-h==1?t.put(n(r.substring(h,h+1)),4):r.length-h==2&&t.put(n(r.substring(h,h+2)),7))};var n=function(t){for(var r=0,h=0;h<t.length;h+=1)r=r*10+s(t.charAt(h));return r},s=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-48;throw"illegal char :"+t};return l},W=function(x){var w=D.MODE_ALPHA_NUM,g=x,l={};l.getMode=function(){return w},l.getLength=function(s){return g.length},l.write=function(s){for(var t=g,r=0;r+1<t.length;)s.put(n(t.charAt(r))*45+n(t.charAt(r+1)),11),r+=2;r<t.length&&s.put(n(t.charAt(r)),6)};var n=function(s){if("0"<=s&&s<="9")return s.charCodeAt(0)-48;if("A"<=s&&s<="Z")return s.charCodeAt(0)-65+10;switch(s){case" ":return 36;case"$":return 37;case"%":return 38;case"*":return 39;case"+":return 40;case"-":return 41;case".":return 42;case"/":return 43;case":":return 44;default:throw"illegal char :"+s}};return l},V=function(x){var w=D.MODE_8BIT_BYTE,g=x,l=P.stringToBytes(x),n={};return n.getMode=function(){return w},n.getLength=function(s){return l.length},n.write=function(s){for(var t=0;t<l.length;t+=1)s.put(l[t],8)},n},q=function(x){var w=D.MODE_KANJI,g=x,l=P.stringToBytesFuncs.SJIS;if(!l)throw"sjis not supported.";(function(t,r){var h=l(t);if(h.length!=2||(h[0]<<8|h[1])!=r)throw"sjis not supported."})("\u53CB",38726);var n=l(x),s={};return s.getMode=function(){return w},s.getLength=function(t){return~~(n.length/2)},s.write=function(t){for(var r=n,h=0;h+1<r.length;){var i=(255&r[h])<<8|255&r[h+1];if(33088<=i&&i<=40956)i-=33088;else if(57408<=i&&i<=60351)i-=49472;else throw"illegal char at "+(h+1)+"/"+i;i=(i>>>8&255)*192+(i&255),t.put(i,13),h+=2}if(h<r.length)throw"illegal char at "+(h+1)},s},j=function(){var x=[],w={};return w.writeByte=function(g){x.push(g&255)},w.writeShort=function(g){w.writeByte(g),w.writeByte(g>>>8)},w.writeBytes=function(g,l,n){l=l||0,n=n||g.length;for(var s=0;s<n;s+=1)w.writeByte(g[s+l])},w.writeString=function(g){for(var l=0;l<g.length;l+=1)w.writeByte(g.charCodeAt(l))},w.toByteArray=function(){return x},w.toString=function(){var g="";g+="[";for(var l=0;l<x.length;l+=1)l>0&&(g+=","),g+=x[l];return g+="]",g},w},z=function(){var x=0,w=0,g=0,l="",n={},s=function(r){l+=String.fromCharCode(t(r&63))},t=function(r){if(!(r<0)){if(r<26)return 65+r;if(r<52)return 97+(r-26);if(r<62)return 48+(r-52);if(r==62)return 43;if(r==63)return 47}throw"n:"+r};return n.writeByte=function(r){for(x=x<<8|r&255,w+=8,g+=1;w>=6;)s(x>>>w-6),w-=6},n.flush=function(){if(w>0&&(s(x<<6-w),x=0,w=0),g%3!=0)for(var r=3-g%3,h=0;h<r;h+=1)l+="="},n.toString=function(){return l},n},rr=function(x){var w=x,g=0,l=0,n=0,s={};s.read=function(){for(;n<8;){if(g>=w.length){if(n==0)return-1;throw"unexpected end of file./"+n}var r=w.charAt(g);if(g+=1,r=="=")return n=0,-1;if(r.match(/^\s$/))continue;l=l<<6|t(r.charCodeAt(0)),n+=6}var h=l>>>n-8&255;return n-=8,h};var t=function(r){if(65<=r&&r<=90)return r-65;if(97<=r&&r<=122)return r-97+26;if(48<=r&&r<=57)return r-48+52;if(r==43)return 62;if(r==47)return 63;throw"c:"+r};return s},tr=function(x,w){var g=x,l=w,n=new Array(x*w),s={};s.setPixel=function(i,v,_){n[v*g+i]=_},s.write=function(i){i.writeString("GIF87a"),i.writeShort(g),i.writeShort(l),i.writeByte(128),i.writeByte(0),i.writeByte(0),i.writeByte(0),i.writeByte(0),i.writeByte(0),i.writeByte(255),i.writeByte(255),i.writeByte(255),i.writeString(","),i.writeShort(0),i.writeShort(0),i.writeShort(g),i.writeShort(l),i.writeByte(0);var v=2,_=r(v);i.writeByte(v);for(var B=0;_.length-B>255;)i.writeByte(255),i.writeBytes(_,B,255),B+=255;i.writeByte(_.length-B),i.writeBytes(_,B,_.length-B),i.writeByte(0),i.writeString(";")};var t=function(i){var v=i,_=0,B=0,y={};return y.write=function(T,E){if(T>>>E)throw"length over";for(;_+E>=8;)v.writeByte(255&(T<<_|B)),E-=8-_,T>>>=8-_,B=0,_=0;B=T<<_|B,_=_+E},y.flush=function(){_>0&&v.writeByte(B)},y},r=function(i){for(var v=1<<i,_=(1<<i)+1,B=i+1,y=h(),T=0;T<v;T+=1)y.add(String.fromCharCode(T));y.add(String.fromCharCode(v)),y.add(String.fromCharCode(_));var E=j(),N=t(E);N.write(v,B);var m=0,U=String.fromCharCode(n[m]);for(m+=1;m<n.length;){var H=String.fromCharCode(n[m]);m+=1,y.contains(U+H)?U=U+H:(N.write(y.indexOf(U),B),y.size()<4095&&(y.size()==1<<B&&(B+=1),y.add(U+H)),U=H)}return N.write(y.indexOf(U),B),N.write(_,B),N.flush(),E.toByteArray()},h=function(){var i={},v=0,_={};return _.add=function(B){if(_.contains(B))throw"dup key:"+B;i[B]=v,v+=1},_.size=function(){return v},_.indexOf=function(B){return i[B]},_.contains=function(B){return typeof i[B]<"u"},_};return s},er=function(x,w,g){for(var l=tr(x,w),n=0;n<w;n+=1)for(var s=0;s<x;s+=1)l.setPixel(s,n,g(s,n));var t=j();l.write(t);for(var r=z(),h=t.toByteArray(),i=0;i<h.length;i+=1)r.writeByte(h[i]);return r.flush(),"data:image/gif;base64,"+r};return P})();(function(){qrcode.stringToBytesFuncs["UTF-8"]=function(P){function D(O){for(var L=[],k=0;k<O.length;k++){var M=O.charCodeAt(k);M<128?L.push(M):M<2048?L.push(192|M>>6,128|M&63):M<55296||M>=57344?L.push(224|M>>12,128|M>>6&63,128|M&63):(k++,M=65536+((M&1023)<<10|O.charCodeAt(k)&1023),L.push(240|M>>18,128|M>>12&63,128|M>>6&63,128|M&63))}return L}return D(P)}})(),(function(P){typeof define=="function"&&define.amd?define([],P):typeof exports=="object"&&(module.exports=P())})(function(){return qrcode});
