

/* Jadwaly: the twelve approved weekly designs as data-driven sheet templates.
   body(ctx) returns the design's own .sheet markup built from the real week.
   ctx = {days:[{name, num, lessons:[{s,a,b,t}]}], subjects:[{name,color,days:[i]}], tasks:[{text,meta,done}]} */
const JWD=(function(){
const AR='٠١٢٣٤٥٦٧٨٩';
const ar=n=>String(n).replace(/\d/g,d=>AR[d]);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SVG={
 sprig:'<svg class="sprig" viewBox="0 0 120 60" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"><path d="M6 52C28 52 46 40 60 22c6-8 12-13 22-16"/><path d="M60 22c-9-2-15-8-16-16 9 1 15 6 16 16Z"/><path d="M44 34c-9-1-15-6-17-14 9 0 15 5 17 14Z"/><path d="M78 30c-1-9 3-16 11-19 0 9-4 15-11 19Z"/><path d="M92 18c2-8 7-13 15-14-2 8-7 13-15 14Z"/></svg>',
 cap:'<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M32 12 8 22l24 10 24-10z"/><path d="M18 26v12c0 5 6 8 14 8s14-3 14-8V26"/><path d="M52 24v12"/></svg>',
 moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M20 14.5A8 8 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/></svg>',
 star:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.6 6.2L20 10l-6.4 1.8L12 18l-1.6-6.2L4 10l6.4-1.8z"/></svg>',
 leaf:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4c0 9-5 14-13 14H4c0-9 5-14 13-14z"/><path d="M4 20C6 14 10 10 16 8"/></svg>',
 cup:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 9h2.5a2.5 2.5 0 0 1 0 5H16"/><path d="M6 3v2M10 3v2M14 3v2"/></svg>'
};
const HOURS=[['١٠ ص',10],['١١ ص',11],['٤ م',16],['٥ م',17],['٦ م',18],['٧ م',19]];
function hourOf(s){
  if(!s) return null;
  let str=String(s).replace(/[٠-٩]/g,d=>AR.indexOf(d));
  const m=str.match(/(\d{1,2})(?::(\d{2}))?/); if(!m) return null;
  let h=+m[1];
  if(/م|pm/i.test(str) && h<12) h+=12;
  if(/ص|am/i.test(str) && h===12) h=0;
  return h;
}
function dur(a,b){
  const x=hourOf(a), y=hourOf(b);
  if(x==null||y==null) return '٦٠ د';
  let d=(y-x)*60; if(d<=0) d+=12*60;
  return ar(d)+' د';
}
function restRow(){return '<div class="rest">يوم راحة · مراجعة خفيفة أو مفيش</div>';}
const palette=['#b96a4b','#3d4a5c','#6f8f7a','#8a6fbf','#c08a3e','#4a7fa3','#a4562f','#5b7f8f'];
function subjOf(ctx,days){
  if(ctx&&ctx.subjects&&ctx.subjects.length) return ctx.subjects;
  const map={};
  days.forEach((d,i)=>d.lessons.forEach(l=>{ (map[l.s]=map[l.s]||{name:l.s,color:'',days:[]}).days.push(i); }));
  return Object.values(map).map((s,i)=>({name:s.name,color:palette[i%palette.length],days:s.days}));
}

/* 1 - فينتاج / مذكراتي */
function d1(days,ctx){
  const rows=days.map(d=>{
    const inner=d.lessons.length
      ? d.lessons.map(l=>`<div class="s"><time>${esc(l.a)} – ${esc(l.b)}</time><b>${esc(l.s)}</b><i></i><small>${esc(l.t||'')}</small></div>`).join('')
      : restRow();
    return `<div class="row"><div class="daytab"><b>${esc(d.name)}</b><span>${esc(d.num)}</span></div><div>${inner}</div></div>`;
  }).join('');
  const idx=subjOf(ctx,days).slice(0,6).map((s,i)=>`<div class="idx"><span>${ar(i*4+3)}</span>${esc(s.name)}</div>`).join('');
  return `<div class="sheet t1"><div class="frame"></div><div class="pad">
<div class="head"><div><div class="kicker">دفتر الأسبوع</div><h1>جدول مذاكرتي</h1></div>
<div class="week"><b>${esc(ctx.range||'')}</b>${esc(ctx.term||'')}</div></div>
<div class="body"><div>${rows}</div>
<div class="side">
<div class="card"><h3>فهرس المواد</h3>${idx}</div>
<div class="card"><h3>هدف الأسبوع</h3><div class="lines"></div></div>
<div class="card"><h3>ملاحظات</h3><div class="lines sm"></div></div>
${SVG.sprig}</div></div>
<div class="foot"><span>جدولي بلس</span><span>ورقة أسبوعية</span><span>صفحة ٠١</span></div>
</div></div>`;
}

/* 2 - أسبوعي بلطف */
function d2(days,ctx){
  const cards=days.map((d,i)=>{
    const wide=i===6?' wide':'';
    let body,foot;
    if(d.lessons.length){
      body='<div class="chips">'+d.lessons.map(l=>`<div class="chip"><time>${esc(l.a)} – ${esc(l.b)}</time><b>${esc(l.s)}</b><small>${esc(l.t||'')}</small></div>`).join('')+'</div>';
      foot=`<div class="cardfoot"><span>مدة اليوم ${ar(60*d.lessons.length)} دقيقة</span><span>☐ خلّصت</span></div>`;
    }else{
      body='<div class="chips"><div class="rest">يوم راحة · مفيش جلسات<br><span style="font-size:10.5px;color:#a79fc4">نوم كفاية · مشي نص ساعة · مراجعة خفيفة قبل النوم</span></div></div>';
      foot='<div class="cardfoot"><span>مفيش جلسات</span><span>☐ راحة</span></div>';
    }
    return `<div class="card${wide}"><header><b>${esc(d.name)}</b><em>${esc(d.num)} ديسمبر</em></header>${body}${foot}</div>`;
  }).join('');
  return `<div class="sheet t2"><div class="pad">
<div class="hero"><span class="pill">${esc(ctx.range||'')}</span><img src="zaghlool-character.png" alt="">
<div><h1>أسبوعي بلطف</h1><p>خطة أسبوع كامل، مرتّبة على قد طاقتك. علّم على كل جلسة تخلصها.</p></div></div>
<div class="grid">${cards}</div>
<div class="foot"><div><h3>أهدافي الأسبوع ده</h3><p>١ · أخلّص تمارين التفاضل<br>٢ · أراجع الحركة الدورانية<br>٣ · أحل نموذج امتحان كامل</p></div>
<div><h3>مكافأتي</h3><p>لو خلّصت ٨٠٪ من الأسبوع،<br>يوم كامل بره البيت مع أصحابي.</p></div></div>
</div></div>`;
}

/* 3 - جدولي بلس (جدول بنفسجي) */
function d3(days,ctx){
  const rows=days.map(d=>{
    let subs='—',tasks='يوم راحة',durs='—',times='—';
    if(d.lessons.length){
      subs=d.lessons.map(l=>esc(l.s)).join('<br>');
      tasks=d.lessons.map(l=>esc(l.t||l.s)).join('<br>');
      durs=d.lessons.map(l=>dur(l.a,l.b)).join('<br>');
      times=d.lessons.map(l=>esc(l.a)).join('<br>');
    }
    return `<tr><td>${esc(d.name)}<span class="sub">${esc(d.num)} ديسمبر</span></td><td>${subs}</td><td>${tasks}</td><td>${durs}</td><td>${times}</td></tr>`;
  }).join('');
  return `<div class="sheet t3"><div class="pad">
<div class="top"><div class="banner"><h1>جدولي بلس</h1><span>خطوتك نحو التفوق</span></div>
<div class="say">ذاكر بتركيز · كن إيجابيًا · حقق هدفك<br><b style="color:#7b4fd8">أنت قادر على تحقيق أحلامك</b></div>
<div class="cap">${SVG.cap}</div></div>
<div class="fields"><div><span>الأسبوع</span><b>${esc(ctx.range||'')}</b></div><div><span>الصف</span><b>${esc(ctx.term||'الثالث الثانوي')}</b></div><div><span>التاريخ</span><b>${esc(ctx.today||'')}</b></div></div>
<table><thead><tr><th>اليوم</th><th>المواد الدراسية</th><th>المهام المطلوبة</th><th>المدة</th><th>الوقت</th></tr></thead>
<tbody>${rows}</tbody></table>
<div class="bottom">
<div class="box"><h3>أهدافي</h3><p>١ · تمارين التفاضل كاملة<br>٢ · مراجعة الحركة الدورانية<br>٣ · نموذج امتحان كامل</p></div>
<div class="box"><h3>مكافأتي</h3><p>بعد الالتزام بالأسبوع<br>سأكافئ نفسي بيوم كامل<br>بعيد عن الكتب.</p></div>
<div class="box"><h3>ملاحظات مهمة</h3><p>الفيزياء محتاجة وقت أكتر،<br>والكيمياء مراجعة سريعة<br>قبل الامتحان.</p></div></div>
<div class="foot">تعب اليوم هو نجاح الغد · جدولي بلس</div>
</div></div>`;
}

/* 4 - أسبوعي الهادي */
function d4(days,ctx){
  const drows=days.map(d=>{
    let chips,note;
    if(d.lessons.length){
      chips=d.lessons.map(l=>`<span>${esc(l.s)} · ${esc(l.a)}</span>`).join('');
      note=d.lessons.map(l=>esc(l.t||'')).join(' · ');
    }else{ chips='<span>راحة</span>'; note='يوم خفيف، راجع اللي فات'; }
    return `<div class="drow"><b>${esc(d.name)}</b><div>${chips}<br><span style="background:none;padding:0;color:#a08a76">${note}</span></div></div>`;
  }).join('');
  const checks=(ctx.tasks&&ctx.tasks.length?ctx.tasks.slice(0,9).map(t=>t.text):['حل ٢٠ سؤال فيزياء','تلخيص درس الأحياء','مراجعة قواعد الإنجليزي']).map(t=>`<div class="check"><i></i>${esc(t)}</div>`).join('');
  return `<div class="sheet t4"><div class="pad">
<div class="head"><h1><span>منظّم أسبوعي</span>أسبوعي الهادي</h1><div class="date">${esc(ctx.range||'')}</div></div>
<div class="row3">
<div class="box"><h3>تركيز النهاردة</h3><p>أهم حاجة: تمارين التفاضل.<br>لو خلّصتها، اليوم كسبان.</p></div>
<div class="box"><h3>أهم ٣ أولويات</h3><p>١ · الرياضيات<br>٢ · الفيزياء<br>٣ · مراجعة الكيمياء</p></div>
<div class="box"><h3>عاداتي</h3><p>☐ مياه ٨ أكواب<br>☐ نوم قبل ١٢<br>☐ ٢٥ دقيقة تركيز</p></div>
</div>
<div class="main"><div class="week"><h2>جدول الأسبوع</h2>${drows}</div>
<div class="side">
<div class="box" style="flex:1.4;display:flex;flex-direction:column"><h3>قائمة المهام</h3>${checks}</div>
<div class="box" style="display:flex;flex-direction:column;flex:1.2"><h3>ملاحظات وافتكار</h3><p style="margin-bottom:2px">اكتب هنا أي حاجة عايز تفتكرها الأسبوع الجاي.</p><div class="rlines"></div></div>
<div class="box" style="display:flex;flex-direction:column"><h3>تقييم الأسبوع</h3><div class="faces" style="margin-top:2px"><span>☺</span><span>☻</span><span>☹</span><span>★</span><span>♡</span></div><div class="rlines"></div></div>
</div></div>
<div class="foot"><img src="zaghlool-character.png" alt=""><p>خطوة صغيرة كل يوم أحسن من خطوة كبيرة كل شهر. جدولي بلس.</p></div>
</div></div>`;
}

/* 5 - خريطة أسبوعي */
function d5(days,ctx){
  const head='<div class="hd" style="border:0"></div>'+days.map(d=>`<div class="hd">${esc(d.name)}<span>${esc(d.num)}</span></div>`).join('');
  let body='';
  HOURS.forEach(([label,h])=>{
    body+=`<div class="hr">${label}</div>`;
    days.forEach(d=>{
      const f=d.lessons.find(l=>hourOf(l.a)===h);
      body+= f?`<div class="cell f"><b>${esc(f.s)}</b><small>${esc(f.t||'')}</small></div>`
             :`<div class="cell${d.lessons.length?'':' r'}"></div>`;
    });
  });
  return `<div class="sheet t5"><div class="pad">
<div class="head"><div><h1>خريطة أسبوعي</h1><p>${esc(ctx.counts||'')} · ${esc(ctx.range||'')}</p></div><div class="moon">${SVG.moon}</div></div>
<div class="rule"></div>
<div class="grid">${head}${body}</div>
<div class="foot"><div><b>هدف الأسبوع</b><p>أخلّص تمارين التفاضل، وأحل نموذج امتحان كامل يوم الخميس.</p></div>
<div class="stars">${SVG.star.repeat(5)}</div></div>
</div></div>`;
}

/* 6 - حديقة أسبوعي */
function d6(days,ctx){
  const rows=days.map(d=>{
    let cells='';
    for(let i=0;i<3;i++){
      const l=d.lessons[i];
      cells+= l?`<td><b>${esc(l.s)}</b><small>${esc(l.a)} – ${esc(l.b)}</small></td>`
               :'<td><small style="color:#b9d3c0">—</small></td>';
    }
    cells+='<td style="text-align:right;padding-right:11px"></td>';
    return `<tr><td>${SVG.leaf}${esc(d.name)}</td>${cells}</tr>`;
  }).join('');
  const studyDays=days.filter(d=>d.lessons.length).length;
  return `<div class="sheet t6"><div class="pad">
<div class="head"><div><h1>حديقة أسبوعي</h1><p>${esc(ctx.range||'')} · ${esc(ctx.term||'')}</p></div>
<div class="badge">${SVG.leaf}٧ أيام · ${ar(subjOf(ctx,days).length)} مواد</div></div>
<table><thead><tr><th>اليوم</th><th>الجلسة الأولى</th><th>الجلسة التانية</th><th>الجلسة التالتة</th><th>ملاحظات</th></tr></thead>
<tbody>${rows}</tbody></table>
<div class="box notesbox"><h3>${SVG.leaf}ملاحظات الأسبوع</h3><div class="rlines"></div></div>
<div class="grow" style="margin-top:12px">
<div class="box"><h3>${SVG.leaf}حصاد الأسبوع</h3><p>☐ أخلّص تمارين التفاضل<br>☐ أحل نموذج امتحان كامل<br>☐ أراجع الكيمياء قبل الامتحان</p></div>
<div class="box"><h3>${SVG.leaf}نمو الأسبوع</h3><p>${ar(studyDays)} من ٧ أيام فيها مذاكرة</p><div class="bar"><i style="width:${Math.round(studyDays/7*100)}%"></i></div></div></div>
<div class="foot"><span>جدولي بلس</span><span>حصاد اليوم يبدأ ببذرة</span></div>
</div></div>`;
}

/* 7 - دفتر الفحم */
function d7(days,ctx){
  let items='';
  days.forEach(d=>{
    items+=`<div class="daysep"><b>${esc(d.name)}</b><span>${esc(d.num)} ديسمبر</span></div>`;
    if(d.lessons.length){
      d.lessons.forEach(l=>{
        const pm=/م/.test(l.a);
        const t=String(l.a).replace(/\s*م\s*/,'').replace(/\s*ص\s*/,'');
        items+=`<div class="it"><time>${esc(t)}<small>${pm?'مساءً':'صباحًا'}</small></time><div><b>${esc(l.s)}</b><span>${esc(l.t||'')} · حتى ${esc(l.b)}</span></div></div>`;
      });
    }else{
      items+='<div class="it break"><time>—</time><div><b>يوم راحة</b><span>مفيش جلسات</span></div></div>';
    }
  });
  const spine=days.map((d,i)=>`<div class="tab${i===1?' on':''}"><b>${esc(d.name)}</b><span>${esc(d.num)}</span></div>`).join('');
  return `<div class="sheet t7"><div class="pad">
<div class="head"><div><span>أجندة أسبوعية</span><h1>دفتر الفحم</h1></div>
<div class="meta"><b>${esc(ctx.range||'')}</b>${esc(ctx.term||'')}<br>${esc(ctx.counts||'')}</div></div>
<div class="body"><div><div class="agenda">${items}</div>
<div class="notes"><h3>ملاحظات</h3><div class="rl"></div></div></div>
<div class="spine">${spine}</div></div>
<div class="foot"><span>جدولي بلس</span><span>أجندة أسبوعية · ورقة ٠١</span></div>
</div></div>`;
}

/* 8 - أسبوع معلّق على الحيط */
function d8(days,ctx){
  const classes=['c1','c2','c3','c4','c1','c2','c3'];
  const notes=days.map((d,i)=>{
    const cls=classes[i%7]+(i===6?' wide':'');
    let body,foot;
    if(d.lessons.length){
      body=d.lessons.map(l=>`<p>${esc(l.s)}<span>${esc(l.a)} – ${esc(l.b)} · ${esc(l.t||'')}</span></p>`).join('');
      foot=`<div class="nfoot"><span>☐ خلّصت</span><span>${ar(60*d.lessons.length)} دقيقة</span></div>`;
    }else{
      body='<p class="rest">يوم راحة · نفس عميق<br>ومراجعة خفيفة</p>';
      foot='<div class="nfoot"><span>☐ راحة</span><span>مفيش جلسات</span></div>';
    }
    return `<div class="note ${cls}"><h3>${esc(d.name)}<em>${esc(d.num)} ديسمبر</em></h3><div class="nbody">${body}</div>${foot}</div>`;
  }).join('');
  return `<div class="sheet t8"><div class="pad">
<div class="label"><span>مذكرات</span><b>أسبوع معلّق على الحيط</b></div>
<div class="board">${notes}</div>
<div class="foot"><span>جدولي بلس</span><span>${esc(ctx.range||'')}</span><span>٧ أيام</span></div>
</div></div>`;
}

/* 9 - أعمدة الأسبوع */
function d9(days,ctx){
  const cols=days.map((d,i)=>{
    const on=i===1?' on':'';
    let stack;
    if(d.lessons.length){
      stack=d.lessons.map((l,j)=>`<div class="chip${j%2?' tint':''}"><b>${esc(l.s)}</b><span>${esc(l.a)}</span></div>`).join('')+'<div class="free">مساحة فاضية</div>';
    }else{
      stack='<div class="rest">راحة</div>';
    }
    return `<div class="col${on}"><header><b>${esc(d.name)}</b><span>${esc(d.num)}</span></header><div class="stack">${stack}</div></div>`;
  }).join('');
  return `<div class="sheet t9"><div class="pad">
<div class="head"><div><h1>أعمدة الأسبوع</h1><p>كل يوم عمود، وكل جلسة بطاقة جوّاه</p></div><span class="wk">${esc(ctx.range||'')}</span></div>
<div class="cols">${cols}</div>
<div class="band">
<div class="b"><h3>هدف الأسبوع</h3><p>أخلّص تمارين التفاضل وأحل نموذج امتحان كامل يوم الخميس.</p></div>
<div class="b"><h3>حصاد الأسبوع</h3><p>☐ ٧ جلسات · ☐ مراجعة كيمياء · ☐ نموذج امتحان</p></div>
<div class="b"><h3>ملاحظات</h3><div class="rl"></div></div>
</div>
<div class="foot"><span>جدولي بلس</span><b>${esc(ctx.counts||'')}</b><span>ورقة أسبوعية</span></div>
</div></div>`;
}

/* 10 - قهوة الصباح */
function d10(days,ctx){
  const bigIdx=(ctx.todayIndex!=null&&ctx.todayIndex>=0&&ctx.todayIndex<7)?ctx.todayIndex:1;
  let cells='',k=0;
  days.forEach((d,i)=>{
    if(i===bigIdx){
      const sess=d.lessons.map(l=>`<div class="sess"><b>${esc(l.s)}</b><span>${esc(l.a)} – ${esc(l.b)} · ${esc(l.t||'')}</span></div>`).join('')||'<div class="sess"><b>يوم راحة</b><span>مفيش جلسات</span></div>';
      cells+=`<div class="d big"><header><b>النهاردة · ${esc(d.name)}</b><em>${esc(d.num)} ديسمبر</em></header><div>${sess}</div><p style="font-size:10px;color:#8a5c46">ركّز على التفاضل، والباقي هيمشي.</p><div class="dfoot"><span>☐ خلّصت</span><span>${ar(d.lessons.length)} جلسات · ${ar(60*d.lessons.length)} دقيقة</span></div></div>`;
      return;
    }
    const col=k%2===0?1:2, row=Math.floor(k/2)+1; k++;
    const pos=`style="grid-column:${col};grid-row:${row}"`;
    if(d.lessons.length){
      const body=d.lessons.map(l=>`<p>${esc(l.s)}<span>${esc(l.a)}</span></p>`).join('');
      cells+=`<div class="d" ${pos}><header><b>${esc(d.name)}</b><em>${esc(d.num)}</em></header><div>${body}</div><div class="dfoot"><span>☐ خلّصت</span><span>${ar(60*d.lessons.length)} دقيقة</span></div></div>`;
    }else{
      cells+=`<div class="d rest" ${pos}><header><b>${esc(d.name)}</b><em>${esc(d.num)}</em></header><p>يوم راحة</p><div class="dfoot"><span>☐ راحة</span><span>مفيش جلسات</span></div></div>`;
    }
  });
  cells+='<div class="d note"><header><b>ملاحظة الأسبوع</b><em>٢٤</em></header><p style="font-size:10px;color:#8a5c46">الخميس آخر يوم قبل المراجعة الكبيرة.</p><div class="rl"></div></div>';
  const todos=(ctx.tasks&&ctx.tasks.length?ctx.tasks.slice(0,2).map(t=>t.text):['٢٠ سؤال فيزياء','مراجعة كيمياء']).map(t=>`☐ ${esc(t)}`).join('<br>');
  return `<div class="sheet t10"><div class="pad">
<div class="head"><div><span>صباح الخير</span><h1>قهوة الصباح</h1></div><div class="cup">${SVG.cup}</div></div>
<div class="mosaic">${cells}</div>
<div class="strip">
<div class="box"><h3>مهام النهاردة</h3><p>${todos}</p></div>
<div class="box"><h3>ملاحظات</h3><div class="rl"></div></div>
<div class="box"><h3>مزاجي النهاردة</h3><p style="font-size:13px;letter-spacing:2px">☺ ☻ ★ ♡</p></div>
</div>
<div class="foot">جدولي بلس · ${esc(ctx.range||'')}</div>
</div></div>`;
}

/* 11 - خط الزمن */
function d11(days,ctx){
  const subs=subjOf(ctx,days);
  const head='<div class="ch" style="border:0"></div>'+days.map(d=>`<div class="ch">${esc(d.name)}<span>${esc(d.num)}</span></div>`).join('');
  let rows='';
  subs.forEach(s=>{
    let cells='';
    for(let i=0;i<7;i++){
      if(s.days.includes(i)){
        const l=(days[i].lessons||[]).find(x=>x.s===s.name)||{a:'',b:''};
        cells+=`<div class="cell"><div class="bar" style="background:${s.color}"><b>${esc(s.name)}</b><span>${esc(l.a)} – ${esc(l.b)}</span></div></div>`;
      }else cells+='<div class="cell"></div>';
    }
    rows+=`<div class="rowlab"><i style="background:${s.color}"></i>${esc(s.name)}</div>${cells}`;
  });
  const maxS=Math.max(1,...days.map(d=>d.lessons.length));
  const bars=days.map(d=>`<div style="height:${Math.max(8,Math.round(d.lessons.length/maxS*100))}%"></div>`).join('');
  return `<div class="sheet t11"><div class="pad">
<div class="head"><div><h1>خط الزمن</h1><p>أسبوعك كخط زمني · كل مادة بلون</p></div>
<div class="lg"><span><i style="background:#b96a4b"></i>جلسة</span><span><i style="background:#e3dfd2"></i>يوم فاضي</span></div></div>
<div class="chart">${head}${rows}</div>
<div class="sum"><div class="box"><h3>ساعات المذاكرة</h3><div class="hours">${bars}</div></div>
<div class="box"><h3>ملاحظة</h3><p>الفيزياء والرياضيات بياخدوا أكبر وقت. لو يوم فاضي، خليه مراجعة خفيفة.</p></div></div>
<div class="foot"><span>جدولي بلس</span><span>${esc(ctx.range||'')}</span></div>
</div></div>`;
}

/* 12 - قائمة الأسبوع */
function d12(days,ctx){
  const tasks=(ctx.tasks&&ctx.tasks.length)?ctx.tasks.slice(0,8):[
    {text:'حل ٢٠ سؤال فيزياء',meta:'الفيزياء · الأحد',done:false},
    {text:'مراجعة الباب الثالث كيمياء',meta:'الكيمياء · الإثنين',done:false}
  ];
  const list=tasks.map((t,i)=>`<div class="task${t.done?' done':''}"><em>${ar(i+1)}</em><div><b>${esc(t.text)}</b><span>${esc(t.meta||'')}</span></div><i></i></div>`).join('');
  const trows=days.map(d=>`<div class="trow"><b>${esc(d.name)}</b><span>${d.lessons.length?d.lessons.map(l=>esc(l.s)).join(' · '):'راحة'}</span></div>`).join('');
  return `<div class="sheet t12"><div class="pad">
<div class="head"><div><h1>قائمة الأسبوع</h1><p>المهام الأول، والجدول جنبها</p></div><div class="wk">${esc(ctx.range||'')}<br><span style="font-size:9px;color:#8a7433">${esc(ctx.counts||'')}</span></div></div>
<div class="main"><div class="list">${list}</div>
<div class="side"><div class="timetable"><h3>الجدول باختصار</h3>${trows}</div>
<div class="sidenotes"><h3>ملاحظات</h3><div class="rl"></div></div>
<div class="goal"><h3>هدف الأسبوع</h3><p>أخلّص ٨٠٪ من القائمة قبل الخميس، وأحل نموذج امتحان كامل.</p><div class="rl"></div></div></div></div>
<div class="foot"><span>جدولي بلس</span><span>المهام أولًا · ورقة أسبوعية</span></div>
</div></div>`;
}

const LIST=[
 {n:1, name:'فينتج/مذكراتي', paper:'#f5ecd9', ink:'#3b2f26', accent:'#a4562f', body:d1},
 {n:2, name:'أسبوعي بلطف',    paper:'#f6f1fb', ink:'#3d3557', accent:'#8b6fd6', body:d2},
 {n:3, name:'جدولي بلس',      paper:'#ffffff', ink:'#241d3d', accent:'#7b4fd8', body:d3},
 {n:4, name:'أسبوعي الهادي',  paper:'#f7f2ea', ink:'#4a3f35', accent:'#a98a63', body:d4},
 {n:5, name:'خريطة أسبوعي',   paper:'#151b2e', ink:'#eae6da', accent:'#c9a227', body:d5},
 {n:6, name:'حديقة أسبوعي',   paper:'#f2f7f1', ink:'#2f4436', accent:'#5f8f6f', body:d6},
 {n:7, name:'دفتر الفحم',     paper:'#22242a', ink:'#efe7d8', accent:'#c9754b', body:d7},
 {n:8, name:'أسبوع معلّق على الحيط', paper:'#f4efe6', ink:'#3a342c', accent:'#c0704f', body:d8},
 {n:9, name:'أعمدة الأسبوع',  paper:'#f7f5ef', ink:'#2f3327', accent:'#6f7f4f', body:d9},
 {n:10,name:'قهوة الصباح',    paper:'#fbf1e6', ink:'#4a352a', accent:'#c07a4e', body:d10},
 {n:11,name:'خط الزمن',       paper:'#f6f2e8', ink:'#2f3440', accent:'#b96a4b', body:d11},
 {n:12,name:'قائمة الأسبوع',  paper:'#f5f7ea', ink:'#333a25', accent:'#8a7433', body:d12}
];
window.JWD=LIST;
return LIST;
})();

function jwFit(){
  const clip=document.getElementById('jwClip'),frame=document.getElementById('jwFrame');
  if(!clip||!frame) return;
  const avail=(clip.parentElement?clip.parentElement.clientWidth:clip.clientWidth)||clip.clientWidth||360;
  const s=Math.min(1,Math.max(.2,(avail-4)/794));
  frame.style.transform='scale('+s+')';
  clip.style.height=Math.round(1123*s)+'px';
}
window.addEventListener('resize',()=>{try{jwFit();}catch(e){}});
function jwCtx(ds){
  const J=window.__jw||{};
  const dayNames=J.dayNames||['السبت','الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];
  const appDay=J.appDay||(d=>[6,0,1,2,3,4,5][d.getDay()]);
  const lessons=(J.getLessons?J.getLessons():[])||[];
  const arDig=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
  const fmtT=s=>{
    if(!s) return '';
    const m=String(s).match(/^(\d{1,2}):(\d{2})/);
    if(!m) return String(s);
    let h=+m[1]; const mi=m[2]; const pm=h>=12;
    let h12=h%12; if(h12===0) h12=12;
    return arDig(h12)+':'+arDig(mi)+' '+(pm?'م':'ص');
  };
  const days=ds.map(d=>{
    const ad=appDay(d);
    const ls=lessons.filter(l=>Number(l.day)===ad).sort((a,b)=>String(a.start||'').localeCompare(String(b.start||'')));
    return {name:dayNames[ad]||'',num:arDig(d.getDate()),
      lessons:ls.map(l=>({s:String(l.subject||''),a:fmtT(l.start),b:fmtT(l.end),
        t:[l.teacher,l.location].filter(Boolean).join(' · ')}))};
  });
  const seen={};days.forEach(d=>d.lessons.forEach(l=>{if(l.s)seen[l.s]=1;}));
  const names=Object.keys(seen);
  const pal=['#b96a4b','#3d4a5c','#6f8f7a','#8a6fbf','#c08a3e','#4a7fa3','#a4562f','#5b7f8f'];
  const subjects=names.map((n,i)=>({name:n,color:pal[i%pal.length],days:days.map((d,j)=>d.lessons.some(l=>l.s===n)?j:-1).filter(j=>j>=0)}));
  const sessions=days.reduce((n,d)=>n+d.lessons.length,0);
  const last=ds[ds.length-1]||ds[0], now=new Date();
  const tasks=((J.tasks?J.tasks():[])||[]);
  return {days,subjects,
    range:arDig(ds[0].getDate())+' – '+arDig(last.getDate())+' '+last.toLocaleDateString('ar-EG',{month:'long'}),
    term:'',
    counts:arDig(names.length)+' مواد · '+arDig(sessions)+' جلسات',
    today:arDig(now.getDate())+' / '+arDig(now.getMonth()+1)+' / '+arDig(now.getFullYear()),
    todayIndex:days.findIndex(d=>d.name===dayNames[appDay(now)]),
    tasks:tasks.slice(0,12).map(t=>({text:t.title,meta:t.subject||'',done:!!t.done}))};
}
