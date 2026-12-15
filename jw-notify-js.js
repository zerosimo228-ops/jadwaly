
/* ================= إشعارات الموبايل (تكملة لنظام التطبيق، مش نسخة تانية) =================
   التطبيق عنده بالفعل: إذن الإشعارات، تذكير الدروس وهو مفتوح، وتذكير جلسات
   المذاكرة على جهاز أندرويد. اللي ناقص وبيضيفه البلوك ده:
   1) تذكير الامتحانات والمهام على الموقع (التطبيق بيفتكر الدروس بس).
   2) على تطبيق أندرويد: تنبيهات مجدولة للدروس والامتحانات والمهام كمان،
      من غير ما نلغي أو نكرر اللي التطبيق بيعمله (بنلفّ الدالة بتاعته).
   3) Web Push: إشعار بيوصل والموقع مقفول خالص، من غير تطبيق.
   الحالة كلها محلية في jw_notif_log و jw_push، ومفيش أي تعارض مع مفاتيح التطبيق. */
(function(){
  'use strict';
  var LKEY='jw_notif_log', NKEY='jw_native_ids';
  var PUSH_BASE='https://yepvyqctkdgwovjsiely.supabase.co/functions/v1/rapid-responder/api/push';
  var timer=null, swReg=null;
  function $(id){return document.getElementById(id)}
  function readJSON(k,fb){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?fb:v}catch(e){return fb}}
  function arr(k){var v=readJSON(k,[]);return Array.isArray(v)?v:[]}
  function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function midnight(ms){var d=new Date(ms||Date.now());d.setHours(0,0,0,0);return d.getTime()}
  function pad(n){return (n<10?'0':'')+n}
  function hhmm(m){return pad(Math.floor(m/60))+':'+pad(m%60)}
  function parseTime(s){var m=/^(\d{1,2}):(\d{2})/.exec(String(s||''));return m?(Number(m[1])*60+Number(m[2])):null}
  function ymd(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
  function appDay(d){return (d.getDay()+1)%7}
  function dateFrom(v,fallbackTime){
    if(!v) return null;
    var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
    if(!m) return null;
    var d=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]),0,0,0,0);
    if(fallbackTime!=null){var t=parseTime(fallbackTime);if(t!=null){d.setHours(Math.floor(t/60),t%60,0,0)}}
    return d;
  }
  /* التطبيق هو صاحب القرار: الإشعارات مفعّلة؟ والإذن موجود؟ */
  function enabled(){
    var cb=$('notificationsEnabled');
    if(!cb||!cb.checked) return false;
    return ('Notification' in window)&&Notification.permission==='granted';
  }
  function numFrom(id,fallback){
    var el=$(id); var v=el?Number(el.value):NaN;
    return isNaN(v)?fallback:v;
  }

  /* -------- التذكيرات: امتحانات + مهام + جلسات (الدروس عند التطبيق) -------- */
  function upcoming(days,withLessons){
    days=days||8;
    var out=[], base=midnight();
    var taskLead=numFrom('taskReminderLead',1440), examLead=1440, sessionLead=10;
    if(withLessons){
      var lessonLead=numFrom('lessonReminderLead',10);
      var lessons=arr('jadwaly_lessons');
      for(var i=0;i<days;i++){
        var d=new Date(base); d.setDate(d.getDate()+i);
        var ad=appDay(d), key=ymd(d);
        lessons.forEach(function(l){
          if(!l||Number(l.day)!==ad) return;
          var t=parseTime(l.start); if(t==null) return;
          var at=new Date(d); at.setHours(Math.floor(t/60),t%60,0,0);
          at=new Date(at.getTime()-lessonLead*60000);
          out.push({at:at,title:'درس '+(l.subject||''),body:'الساعة '+hhmm(t)+((l.place||l.location)?' · '+(l.place||l.location):''),key:'lesson|'+(l.id||l.subject)+'|'+key+'|'+t});
        });
      }
    }
    for(var j=0;j<days;j++){
      var dd=new Date(base); dd.setDate(dd.getDate()+j);
      var k2=ymd(dd);
      var plans=readJSON('jadwaly_print_date_plans',{})||{};
      var day=plans[k2];
      if(Array.isArray(day)) day.forEach(function(s,ix){
        if(!s||s.type!=='study') return;
        var m=Number(s.start); if(isNaN(m)) return;
        var at=new Date(dd); at.setHours(Math.floor(m/60),m%60,0,0);
        at=new Date(at.getTime()-sessionLead*60000);
        out.push({at:at,title:'قربت جلسة مذاكرة',body:(s.title||'مذاكرة')+' · الساعة '+hhmm(m),key:'session|'+k2+'|'+m+'|'+ix});
      });
    }
    arr('jadwaly_exam_appointments').forEach(function(x){
      var at=dateFrom(x&&x.date,(x&&x.time)||'09:00'); if(!at) return;
      at=new Date(at.getTime()-examLead*60000);
      out.push({at:at,title:'امتحان قريب: '+(x.title||x.type||'امتحان'),body:x.date+(x.time?' الساعة '+x.time:''),key:'exam|'+(x.id||x.title)+'|'+x.date});
    });
    arr('jadwaly_exams').forEach(function(x){
      var at=dateFrom(x&&x.date,(x&&x.time)||'09:00'); if(!at) return;
      at=new Date(at.getTime()-examLead*60000);
      out.push({at:at,title:'امتحان قريب: '+(x.subject||'')+(x.name?' · '+x.name:''),body:x.date+(x.time?' الساعة '+x.time:''),key:'exam2|'+(x.id||x.subject)+'|'+x.date});
    });
    arr('jadwaly_tasks').forEach(function(t){
      if(!t||t.done) return;
      var due=t.due||t.dueDate; if(!due) return;
      var at=dateFrom(due,'09:00'); if(!at) return;
      at=new Date(at.getTime()-taskLead*60000);
      out.push({at:at,title:'مهمة مستنياك: '+(t.title||''),body:(t.subject?t.subject+' · ':'')+'موعدها '+due,key:'task|'+(t.id||t.title)+'|'+due});
    });
    if(window.jadwalyPrayerReminders){try{out=out.concat(window.jadwalyPrayerReminders(2))}catch(e){}}
    if(window.jadwalyDailyReminders){try{out=out.concat(window.jadwalyDailyReminders(2))}catch(e){}}
    return out.filter(function(r){return r.at&&!isNaN(r.at.getTime())}).sort(function(a,b){return a.at-b.at});
  }
  window.jadwalyUpcomingReminders=function(d){return upcoming(d||8,true)};

  function log(){var v=readJSON(LKEY,{});return v&&typeof v==='object'?v:{}}
  function writeLog(v){
    var now=Date.now(), out={};
    for(var k in v) if(v.hasOwnProperty(k)&&now-Number(v[k])<4*86400000) out[k]=v[k];
    lsSet(LKEY,JSON.stringify(out));
  }
  function tick(){
    if(!enabled()) return;
    var now=Date.now(), lg=log(), changed=false;
    upcoming(8,false).forEach(function(r){
      var t=r.at.getTime();
      if(t<=now&&t>now-25*60000&&!lg[r.key]){lg[r.key]=now;changed=true;fire(r)}
    });
    if(changed) writeLog(lg);
  }
  function fire(r){
    var title=r.title||'جدولي بلس', body=r.body||'';
    if(swReg&&swReg.showNotification){
      try{swReg.showNotification(title,{body:body,tag:r.key,dir:'rtl',lang:'ar',icon:'icons/icon-192.png',badge:'icons/icon-192.png',vibrate:[90,50,90]});return}catch(e){}
    }
    try{new Notification(title,{body:body,dir:'rtl',lang:'ar'});return}catch(e){}
    toast(title,body);
  }
  function toast(title,body){
    try{
      var el=document.createElement('div');
      el.className='reminder-toast';
      el.innerHTML='<b></b><span></span>';
      el.firstChild.textContent=title;
      el.lastChild.textContent=body;
      document.body.appendChild(el);
      el.onclick=function(){try{el.remove()}catch(e){}};
      setTimeout(function(){try{el.remove()}catch(e){}},9000);
    }catch(e){}
  }

  /* -------- تطبيق أندرويد: نضيف الدروس والامتحانات والمهام على جدولة التطبيق -------- */
  function nativePlugin(){
    var cap=window.Capacitor;
    return cap&&cap.Plugins&&cap.Plugins.LocalNotifications;
  }
  async function scheduleExtras(){
    var LN=nativePlugin(); if(!LN) return;
    try{
      var perm=await LN.checkPermissions();
      if(!perm||perm.display!=='granted') return;
      try{await LN.createChannel({id:'jadwaly-sessions',name:'تذكيرات جدولي بلس',description:'درس أو امتحان أو مهمة قبل معادهم',importance:4,visibility:1,lights:true,vibration:true})}catch(e){}
      var old=readJSON(NKEY,[]);
      if(Array.isArray(old)&&old.length){try{await LN.cancel({notifications:old.map(function(id){return {id:id}})})}catch(e){}}
      var ids=[];
      var notes=upcoming(14,true).filter(function(r){return r.at.getTime()>Date.now()+60000}).slice(0,60).map(function(r,i){
        var id=7000+i; ids.push(id);
        return {id:id,title:r.title,body:r.body,schedule:{at:r.at},channelId:'jadwaly-sessions',autoCancel:true};
      });
      if(notes.length) await LN.schedule({notifications:notes});
      lsSet(NKEY,JSON.stringify(ids));
    }catch(e){}
  }
  function wrapNative(){
    var orig=window.jadwalyNativeSync;
    if(typeof orig!=='function'||orig.__jwWrapped) return;
    var wrapped=async function(){
      var res=null;
      try{res=await orig.apply(this,arguments)}catch(e){}
      try{await scheduleExtras()}catch(e){}
      return res;
    };
    wrapped.__jwWrapped=true;
    window.jadwalyNativeSync=wrapped;
  }

  /* -------- Web Push: بيوصل والموقع مقفول من غير تطبيق -------- */
  function b64ToBytes(s){
    s=String(s||'').replace(/-/g,'+').replace(/_/g,'/');
    while(s.length%4) s+='=';
    var raw=atob(s), out=new Uint8Array(raw.length);
    for(var i=0;i<raw.length;i++) out[i]=raw.charCodeAt(i);
    return out;
  }
  function token(){
    var s=readJSON('jadwaly_sb_session',null);
    return s&&s.access_token?s.access_token:'';
  }
  function pushRow(){
    var el=$('jwPushRow');
    if(el) return el;
    var anchor=$('notificationStatus');
    if(!anchor||!anchor.parentNode) return null;
    el=document.createElement('div');
    el.id='jwPushRow';
    el.hidden=true;
    el.style.marginTop='12px';
    el.innerHTML='<div class="settings-option"><div><b>إشعارات الموبايل والموقع مقفول</b><small id="jwPushState">…</small></div><button class="secondary" type="button" id="jwPushBtn">فعّل</button></div>';
    anchor.parentNode.insertBefore(el,anchor.nextSibling);
    var btn=$('jwPushBtn');
    if(btn) btn.onclick=pushToggle;
    return el;
  }
  function pushState(txt){var s=$('jwPushState');if(s)s.textContent=txt}
  function pushProbe(){
    if(!('serviceWorker' in navigator)||!('PushManager' in window)) return;
    if(!token()) return;
    fetch(PUSH_BASE+'/status',{cache:'no-store'}).then(function(r){
      if(!r.ok) throw new Error('off');
      return r.json();
    }).then(function(j){
      if(!j||!j.ready||!j.key) throw new Error('off');
      window.__jwVapid=j.key;
      var row=pushRow();
      if(row) row.hidden=false;
      navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription()}).then(function(sub){
        if(sub){pushState('الإشعارات مفعّلة على الجهاز ده. هتوصلك حتى لو الموقع مقفول.');var b=$('jwPushBtn');if(b){b.textContent='إيقاف';b.onclick=pushOff}}
        else pushState('خلي إشعار الدرس والامتحان يوصلك والموقع مقفول. اضغط «فعّل» مرة واحدة.');
      }).catch(function(){});
    }).catch(function(){var row=$('jwPushRow');if(row)row.hidden=true});
  }
  function pushToggle(){
    var btn=$('jwPushBtn');
    function fail(m){pushState(m);if(btn)btn.disabled=false}
    if(btn) btn.disabled=true;
    if(!token()){fail('سجّل دخولك الأول من «حسابك في جدولي بلس»، وبعدها فعّل الإشعارات.');return}
    if(!('serviceWorker' in navigator)||!('PushManager' in window)){fail('المتصفح ده مش بيدعم إشعارات الموبايل. جرّب Chrome على أندرويد.');return}
    var key=window.__jwVapid;
    if(!key){fail('الخدمة مش جاهزة دلوقتي. جرّب تاني بعدين.');return}
    Notification.requestPermission().then(function(p){
      if(p!=='granted'){fail('لازم تسمح بالإشعارات الأول.');return null}
      return navigator.serviceWorker.ready;
    }).then(function(reg){
      if(!reg) return null;
      return reg.pushManager.getSubscription().then(function(sub){
        if(sub) return sub;
        return reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64ToBytes(key)});
      });
    }).then(function(sub){
      if(!sub) return null;
      return fetch(PUSH_BASE+'/subscribe',{
        method:'POST',
        headers:{'Content-Type':'application/json','Authorization':'Bearer '+token()},
        body:JSON.stringify({subscription:sub,device:navigator.userAgent.slice(0,120)})
      });
    }).then(function(r){
      if(!r) return;
      if(!r.ok) throw new Error('http');
      pushState('تم. هنبعتلك إشعار قبل درسك وامتحانك حتى لو الموقع مقفول.');
      if(btn){btn.textContent='إيقاف';btn.disabled=false;btn.onclick=pushOff}
      pushSync();
    }).catch(function(){fail('مش قادر أفعّلها دلوقتي. جرّب تاني، أو استخدم تطبيق أندرويد.')});
  }
  function pushSync(){
    if(!('serviceWorker' in navigator)||!token()) return;
    navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription()}).then(function(sub){
      if(!sub) return null;
      var items=upcoming(7,true).filter(function(r){return r.at.getTime()>Date.now()}).slice(0,200).map(function(r){
        return {at:r.at.getTime(),title:r.title,body:r.body,key:r.key};
      });
      return fetch(PUSH_BASE+'/sync',{
        method:'POST',
        headers:{'Content-Type':'application/json','Authorization':'Bearer '+token()},
        body:JSON.stringify({subscription:sub,items:items})
      });
    }).catch(function(){});
  }
  window.jadwalyPushSync=pushSync;
  function pushOff(){
    navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription()}).then(function(sub){
      if(!sub) return;
      fetch(PUSH_BASE+'/unsubscribe',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token()},body:JSON.stringify({endpoint:sub.endpoint})}).catch(function(){});
      return sub.unsubscribe();
    }).then(function(){pushState('الإشعارات المقفولة مقفولة. تقدر تفعّلها تاني في أي وقت.');var btn=$('jwPushBtn');if(btn){btn.textContent='فعّل';btn.onclick=pushToggle}}).catch(function(){});
  }

  /* -------- التشغيل -------- */
  function boot(){
    wrapNative();
    if(navigator.serviceWorker){
      navigator.serviceWorker.ready.then(function(reg){swReg=reg}).catch(function(){});
    }
    if(timer) clearInterval(timer);
    timer=setInterval(tick,30000);
    setTimeout(tick,2500);
    setTimeout(function(){pushProbe();pushSync()},5000);
    setTimeout(scheduleExtras,3500);
    document.addEventListener('visibilitychange',function(){
      if(document.visibilityState==='visible'){tick();scheduleExtras();pushSync()}
    });
    var cb=$('notificationsEnabled');
    if(cb) cb.addEventListener('change',function(){setTimeout(tick,1200);setTimeout(scheduleExtras,1500)});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
