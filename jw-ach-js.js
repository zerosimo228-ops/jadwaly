
/* إنجازات: كل واحدة ليها شرط واضح من حاجة التطبيق سجّلها فعلًا، ومفيش إنجاز بيتفتح بمجرد فتح الموقع. */
(function(){
  'use strict';
  var LD='jadwaly_ladder_days';
  function $(id){return document.getElementById(id)}
  function rd(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)); return v==null?d:v }catch(e){ return d } }
  function arr(k){ var v=rd(k,[]); return Array.isArray(v)?v:[] }
  function num(v){ v=Number(v); return isFinite(v)?v:0 }
  function dayKey(ms){ var d=new Date(ms); d.setHours(0,0,0,0); return String(d.getTime()) }
  function consecutiveDays(){
    var days=arr(LD).map(Number).filter(function(n){return isFinite(n)&&n>0}).sort(function(a,b){return a-b});
    if(!days.length) return 0;
    var best=1, run=1, i;
    for(i=1;i<days.length;i++){
      if(days[i]-days[i-1]===86400000) run++; else if(days[i]!==days[i-1]) run=1;
      if(run>best) best=run;
    }
    return best;
  }
  function data(){
    var xp=rd('jadwaly_xp_v1',{})||{};
    return {
      lessons: arr('jadwaly_lessons').length,
      exams: arr('jadwaly_exams').length,
      grades: arr('jadwaly_grades').length,
      ladderDays: arr(LD).length,
      streakDays: consecutiveDays(),
      correct: num(xp.correct),
      total: num(xp.total)
    };
  }
  /* الشرط بيرجّع {ok, need} عشان المودال يقول محتاج إيه */
  var LIST=[
    {id:'first-lesson', n:'أول درس', d:'تسجّل أول حصة في جدولك', need:'سجّل درس واحد', ok:function(v){return v.lessons>=1}},
    {id:'first-exam', n:'أول امتحان', d:'تسجّل أول امتحان وتاريخه', need:'سجّل امتحان واحد', ok:function(v){return v.exams>=1}},
    {id:'first-grade', n:'أول درجة', d:'تسجّل أول درجة في «درجاتي»', need:'سجّل درجة واحدة', ok:function(v){return v.grades>=1}},
    {id:'ladder-1', n:'سلسلة كاملة', d:'تخلّص سلسلة أسئلة اليوم الأربعة', need:'كمّل سلسلة يوم واحد', ok:function(v){return v.ladderDays>=1}},
    {id:'ladder-3', n:'ثلاثة أيام ورا بعض', d:'تخلّص سلسلة اليوم في ٣ أيام متتابعة', need:'٣ سلاسل في أيام متتابعة (عندك '+consecutiveDays()+')', ok:function(v){return v.streakDays>=3}},
    {id:'ladder-7', n:'أسبوع كامل', d:'تخلّص سلسلة اليوم ٧ أيام متتابعة', need:'٧ سلاسل في أيام متتابعة (عندك '+consecutiveDays()+')', ok:function(v){return v.streakDays>=7}},
    {id:'correct-20', n:'٢٠ إجابة صح', d:'تجاوب ٢٠ سؤال صح في السلاسل', need:'٢٠ إجابة صح', ok:function(v){return v.correct>=20}},
    {id:'correct-100', n:'١٠٠ إجابة صح', d:'تجاوب ١٠٠ سؤال صح في السلاسل', need:'١٠٠ إجابة صح', ok:function(v){return v.correct>=100}},
    {id:'level-up', n:'أول ترقية', d:'توصل مستوى «متعلم» في نقاطك', need:'٤٠ نقطة', ok:function(v){return v.total>=40}},
    {id:'level-pro', n:'متمرس', d:'توصل مستوى «متمرس» في نقاطك', need:'١٢٠ نقطة', ok:function(v){return v.total>=120}}
  ];
  function earned(){
    var v=data(), out={}, n=0;
    LIST.forEach(function(a){ var ok=!!a.ok(v); out[a.id]=ok; if(ok) n++ });
    return {map:out, count:n, total:LIST.length, v:v};
  }
  function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]}) }

  function ensureModal(){
    if($('jwAchModal')) return;
    var css=document.createElement('style'); css.id='jw-ach-css';
    css.textContent='#jwAchBack{position:fixed;inset:0;background:#0b1024cc;z-index:200;display:none;align-items:center;justify-content:center;padding:14px}'+
      '#jwAchBack.show{display:flex}'+
      '#jwAchBox{width:min(520px,100%);max-height:min(78vh,620px);overflow:auto;background:var(--card,#fff);color:inherit;border-radius:18px;padding:16px;box-shadow:0 20px 50px #0006}'+
      '#jwAchBox h3{margin:0 0 4px;font-size:17px}#jwAchBox .jw-ach-count{font-size:12.5px;opacity:.75;margin:0 0 12px}'+
      '.jw-ach-row{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line,#e6e4f5);border-radius:12px;padding:9px 10px;margin-bottom:8px}'+
      '.jw-ach-row.off{opacity:.55}.jw-ach-row b{display:block;font-size:13px}.jw-ach-row small{display:block;font-size:11.5px;opacity:.8;line-height:1.6}'+
      '.jw-ach-row i{font-style:normal;font-size:16px;line-height:1.2}';
    document.head.appendChild(css);
    var back=document.createElement('div'); back.id='jwAchBack';
    back.innerHTML='<div id="jwAchBox" role="dialog" aria-modal="true" aria-label="الإنجازات">'+
      '<h3>إنجازاتك</h3><p class="jw-ach-count" id="jwAchCount"></p><div id="jwAchList"></div>'+
      '<div style="display:flex;justify-content:flex-end;margin-top:6px"><button type="button" class="secondary" id="jwAchClose">إغلاق</button></div>'+
      '</div>';
    document.body.appendChild(back);
    back.addEventListener('click',function(e){ if(e.target===back) close() });
    $('jwAchClose').addEventListener('click',close);
    document.addEventListener('keydown',function(e){ if(e.key==='Escape') close() });
  }
  function close(){ var b=$('jwAchBack'); if(b) b.classList.remove('show') }
  function open(){
    ensureModal();
    var e=earned();
    $('jwAchCount').textContent='منفذ '+e.count+' من '+e.total+' إنجاز';
    $('jwAchList').innerHTML=LIST.map(function(a){
      var ok=e.map[a.id];
      return '<div class="jw-ach-row'+(ok?'':' off')+'"><i>'+(ok?'✅':'🔒')+'</i><div><b>'+esc(a.n)+'</b>'+
        '<small>'+esc(a.d)+'</small><small>'+esc(ok?'تم':('محتاج: '+a.need))+'</small></div></div>';
    }).join('');
    $('jwAchBack').classList.add('show');
  }
  var lastEarned=null;
  function paintButton(){
    var grid=$('achievementsGrid'); if(!grid) return;
    var panel=grid.closest('.panel')||grid.parentNode;
    var head=panel?panel.querySelector('.panel-head'):null;
    if(head && !head.querySelector('#jwAchMore')){
      var b=document.createElement('button'); b.type='button'; b.className='secondary'; b.id='jwAchMore';
      b.textContent='المزيد';
      b.addEventListener('click',open);
      head.appendChild(b);
    }
    var cnt=$('jwAchMore');
    if(cnt){ var e=earned(); if(lastEarned&&Object.keys(e.map).some(function(id){return e.map[id]&&!lastEarned[id]})) window.jadwalyMascot?.celebrate(); lastEarned=e.map; cnt.textContent='المزيد · '+e.count+' من '+e.total }
  }
  function boot(){ paintButton(); setTimeout(paintButton,700); setTimeout(paintButton,1600);
    window.addEventListener('jadwaly:bank-ready',paintButton);
    document.addEventListener('click',function(){ setTimeout(paintButton,400) },true);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
  window.jadwalyAchievements={open:open,list:function(){return LIST.map(function(a){return a.id})},earned:function(){return earned()}};
})();
