
(function(){
  // Western digits everywhere (Egyptian apps convention)
  var origDate=Date.prototype.toLocaleDateString, origNum=Number.prototype.toLocaleString;
  Date.prototype.toLocaleDateString=function(l,o){ if(typeof l==='string'&&l.indexOf('ar')===0){ l='ar-EG-u-nu-latn'; } return origDate.call(this,l,o); };
  Number.prototype.toLocaleString=function(l,o){ if(typeof l==='string'&&l.indexOf('ar')===0){ l='ar-EG-u-nu-latn'; } return origNum.call(this,l,o); };
  // proxy menu items -> existing hidden controls
  document.addEventListener('click',function(e){
    var t=e.target.closest('[data-jw-proxy]'); if(!t) return;
    var id=t.getAttribute('data-jw-proxy'), el=document.getElementById(id);
    var menu=document.getElementById('mobileMoreMenu');
    if(menu){menu.classList.remove('show');menu.setAttribute('aria-hidden','true');}
    if(el){ el.click(); }
  });
  // keep the header date in western digits even if it was rendered before the patch
  function fixDate(){
    var d=document.getElementById('todayDate'); if(!d) return;
    var now=new Date();
    var days=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
    var months=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    d.textContent=days[now.getDay()]+'، '+now.getDate()+' '+months[now.getMonth()]+' '+now.getFullYear();
  }
  document.addEventListener('DOMContentLoaded',fixDate); fixDate(); setInterval(fixDate,60000);
})();
