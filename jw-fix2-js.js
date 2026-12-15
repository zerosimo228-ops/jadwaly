
(function(){
  'use strict';
  var MOON='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var SUN='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6"/></svg>';
  function place(){
    var bar=document.querySelector('.jw3-top');
    if(!bar||document.getElementById('jwHeaderTheme')) return;
    var b=document.createElement('button');
    b.type='button'; b.id='jwHeaderTheme'; b.className='jw3-icon';
    b.setAttribute('aria-label','تغيير المظهر');
    b.innerHTML=MOON;
    b.onclick=function(){var t=document.getElementById('topThemeToggle'); if(t) t.click();};
    bar.appendChild(b);
    sync();
  }
  function sync(){
    var b=document.getElementById('jwHeaderTheme'); if(!b) return;
    var dark=document.body.classList.contains('dark');
    b.innerHTML=dark?SUN:MOON;
  }
  place(); setTimeout(place,500); setTimeout(place,1500); setTimeout(sync,2500);
  document.addEventListener('click',function(){setTimeout(sync,60)},true);
})();
