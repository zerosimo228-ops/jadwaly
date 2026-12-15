
(function(){
  if(window.Capacitor) return;
  if(!('serviceWorker' in navigator)) return;
  if(location.protocol!=='https:'&&location.protocol!=='http:') return;
  window.addEventListener('load',function(){
    navigator.serviceWorker.register('sw.js').catch(function(){});
  });
})();
