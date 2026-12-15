
(function(){
  var doc=document, body=doc.body;
  var SVGNS='http://www.w3.org/2000/svg';
  function q(s,r){return (r||doc).querySelector(s)}
  function qa(s,r){return Array.prototype.slice.call((r||doc).querySelectorAll(s))}
  var DAYS=['السبت','الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];

  /* ============ 1. mascot states ============ */
  var SPARK='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l1.9 5.4 5.6 1.9-5.6 1.9L12 17.1l-1.9-5.4L4.5 9.8l5.6-1.9z"/></svg>';
  var stateTimer=null, clearTimer=null;
  function layer(){
    var bear=q('.jw-hero-bear'); if(!bear) return null;
    var l=q('.zg-layer',bear);
    if(!l){ l=doc.createElement('div'); l.className='zg-layer'; bear.appendChild(l); }
    return l;
  }
  function clearFx(){
    var l=layer(); if(!l) return;
    qa('.zg-spark,.zg-confetti,.zg-bubble',l).forEach(function(n){n.remove()});
  }
  function sparks(n){
    var l=layer(); if(!l) return;
    for(var i=0;i<n;i++){
      var s=doc.createElement('span'); s.className='zg-spark'; s.innerHTML=SPARK;
      var a=(Math.PI*2*i)/n + Math.random()*0.5, r=30+Math.random()*16;
      s.style.left=(50+Math.cos(a)*r*0.5)+'%';
      s.style.top=(55+Math.sin(a)*r*0.4)+'%';
      s.style.animationDelay=(i*60)+'ms';
      s.style.width=s.style.height=(9+Math.random()*7)+'px';
      l.appendChild(s);
    }
  }
  function confetti(n){
    var l=layer(); if(!l) return;
    var cols=['#FFD76E','#7B6CF0','#57D6A8','#FF9DB6','#8FD3FF'];
    for(var i=0;i<n;i++){
      var c=doc.createElement('span'); c.className='zg-confetti';
      c.style.background=cols[i%cols.length];
      c.style.setProperty('--dx',(Math.random()*120-70)+'px');
      c.style.setProperty('--dy',(90+Math.random()*90)+'px');
      c.style.setProperty('--rot',(Math.random()*720-360)+'deg');
      c.style.animationDelay=(Math.random()*260)+'ms';
      l.appendChild(c);
    }
  }
  function bubble(){
    var l=layer(); if(!l) return;
    var b=doc.createElement('div'); b.className='zg-bubble';
    b.innerHTML='<i></i><i></i><i></i>';
    l.appendChild(b);
  }
  window.zaghloolState=function(name,ms){
    clearTimeout(stateTimer); clearTimeout(clearTimer);
    clearFx();
    if(!name){ body.removeAttribute('data-zg'); return; }
    body.setAttribute('data-zg',name);
    if(name==='happy') sparks(5);
    if(name==='thinking') bubble();
    if(name==='celebrate'){ sparks(7); confetti(12); }
    var dur=ms||(name==='celebrate'?2400:name==='thinking'?1500:1200);
    stateTimer=setTimeout(function(){
      clearFx();
      clearTimer=setTimeout(function(){ body.removeAttribute('data-zg'); },120);
    },dur);
  };

  /* ============ 2. planner empty icon -> SVG ============ */
  var PLAN_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.4" y="5.2" width="17.2" height="15.4" rx="3.4"/><path d="M8 3.2v3.6M16 3.2v3.6M3.4 10.2h17.2"/><path d="M12 13.4v2.8l2.1 1.2"/></svg>';
  function fixPlannerIcon(){
    qa('.planner-empty .pe-icon').forEach(function(el){
      if(el.getAttribute('data-svg')==='1') return;
      el.innerHTML=PLAN_ICON; el.setAttribute('data-svg','1');
    });
  }
  var mo1=new MutationObserver(function(){ fixPlannerIcon(); });
  mo1.observe(doc.body,{childList:true,subtree:true});
  fixPlannerIcon();

  /* ============ 3. task tick + mascot reaction ============ */
  doc.addEventListener('change',function(e){
    var cb=e.target;
    if(!cb||cb.type!=='checkbox') return;
    if(!cb.closest('#studyList')) return;
    var row=cb.closest('.list-item');
    if(row){ row.classList.remove('done-now'); void row.offsetWidth; row.classList.add('done-now'); setTimeout(function(){row.classList.remove('done-now')},700); }
    if(cb.checked){
      var all=qa('#studyList input[type=checkbox]');
      var allDone=all.length>0&&all.every(function(x){return x.checked});
      window.zaghloolState(allDone?'celebrate':'happy');
    }
  },true);

  /* planner generate -> thinking, then happy */
  doc.addEventListener('click',function(e){
    var b=e.target.closest && e.target.closest('#generatePlan,.planner-empty button');
    if(!b) return;
    window.zaghloolState('thinking',1100);
    setTimeout(function(){ window.zaghloolState('happy',1000); },1200);
  },true);

  /* ============ 4. home day pager + swipe ============ */
  function todayIdx(){
    var t=q('#weekGrid .day.today');
    if(t){ var all=qa('#weekGrid .day'); var i=all.indexOf(t); if(i>=0) return i; }
    return (new Date().getDay()+1)%7;
  }
  var dayOff=0;
  function paintDay(){
    var box=q('#todayLessons'); if(!box) return;
    var d=(todayIdx()+dayOff+7)%7;
    var L=(function(){try{var a=Array.isArray(window.lessons)?window.lessons:JSON.parse(localStorage.getItem('jadwaly_lessons')||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}})();
    var list=L.filter(function(x){return Number(x.day)===d}).sort(function(a,b){return String(a.start).localeCompare(String(b.start))});
    var escTxt=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
    var card=(typeof lessonCard==='function')?lessonCard:function(l){return '<div class="lesson"><b>'+escTxt(l.subject)+'</b></div>'};
    box.innerHTML=list.length?list.map(card).join(''):'<div class="empty">'+(dayOff===0?'مفيش دروس النهارده':'مفيش دروس يوم '+DAYS[d])+'</div>';
    var h=q('#jwDayPanelTitle'); if(h) h.textContent=dayOff===0?'دروس النهارده':'دروس '+DAYS[d];
    var lab=q('#jwDayLabel'); if(lab) lab.textContent=DAYS[d];
    qa('.jw-daypager button').forEach(function(b){
      var dir=Number(b.dataset.dir);
      b.disabled = (dayOff===0&&dir>0) || (dayOff===-6&&dir<0);
    });
  }
  function buildPager(){
    var box=q('#todayLessons'); if(!box||box.dataset.pager==='1') return;
    var panel=box.closest('.panel'); if(!panel) return;
    var head=q('.panel-head',panel); if(!head) return;
    var h=q('h2',head); if(h){ h.id='jwDayPanelTitle'; }
    var wrap=doc.createElement('div'); wrap.className='jw-daypager';
    wrap.innerHTML='<button type="button" data-dir="-1" aria-label="اليوم السابق"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6l6 6-6 6"/></svg></button>'
      +'<span id="jwDayLabel">'+DAYS[todayIdx()]+'</span>'
      +'<button type="button" data-dir="1" aria-label="اليوم التالي"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6l-6 6 6 6"/></svg></button>';
    head.appendChild(wrap);
    wrap.addEventListener('click',function(e){
      var b=e.target.closest('button'); if(!b) return;
      dayOff=Math.max(-6,Math.min(6,dayOff+Number(b.dataset.dir)));
      paintDay();
    });
    box.dataset.pager='1';
    var sx=null,sy=null;
    panel.addEventListener('touchstart',function(e){ if(e.touches.length!==1) return; sx=e.touches[0].clientX; sy=e.touches[0].clientY; },{passive:true});
    panel.addEventListener('touchend',function(e){
      if(sx===null) return;
      var t=e.changedTouches[0]; var dx=t.clientX-sx, dy=t.clientY-sy;
      sx=null; if(Math.abs(dx)<48||Math.abs(dx)<Math.abs(dy)*1.6) return;
      dayOff=Math.max(-6,Math.min(6,dayOff+(dx>0?-1:1)));
      paintDay();
    },{passive:true});
  }
  function refreshHome(){
    buildPager();
    if(q('#todayLessons')&&q('#todayLessons').dataset.pager==='1') paintDay();
  }
  var mo2=new MutationObserver(function(){ buildPager(); });
  mo2.observe(doc.body,{childList:true,subtree:true});
  doc.addEventListener('click',function(e){
    var t=e.target.closest&&e.target.closest('[data-tab]');
    if(t&&t.dataset.tab==='home'){ dayOff=0; setTimeout(refreshHome,60); }
  },true);
  setTimeout(refreshHome,600);

  /* ============ 5. onboarding ============ */
  function onboard(){ return; /* replaced by the first-run flow */
    if(localStorage.getItem('jadwaly_onboard_v2')==='1') return;
    if(doc.getElementById('jwOnboard')) return;
    var wel=doc.getElementById('welcomeScreen');
    if(wel) wel.style.display='none';
    var el=doc.createElement('div'); el.id='jwOnboard';
    el.innerHTML=
      '<div class="jw-ob-card">'+
        '<div class="jw-ob-step" data-step="0">'+
          '<div class="jw-ob-art"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="M8 14h3M13.5 14h3M8 17.5h3"/></svg></div>'+
          '<div class="jw-ob-kicker">أهلاً بيك في جدولي بلس</div>'+
          '<h2 class="jw-ob-title">وقتك هيبقى مرتّب في دقيقتين</h2>'+
          '<p class="jw-ob-text">مش محتاج تحفظ حاجة. زغلول معاك خطوة بخطوة.</p>'+
          '<div class="jw-ob-list">'+
            '<div><svg class="jw-dot" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="7"/></svg>دروسك ومواعيدك في جدول واحد</div>'+
            '<div><svg class="jw-dot" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="7"/></svg>مهام صغيرة تخلصها واحدة واحدة</div>'+
            '<div><svg class="jw-dot" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="7"/></svg>خطة مذاكرة توزّع وقتك لوحدها</div>'+
          '</div>'+
        '</div>'+
        '<div class="jw-ob-step" data-step="1" hidden>'+
          '<div class="jw-ob-art"><img src="zaghlool-character.png" alt="زغلول"></div>'+
          '<div class="jw-ob-kicker">زغلول رفيقك</div>'+
          '<h2 class="jw-ob-title">زغلول بيشجّعك ومش بيغطّي حاجة</h2>'+
          '<p class="jw-ob-text">بيظهر تحت في مكانه لوحده. علّم على مهمة، وشوف رد فعله.</p>'+
          '<div class="jw-ob-list">'+
            '<div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 8v4.5l3 1.8"/></svg>يفكّرك بمواعيدك قبلها</div>'+
            '<div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 6.4 6.4 2.6-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6z"/></svg>يحتفل معاك لما تخلص</div>'+
          '</div>'+
        '</div>'+
        '<div class="jw-ob-step" data-step="2" hidden>'+
          '<div class="jw-ob-art"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3.2v5.1c0 4.3-2.9 7.7-7 9.7-4.1-2-7-5.4-7-9.7V6.2z"/><path d="M8.6 12.2l2.4 2.4 4.4-4.6"/></svg></div>'+
          '<div class="jw-ob-kicker">جاهز تبدأ</div>'+
          '<h2 class="jw-ob-title">بياناتك محفوظة على جهازك</h2>'+
          '<p class="jw-ob-text">التطبيق بيشتغل من غير إنترنت، وتقدر تثبّته على الموبايل أو الكمبيوتر من نفس الصفحة.</p>'+
        '</div>'+
        '<div class="jw-ob-dots"><i class="on"></i><i></i><i></i></div>'+
        '<button type="button" class="jw-ob-next" id="jwObNext">يلا نبدأ</button>'+
        '<button type="button" class="jw-ob-skip" id="jwObSkip">تخطّي التعريف</button>'+
      '</div>';
    doc.body.appendChild(el);
    var step=0, steps=qa('.jw-ob-step',el), dots=qa('.jw-ob-dots i',el);
    function paint(){
      steps.forEach(function(s,i){ s.hidden = i!==step; });
      dots.forEach(function(d,i){ d.classList.toggle('on',i===step); });
      q('#jwObNext',el).textContent = step===steps.length-1?'ابدأ الاستخدام':'التالي';
      q('#jwObSkip',el).style.display = step===steps.length-1?'none':'';
    }
    function finish(){
      localStorage.setItem('jadwaly_onboard_v2','1');
      el.style.transition='opacity .3s ease'; el.style.opacity='0';
      setTimeout(function(){ el.remove(); },320);
      var en=doc.getElementById('enterApp'); if(en) en.click();
      window.zaghloolState&&window.zaghloolState('happy',1200);
    }
    q('#jwObNext',el).addEventListener('click',function(){ if(step<steps.length-1){ step++; paint(); } else { finish(); } });
    q('#jwObSkip',el).addEventListener('click',finish);
    paint();
  }
  if(doc.readyState==='loading') doc.addEventListener('DOMContentLoaded',onboard); else onboard();

  /* ============ 5b. stats strip label ============ */
  function fixFree(){
    var sEl=doc.getElementById('statFree'); if(!sEl) return;
    var t=(sEl.textContent||'').trim();
    var lab=sEl.parentElement? sEl.parentElement.querySelector('span'):null;
    var m=t.match(/^(\d+)\s*س/);
    if(m){ if(sEl.textContent!==m[1]+' ساعة') sEl.textContent=m[1]+' ساعة'; if(lab&&lab.textContent.indexOf('تقريبًا')<0) lab.textContent='وقت فراغ تقريبًا'; }
    else if(t==='اليوم فاضي'){ sEl.textContent='—'; if(lab) lab.textContent='وقت فراغ'; }
  }
  var mo3=new MutationObserver(fixFree);
  function watchFree(){ var el=doc.getElementById('statFree'); if(el&&!el.dataset.w){ el.dataset.w='1'; mo3.observe(el,{childList:true,characterData:true,subtree:true}); } }
  watchFree(); setTimeout(watchFree,600); setTimeout(fixFree,900);

  /* ============ 6. tidy placeholder copy ============ */
  function tidyCopy(){
    var a=doc.getElementById('newSubject'); if(a) a.placeholder='مثلاً: الكيمياء';
    var b=doc.getElementById('subjectGoal'); if(b) b.placeholder='مثلاً: مراجعة الباب الأول';
    var c=doc.getElementById('studySubject'); if(c) c.placeholder='المادة';
    var d=doc.getElementById('teacher'); if(d) d.placeholder='اسم المدرس';
  }
  if(doc.readyState==='loading') doc.addEventListener('DOMContentLoaded',tidyCopy); else tidyCopy();
})();
