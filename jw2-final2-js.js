
(function(){
  var doc=document;
  function qa(s,r){return Array.prototype.slice.call((r||doc).querySelectorAll(s))}
  function fixNotifRow(){
    var row=doc.querySelector('#settings .panel .tool-row');
    if(!row||row.dataset.jwfix==='1') return;
    var btns=qa('button',row);
    if(btns.length){
      var wrap=doc.createElement('div'); wrap.className='jw-btnrow';
      btns.forEach(function(b){ wrap.appendChild(b); });
      row.insertBefore(wrap,row.firstChild);
    }
    row.dataset.jwfix='1';
  }
  function paintDots(){
    var box=doc.getElementById('allLessons'); if(!box) return;
    qa('.list-item',box).forEach(function(r){
      if(r.dataset.jwdot==='1') return;
      var b=r.querySelector('b'); if(!b) return;
      var name=(b.textContent||'').trim(), col='#4A3BD0';
      try{ if(typeof subjectColor==='function') col=subjectColor(name,0); else if(typeof subjectColorBase==='function') col=subjectColorBase(name); }catch(e){}
      r.style.setProperty('--c-line',col);
      r.classList.add('jw-cdot'); r.dataset.jwdot='1';
    });
  }
  function fixTimer(){
    var fp=doc.getElementById('focusClock'); if(!fp) return;
    var p=fp.closest('.panel'); if(p&&!p.classList.contains('jw-timer-panel')) p.classList.add('jw-timer-panel');
  }
  function tick(){ fixNotifRow(); paintDots(); fixTimer(); }
  var mo=new MutationObserver(tick);
  mo.observe(doc.body,{childList:true,subtree:true});
  doc.addEventListener('click',function(){ setTimeout(tick,80); },true);
  if(doc.readyState==='loading') doc.addEventListener('DOMContentLoaded',tick); else tick();
  setTimeout(tick,500); setTimeout(tick,1500);
})();
