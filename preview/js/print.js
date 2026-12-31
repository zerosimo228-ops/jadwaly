/* jw3-pdf-js */
(function(){
  function collectCSS(root){
    var out=[];
    function keep(sel){
      var ok=false;
      String(sel||'').split(',').forEach(function(one){
        var s=one.trim();
        if(!s) return;
        var clean=s.replace(/::?(before|after|first-line|first-letter|placeholder|selection|marker)$/,'');
        if(!clean) clean='*';
        try{ if(root.matches(clean)||root.querySelector(clean)) ok=true; }catch(e){}
      });
      return ok;
    }
    function walk(rules){
      for(var i=0;i<rules.length;i++){
        var r=rules[i];
        try{
          if(r.type===1){ if(keep(r.selectorText)) out.push(r.cssText); }
          else if(r.type===4){ if(r.conditionText&&/print/i.test(r.conditionText)) continue; walk(r.cssRules); }
          else if(r.type===5){ out.push(r.cssText); }
        }catch(e){}
      }
    }
    for(var i=0;i<document.styleSheets.length;i++){
      try{ walk(document.styleSheets[i].cssRules); }catch(e){}
    }
    return out.join('\n');
  }
  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  async function rasterise(){
    var node=document.getElementById('printablePlanner');
    if(!node) throw new Error('لا توجد معاينة للطباعة');
    var W=794;
    var clone=node.cloneNode(true);
    clone.removeAttribute('id');
    clone.style.width=W+'px'; clone.style.maxWidth='none'; clone.style.margin='0';
    // The clone is rendered inside an SVG image, which cannot load relative URLs,
    // so every picture is inlined as a data URL first (and dropped if it cannot be).
    var pics=clone.querySelectorAll('img');
    for(var pi=0;pi<pics.length;pi++){
      try{
        var src=pics[pi].getAttribute('src')||'';
        if(!src||src.indexOf('data:')===0) continue;
        var resp=await fetch(new URL(src,node.baseURI).href);
        var blob=await resp.blob();
        pics[pi].setAttribute('src',await new Promise(function(res){var fr=new FileReader();fr.onload=function(){res(fr.result)};fr.readAsDataURL(blob)}));
      }catch(e){ pics[pi].remove(); }
    }
    // Keep the sheet's own right-to-left flow: the clone is a bare div and would
    // otherwise fall back to the page default.
    clone.setAttribute('dir','rtl');
    clone.style.direction='rtl';
    var host=document.createElement('div');
    host.style.cssText='position:fixed;left:-20000px;top:0;width:'+W+'px;background:#fff';
    var styleEl=document.createElement('style');
    styleEl.textContent=collectCSS(clone);
    host.appendChild(styleEl);
    host.appendChild(clone);
    document.body.appendChild(host);
    var H=Math.max(200,Math.ceil(clone.getBoundingClientRect().height));
    // The host sits off-screen for measurement; that offset would serialize into the
    // SVG and push the whole sheet outside the image, so neutralise it first.
    host.style.cssText='position:static;left:0;top:0;width:'+W+'px;background:#fff';
    var xml=new XMLSerializer().serializeToString(host);
    host.remove();
    var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'">'+
      '<foreignObject x="0" y="0" width="'+W+'" height="'+H+'">'+xml+'</foreignObject></svg>';
    var url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    return new Promise(function(resolve,reject){
      var img=new Image();
      img.onload=function(){
        try{
          var pageH=Math.round(W*1123/794);
          var scale=2;
          var pages=[];
          for(var y=0;y<H;y+=pageH){
            var h=Math.min(pageH,H-y);
            var cv=document.createElement('canvas');
            cv.width=W*scale; cv.height=h*scale;
            var ctx=cv.getContext('2d');
            ctx.fillStyle='#fff'; ctx.fillRect(0,0,cv.width,cv.height);
            ctx.drawImage(img,0,-y*scale,W*scale,H*scale);
            pages.push(cv);
          }
          resolve(pages);
        }catch(e){ reject(e); }
      };
      img.onerror=function(){ reject(new Error('تعذّر تحويل المعاينة إلى صورة')); };
      img.src=url;
    });
  }
  window.jadwalyRasterisePreview=rasterise;
  window.exportPlannerPdf=async function(){
    var pages;
    try{ pages=await rasterise(); }
    catch(e){ pages=(typeof window.plannerPages==='function')?window.plannerPages():[]; }
    if(!pages||!pages.length) throw new Error('لا توجد صفحات للتصدير');
    var bytes=window.pdfBytesFromPages(pages);
    var blob=new Blob([bytes],{type:'application/pdf'});
    var name='jadwaly-plan-'+new Date().toISOString().slice(0,10)+'.pdf';
    var url=URL.createObjectURL(blob);
    var a=document.createElement('a'); a.href=url; a.download=name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){URL.revokeObjectURL(url)},8000);
    if(window.Capacitor||/wv\)|; wv/.test(navigator.userAgent)) window.showPdfPages(pages);
    return pages.length;
  };
})();
/* jw-h2c-lib */
(function(){
  var src='assets/html2canvas.js', p=null;
  window.__jwH2C=function(){
    if(window.html2canvas) return Promise.resolve(window.html2canvas);
    if(p) return p;
    p=new Promise(function(res,rej){
      var sc=document.createElement('script');
      sc.src=src;
      sc.onload=function(){ window.html2canvas?res(window.html2canvas):rej(new Error('no h2c')) };
      sc.onerror=function(){ rej(new Error('h2c load fail')) };
      document.head.appendChild(sc);
    });
    return p;
  };
})();
