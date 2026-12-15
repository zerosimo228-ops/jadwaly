
(function(){
  function go(t){
    if(!t) return;
    var el=document.getElementById(t);
    if(!el) return;
    if(typeof window.openTab==="function"){ try{ window.openTab(t); }catch(e){} return; }
    document.querySelectorAll(".tab").forEach(function(x){ x.classList.toggle("active", x.id===t); });
  }
  document.addEventListener("click", function(e){
    var t = e.target && e.target.closest ? e.target.closest("[data-tab]") : null;
    if(t && t.dataset && t.dataset.tab){ go(t.dataset.tab); return; }
    var p = e.target && e.target.closest ? e.target.closest("[data-jw-proxy]") : null;
    if(p){ var id=p.getAttribute("data-jw-proxy"); var b=id?document.getElementById(id):null; if(b){ b.click(); } }
  }, true);
})();
