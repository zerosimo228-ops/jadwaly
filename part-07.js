
/* Planner: keep the day's schedule above the settings, fold the settings, and give
   an empty day a real state with one clear action. Presentation only. */
(function(){
  var planner = document.getElementById('planner');
  if (!planner) return;
  var panels = planner.querySelectorAll(':scope > .panel');
  if (panels.length >= 2) {
    panels[0].classList.add('planner-settings');
    panels[1].classList.add('planner-schedule');
    var box = panels[0].querySelector('.form-grid');
    if (box && !panels[0].querySelector('.planner-fold')) {
      var fold = document.createElement('details');
      fold.className = 'planner-fold';
      var sum = document.createElement('summary');
      sum.textContent = 'إعدادات الجدول · الوقت وعدد الجلسات';
      var body = document.createElement('div');
      body.className = 'fold-body';
      panels[0].insertBefore(fold, box);
      fold.appendChild(sum);
      body.appendChild(box);
      fold.appendChild(body);
    }
  }
  var timeline = document.getElementById('planTimeline');
  var summary = document.getElementById('planSummary');
  if (!timeline) return;

  function paintEmpty() {
    var empty = timeline.querySelectorAll('.plan-row').length === 0;
    planner.classList.toggle('empty-day', empty);
    var old = timeline.querySelector('.planner-empty');
    if (!empty) { if (old) old.remove(); return; }
    if (old) return;
    timeline.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'planner-empty';
    box.innerHTML = '<div class="pe-icon">🌤️</div><b>اليوم فاضي</b>' +
      '<p>مفيش جلسات مذاكرة لليوم ده لسه. اضغط الزرار وهنوزّع موادك على وقتك في ثانية.</p>' +
      '<button class="primary" type="button">أنشئ جدول اليوم</button>';
    box.querySelector('button').addEventListener('click', function(){
      var g = document.getElementById('generatePlan');
      if (g) { g.click(); }
    });
    timeline.appendChild(box);
    if (summary && !summary.textContent.trim()) summary.textContent = '';
  }

  new MutationObserver(paintEmpty).observe(timeline, { childList: true, subtree: false });
  document.addEventListener('click', function(){ setTimeout(paintEmpty, 60); }, true);
  setTimeout(paintEmpty, 300);
  paintEmpty();
})();
