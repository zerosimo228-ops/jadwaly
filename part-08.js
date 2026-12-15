
(function(){
  var cap=window.Capacitor, LN=cap&&cap.Plugins&&cap.Plugins.LocalNotifications;
  window.jadwalyNativeNotifications=!!LN;
  var statusEl=document.getElementById('nativeNotifStatus');
  function setStatus(t,cls){if(!statusEl)return;statusEl.style.display='';statusEl.textContent=t;statusEl.className='notice '+(cls||'');}
  function lead(){try{var r=JSON.parse(localStorage.getItem('jadwaly_reminders')||'null');return r&&r.lessonLead?Number(r.lessonLead):10}catch(e){return 10}}
  function planEntries(){
    var dated={};try{dated=JSON.parse(localStorage.getItem('jadwaly_print_date_plans')||'{}')}catch(e){}
    var out=[],today=new Date();today.setHours(0,0,0,0);var leadM=lead();
    for(var i=0;i<8;i++){
      var d=new Date(today);d.setDate(d.getDate()+i);
      var key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      var plan=dated[key];if(!Array.isArray(plan))continue;
      plan.filter(function(x){return x.type==='study'}).forEach(function(x){
        var startM=Number(x.start)||0;
        var at=new Date(d);at.setHours(Math.floor(startM/60),startM%60,0,0);
        at=new Date(at.getTime()-leadM*60000);
        if(at.getTime()>Date.now()+60000)out.push({at:at,title:x.title||'جلسة مذاكرة',startM:startM,key:key});
      });
    }
    return out;
  }
  function hhmm(m){return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
  async function ensureChannel(){try{await LN.createChannel({id:'jadwaly-sessions',name:'تذكيرات جلسات المذاكرة',description:'تنبيه قبل كل جلسة مذاكرة',importance:4,visibility:1,lights:true,vibration:true})}catch(e){}}
  window.jadwalyNativeSync=async function(force){
    if(!LN)return {ok:false,reason:'web'};
    try{
      var perm=await LN.checkPermissions();
      if(perm.display!=='granted'&&force){perm=await LN.requestPermissions();}
      if(perm.display!=='granted'){if(force)setStatus('الإشعارات مش مسموح بيها. افتح إعدادات التطبيق واسمح لإشعارات جدولي بلس.','warn');return {ok:false,reason:'denied'}}
      await ensureChannel();
      var pending=await LN.getPending();
      var list=(pending&&pending.notifications)||[];
      if(list.length){await LN.cancel({notifications:list.map(function(n){return {id:n.id}})})}
      var entries=planEntries();
      var notes=entries.slice(0,60).map(function(e,i){return {id:i+1,title:'قربت جلسة '+e.title.replace('مذاكرة ',''),body:'جلسة الساعة '+hhmm(e.startM)+' · جدولي بلس',schedule:{at:e.at},channelId:'jadwaly-sessions',smallIcon:'ic_stat_icon_config_sample',autoCancel:true}});
      if(notes.length){await LN.schedule({notifications:notes})}
      var exact='';
      try{var ex=await LN.checkExactNotificationSetting&&LN.checkExactNotificationSetting();if(ex&&ex.exact_alarm&&ex.exact_alarm!=='granted')exact=' لو التوقيت مش دقيق، اسمح بـ«التنبيهات والمنبهات» من إعدادات التطبيق.'}catch(e){}
      setStatus('الإشعارات مفعّلة على الجهاز: '+notes.length+' تذكير قبل جلساتك في الأيام الجاية.'+exact,'good');
      return {ok:true,count:notes.length};
    }catch(err){setStatus('مش قادر أجدول الإشعارات: '+((err&&err.message)||err),'warn');return {ok:false,reason:String(err)}}
  };
  var en=document.getElementById('enableNotifications');
  if(en&&LN){en.onclick=async function(){await window.jadwalyNativeSync(true)};
    LN.checkPermissions().then(function(p){if(p&&p.display==='granted'){window.jadwalyNativeSync(false)}}).catch(function(){});
  }
  var tb=document.getElementById('testNotification');
  if(tb){tb.addEventListener('click',async function(){
    if(!LN){alert('الإشعارات المجدولة على الجهاز متاحة في تطبيق أندرويد بس. هنا التذكيرات بتظهر وأنت فاتح الصفحة.');return}
    try{
      var perm=await LN.requestPermissions();
      if(perm.display!=='granted'){setStatus('محتاج تسمح بالإشعارات الأول.','warn');return}
      await ensureChannel();
      await LN.schedule({notifications:[{id:999,title:'جدولي بلس',body:'كده الإشعارات شغالة على جهازك ✅',schedule:{at:new Date(Date.now()+5000)},channelId:'jadwaly-sessions'}]});
      setStatus('هنبعت لك إشعار تجريبي بعد 5 ثواني. اطلع من التطبيق أو اقفل الشاشة وشوفه.','good');
    }catch(err){setStatus('مش قادر أجدول إشعار تجريبي: '+((err&&err.message)||err),'warn')}
  })}
  if(LN){LN.checkPermissions().then(function(p){if(p&&p.display==='granted'){window.jadwalyNativeSync(false)}}).catch(function(){});}
  else{setStatus('التذكيرات هنا بتظهر وأنت فاتح الصفحة بس. في تطبيق أندرويد بتوصل على الجهاز حتى لو التطبيق مقفول.','')}
})();
