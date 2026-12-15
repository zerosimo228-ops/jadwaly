
/* سلسلة اليوم: أربع أسئلة من بنك الأسئلة، سؤال من كل مستوى بالترتيب سهل ← متوسط ← صعب ← ممتاز.
   بتكمل من مكانها لو التطبيق اتقفل، سلسلة واحدة كل يوم، ومفيش تكرار لحد ما مخزون المستوى يخلص. */
(function(){
  'use strict';
  var ST='jadwaly_ladder_v1', SEEN='jadwaly_ladder_seen_v1', DAY=86400000;
  var ORDER=['سهل','متوسط','صعب','ممتاز'];
  /* النقاط والمستوى: مفيش XP كان في التطبيق قبل كده، فده المصدر الوحيد للنقاط دلوقتي.
     الإجابة الصح بس هي اللي بتضيف، والمستويات الأصعب بتدي أكتر. */
  var XP='jadwaly_xp_v1';
  var LV=[{n:'مبتدئ',at:0},{n:'متعلم',at:40},{n:'متمرس',at:120},{n:'متقدم',at:260},{n:'متمكن',at:480}];
  var PTS={'سهل':2,'متوسط':3,'صعب':4,'ممتاز':5};
  function xp(){ var v=rd(XP,null); if(!v||typeof v!=='object') v={total:0,streak:{}}; if(!v.streak) v.streak={}; return v }
  function levelIdx(total){ var i=LV.length-1; while(i>0&&total<LV[i].at) i--; return i }
  /* سلسلة غلط على نفس المستوى بتنزّل المستوى اللي بيتعرض درجة، والنقاط مبتقلش */
  function standing(){
    var x=xp(), total=Number(x.total)||0, base=levelIdx(total);
    var st=Number(x.streak[ORDER[base]])||0;
    var shown=base;
    if(st>=2 && shown>0) shown=base-1;
    return {total:total, base:base, shown:shown, name:LV[shown].n, next:LV[shown+1]||null, need:LV[shown+1]?Math.max(0,LV[shown+1].at-total):0, down:shown<base};
  }
  function addPoints(lvl, ok){
    var x=xp();
    if(ok){ x.total=(Number(x.total)||0)+(PTS[lvl]||2); x.correct=(Number(x.correct)||0)+1; x.streak[lvl]=0; }
    else { x.streak[lvl]=(Number(x.streak[lvl])||0)+1; }
    wr(XP,x);
  }
  function statusHtml(){
    var s=standing(), x=localStorage.getItem(XP)!=null;
    var line='<p class="dq-note">مستواك: <b>'+s.name+'</b> · إجمالي النقاط: '+s.total+
      (s.next?(' — باقي '+s.need+' نقطة لمستوى '+s.next.n):' — أعلى مستوى')+
      (s.down?' (نزلت درجة بعد غلط متكرر)':'')+'</p>';
    return line;
  }
  function $(id){return document.getElementById(id)}
  function rd(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)); return v==null?d:v; }catch(e){ return d } }
  function wr(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)) }catch(e){} }
  function today(){ var d=new Date(); d.setHours(0,0,0,0); return d.getTime() }
  function key(){ return String(today()) }
  function profile(){ return rd('jadwaly_profile',{})||{} }
  function stage(){ var p=profile(); if(p.stage) return p.stage; if(p.system==='تعليم عالي') return 'جامعي'; return '' }
  function mySubjects(){
    var out=[], seen={}, i;
    function add(n){ n=String(n||'').trim(); if(n&&!seen[n]){ seen[n]=1; out.push(n) } }
    var subs=rd('jadwaly_subjects',[]);
    if(Array.isArray(subs)) subs.forEach(function(s){ add(typeof s==='string'?s:(s&&s.name)) });
    var les=rd('jadwaly_lessons',[]);
    if(Array.isArray(les)) les.forEach(function(l){ add(l&&l.subject) });
    return out;
  }
  function bank(){ var b=window.jadwalyBank; return (b&&b.items&&b.items.length)?b:null }
  function itemKey(it,bi){ return it[0]+'|'+it[1]+'|'+it[2]+'|'+String(it[3]).slice(0,40)+'|'+bi }

  /* بيختار أربع أسئلة: مستوى لكل سؤال، وبيوزّع المواد بالتناوب على اللي هو مضايفهم */
  function buildLadder(){
    var b=bank(); if(!b) return {err:'nobank'};
    var st=stage(), subs=mySubjects();
    var seen=rd(SEEN,[]); if(!Array.isArray(seen)) seen=[];
    var seenMap={}; seen.forEach(function(k){ seenMap[k]=1 });
    var pools={}, i, it;
    for(i=0;i<b.items.length;i++){
      it=b.items[i];
      var istage=b.stages[it[0]], isub=b.subjects[it[1]], ilevel=b.levels[it[2]];
      if(st && istage!==st) continue;
      if(subs.length && subs.indexOf(isub)<0) continue;
      (pools[ilevel]=pools[ilevel]||[]).push(i);
    }
    var picked=[], dry=[], usedSub={}, si=0;
    for(var lv=0; lv<ORDER.length; lv++){
      var name=ORDER[lv], pool=pools[name]||[];
      var fresh=pool.filter(function(idx){ return !seenMap[itemKey(b.items[idx],idx)] });
      if(!fresh.length){ dry.push(name); continue }
      /* يفضّل مادة لسه مجابتش سؤال في السلسلة دي */
      var pick=fresh.filter(function(idx){ return !usedSub[b.subjects[b.items[idx][1]]] })[0];
      if(pick==null) pick=fresh[0];
      usedSub[b.subjects[b.items[pick][1]]]=1;
      picked.push(pick);
    }
    if(!picked.length) return {err:'dry', stage:st, subjects:subs};
    return {items:picked, dry:dry, stage:st, subjects:subs};
  }

  function load(){
    var s=rd(ST,null);
    if(s && s.d===key() && Array.isArray(s.items) && s.items.length) return s;
    var built=buildLadder();
    if(built.err) return {d:key(), items:[], i:0, ans:[], err:built.err, stage:built.stage, subjects:built.subjects, dry:built.dry||[]};
    s={d:key(), items:built.items, i:0, ans:[], dry:built.dry||[]};
    wr(ST,s);
    return s;
  }
  function save(s){ wr(ST,s) }

  function isLatin(t){ t=String(t||''); return /[A-Za-z]/.test(t) && !/[\u0600-\u06FF]/.test(t) }
  function answerHtml(t){ var s=String(t==null?'':t); return isLatin(s)?('<bdi dir="ltr" style="unicode-bidi:isolate;display:inline-block">'+esc(s)+'</bdi>'):esc(s) }
  function blockDir(t){ return isLatin(t)?' dir="ltr" style="direction:ltr;text-align:left"':'' }
  function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]}) }

  function mount(){
    if($('jwLadder')) return;
    var q=$('jwDailyQ'); if(!q) return;
    var box=document.createElement('div'); box.id='jwLadder';
    q.parentNode.insertBefore(box,q.nextSibling);
    q.style.setProperty('display','none','important');
    render();
  }
  function render(){
    var box=$('jwLadder'); if(!box) return;
    var b=bank();
    if(!b){ box.innerHTML='<div class="dq-head"><span class="dq-title">🎯 سلسلة اليوم</span></div><p class="dq-note">بنك الأسئلة لسه بيتحمّل…</p>'; return }
    var s=load();
    if(s.err==='dry'){
      box.innerHTML='<div class="dq-head"><span class="dq-title">🎯 سلسلة اليوم</span></div>'+
        '<div class="dq-q">خلصت أسئلة مستواك في المواد اللي انت مضايفها</div>'+
        '<p class="dq-note">ضيف مواد تانية من إعداداتك، وبعدها هتلاقي أسئلة جديدة.</p>';
      return;
    }
    if(s.err==='nobank'){ box.innerHTML=''; return }
    var total=s.items.length, idx=s.i||0;
    var head='<div class="dq-head"><span class="dq-title">🎯 سلسلة اليوم</span>'+
      '<span class="dq-chip">'+(idx>=total?total:idx+1)+' من '+total+'</span>'+
      (s.dry&&s.dry.length?'<span class="dq-chip base">'+esc(s.dry.join(' · '))+' خلص</span>':'')+
      '</div>';
    if(idx>=total){
      var right=(s.ans||[]).filter(function(a){return a.ok}).length;
      box.innerHTML=head+'<div class="dq-done">خلصت سلسلة النهارده: '+right+' من 4</div>'+
        scoreHtml(s)+statusHtml()+'<p class="dq-note">سلسلة جديدة بكرة إن شاء الله.</p>';
      return;
    }
    var bi=s.items[idx], it=b.items[bi];
    var lvl=b.levels[it[2]], sub=b.subjects[it[1]];
    box.innerHTML=head+questionHtml(it,sub)+
      '<p class="dq-note">'+esc(sub)+' · '+esc(lvl)+'</p>'+
      scoreHtml(s)+
      statusHtml();
    Array.prototype.forEach.call(box.querySelectorAll('.jw-lad-opt'),function(btn){
      btn.addEventListener('click',function(){ answer(parseInt(btn.getAttribute('data-k'),10)) });
    });
  }
  function questionHtml(it,sub,selected){
    var latin=isLatin(it[3])||/^إنجليزي/.test(sub), review=Number.isInteger(selected);
    return '<div class="jw-lad-content"'+(latin?' dir="ltr" lang="en"':'')+'><div class="dq-q" dir="'+(latin?'ltr':'auto')+'">'+esc(it[3])+'</div><div class="dq-row" style="flex-wrap:wrap;gap:8px">'+it[4].map(function(o,k){
      return '<button type="button" class="jw-lad-opt" dir="'+(latin?'ltr':'auto')+'" data-k="'+k+'"'+(review?' disabled':'')+(review&&k===it[5]?' data-correct="1"':'')+(review&&k===selected?' data-selected="1"':'')+'>'+esc(o)+'</button>';
    }).join('')+'</div></div>';
  }
  function scoreHtml(s){
    var good=(s.ans||[]).filter(function(a){return a&&a.ok}).length;
    var earned=(s.ans||[]).reduce(function(sum,a,i){var it=bank().items[s.items[i]];return sum+(a&&a.ok&&it?(PTS[bank().levels[it[2]]]||0):0)},0);
    return '<p class="dq-note">النهارده: '+good+' من 4 صح · نقاط النهارده: '+earned+'</p>';
  }
  function answer(k){
    var b=bank(); if(!b) return;
    var s=load(); if(s.err) return;
    var idx=s.i||0; if(idx>=(s.items||[]).length) return;
    var bi=s.items[idx], it=b.items[bi];
    var ok=(k===it[5]);
    s.ans=s.ans||[]; s.ans[idx]={ok:ok,pick:k};
    s.i=idx+1;
    save(s);
    addPoints(b.levels[it[2]], ok);
    if(s.i>=(s.items||[]).length){
      try{
        var days=JSON.parse(localStorage.getItem('jadwaly_ladder_days')||'[]');
        if(!Array.isArray(days)) days=[];
        if(days.indexOf(s.d)<0){ days.push(s.d); localStorage.setItem('jadwaly_ladder_days',JSON.stringify(days)) }
      }catch(e){}
    }
    /* تسجيل إن السؤال اتقدّم عشان ميتكررش */
    var seen=rd(SEEN,[]); if(!Array.isArray(seen)) seen=[];
    var kk=itemKey(it,bi);
    if(seen.indexOf(kk)<0){ seen.push(kk); wr(SEEN,seen) }
    var box=$('jwLadder');
    if(box){
      box.innerHTML='<div class="dq-head"><span class="dq-title">🎯 سلسلة اليوم</span><span class="dq-chip">'+(s.i)+' من '+s.items.length+'</span></div>'+
        questionHtml(it,b.subjects[it[1]],k)+
        '<div class="dq-done">'+(ok?'صح ✓':'<span>الإجابة الصح:</span> '+answerHtml(it[4][it[5]]))+'</div>'+
        '<p class="dq-note"'+blockDir(it[6])+'>'+esc(it[6]||'')+'</p>'+
        scoreHtml(s)+
        statusHtml()+
        '<div class="dq-row"><button type="button" class="primary" id="jwLadNext">'+(s.i>=s.items.length?'شوف النتيجة':'السؤال اللي بعده')+'</button></div>';
      var nx=$('jwLadNext'); if(nx) nx.addEventListener('click',render);
    }
    try{ window.jadwalyMascot && window.jadwalyMascot.react && window.jadwalyMascot.react(s.items.length===4&&s.i===4?'celebrate':ok?'right':'wrong'); }catch(e){}
  }
  function boot(){
    mount();
    setTimeout(mount,0); setTimeout(mount,1500);
    window.addEventListener('jadwaly:bank-ready',function(){ render() });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
  window.jadwalyLadder={render:render,state:function(){return load()},reset:function(){ try{localStorage.removeItem(ST)}catch(e){} render() }};
})();
