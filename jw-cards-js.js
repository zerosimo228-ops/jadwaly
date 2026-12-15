
/* ================= بطاقات المراجعة =================
   بيانات البطاقات في المفتاح jadwaly_cards (بيتزامن مع حساب الطالب زي باقي بياناته).
   كل حاجة تانية هنا محلية: مفيش أي اعتماد على بلوكات تانية في الصفحة. */
(function(){
  'use strict';
  var KEY='jadwaly_cards', DAY=86400000, STEPS=[0,1,3,7,16,35], MAX_SESSION=30;
  var editing=null, queue=[], qi=0, stats={good:0,mid:0,again:0}, reviewing=false, repeats=0;
  function $(id){return document.getElementById(id)}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function load(){try{var v=JSON.parse(localStorage.getItem(KEY)||'[]');if(!Array.isArray(v))return [];return v.filter(function(c){return c&&c.q&&c.a})}catch(e){return []}}
  function save(list){try{localStorage.setItem(KEY,JSON.stringify(list))}catch(e){}try{window.jadwalyCloudScheduleSave&&window.jadwalyCloudScheduleSave()}catch(e){}}
  function midnight(ms){var d=new Date(ms||Date.now());d.setHours(0,0,0,0);return d.getTime()}
  function uid(){return 'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
  function dueList(list){var end=midnight()+DAY-1;return list.filter(function(c){return (Number(c.due)||0)<=end}).sort(function(a,b){return (Number(a.due)||0)-(Number(b.due)||0)||(Number(a.box)||0)-(Number(b.box)||0)})}
  function dueText(c){
    var d=midnight(Number(c.due)||0), t=midnight(), diff=Math.round((d-t)/DAY);
    if(diff<0) return 'متأخرة '+(-diff)+' يوم';
    if(diff===0) return 'النهارده';
    if(diff===1) return 'بكرة';
    if(diff===2) return 'بعد يومين';
    return 'بعد '+diff+' يوم';
  }
  function isDue(c){return (Number(c.due)||0)<=midnight()+DAY-1}
  function subjects(){
    var out=[], seen={};
    function add(v){v=String(v||'').trim();if(!v)return;var k=v.toLowerCase();if(seen[k])return;seen[k]=1;out.push(v)}
    ['jadwaly_subjects','jadwaly_lessons','jadwaly_grades','jadwaly_exams'].forEach(function(k){
      try{JSON.parse(localStorage.getItem(k)||'[]').forEach(function(x){add(x&&(x.name||x.subject))})}catch(e){}
    });
    load().forEach(function(c){add(c.sub)});
    return out;
  }
  function fillSubjects(){
    var dl=$('jwCardSubjects'); if(!dl) return;
    dl.innerHTML=subjects().map(function(s){return '<option value="'+esc(s)+'"></option>'}).join('');
  }
  function renderList(){
    var box=$('jwCardsList'); if(!box) return;
    var list=load();
    var cnt=$('jwCardsCount'); if(cnt) cnt.textContent=list.length?list.length+' بطاقة':'0 بطاقة';
    if(!list.length){
      box.innerHTML='<div class="jw-cards-empty"><b>مفيش بطاقات لسه</b>افتح الدرس اللي ذاكرته النهارده، وطلّع منه سؤال واحد. سؤال واحد صغير النهارده أحسن من مراجعة كله ليلة الامتحان.</div>';
      return;
    }
    var sorted=list.slice().sort(function(a,b){return (Number(a.due)||0)-(Number(b.due)||0)});
    box.innerHTML=sorted.map(function(c){
      return '<div class="jw-card-row"><div><b>'+esc(c.q)+'</b><small>'+esc(String(c.a).slice(0,90))+(String(c.a).length>90?'…':'')+'</small></div>'+
        '<div class="jw-card-side"><span class="jw-card-due'+(isDue(c)?' now':'')+'">'+dueText(c)+'</span>'+
        '<button class="mini" type="button" data-jw-edit="'+esc(c.id)+'">عدّل</button>'+
        '<button class="mini delete" type="button" data-jw-del="'+esc(c.id)+'">امسح</button></div></div>';
    }).join('');
  }
  function renderHero(){
    var list=load(), due=dueList(list);
    var t=$('jwCardsDueTitle'), s=$('jwCardsDueSub'), n=$('jwCardsDueNum'), b=$('jwCardsStart');
    if(n) n.textContent=String(due.length);
    if(!list.length){
      if(t) t.textContent='لسه مفيش بطاقات';
      if(s) s.textContent='أول بطاقة بتفرق أكتر من عشر صفحات مذاكرة: سؤال واحد من درس النهارده.';
      if(b) b.disabled=true;
    } else if(!due.length){
      if(t) t.textContent='خلصت مراجعة النهارده 👌';
      if(s) s.textContent='مفيش بطاقة مستنية. أقرب مراجعة '+dueText(list.slice().sort(function(a,b){return (Number(a.due)||0)-(Number(b.due)||0)})[0])+'.';
      if(b) b.disabled=true;
    } else {
      if(t) t.textContent=due.length===1?'بطاقة واحدة مستنياك':'فيه '+due.length+' بطاقة مستنياك';
      if(s) s.textContent='خدهم واحدة واحدة. اللي تعرفه بيرجع بعد أسبوع، واللي بتنساه بيرجعلك تاني.';
      if(b) b.disabled=false;
    }
  }
  function render(){renderHero();renderList();fillSubjects()}
  window.jadwalyCardsDue=function(){try{return dueList(load()).length}catch(e){return 0}};

  /* ---------------------------- المراجعة ---------------------------- */
  function startReview(){
    var list=load(), due=dueList(list);
    if(!due.length) return;
    queue=due.slice(0,MAX_SESSION).map(function(c){return c.id});
    qi=0; stats={good:0,mid:0,again:0}; repeats=0; reviewing=true;
    var rv=$('jwCardsReview'); if(rv){rv.hidden=false}
    var done=$('jwRvDone'); if(done) done.hidden=true;
    var body=$('jwRvBody'); if(body) body.hidden=false;
    paint();
    try{rv.scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}
  }
  function paint(){
    var list=load(), c=null;
    for(var i=0;i<list.length;i++){if(list[i].id===queue[qi]){c=list[i];break}}
    if(!c){ finish(); return; }
    var q=$('jwRvQ'), a=$('jwRvA'), sub=$('jwRvSubject'), show=$('jwRvShowRow'), gr=$('jwRvGrades');
    if(q) q.textContent=c.q;
    if(a){a.textContent=c.a;a.hidden=true}
    if(sub){sub.textContent=c.sub||'بطاقة';sub.hidden=!c.sub}
    if(show) show.hidden=false;
    if(gr) gr.hidden=true;
    var p=$('jwRvProgress'); if(p) p.textContent='بطاقة '+(qi+1)+' من '+queue.length;
    var bar=$('jwRvBar'); if(bar) bar.style.width=Math.round((qi/queue.length)*100)+'%';
    var hint=$('jwRvHint'); if(hint) hint.hidden=false;
  }
  function reveal(){
    var a=$('jwRvA'), show=$('jwRvShowRow'), gr=$('jwRvGrades');
    if(a) a.hidden=false;
    if(show) show.hidden=true;
    if(gr) gr.hidden=false;
  }
  function grade(g){
    var list=load(), idx=-1;
    for(var i=0;i<list.length;i++){if(list[i].id===queue[qi]){idx=i;break}}
    if(idx<0){qi++;paint();return}
    var c=list[idx];
    c.seen=(Number(c.seen)||0)+1;
    if(g==='good'){
      c.ok=(Number(c.ok)||0)+1;
      c.box=Math.min(5,(Number(c.box)||0)+1);
      c.due=midnight()+STEPS[c.box]*DAY;
      stats.good++;
    } else if(g==='mid'){
      c.no=(Number(c.no)||0)+1;
      c.box=Math.max(1,Math.min(Number(c.box)||0,2));
      c.due=midnight()+DAY;
      stats.mid++;
    } else {
      c.no=(Number(c.no)||0)+1;
      c.box=0; c.due=midnight();
      stats.again++;
      if(repeats<12){ queue.push(c.id); repeats++; }
    }
    c.at=Date.now();
    save(list);
    qi++;
    if(qi>=queue.length) finish(); else paint();
    var bar=$('jwRvBar'); if(bar) bar.style.width=Math.round((qi/queue.length)*100)+'%';
  }
  function finish(){
    reviewing=false;
    var body=$('jwRvBody'), done=$('jwRvDone'), p=$('jwRvProgress'), bar=$('jwRvBar'), hint=$('jwRvHint');
    if(body) body.hidden=true;
    if(p) p.textContent='خلصت';
    if(bar) bar.style.width='100%';
    if(hint) hint.hidden=true;
    var left=dueList(load()).length;
    if(done){
      done.hidden=false;
      done.innerHTML='<div class="jw-rv-done"><b>خلصت '+(stats.good+stats.mid+stats.again)+' إجابة</b>'+
        '<p>عرفتها: '+stats.good+' · مش متأكد: '+stats.mid+' · نسيتها: '+stats.again+'<br>'+
        (left?'فاضل '+left+' بطاقة مستنية النهارده.':'مفيش حاجة مستنية تاني النهارده.')+'</p>'+
        '<div class="tool-row"><button class="primary" type="button" id="jwRvAgain">راجع الفاضل</button><button class="secondary" type="button" id="jwRvDone2">تمام</button></div></div>';
      var again=$('jwRvAgain'); if(again) again.onclick=function(){var d=dueList(load());if(d.length){startReview()}else{closeReview()}};
      var ok=$('jwRvDone2'); if(ok) ok.onclick=closeReview;
    }
    renderHero(); renderList();
  }
  function closeReview(){
    reviewing=false; queue=[]; qi=0;
    var rv=$('jwCardsReview'); if(rv) rv.hidden=true;
    renderHero();
  }

  /* ---------------------------- الإضافة والتعديل ---------------------------- */
  function resetForm(){
    editing=null;
    var f=$('jwCardForm'); if(f) f.reset();
    var id=$('jwCardId'); if(id) id.value='';
    var c=$('jwCardCancel'); if(c) c.hidden=true;
    var b=$('jwCardSave'); if(b) b.textContent='حفظ البطاقة';
  }
  function editCard(id){
    var list=load(), c=null;
    for(var i=0;i<list.length;i++){if(list[i].id===id){c=list[i];break}}
    if(!c) return;
    editing=id;
    $('jwCardQ').value=c.q; $('jwCardA').value=c.a||''; $('jwCardSub').value=c.sub||'';
    $('jwCardId').value=id;
    $('jwCardCancel').hidden=false;
    $('jwCardSave').textContent='حفظ التعديل';
    try{$('jwCardsAddPanel').scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}
    $('jwCardQ').focus();
  }
  function delCard(id){
    if(!window.confirm('تمسح البطاقة دي؟ مش هترجع.')) return;
    var list=load().filter(function(c){return c.id!==id});
    save(list); render();
  }
  function wire(){
    var form=$('jwCardForm');
    if(form) form.addEventListener('submit',function(e){
      e.preventDefault();
      var q=String($('jwCardQ').value||'').trim(), a=String($('jwCardA').value||'').trim(), sub=String($('jwCardSub').value||'').trim();
      if(!q||!a) return;
      var list=load();
      if(editing){
        for(var i=0;i<list.length;i++){if(list[i].id===editing){list[i].q=q;list[i].a=a;list[i].sub=sub;list[i].at=Date.now()}}
      } else {
        list.push({id:uid(),q:q,a:a,sub:sub,box:0,due:midnight(),seen:0,ok:0,no:0,at:Date.now()});
      }
      save(list); resetForm(); render();
      var t=$('jwCardsDueTitle');
      if(t&&!editing){t.textContent='البطاقة اتحفظت ✅';}
    });
    var cancel=$('jwCardCancel'); if(cancel) cancel.onclick=resetForm;
    var start=$('jwCardsStart'); if(start) start.onclick=startReview;
    var jump=$('jwCardsJump'); if(jump) jump.onclick=function(){try{$('jwCardsAddPanel').scrollIntoView({block:'start',behavior:'smooth'})}catch(e){};var q=$('jwCardQ');if(q)q.focus()};
    var close=$('jwRvClose'); if(close) close.onclick=closeReview;
    var show=$('jwRvShow'); if(show) show.onclick=reveal;
    var gr=$('jwRvGrades');
    if(gr) gr.addEventListener('click',function(e){
      var b=e.target.closest?e.target.closest('[data-jw-grade]'):null;
      if(b) grade(b.getAttribute('data-jw-grade'));
    });
    document.addEventListener('click',function(e){
      var t=e.target.closest?e.target.closest('[data-tab="cards"]'):null;
      if(t) setTimeout(render,60);
    },true);
    var list=$('jwCardsList');
    if(list) list.addEventListener('click',function(e){
      var t=e.target.closest?e.target.closest('[data-jw-del],[data-jw-edit]'):null;
      if(!t) return;
      if(t.hasAttribute('data-jw-del')) delCard(t.getAttribute('data-jw-del'));
      else editCard(t.getAttribute('data-jw-edit'));
    });
    document.addEventListener('keydown',function(e){
      if(!reviewing) return;
      if(e.key==='Escape'){closeReview();return}
      var tg=e.target;
      if(tg&&/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName||'')) return;
      if(e.key===' '||e.key==='Enter'){
        var a=$('jwRvA');
        if(a&&a.hidden){e.preventDefault();reveal()}
      }
    });
  }
  function boot(){ wire(); render(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
  window.addEventListener('focus',function(){ if(!reviewing) renderHero(); });
  window.jadwalyCardsRender=render;
})();
