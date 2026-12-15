(function(){
  function inApp(){ return !!(window.Capacitor || /Electron/i.test(navigator.userAgent) || /jadwaly-desktop/i.test(navigator.userAgent)); }
  if(!inApp()) return;
  function msg(t){ var m=document.getElementById('jwTestNotifMsg'); if(m) m.textContent=t; }
  async function fire(){
    msg('بنجهز الإشعار…');
    try{
      var cap=window.Capacitor;
      var LN=cap&&cap.Plugins&&cap.Plugins.LocalNotifications;
      if(LN){
        var p=await LN.requestPermissions();
        if(p&&p.display==='granted'){
          await LN.schedule({notifications:[{id:(Date.now()%2000000000),title:'جدولي بلس',body:'الإشعارات شغالة ✓',schedule:{at:new Date(Date.now()+1500)}}]});
          msg('اتبعت. لو مشفتهوش بص في إشعارات النظام.');
          return;
        }
        msg('الإذن مرفوض. افتح إعدادات التليفون واسمح بإشعارات جدولي بلس.');
        return;
      }
      if('Notification' in window){
        var perm=Notification.permission==='granted'?'granted':await Notification.requestPermission();
        if(perm==='granted'){ new Notification('جدولي بلس',{body:'الإشعارات شغالة ✓'}); msg('اتبعت.'); return; }
        msg('الإذن مرفوض من النظام.');
        return;
      }
      msg('الإشعارات مش مدعومة على الجهاز ده.');
    }catch(e){ msg('حصلت مشكلة: '+((e&&e.message)||e)); }
  }
  function build(){
    var sec=document.getElementById('settings');
    if(!sec||document.getElementById('jwTestNotif')) return;
    var box=document.createElement('div');
    box.id='jwTestNotif';
    box.className='panel';
    box.innerHTML='<div class="panel-head"><div><h2>جرّب إشعار</h2><p>هيبعتلك إشعار دلوقتي على طول، عشان تتأكد إن الإشعارات شغالة على جهازك.</p></div></div><button class="primary" type="button" id="jwTestNotifBtn">جرّب إشعار</button><p id="jwTestNotifMsg" style="margin-top:10px;font-size:13px"></p>';
    sec.appendChild(box);
    var b=document.getElementById('jwTestNotifBtn');
    if(b) b.addEventListener('click',fire);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',build); else build();
  window.addEventListener('jadwaly:signed-in',build);
})();
