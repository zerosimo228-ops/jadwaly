
(()=>{
 const VERSION='2.6';
 document.querySelectorAll('[data-app-version]').forEach(el=>{el.textContent=VERSION});
 const hint=document.getElementById('downloadHint');
 if(hint)hint.dataset.version=VERSION;
 const nativeApp=!!(window.Capacitor||location.protocol==='file:'||location.protocol==='capacitor:');
 const standalone=document.getElementById('downloadStandaloneRow');
 if(standalone)standalone.style.display='';
})();
