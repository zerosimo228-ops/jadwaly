
(function(){
  var EMOJI=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/gu;
  var SEL='h1,h2,h3,h4,.intro-kicker,.panel-head p,.primary,.secondary,.mini,.mobile-more-menu button,.sidebar button,.pill,.zaghlool-copy h2';
  function clean(root){
    (root.querySelectorAll?root.querySelectorAll(SEL):[]).forEach(function(el){
      el.childNodes.forEach(function(n){
        if(n.nodeType===3){
          var t=n.nodeValue.replace(EMOJI,'').replace(/\s{2,}/g,' ').trim();
          if(t!==n.nodeValue) n.nodeValue=t;
        }
      });
    });
  }
  document.addEventListener('DOMContentLoaded',function(){ clean(document); });
  clean(document);
  var mo=new MutationObserver(function(muts){
    var hit=false;
    muts.forEach(function(m){ if(m.type==='childList') hit=true; });
    if(hit) clean(document);
  });
  mo.observe(document.body,{childList:true,subtree:true});
})();
