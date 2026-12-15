
/* تحديث التطبيق: بنقارن كود النسخة اللي التطبيق اتبني بيها بكود النسخة اللي على السيرفر.
   لو الرقم مش موجود (زي المتصفح) مبنقولش أي حاجة، ومبنوعدش بحاجة مش متأكدين منها. */
(function(){
  'use strict';
  var KEY='jadwaly_update_known_v1', DISMISS='jadwaly_update_dismiss_v1', SEEN='jadwaly_update_seen_v1';
  var CHECK_MS=6*60*60*1000, SHOW_MS=20000;
  function runningCode(){
    var m=document.querySelector('meta[name="jw-app-version-code"]');
    var v=m?parseInt((m.getAttribute('content')||'').trim(),10):NaN;
    return (Number.isFinite(v)&&v>0)?v:null;
  }
  function read(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
  function write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  function known(){var k=read(KEY);return (k&&typeof k.code==='number')?k:null}
  function dismissedFor(code){var d=read(DISMISS);return !!(d&&d.code===code&&Date.now()-(d.at||0)<24*60*60*1000)}
  var box=document.getElementById('jwUpdateBox'),title=document.getElementById('jwUpdateTitle'),chip=document.getElementById('jwUpdateChip'),note=document.getElementById('jwUpdateNote'),btn=document.getElementById('jwUpdateBtn');
  var notice=null,noticeTimer=0,hiddenByUser=false;
  function render(){
    if(!box)return;
    var run=runningCode(), k=known();
    btn.hidden=true; btn.removeAttribute('href'); chip.textContent='';
    if(!k){
      title.textContent='التحديثات';
      note.textContent=run?'تعذّر التحقق من التحديث الآن. جرّب تفتح الصفحة والنت شغال.':'محتاج نت عشان نعرف إذا فيه تحديث جديد.';
      return;
    }
    chip.textContent='v'+k.version;
    if(!run){
      title.textContent='التحديثات';
      note.textContent='آخر إصدار معروف: '+k.version+'. افتح التطبيق عشان نتأكد إنك على آخر إصدار.';
      return;
    }
    if(k.code>run){
      title.textContent='التحديث لآخر إصدار';
      note.textContent=(k.notes?k.notes+' · ':'')+'الإصدار الجديد '+k.version+'.';
      var desk=(/Electron/i.test(navigator.userAgent)||/jadwaly-desktop/i.test(navigator.userAgent))&&k.desktop;
      if(desk){btn.href=k.desktop;btn.hidden=false;btn.textContent='تحميل نسخة الكمبيوتر';}
      else if(k.apk){btn.href=k.apk;btn.hidden=false;btn.textContent='تحميل التحديث';}
    } else {
      title.textContent='انت على آخر إصدار';
      note.textContent='ترقّبوا التحديث الجاي.';
    }
  }
  function hideNotice(){clearTimeout(noticeTimer);if(!notice)return;notice.classList.remove('on');var n=notice;setTimeout(function(){if(n&&!n.classList.contains('on')){n.remove();if(notice===n)notice=null;}},420);}
  function removeNotice(){hideNotice();if(notice){notice.remove();notice=null;}}
  function buildNotice(){
    var n=document.createElement('div'); n.id='jwUpdateNotice'; n.setAttribute('role','button'); n.setAttribute('tabindex','0');
    n.innerHTML='<span class="jw-un-ico">⬇️</span><span class="jw-un-txt"><b>فيه تحديث جديد</b><small></small></span><button type="button" class="jw-un-x" aria-label="إغلاق">×</button>';
    n.querySelector('.jw-un-x').addEventListener('click',function(e){e.stopPropagation();e.preventDefault();dismiss();});
    n.addEventListener('click',function(){openUpdate();});
    n.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();openUpdate();}});
    return n;
  }
  function dismiss(){
    var k=known(); if(k)write(DISMISS,{code:k.code,at:Date.now()});
    hiddenByUser=true; removeNotice();
  }
  function openUpdate(){
    hideNotice();
    try{ if(typeof openTab==='function')openTab('download'); }catch(e){}
    setTimeout(function(){ try{box&&box.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){} },60);
  }
  /* الإشعار مش بيبدأ عدّاده غير لما يبان فعلاً على الشاشة: لو شاشة الترحيب أو الدخول
     لسه مفتوحة بنستنى، وبنعلّمه "اتشاف" في اللحظة اللي يظهر فيها مش وقت إنشائه. */
  function noticeBlocked(){
    if(document.documentElement.classList.contains('jw-welcome')) return true;
    if(document.querySelector('.modal-backdrop.show,#jwAchBack.show')) return true;
    return false;
  }
  function armNotice(){
    if(!notice||hiddenByUser) return;
    var k=known(); if(!k) return;
    if(noticeBlocked()){ clearTimeout(noticeTimer); noticeTimer=setTimeout(armNotice,600); return; }
    notice.classList.add('on');
    if(notice.offsetHeight<4){            /* لسه متغطّي بحاجة: استنى شوية كمان */
      notice.classList.remove('on');
      clearTimeout(noticeTimer); noticeTimer=setTimeout(armNotice,600); return;
    }
    write(SEEN,{code:k.code,at:Date.now()});
    clearTimeout(noticeTimer); noticeTimer=setTimeout(function(){hideNotice();},SHOW_MS);
  }
  function maybeNotice(){
    var run=runningCode(), k=known();
    if(!run||!k||k.code<=run||hiddenByUser||dismissedFor(k.code))return;
    var seen=read(SEEN); if(seen&&seen.code===k.code)return;
    if(!notice){notice=buildNotice();document.body.appendChild(notice);}
    var small=notice.querySelector('small');
    if(small)small.textContent='الإصدار '+k.version+' جاهز · اضغط تشوف التفاصيل';
    armNotice();
  }
  /* نسخة الاستضافة المطلقة الأول: في التطبيق الملف المحلي مش موجود (localhost / file://) */
  var VJSON='https://zerosimo228-ops.github.io/jadwaly/version.json';
  function getJson(url){
    return fetch(url+'?ts='+Date.now(),{cache:'no-store'}).then(function(r){
      if(!r.ok)throw new Error('http '+r.status);
      return r.json();
    });
  }
  /* جوه التطبيق (WebView / Electron) مفيش ملف محلي أصلاً: المسار النسبي بيرجع 404،
     فبنسأل السيرفر على العنوان المطلق بس. */
  function inApp(){ return !!(window.Capacitor || /Electron/i.test(navigator.userAgent) || /jadwaly-desktop/i.test(navigator.userAgent)); }
  function check(force){
    var k=known();
    if(!force&&k&&Date.now()-(k.at||0)<CHECK_MS){render();maybeNotice();return;}
    var req=getJson(VJSON);
    if(!inApp()) req=req.catch(function(){return getJson('version.json');});
    req.then(function(j){
      if(!j||typeof j.versionCode!=='number')throw new Error('bad json');
      write(KEY,{code:j.versionCode,version:String(j.version||''),apk:String(j.apk||''),desktop:String(j.desktop||''),notes:String(j.notes||''),at:Date.now()});
      render();maybeNotice();
    }).catch(function(){render();});
  }
  document.addEventListener('click',function(e){
    var t=e.target; if(t&&t.closest&&t.closest('[data-tab="download"]')){setTimeout(render,50);}
  },true);
  function start(){render();check(true);setInterval(function(){check(true);},CHECK_MS);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
  window.jwUpdate={check:function(){check(true);},state:function(){return {run:runningCode(),known:known()};},open:openUpdate};
})();
