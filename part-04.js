
(()=>{const f=document.getElementById('developerContactForm');if(!f)return;const phone='9609974100';const status=document.getElementById('developerContactStatus');if(status)status.textContent='عند إرسال النموذج هيفتح واتساب على رقم التواصل، والرسالة هتكون جاهزة للإرسال.';f.addEventListener('submit',e=>{e.preventDefault();const name=document.getElementById('developerContactName').value.trim();const subject=document.getElementById('developerContactSubject').value.trim();const message=document.getElementById('developerContactMessage').value.trim();if(!subject||!message)return;const draft='رسالة من مستخدم جدولي بلس\nالاسم: '+(name||'غير مذكور')+'\nالعنوان: '+subject+'\nالتفاصيل: '+message;const url='https://wa.me/'+phone+'?text='+encodeURIComponent(draft);const opened=window.open(url,'_blank','noopener,noreferrer');if(!opened){status.textContent='المتصفح منع فتح واتساب. انسخ الرابط وافتحه يدويًا: '+url;return;}status.textContent='فتحنا واتساب وجهّزنا رسالتك. اضغط إرسال داخل واتساب لإيصالها للمطوّر.';});})();

const $z=id=>document.getElementById(id);
function updateZaghlool(message){const el=$z('zaghloolMessage');if(el)el.textContent=message;}
const zaghloolTips=['قسّم الدرس إلى أجزاء صغيرة، وابدأ بأول جزء فقط.','ابدأ بالمهمة الأهم بدل التنقل بين مواد كثيرة.','بعد المذاكرة، اختبر نفسك من غير النظر إلى الكتاب.','اكتب سؤالًا واحدًا لم تفهمه وارجع له بعد الجلسة.'];
const zaghloolCheers=['إنجاز مهمة واحدة أفضل من تأجيل الخطة كلها.','ركز في الخطوة الحالية، مش في كل اللي وراك.','كل جلسة منتظمة بتبني عادة أقوى.'];
function renderAchievements(){
 const box=$z('achievementsGrid');if(!box)return;
 const done=tasks.filter(t=>t.done).length;
 const items=[
  {icon:'🌱',name:'أول خطوة',desc:'إكمال أول مهمة',ok:done>=1},
  {icon:'📚',name:'منظّم',desc:'تسجيل 5 دروس',ok:lessons.length>=5},
  {icon:'🔥',name:'مثابر',desc:'إكمال 10 مهام',ok:done>=10},
  {icon:'⏱️',name:'تركيز',desc:'إنجاز 3 جلسات تركيز',ok:focusSessions.length>=3},
  {icon:'🏆',name:'إنجاز كبير',desc:'إكمال 25 مهمة',ok:done>=25}
 ];
 box.innerHTML=items.map(a=>`<article class="achievement ${a.ok?'unlocked':'locked'}"><span>${a.icon}</span><b>${a.name}</b><small>${a.desc}</small><em>${a.ok?'تم الفتح':'مقفولة'}</em></article>`).join('');
}
$z('zaghloolTip')?.addEventListener('click',()=>updateZaghlool(zaghloolTips[Math.floor(Math.random()*zaghloolTips.length)]));
$z('zaghloolCheer')?.addEventListener('click',()=>updateZaghlool(zaghloolCheers[Math.floor(Math.random()*zaghloolCheers.length)]));
$z('reloadAppBtn')?.addEventListener('click',()=>location.reload());
