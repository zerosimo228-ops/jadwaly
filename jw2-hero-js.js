
(function(){
  var DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function pad(n){return n<10?'0'+n:''+n}
  function hero(){
    var d=document.getElementById('heroDate'); if(!d) return;
    var now=new Date();
    d.textContent=DAYS[now.getDay()]+' · '+now.getDate()+' '+MONTHS[now.getMonth()];
    var g=document.getElementById('heroGreeting');
    var h=now.getHours();
    if(g) g.textContent = h<12 ? 'صباح الخير' : (h<17 ? 'نهارك سعيد' : 'مساء الخير');
    var appDay=(now.getDay()+1)%7;
    var list=[];
    try{ var src=Array.isArray(window.lessons)?window.lessons:JSON.parse(localStorage.getItem('jadwaly_lessons')||'[]');
         list=(Array.isArray(src)?src:[]).filter(function(l){return Number(l.day)===appDay})
            .sort(function(a,b){return String(a.start).localeCompare(String(b.start))}); }catch(e){}
    var out=document.getElementById('heroNext'); if(!out) return;
    if(!list.length){ out.textContent='مفيش دروس النهارده — يوم مناسب للمراجعة أو الراحة.'; return; }
    var nowMin=now.getHours()*60+now.getMinutes();
    var next=null;
    for(var i=0;i<list.length;i++){ var p=String(list[i].start).split(':'); var m=Number(p[0])*60+Number(p[1]||0); if(m>=nowMin){ next=list[i]; break; } }
    if(next){ out.textContent='الجاي: '+next.subject+' · '+next.start; }
    else { out.textContent='خلصت دروس النهارده ('+list.length+') — وقت المراجعة.'; }
  }
  window.jwHeroRefresh=hero;
  document.addEventListener('DOMContentLoaded',hero);
  hero();
  setInterval(hero,20000);
  document.addEventListener('click',function(e){
    var t=e.target.closest('#heroOpenToday, .mobile-nav button, .sidebar button');
    if(t){ setTimeout(hero,260); }
    if(e.target.closest('#heroOpenToday')){
      if(typeof openTab==='function'){ openTab('lessons'); }
    }
  });
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) hero(); });
})();
