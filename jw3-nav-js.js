
(function(){
  var doc=document;
  var S=function(p){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>'};
  var IC={
    burger:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.3a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.7 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.1 4.7a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.09A1.7 1.7 0 0 0 20.96 10.1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.03z"/></svg>',
    home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.5 20v-5.5h5V20"/>',
    lessons:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    planner:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    study:'<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M7.5 12l2.6 2.6L16 9"/>',
    exams:'<path d="M6.5 3.5h11a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2z"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
    subjects:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15.5H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 5.5V21"/><path d="M8 7.5h7"/>',
    grades:'<path d="M4 20V9.5"/><path d="M10 20V4.5"/><path d="M16 20v-7"/><path d="M20 20H3.5"/>',
    calendar:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    notes:'<path d="M6 3.5h9.5L20 8v12.5H6z"/><path d="M15 3.5V8h4.5"/><path d="M9 12h8M9 16h5"/>',
    print:'<path d="M7 8V3.5h10V8"/><rect x="3.5" y="8" width="17" height="8" rx="2"/><path d="M7 13.5h10V21H7z"/>',
    backup:'<path d="M12 3.5 20 7.5v9L12 20.5 4 16.5v-9z"/><path d="M4 7.5l8 4 8-4"/><path d="M12 11.5v9"/>',
    download:'<path d="M12 4v11"/><path d="M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 19.5h15"/>',
    cloud:'<path d="M7 18.5h9.5a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 7.3 10.2 4.15 4.15 0 0 0 7 18.5z"/>',
    ask:'<path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16H9l-4.5 4z"/><path d="M9 9.5h6M9 12.5h4"/>',
    heart:'<path d="M12 20s-7.5-4.6-7.5-9.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 3C19.5 15.4 12 20 12 20z"/>',
    help:'<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2 1-1.2 1.9"/><path d="M12 16.9v.1"/>'
  };
  function build(){
    var nav=doc.querySelector('.mobile-nav');
    if(!nav||nav.dataset.jw3==='1') return;
    nav.dataset.jw3='1';
    var tabs=[['home','الرئيسية','home'],['lessons','دروسي','lessons'],['planner','يومي','planner'],['study','المهام','study'],['exams','الامتحانات','exams']];
    nav.innerHTML=tabs.map(function(t){
      return '<button type="button" data-tab="'+t[0]+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+IC[t[2]]+'</svg>'+t[1]+'</button>';
    }).join('');
    var oldMenu=doc.getElementById('mobileMoreMenu'); if(oldMenu) oldMenu.style.display='none';

    var main=doc.querySelector('main');
    if(main&&!doc.querySelector('.jw3-top')){
      var bar=doc.createElement('div'); bar.className='jw3-top';
      bar.innerHTML='<button class="jw3-icon" type="button" id="jw3Burger" aria-label="كل الأقسام" aria-expanded="false" aria-controls="jw3Drawer">'+IC.burger+'</button>'+
        '<div class="jw3-brand">جدولي بلس<small>نظّم وقتك وحقق هدفك</small></div>'+
        '<button class="jw3-icon" type="button" id="jw3Gear" aria-label="الإعدادات">'+IC.gear+'</button>';
      main.insertBefore(bar, main.firstChild);
    }

    if(!doc.getElementById('jw3Drawer')){
      var item=function(k,label,attrs){ return '<button type="button" class="jw3-item" '+attrs+'><i>'+S(IC[k])+'</i><span>'+label+'</span></button>'; };
      var d=doc.createElement('div');
      d.id='jw3Drawer'; d.className='jw3-drawer'; d.hidden=true;
      d.innerHTML='<div class="jw3-sheet" role="dialog" aria-modal="true" aria-label="كل الأقسام">'+
        '<div class="jw3-sheet-head"><strong>كل الأقسام</strong><button type="button" id="jw3Close" aria-label="إغلاق">✕</button></div>'+
        '<div class="jw3-group"><span>المتابعة</span><div class="jw3-grid">'+
          item('study','بطاقات المراجعة','data-tab="cards"')+
          item('planner','مواقيت الصلاة','data-tab="prayer"')+
          item('subjects','خطة المواد','data-tab="subjects"')+
          item('grades','درجاتي','data-tab="grades"')+
          item('calendar','التقويم','data-tab="calendar"')+
          item('notes','الملاحظات','data-tab="notes"')+
        '</div></div>'+
        '<div class="jw3-group"><span>أدوات</span><div class="jw3-grid">'+
          item('print','طباعة الجداول','data-tab="printStudioPage"')+
          item('backup','النسخ الاحتياطي','data-tab="tools"')+
          item('download','تحميل التطبيق','data-tab="download"')+
          item('gear','الإعدادات','data-tab="settings"')+
        '</div></div>'+
        '<div class="jw3-group"><span>المزامنة</span><div class="jw3-grid">'+
          
          item('ask','اسأل جدولي','data-jw-proxy="mobileAskJadwaly"')+
          item('heart','دعم المطوّر','data-jw-proxy="supportOpen"')+
          item('help','شرح الموقع','data-tab="helpGuide"')+
        '</div></div>'+
        '<div class="jw3-note"><img src="zaghlool-character.png" alt=""><div><b>خطوة كل يوم</b><span>نظّم دروسك، واستغل أوقات الفراغ، وخلي مذاكرتك أسهل.</span></div></div>'+
        '</div>';
      doc.body.appendChild(d);
    }

    var drawer=doc.getElementById('jw3Drawer');
    function open(){ drawer.hidden=false; var b=doc.getElementById('jw3Burger'); if(b) b.setAttribute('aria-expanded','true'); }
    function close(){ drawer.hidden=true; var b=doc.getElementById('jw3Burger'); if(b) b.setAttribute('aria-expanded','false'); }
    var burger=doc.getElementById('jw3Burger');
    if(burger) burger.addEventListener('click',function(){ drawer.hidden?open():close(); });
    /* زرار الإعدادات: بنفتح التبويب ونتأكد إنه فتح فعلًا، ولو ما فتحش بنجرّب نفس زرار الشريط السفلي */
    function tabOpen(id){var t=doc.getElementById(id);return !!(t&&t.classList.contains('active')&&getComputedStyle(t).display!=='none');}
    function goSettings(){
      try{ close(); }catch(_){}
      try{ if(typeof window.openTab==='function') window.openTab('settings'); }catch(_){}
      if(tabOpen('settings')) return true;
      var btn=doc.querySelector('.mobile-nav [data-tab="settings"]')||doc.querySelector('button[data-tab="settings"]');
      if(btn){ try{ btn.click(); }catch(_){} }
      if(tabOpen('settings')) return true;
      try{ doc.querySelectorAll('.tab').forEach(function(x){ x.classList.toggle('active', x.id==='settings'); }); }catch(_){}
      return tabOpen('settings');
    }
    doc.addEventListener('click',function(e){
      var t=e.target;
      if(t&&t.closest&&t.closest('#jw3Gear')){ if(e.preventDefault){try{e.preventDefault()}catch(_){}} goSettings(); }
    },true);
    var gear=doc.getElementById('jw3Gear');
    if(gear) gear.addEventListener('click',function(){ goSettings(); });
    drawer.addEventListener('click',function(e){
      if(e.target===drawer||e.target.id==='jw3Close'){ close(); return; }
      if(e.target.closest('[data-tab],[data-jw-proxy]')){
        close();
        setTimeout(function(){ window.scrollTo({top:0,behavior:'smooth'}); },60);
      }
    });
    doc.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!drawer.hidden) close(); });
  }
  if(doc.readyState==='loading') doc.addEventListener('DOMContentLoaded',build); else build();
  window.addEventListener('load',build);
})();

