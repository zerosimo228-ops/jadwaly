
(()=>{
 const POS_KEY='jadwaly_zaghlool_position_v3', HIDDEN_KEY='jadwaly_zaghlool_hidden', EDGE=28;
 const tips=['أهلًا! جاهز نبدأ خطوة صغيرة؟','قسّم المهمة الكبيرة لأجزاء بسيطة.','خد دقيقة ترتّب أولوياتك وبعدها ابدأ.','أنا هنا أفكّرك: جلسة واحدة تكفي كبداية.','راجع اللي ذاكرته بسؤالين من غير ما تبص.','متنساش تاخد استراحة قصيرة بين الجلسات.'];
 const b=document.createElement('button');b.type='button';b.id='zaghloolFloat';
 b.setAttribute('aria-label','زغلول: اسحبني لأي مكان في الصفحة، واضغط عليّ لرسالة أو للرجوع لمكاني');
 b.innerHTML='<canvas class="zaghlool-character" aria-hidden="true"></canvas><span class="zaghlool-bubble" role="status"></span>';
 document.body.appendChild(b);
 window.jwZagTips=tips;
 const cloudPanel=document.getElementById('jadwalyCloudPanel');
 if(cloudPanel){
   const syncAuth=()=>document.body.classList.toggle('auth-open',cloudPanel.classList.contains('show'));
   try{new MutationObserver(syncAuth).observe(cloudPanel,{attributes:true,attributeFilter:['class']})}catch(e){}
   syncAuth();
 }
})();
