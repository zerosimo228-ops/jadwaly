
/* ================= مواقيت الصلاة =================
   الحساب كله على الجهاز من إحداثيات المدينة (خوارزمية PrayTimes المعروفة)،
   مفيش أي طلب إنترنت ومفيش صلاحية موقع. لو الشمس مش بتوصل لزاوية الفجر أو
   العشاء في مدينة شمالية، بنكتب «—» بدل ما نخترع وقت.
   الإعدادات في jadwaly_prayer (بتتزامن مع حساب الطالب زي باقي إعداداته). */
(function(){
  'use strict';
  var KEY='jadwaly_prayer';
  var METHODS={
    egypt:{name:'الهيئة المصرية العامة للمساحة',fajr:19.5,isha:17.5},
    mwl:{name:'رابطة العالم الإسلامي',fajr:18,isha:17},
    umm:{name:'أم القرى (مكة المكرمة)',fajr:18.5,isha:'90'},
    karachi:{name:'جامعة العلوم الإسلامية بكراتشي',fajr:18,isha:18},
    isna:{name:'الجمعية الإسلامية لأمريكا الشمالية',fajr:15,isha:15},
    dubai:{name:'دبي',fajr:18.2,isha:18.2},
    turkey:{name:'تركيا (ديانت)',fajr:18,isha:17}
  };
  var PLACES=[
    {id:'EG',tz:'Africa/Cairo',name:'مصر',cities:[
      ['cairo','القاهرة',30.044,31.236],['giza','الجيزة',30.013,31.208],['alex','الإسكندرية',31.200,29.919],
      ['zagazig','الزقازيق',30.588,31.502],['mansoura','المنصورة',31.041,31.379],['tanta','طنطا',30.789,31.000],
      ['banha','بنها',30.466,31.184],['kafrelsheikh','كفر الشيخ',31.112,30.940],['damanhour','دمنهور',31.034,30.470],
      ['shebin','شبين الكوم',30.556,31.010],['portsaid','بورسعيد',31.265,32.302],['ismailia','الإسماعيلية',30.596,32.271],
      ['suez','السويس',29.966,32.549],['damietta','دمياط',31.417,31.814],['fayoum','الفيوم',29.308,30.842],
      ['benisuef','بني سويف',29.074,31.098],['minya','المنيا',28.109,30.750],['asyut','أسيوط',27.181,31.184],
      ['sohag','سوهاج',26.560,31.695],['qena','قنا',26.155,32.727],['luxor','الأقصر',25.687,32.640],
      ['aswan','أسوان',24.089,32.900],['hurghada','الغردقة',27.257,33.812],['sharm','شرم الشيخ',27.916,34.330],
      ['matrouh','مرسى مطروح',31.354,27.237],['arish','العريش',31.132,33.798],['october','6 أكتوبر',29.936,30.918]
    ]},
    {id:'SA',tz:'Asia/Riyadh',name:'السعودية',cities:[['makkah','مكة المكرمة',21.4225,39.8262],['madinah','المدينة المنورة',24.4686,39.6142],['riyadh','الرياض',24.7136,46.6753],['jeddah','جدة',21.4858,39.1925],['dammam','الدمام',26.4207,50.0888]]},
    {id:'AE',tz:'Asia/Dubai',name:'الإمارات',cities:[['dubai','دبي',25.2048,55.2708],['abudhabi','أبوظبي',24.4539,54.3773],['sharjah','الشارقة',25.3463,55.4209]]},
    {id:'KW',tz:'Asia/Kuwait',name:'الكويت',cities:[['kuwait','مدينة الكويت',29.3759,47.9774]]},
    {id:'QA',tz:'Asia/Qatar',name:'قطر',cities:[['doha','الدوحة',25.2854,51.5310]]},
    {id:'BH',tz:'Asia/Bahrain',name:'البحرين',cities:[['manama','المنامة',26.2285,50.5860]]},
    {id:'OM',tz:'Asia/Muscat',name:'عُمان',cities:[['muscat','مسقط',23.5880,58.3829]]},
    {id:'JO',tz:'Asia/Amman',name:'الأردن',cities:[['amman','عمّان',31.9539,35.9106]]},
    {id:'PS',tz:'Asia/Gaza',name:'فلسطين',cities:[['quds','القدس',31.7683,35.2137],['gaza','غزة',31.5017,34.4668]]},
    {id:'LB',tz:'Asia/Beirut',name:'لبنان',cities:[['beirut','بيروت',33.8938,35.5018]]},
    {id:'SY',tz:'Asia/Damascus',name:'سوريا',cities:[['damascus','دمشق',33.5138,36.2765]]},
    {id:'IQ',tz:'Asia/Baghdad',name:'العراق',cities:[['baghdad','بغداد',33.3152,44.3661]]},
    {id:'LY',tz:'Africa/Tripoli',name:'ليبيا',cities:[['tripoli','طرابلس',32.8872,13.1913]]},
    {id:'TN',tz:'Africa/Tunis',name:'تونس',cities:[['tunis','تونس',36.8065,10.1815]]},
    {id:'DZ',tz:'Africa/Algiers',name:'الجزائر',cities:[['algiers','الجزائر',36.7538,3.0588]]},
    {id:'MA',tz:'Africa/Casablanca',name:'المغرب',cities:[['rabat','الرباط',34.0209,-6.8416],['casablanca','الدار البيضاء',33.5731,-7.5898]]},
    {id:'SD',tz:'Africa/Khartoum',name:'السودان',cities:[['khartoum','الخرطوم',15.5007,32.5599]]},
    {id:'YE',tz:'Asia/Aden',name:'اليمن',cities:[['sanaa','صنعاء',15.3694,44.1910]]},
    {id:'TR',tz:'Europe/Istanbul',name:'تركيا',cities:[['istanbul','إسطنبول',41.0082,28.9784]]},
    {id:'GB',tz:'Europe/London',name:'بريطانيا',cities:[['london','لندن',51.5074,-0.1278]]},
    {id:'DE',tz:'Europe/Berlin',name:'ألمانيا',cities:[['berlin','برلين',52.5200,13.4050]]},
    {id:'FR',tz:'Europe/Paris',name:'فرنسا',cities:[['paris','باريس',48.8566,2.3522]]},
    {id:'US',tz:'America/New_York',name:'أمريكا',cities:[['newyork','نيويورك',40.7128,-74.0060]]},
    {id:'CA',tz:'America/Toronto',name:'كندا',cities:[['toronto','تورونتو',43.6532,-79.3832]]},
    {id:'MY',tz:'Asia/Kuala_Lumpur',name:'ماليزيا',cities:[['kl','كوالالمبور',3.1390,101.6869]]},
    {id:'ID',tz:'Asia/Jakarta',name:'إندونيسيا',cities:[['jakarta','جاكرتا',-6.2088,106.8456]]},
    {id:'PK',tz:'Asia/Karachi',name:'باكستان',cities:[['karachi','كراتشي',24.8607,67.0011],['islamabad','إسلام آباد',33.6844,73.0479]]},
    {id:'IN',tz:'Asia/Kolkata',name:'الهند',cities:[['delhi','دلهي',28.6139,77.2090]]}
  ];

  var D2R=Math.PI/180, R2D=180/Math.PI;
  function dsin(d){return Math.sin(d*D2R)} function dcos(d){return Math.cos(d*D2R)}
  function dtan(d){return Math.tan(d*D2R)} function darcsin(x){return Math.asin(x)*R2D}
  function darccos(x){return Math.acos(x)*R2D} function darctan2(y,x){return Math.atan2(y,x)*R2D}
  function darccot(x){return Math.atan(1/x)*R2D}
  function fixAngle(a){a=a-360*Math.floor(a/360);return a<0?a+360:a}
  function fixHour(a){a=a-24*Math.floor(a/24);return a<0?a+24:a}
  function julian(y,m,d){
    if(m<=2){y-=1;m+=12}
    var A=Math.floor(y/100), B=2-A+Math.floor(A/4);
    return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5;
  }
  function sunPos(jd){
    var D=jd-2451545.0;
    var g=fixAngle(357.529+0.98560028*D);
    var q=fixAngle(280.459+0.98564736*D);
    var L=fixAngle(q+1.915*dsin(g)+0.020*dsin(2*g));
    var e=23.439-0.00000036*D;
    var RA=darctan2(dcos(e)*dsin(L),dcos(L))/15;
    return {decl:darcsin(dsin(e)*dsin(L)),eqt:q/15-fixHour(RA)};
  }
  function midDay(jd,t){return fixHour(12-sunPos(jd+t).eqt)}
  function angleTime(jd,lat,angle,t,dir){
    var d=sunPos(jd+t).decl;
    var noon=midDay(jd,t);
    var r=(-dsin(angle)-dsin(d)*dsin(lat))/(dcos(d)*dcos(lat));
    if(r>1||r<-1) return NaN;
    var h=darccos(r)/15;
    return noon+(dir==='ccw'?-h:h);
  }
  function asrTime(jd,lat,factor,t){
    var d=sunPos(jd+t).decl;
    return angleTime(jd,lat,-darccot(factor+dtan(Math.abs(lat-d))),t,'cw');
  }
  /* ساعات UTC عشرية لليوم المطلوب */
  function timesUTC(y,m,d,lat,lng,methodKey,asrFactor){
    var M=METHODS[methodKey]||METHODS.egypt;
    var jd=julian(y,m,d)-lng/(15*24);
    var t=0.5;
    var fajr=angleTime(jd,lat,M.fajr,t,'ccw');
    var sunrise=angleTime(jd,lat,0.833,t,'ccw');
    var asr=asrTime(jd,lat,asrFactor||1,t);
    var sunset=angleTime(jd,lat,0.833,t,'cw');
    var isha=(M.isha==='90')?sunset+1.5:angleTime(jd,lat,M.isha,t,'cw');
    var dhuhr=midDay(jd,isFinite(fajr)?fajr:12);
    for(var it=0;it<2;it++){
      if(isFinite(fajr)){var f2=angleTime(jd,lat,M.fajr,(isFinite(fajr)?fajr:12)/24,'ccw');if(isFinite(f2))fajr=f2}
      if(isFinite(sunrise)){var s2=angleTime(jd,lat,0.833,(isFinite(sunrise)?sunrise:12)/24,'ccw');if(isFinite(s2))sunrise=s2}
      if(isFinite(asr)){var a2=asrTime(jd,lat,asrFactor||1,(isFinite(asr)?asr:15)/24);if(isFinite(a2))asr=a2}
      if(isFinite(sunset)){var u2=angleTime(jd,lat,0.833,(isFinite(sunset)?sunset:18)/24,'cw');if(isFinite(u2))sunset=u2}
      if(M.isha==='90'){isha=sunset+1.5}
      else if(isFinite(isha)){var i2=angleTime(jd,lat,M.isha,(isFinite(isha)?isha:20)/24,'cw');if(isFinite(i2))isha=i2}
      dhuhr=midDay(jd,(isFinite(fajr)?fajr:12)/24);
    }
    var adj=-lng/15;
    return {fajr:fajr+adj,sunrise:sunrise+adj,dhuhr:dhuhr+adj,asr:asr+adj,maghrib:sunset+adj,isha:isha+adj};
  }
  function settings(){
    var v=null;try{v=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
    if(!v||typeof v!=='object') return {country:'EG',city:'cairo',method:'egypt',asr:1,remind:false,lead:15,set:false};
    if(!v.country)v.country='EG'; if(!v.city)v.city='cairo'; if(!v.method)v.method='egypt';
    if(v.asr==null)v.asr=1; if(v.lead==null)v.lead=15;
    return v;
  }
  function saveSettings(p){
    var s=settings(); for(var k in p) if(p.hasOwnProperty(k)) s[k]=p[k];
    s.set=true;
    try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}
    try{window.jadwalyCloudScheduleSave&&window.jadwalyCloudScheduleSave()}catch(e){}
    return s;
  }
  function cityOf(s){
    for(var i=0;i<PLACES.length;i++){
      if(PLACES[i].id!==s.country) continue;
      for(var j=0;j<PLACES[i].cities.length;j++){
        var c=PLACES[i].cities[j];
        if(c[0]===s.city) return {country:PLACES[i].name,id:PLACES[i].id,name:c[1],lat:c[2],lng:c[3],tz:PLACES[i].tz};
      }
    }
    var first=PLACES[0].cities[0];
    return {country:PLACES[0].name,id:PLACES[0].id,name:first[1],lat:first[2],lng:first[3],tz:PLACES[0].tz};
  }
  /* أوقات اليوم كـ Date بالتوقيت المحلي للجهاز */
  function dayTimes(date){
    var s=settings(), c=cityOf(s);
    var y=date.getFullYear(), m=date.getMonth()+1, d=date.getDate();
    var u=timesUTC(y,m,d,c.lat,c.lng,s.method,Number(s.asr)||1);
    var base=Date.UTC(y,m-1,d);
    var out={city:c};
    ['fajr','sunrise','dhuhr','asr','maghrib','isha'].forEach(function(k){
      out[k]=isFinite(u[k])?new Date(base+u[k]*3600000):null;
    });
    return out;
  }
  window.jadwalyPrayerDay=dayTimes;

  var NAMES={fajr:'الفجر',sunrise:'الشروق',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'};
  var ORDER=['fajr','sunrise','dhuhr','asr','maghrib','isha'];
  var timer=null;
  function $(id){return document.getElementById(id)}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  var curTz='';
  function hhmm(dt){
    if(!dt) return '—';
    var h=dt.getHours(), m=dt.getMinutes();
    if(curTz){
      try{
        var parts=new Intl.DateTimeFormat('en-GB',{timeZone:curTz,hour:'2-digit',minute:'2-digit',hour12:false}).format(dt).split(':');
        h=Number(parts[0]); m=Number(parts[1]);
      }catch(e){}
    }
    var am=h<12?'ص':'م', hh=h%12||12;
    return hh+':'+(m<10?'0':'')+m+' '+am;
  }
  function tzOffsetMinutes(tz,dt){
    if(!tz) return null;
    try{
      var p=new Intl.DateTimeFormat('en-GB',{timeZone:tz,timeZoneName:'longOffset'}).formatToParts(dt).filter(function(x){return x.type==='timeZoneName'})[0];
      if(!p) return null;
      var m=/GMT([+-])(\d{2}):(\d{2})/.exec(p.value);
      if(!m) return 0;
      return (m[1]==='-'?-1:1)*(Number(m[2])*60+Number(m[3]));
    }catch(e){return null}
  }
  function untilText(ms){
    if(ms<0) ms=0;
    var mins=Math.floor(ms/60000), h=Math.floor(mins/60), m=mins%60;
    if(h>0) return 'باقي '+h+' س و'+m+' د';
    return 'باقي '+m+' دقيقة';
  }
  function nextPrayer(today,now){
    for(var i=0;i<ORDER.length;i++){
      var k=ORDER[i];
      if(k==='sunrise') continue;
      if(today[k]&&today[k].getTime()>now) return {key:k,at:today[k]};
    }
    var tmr=dayTimes(new Date(Date.now()+86400000));
    if(tmr.fajr) return {key:'fajr',at:tmr.fajr,tomorrow:true};
    return null;
  }
  function fillCountries(){
    var s=settings(), sel=$('jwPrCountry');
    if(!sel) return;
    sel.innerHTML=PLACES.map(function(p){return '<option value="'+p.id+'">'+esc(p.name)+'</option>'}).join('');
    sel.value=s.country;
    fillCities(s.city);
  }
  function fillCities(selected){
    var s=settings(), sel=$('jwPrCity');
    if(!sel) return;
    var ctry=null;
    for(var i=0;i<PLACES.length;i++) if(PLACES[i].id===$('jwPrCountry').value) ctry=PLACES[i];
    if(!ctry) return;
    sel.innerHTML=ctry.cities.map(function(c){return '<option value="'+c[0]+'">'+esc(c[1])+'</option>'}).join('');
    sel.value=selected||ctry.cities[0][0];
  }
  function render(){
    var s=settings();
    var today=dayTimes(new Date());
    curTz=today.city.tz||'';
    var now=Date.now();
    var nx=nextPrayer(today,now);
    var cityEl=$('jwPrCityName'); if(cityEl) cityEl.textContent=today.city.name+' · '+today.city.country;
    var dateEl=$('jwPrDate');
    if(dateEl){
      try{dateEl.textContent=new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long'}).format(new Date())}catch(e){dateEl.textContent=''}
    }
    var list=$('jwPrList');
    if(list){
      list.innerHTML=ORDER.map(function(k){
        var isNext=nx&&nx.key===k&&!nx.tomorrow;
        return '<li class="jw-pr-row'+(isNext?' now':'')+(k==='sunrise'?' sunrise':'')+'">'+
          '<span class="jw-pr-name">'+NAMES[k]+'</span>'+
          '<span class="jw-pr-time">'+hhmm(today[k])+'</span>'+
          (isNext?'<span class="jw-pr-badge">اللي جاي</span>':'')+
        '</li>';
      }).join('');
    }
    var nn=$('jwPrNextName'), ni=$('jwPrNextIn');
    if(nn) nn.textContent=nx?(NAMES[nx.key]+(nx.tomorrow?' (بكرة)':'')):'—';
    if(ni) ni.textContent=nx?untilText(nx.at.getTime()-now):'—';
    var note=$('jwPrNote');
    if(note){
      var missing=ORDER.filter(function(k){return !today[k]});
      note.textContent=missing.length
        ? 'الشمس في المدينة دي مش بتوصل لزاوية '+missing.map(function(k){return NAMES[k]}).join(' و')+' النهارده، فبنكتب «—» بدل ما نخترع وقت. جرّب طريقة حساب تانية من الإعدادات.'
        : 'الحساب بيتم على جهازك من إحداثيات '+today.city.name+'، من غير إنترنت ومن غير صلاحية موقع. الأوقات بتوقيت المدينة نفسها.';
    }
    var mSel=$('jwPrMethod'), aSel=$('jwPrAsr'), rCb=$('jwPrRemind'), lSel=$('jwPrLead');
    if(mSel){mSel.innerHTML=Object.keys(METHODS).map(function(k){return '<option value="'+k+'">'+esc(METHODS[k].name)+'</option>'}).join('');mSel.value=s.method}
    if(aSel) aSel.value=String(Number(s.asr)||1);
    if(rCb) rCb.checked=!!s.remind;
    if(lSel) lSel.value=String(Number(s.lead)||15);
    var cSel=$('jwPrCountry'); if(cSel&&cSel.value!==s.country) cSel.value=s.country;
    var ctSel=$('jwPrCity'); if(ctSel&&ctSel.value!==s.city) ctSel.value=s.city;
  }
  function prayerReminders(days){
    var s=settings();
    if(!s.remind) return [];
    var out=[], base=new Date(); base.setHours(0,0,0,0);
    for(var i=0;i<(days||2);i++){
      var d=new Date(base); d.setDate(d.getDate()+i);
      var t=dayTimes(d);
      ['fajr','dhuhr','asr','maghrib','isha'].forEach(function(k){
        if(!t[k]) return;
        var at=new Date(t[k].getTime()-(Number(s.lead)||15)*60000);
        if(at.getTime()<Date.now()-25*60000) return;
        out.push({at:at,title:'قرب أذان '+NAMES[k],body:'أذان '+NAMES[k]+' الساعة '+hhmm(t[k])+' · '+t.city.name,key:'prayer|'+k+'|'+d.toDateString()});
      });
    }
    return out;
  }
  window.jadwalyPrayerReminders=prayerReminders;
  function wire(){
    var c=$('jwPrCountry');
    if(c) c.onchange=function(){saveSettings({country:c.value,city:''});fillCities(null);render()};
    var ct=$('jwPrCity');
    if(ct) ct.onchange=function(){saveSettings({city:ct.value});render()};
    var m=$('jwPrMethod');
    if(m) m.onchange=function(){saveSettings({method:m.value});render()};
    var a=$('jwPrAsr');
    if(a) a.onchange=function(){saveSettings({asr:Number(a.value)});render()};
    var r=$('jwPrRemind');
    if(r) r.onchange=function(){
      saveSettings({remind:!!r.checked});
      if(r.checked&&('Notification' in window)&&Notification.permission==='default'){try{Notification.requestPermission()}catch(e){}}
      render();
    };
    var l=$('jwPrLead');
    if(l) l.onchange=function(){saveSettings({lead:Number(l.value)});render()};
    if(timer) clearInterval(timer);
    timer=setInterval(function(){
      var sec=$('prayer');
      if(sec&&sec.classList.contains('active')) render();
    },20000);
  }
  function boot(){ fillCountries(); wire(); render(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
  window.jadwalyPrayerRender=render;
})();
