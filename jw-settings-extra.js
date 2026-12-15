
(function(){
  var openSync=document.getElementById('jwAdvancedSync');
  if(openSync) openSync.addEventListener('click',function(){
    var b=document.getElementById('jadwalyCloudOpen');
    if(b) b.click();
  });
  var replay=document.getElementById('jwReplayFlow');
  if(replay) replay.addEventListener('click',function(){
    if(!confirm('هيظهر لك تسجيل البداية من أول وجديد. بياناتك مش هتتأثر. تحب تكمل؟')) return;
    try{ localStorage.removeItem('jadwaly_flow_v1'); localStorage.removeItem('jadwaly_onboard_v2'); }catch(e){}
    location.reload();
  });
})();

