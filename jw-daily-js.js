
/* ================= سؤال اليوم =================
   سؤال واحد كل يوم، بيتسحب من بطاقات الطالب نفسه الأول، وبعدها من مجموعة بداية صغيرة.
   كل حاجة محلية: مفيش أي اعتماد على بلوكات تانية، وبس بيقرا مفاتيح التطبيق. */
(function(){
  'use strict';
  var KEY='jadwaly_daily_q', CFG='jadwaly_daily_cfg', CARDS='jadwaly_cards', PROFILE='jadwaly_profile';
  var STEPS=[0,1,3,7,16,35], DAY=86400000;

  /* مجموعة البداية: حقائق أساسية في المواد، مش منقولة من كتاب وزارة ولا منسوبة لأي جهة.
     stage فاضي = تنفع لأي مرحلة. */
  var BASE=[
    {id:'b-phy-1',sub:'فيزياء',stage:'ثانوي',q:'وحدة قياس المقاومة الكهربية إيه؟',a:'الأوم (Ω).'},
    {id:'b-phy-2',sub:'فيزياء',stage:'ثانوي',q:'قانون أوم بيقول إيه؟',a:'شدة التيار = فرق الجهد ÷ المقاومة (ت = ج ÷ م).'},
    {id:'b-phy-3',sub:'فيزياء',stage:'',q:'وحدة قياس القوة إيه؟',a:'النيوتن (N).'},
    {id:'b-phy-4',sub:'فيزياء',stage:'ثانوي',q:'سرعة الضوء في الفراغ تقريبًا كام؟',a:'حوالي 3 × 10⁸ متر في الثانية.'},
    {id:'b-phy-5',sub:'فيزياء',stage:'ثانوي',q:'شدة المجال الكهربي بتتقاس بوحدة إيه؟',a:'فولت لكل متر (V/m).'},
    {id:'b-chem-1',sub:'كيمياء',stage:'ثانوي',q:'الرمز الكيميائي للحديد إيه؟',a:'Fe.'},
    {id:'b-chem-2',sub:'كيمياء',stage:'ثانوي',q:'عدد أفوجادرو تقريبًا كام؟',a:'6.02 × 10²³.'},
    {id:'b-chem-3',sub:'كيمياء',stage:'ثانوي',q:'الرقم الهيدروجيني للماء النقي عند 25°م كام؟',a:'7 (متعادل).'},
    {id:'b-chem-4',sub:'كيمياء',stage:'ثانوي',q:'صيغة حمض الكبريتيك إيه؟',a:'H₂SO₄.'},
    {id:'b-chem-5',sub:'كيمياء',stage:'ثانوي',q:'العنصر اللي عدده الذري 11 إيه؟',a:'الصوديوم (Na).'},
    {id:'b-bio-1',sub:'أحياء',stage:'',q:'وحدة بناء الكائن الحي إيه؟',a:'الخلية.'},
    {id:'b-bio-2',sub:'أحياء',stage:'',q:'أي عضية مسؤولة عن التنفس الخلوي؟',a:'الميتوكوندريا.'},
    {id:'b-bio-3',sub:'أحياء',stage:'',q:'العملية اللي النبات بيعمل بيها غذاءه إيه؟',a:'البناء الضوئي.'},
    {id:'b-bio-4',sub:'أحياء',stage:'',q:'أي غاز بينتج عن عملية البناء الضوئي؟',a:'الأكسجين.'},
    {id:'b-bio-5',sub:'أحياء',stage:'',q:'أي عضو مسؤول عن تنقية الدم من الفضلات؟',a:'الكُلية.'},
    {id:'b-math-1',sub:'رياضيات',stage:'',q:'مجموع قياسات زوايا المثلث كام؟',a:'180 درجة.'},
    {id:'b-math-2',sub:'رياضيات',stage:'',q:'مساحة الدائرة بقانون إيه؟',a:'π × نصف القطر².'},
    {id:'b-math-3',sub:'رياضيات',stage:'ثانوي',q:'مشتقة س² بالنسبة لس إيه؟',a:'2س.'},
    {id:'b-math-4',sub:'رياضيات',stage:'ثانوي',q:'جا²س + جتا²س = كام؟',a:'1.'},
    {id:'b-math-5',sub:'رياضيات',stage:'إعدادي',q:'حل المعادلة س² = 9 إيه؟',a:'س = 3 أو س = −3.'},
    {id:'b-ar-1',sub:'لغة عربية',stage:'',q:'علامة إعراب الفاعل إيه؟',a:'الرفع (الضمة أو ما ينوب عنها).'},
    {id:'b-ar-2',sub:'لغة عربية',stage:'',q:'أنواع الخبر إيه؟',a:'مفرد، وجملة، وشبه جملة.'},
    {id:'b-ar-3',sub:'لغة عربية',stage:'',q:'جمع كلمة "كتاب" إيه؟',a:'كُتُب.'},
    {id:'b-ar-4',sub:'لغة عربية',stage:'',q:'مضاد "الكرم" إيه؟',a:'البُخل.'},
    {id:'b-en-1',sub:'إنجليزي',stage:'',q:'What is the past simple of "go"?',a:'went.'},
    {id:'b-en-2',sub:'إنجليزي',stage:'',q:'What is the plural of "child"?',a:'children.'},
    {id:'b-en-3',sub:'إنجليزي',stage:'',q:'What is the past participle of "write"?',a:'written.'},
    {id:'b-geo-1',sub:'جغرافيا',stage:'',q:'عاصمة مصر إيه؟',a:'القاهرة.'},
    {id:'b-geo-2',sub:'جغرافيا',stage:'',q:'أطول نهر في مصر إيه؟',a:'نهر النيل.'},
    {id:'b-geo-3',sub:'جغرافيا',stage:'',q:'عدد أيام السنة الكبيسة كام؟',a:'366 يوم.'}
  ];

  function $(id){return document.getElementById(id)}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function readJSON(k,d){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}}
  function writeJSON(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  function midnight(ms){var d=new Date(ms||Date.now());d.setHours(0,0,0,0);return d.getTime()}
  function dayKey(ms){var d=new Date(ms||Date.now());return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
  function cards(){var v=readJSON(CARDS,[]);return Array.isArray(v)?v.filter(function(c){return c&&c.q&&c.a}):[]}
  function saveCards(list){writeJSON(CARDS,list);try{window.jadwalyCloudScheduleSave&&window.jadwalyCloudScheduleSave()}catch(e){}try{window.jadwalyCardsRender&&window.jadwalyCardsRender()}catch(e){}}
  function cfg(){
    var c=readJSON(CFG,null)||{};
    return {on:c.on!==false,hour:typeof c.hour==='number'?c.hour:16,seen:Array.isArray(c.seen)?c.seen:[]};
  }
  function setCfg(c){writeJSON(CFG,c)}

  function profile(){var p=readJSON(PROFILE,null);return p&&typeof p==='object'?p:null}

  /* اختيار سؤال النهارده */
  function basePool(){
    var p=profile(), stage=p&&p.stage?String(p.stage):'';
    var c=cfg(), seen=c.seen||[];
    var pool=BASE.filter(function(b){return !stage||!b.stage||b.stage===stage});
    var fresh=pool.filter(function(b){return seen.indexOf(b.id)<0});
    return fresh.length?fresh:pool;
  }
  function pickCard(){
    var end=midnight()+DAY-1;
    // البطاقة المستحقة النهارده بتظهر في المراجعة العادية، فمش بنكرّرها هنا
    var pool=cards().filter(function(c){return (Number(c.due)||0)>end});
    if(!pool.length) return null;
    var total=0, weights=pool.map(function(c){
      var w=1+(Number(c.no)||0)*3+((Number(c.box)||0)===0?2:0)-(Number(c.ok)||0);
      if(w<1) w=1; total+=w; return w;
    });
    var r=Math.random()*total, acc=0;
    for(var i=0;i<pool.length;i++){acc+=weights[i]; if(r<=acc) return pool[i]}
    return pool[pool.length-1];
  }
  function makeToday(){
    var c=pickCard();
    if(c){
      return {d:dayKey(),src:'card',id:c.id,sub:c.sub||'',q:c.q,a:c.a,ans:null,at:Date.now()};
    }
    var pool=basePool();
    if(!pool.length) return null;
    var b=pool[Math.floor(Math.random()*pool.length)];
    return {d:dayKey(),src:'base',id:b.id,sub:b.sub||'',q:b.q,a:b.a,ans:null,at:Date.now()};
  }
  function today(){
    var t=readJSON(KEY,null);
    if(t&&t.d===dayKey()&&t.q) return t;
    var made=makeToday();
    if(!made) return null;
    writeJSON(KEY,made);
    if(made.src==='base'){
      var c=cfg();
      c.seen=(c.seen||[]).concat([made.id]).slice(-40);
      setCfg(c);
    }
    return made;
  }

  function answer(g){
    var t=readJSON(KEY,null); if(!t||t.d!==dayKey()) return;
    t.ans=g; t.at=Date.now();
    writeJSON(KEY,t);
    if(t.src==='card'){
      var list=cards(), idx=-1;
      for(var i=0;i<list.length;i++){if(list[i].id===t.id){idx=i;break}}
      if(idx>=0){
        var c=list[idx];
        c.seen=(Number(c.seen)||0)+1;
        if(g==='ok'){
          c.ok=(Number(c.ok)||0)+1;
          c.box=Math.min(5,(Number(c.box)||0)+1);
          c.due=midnight()+STEPS[c.box]*DAY;
        }else{
          c.no=(Number(c.no)||0)+1;
          c.box=0; c.due=midnight();
        }
        c.at=Date.now();
        saveCards(list);
      }
    }
    render();
  }

  function addToCards(){
    var t=readJSON(KEY,null); if(!t) return;
    var list=cards();
    var dup=list.some(function(c){return String(c.q).trim()===String(t.q).trim()});
    if(!dup){
      list.push({id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),q:t.q,a:t.a,sub:t.sub,box:0,due:midnight(),seen:0,ok:0,no:0,at:Date.now()});
      saveCards(list);
    }
    var b=$('jwDailyAdded'); if(b){b.disabled=true;b.textContent='بقت في بطاقاتك ✓'}
  }

  function render(){
    var box=$('jwDailyQ'); if(!box) return;
    var t=today();
    /* الإجابة تفضل مكشوفة لو الكارت اتعاد بناؤه (زي الرندر المتأخر بعد التحميل)،
       وبترجع مستخبية لما السؤال نفسه يتغير */
    if(t&&revealedFor!==t.q){revealedFor=t.q;revealed=false;}
    if(!t){
      box.className='';
      box.innerHTML='<div class="dq-head"><span class="dq-title">🎯 سؤال اليوم</span></div>'+
        '<div class="dq-q">لسه مفيش حاجة نسألك فيها</div>'+
        '<p class="dq-note">ضيف كام بطاقة من دروسك، وبعدها هسألك سؤال كل يوم من اللي انت كاتبه.</p>';
      return;
    }
    var c=cfg(), done=t.ans==='ok'||t.ans==='no';
    var head='<div class="dq-head"><span class="dq-title">🎯 سؤال اليوم</span>'+
      (t.sub?'<span class="dq-chip">'+esc(t.sub)+'</span>':'')+
      (t.src==='base'?'<span class="dq-chip base">من مجموعة البداية</span>':'<span class="dq-chip">من بطاقاتك</span>')+
      '</div>';
    var body;
    if(done){
      body=head+
        '<div class="dq-done">'+(t.ans==='ok'?'جاوبت صح النهارده ✓':'شوفته النهارده، وهيرجعلك تاني')+'</div>'+
        '<div class="dq-q">'+esc(t.q)+'</div>'+
        '<div class="dq-a">'+esc(t.a)+'</div>'+
        '<p class="dq-note">'+(t.src==='card'?'اتحدّثت في بطاقاتك حسب إجابتك.':'سؤال بكرة جديد إن شاء الله.')+'</p>';
    }else{
      body=head+
        '<div class="dq-q">'+esc(t.q)+'</div>'+
        '<div class="dq-a" id="jwDailyA"'+(revealed?'':' hidden')+'>'+esc(t.a)+'</div>'+
        '<div class="dq-row" id="jwDailyRow1"'+(revealed?' hidden':'')+'><button class="primary" id="jwDailyShow">شوف الإجابة</button></div>'+
        '<div class="dq-row" id="jwDailyRow2" hidden><button class="ok" id="jwDailyOk">عرفتها</button><button class="no" id="jwDailyNo">مش عرفت</button></div>'+
        (t.src==='base'?'<div class="dq-row" style="margin-top:8px"><button id="jwDailyAdded">ضيفها لبطاقاتي</button></div>':'')+
        '<p class="dq-note">'+(t.src==='card'?'السؤال ده من بطاقاتك، وإجابتك بتحدّد إمتى يرجعلك.':'دي أسئلة أساسيات مش من كتاب وزارة. تقدر تضيفها لبطاقاتك وتعدّل عليها.')+'</p>';
    }
    var p=profile();
    var when='<div class="dq-set"><span>تنبيه السؤال:</span><select id="jwDailyHour">'+
      [8,12,14,16,18,20,21].map(function(h){return '<option value="'+h+'"'+(h===c.hour?' selected':'')+'>'+h+':00</option>'}).join('')+
      '</select><span>'+(p&&p.stage?esc(p.stage+(p.year?' · '+p.year:'')):'')+'</span></div>';
    box.className=done?'done':'';
    box.innerHTML=body+when;

    var show=$('jwDailyShow'); if(show) show.onclick=function(){
      revealed=true;
      var a=$('jwDailyA'); if(a) a.hidden=false;
      var r1=$('jwDailyRow1'); if(r1) r1.hidden=true;
      var r2=$('jwDailyRow2'); if(r2) r2.hidden=false;
    };
    var ok=$('jwDailyOk'); if(ok) ok.onclick=function(){answer('ok')};
    var no=$('jwDailyNo'); if(no) no.onclick=function(){answer('no')};
    var add=$('jwDailyAdded'); if(add) add.onclick=addToCards;
    var sel=$('jwDailyHour'); if(sel) sel.onchange=function(){var cc=cfg();cc.hour=Number(sel.value)||16;setCfg(cc);try{window.jadwalyNotifyRefresh&&window.jadwalyNotifyRefresh()}catch(e){}};
  }

  /* التنبيه: بيمشي على نفس مفتاح إشعارات الموبايل بتاع التطبيق */
  window.jadwalyDailyReminders=function(days){
    var c=cfg();
    if(!c.on) return [];
    var t=readJSON(KEY,null);
    var out=[], base=new Date(); base.setHours(0,0,0,0);
    for(var i=0;i<(days||2);i++){
      var d=new Date(base); d.setDate(d.getDate()+i);
      var at=new Date(d); at.setHours(c.hour,0,0,0);
      if(at.getTime()<Date.now()-25*60000) continue;
      if(t&&t.d===dayKey(d.getTime())&&(t.ans==='ok'||t.ans==='no')) continue;
      out.push({at:at,title:'سؤال اليوم مستنياك',body:'سؤال واحد بس'+(t&&t.sub?' في '+t.sub:'')+' · افتح بطاقات المراجعة',key:'dailyq|'+dayKey(d.getTime())});
    }
    return out;
  };

  var revealed=false,revealedFor=null;
  function mount(){
    /* الكارت بيبدأ في الرئيسية عشان أي حساب جديد يشوفه من أول يوم، وبيرجع لتاب البطاقات لو الرئيسية مش موجودة */
    var sec=document.getElementById('home')||document.getElementById('cards'); if(!sec) return;
    if(document.getElementById('jwDailyQ')) return;
    var box=document.createElement('div');
    box.id='jwDailyQ';
    var hero=(sec.id==='home')?sec.querySelector('.jw-hero'):null;
    if(hero&&hero.parentNode===sec) sec.insertBefore(box,hero.nextSibling);
    else { var first=sec.querySelector('.wrap')||sec.firstElementChild||null;
      if(first&&first.parentNode===sec) sec.insertBefore(box,first);
      else sec.insertBefore(box,sec.firstChild); }
    render();
  }
  window.jadwalyDailyRender=render;

  function boot(){ mount(); setTimeout(mount,400); setTimeout(render,900); }
  if(document.getElementById('home')) boot(); else if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
