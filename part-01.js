
const DAYS=['السبت','الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];
const COLORS=['#7564dc','#238caa','#d58a35','#329b78','#d05f85','#6379c8','#8b6a9f'];
const $=id=>document.getElementById(id);
let lessons=JSON.parse(localStorage.getItem('jadwaly_lessons')||'[]');
let tasks=JSON.parse(localStorage.getItem('jadwaly_tasks')||'[]');
let subjects=JSON.parse(localStorage.getItem('jadwaly_subjects')||'[]');
const save=()=>{localStorage.setItem('jadwaly_lessons',JSON.stringify(lessons));localStorage.setItem('jadwaly_tasks',JSON.stringify(tasks));localStorage.setItem('jadwaly_subjects',JSON.stringify(subjects));window.jadwalyCloudScheduleSave?.();};
const mins=t=>{let [h,m]=t.split(':').map(Number);return h*60+m};
const fmt=t=>{let [h,m]=t.split(':').map(Number),amp=h>=12?'م':'ص',hh=h%12||12;return `${hh}:${String(m).padStart(2,'0')} ${amp}`};
const today=(new Date().getDay()+1)%7;
$('todayDate').textContent=new Intl.DateTimeFormat('ar-EG',{weekday:'long',year:'numeric',month:'long',day:'numeric'}).format(new Date());
function overlaps(a,b){return a.day===b.day&&mins(a.start)<mins(b.end)&&mins(b.start)<mins(a.end)}
function conflictsFor(item,ignoreId=''){return lessons.filter(x=>x.id!==ignoreId&&overlaps(x,item))}
const SUBJECT_COLORS=['#4A3BD0','#0E9E77','#C4711C','#2C7BC4','#B03B8A','#0E8FA8','#8A5A2B','#C2453F'];
function subjectColorBase(name){
  var h=0,t=String(name||'');
  for(var i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))%9973;
  return SUBJECT_COLORS[h%SUBJECT_COLORS.length];
}
function lessonCard(l){const c=subjectColorBase(l.subject);return `<div class="lesson" style="--c-soft:${c}1f;--c-line:${c}"><b>${esc(l.subject)}</b><small>${fmt(l.start)}</small></div>`}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function render(){
 $('statLessons').textContent=lessons.length;$('statToday').textContent=lessons.filter(x=>x.day===today).length;
 let todayList=lessons.filter(x=>x.day===today).sort((a,b)=>a.start.localeCompare(b.start));
 let total=0;todayList.forEach(x=>total+=mins(x.end)-mins(x.start));$('statFree').textContent=todayList.length?`${Math.max(0,Math.floor((16*60-total)/60))} س تقريبًا`:'اليوم فاضي';
 $('weekGrid').addEventListener('click',e=>{const day=e.target.closest('.day');if(!day)return;if(window.innerWidth>650)return;day.classList.toggle('expanded')});
 $('weekGrid').innerHTML=DAYS.map((d,i)=>{let ls=lessons.filter(x=>x.day===i).sort((a,b)=>a.start.localeCompare(b.start));return `<div class="day ${i===today?'today':''}"><div class="day-name">${d}${i===today?' •':''}</div><div class="day-lessons">${ls.length?ls.map(lessonCard).join(''):'<span class="day-none" aria-label="مفيش دروس">—</span>'}</div></div>`}).join('');
 $('todayLessons').innerHTML=todayList.length?todayList.map(x=>`<div class="list-item"><div><b>${esc(x.subject)}</b><small>${fmt(x.start)} – ${fmt(x.end)}${x.teacher?' · '+esc(x.teacher):''}</small></div></div>`).join(''):'<div class="empty">مفيش دروس النهارده. يوم مناسب لترتيب مذاكرتك!</div>';
 let gaps=[];let cursor=8*60;todayList.forEach(x=>{if(mins(x.start)>cursor)gaps.push([cursor,mins(x.start)]);cursor=Math.max(cursor,mins(x.end))});if(cursor<22*60)gaps.push([cursor,22*60]);
 $('freeTimes').innerHTML=gaps.length?gaps.map(([a,b])=>`<div class="list-item"><div><b>${fmt(`${String(Math.floor(a/60)).padStart(2,'0')}:${String(a%60).padStart(2,'0')}`)} – ${fmt(`${String(Math.floor(b/60)).padStart(2,'0')}:${String(b%60).padStart(2,'0')}`)}</b><small>وقت متاح</small></div></div>`).join(''):'<div class="empty">مفيش فترات فاضية واضحة</div>';
 let sorted=[...lessons].sort((a,b)=>a.day-b.day||a.start.localeCompare(b.start));
 $('allLessons').innerHTML=sorted.length?sorted.map(x=>`<div class="list-item"><div><b>${esc(x.subject)} <span class="jw-lesson-weekday">· ${DAYS[x.day]}</span></b><small>${fmt(x.start)} – ${fmt(x.end)}${x.teacher?' · '+esc(x.teacher):''}${x.location?' · '+esc(x.location):''}</small></div><div class="actions"><button class="mini" onclick="editLesson('${x.id}')">تعديل</button><button class="mini delete" onclick="deleteLesson('${x.id}')">حذف</button></div></div>`).join(''):'<div class="empty">لسه مفيش دروس مضافة. اضغط «إضافة درس» وابدأ.</div>';
 let conflicts=[];for(let i=0;i<lessons.length;i++)for(let j=i+1;j<lessons.length;j++)if(overlaps(lessons[i],lessons[j]))conflicts.push([lessons[i],lessons[j]]);
 $('conflictNotice').innerHTML=conflicts.length?`<div class="notice bad">⚠️ عندك ${conflicts.length} تعارض في المواعيد. راجع الدروس المتداخلة.</div>`:'<div class="notice good">✓ مواعيدك مفيهاش تعارض حاليًا.</div>';
 $('studyList').innerHTML=tasks.length?tasks.map(t=>`<div class="list-item"><label style="display:flex;align-items:center;gap:10px;flex:1"><input type="checkbox" ${t.done?'checked':''} onchange="toggleTask('${t.id}')" style="width:18px;height:18px;accent-color:#7564dc"><span><b style="${t.done?'text-decoration:line-through;color:#999':''}">${esc(t.title)}</b><small>${esc(t.subject||'مهمة مذاكرة')}</small></span></label><button class="mini delete" onclick="deleteTask('${t.id}')">حذف</button></div>`).join(''):'<div class="empty">مفيش مهام لسه. اكتب أول مهمة مذاكرة ليك.</div>';
 renderSubjects();
}
function openModal(l){$('lessonModal').classList.add('show');$('lessonId').value=l?.id||'';$('modalTitle').textContent=l?'تعديل الدرس':'إضافة درس جديد';$('subject').value=l?.subject||'';$('teacher').value=l?.teacher||'';$('day').value=l?.day??today;$('location').value=l?.location||'';$('start').value=l?.start||'16:00';$('end').value=l?.end||'17:00';$('modalConflict').innerHTML='';}
function closeModal(){$('lessonModal').classList.remove('show')}
['addLessonWeek','addLessonList'].forEach(id=>$(id).onclick=()=>openModal());
$('closeModal').onclick=$('cancelModal').onclick=closeModal;
$('lessonModal').addEventListener('click',e=>{if(e.target===$('lessonModal'))closeModal()});
$('lessonForm').onsubmit=e=>{e.preventDefault();let id=$('lessonId').value;let l={id:id||String(Date.now()),subject:$('subject').value.trim(),teacher:$('teacher').value.trim(),day:Number($('day').value),location:$('location').value.trim(),start:$('start').value,end:$('end').value};if(!l.subject||!l.start||!l.end)return;if(mins(l.end)<=mins(l.start)){$('modalConflict').innerHTML='<div class="notice bad">وقت النهاية لازم يكون بعد وقت البداية.</div>';return}let c=conflictsFor(l,id);if(c.length){$('modalConflict').innerHTML=`<div class="notice bad">⚠️ فيه تعارض مع درس ${esc(c[0].subject)} في نفس اليوم. غيّر الموعد قبل الحفظ.</div>`;return}if(id)lessons=lessons.map(x=>x.id===id?l:x);else lessons.push(l);save();render();closeModal()};
window.editLesson=id=>openModal(lessons.find(x=>x.id===id));
window.deleteLesson=id=>{if(confirm('متأكد إنك عايز تحذف الدرس؟')){lessons=lessons.filter(x=>x.id!==id);save();render()}};
$('studyForm').onsubmit=e=>{e.preventDefault();let title=$('studyInput').value.trim();if(!title)return;tasks.push({id:String(Date.now()),title,subject:$('studySubject').value.trim(),done:false});$('studyInput').value='';$('studySubject').value='';save();render()};
window.toggleTask=id=>{tasks=tasks.map(t=>t.id===id?{...t,done:!t.done,doneAt:!t.done?new Date().toISOString():''}:t);save();render();renderFullProgress();renderAchievements()};
window.deleteTask=id=>{tasks=tasks.filter(t=>t.id!==id);save();render()};


let generatedPlans=JSON.parse(localStorage.getItem('jadwaly_plans')||'{}');
let plannerSettings=JSON.parse(localStorage.getItem('jadwaly_plan_settings')||'null')||{start:'07:00',end:'22:00',length:50};
function savePlanner(){localStorage.setItem('jadwaly_plans',JSON.stringify(generatedPlans));localStorage.setItem('jadwaly_plan_settings',JSON.stringify(plannerSettings));window.jadwalyCloudScheduleSave?.();window.jadwalyNativeSync?.();}
function timeText(n){let h=Math.floor(n/60),m=n%60;return fmt(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`)}
function addPlanBlock(arr,start,duration,type,title,desc=''){arr.push({start,end:start+duration,type,title,desc})}
let planWeights=null;
function buildSubjectWeights(){
 const list=(subjects&&subjects.length)?subjects.slice().sort((a,b)=>({weak:0,medium:1,strong:2}[a.level]??1)-({weak:0,medium:1,strong:2}[b.level]??1)):[{name:'مذاكرة مادة تختارها',level:'medium',goal:''}];
 return list.map(sub=>({sub:sub,w:Math.max(1,Math.min(14,Number(sub.sessions)||1)),cur:0}));
}
function resetSubjectPool(){planWeights=buildSubjectWeights()}
function dayEligible(day){
 const all=buildSubjectWeights();
 const tagged=all.filter(x=>Array.isArray(x.sub.days)&&x.sub.days.length);
 if(!tagged.length)return all;
 return all.filter(x=>Array.isArray(x.sub.days)&&x.sub.days.length?x.sub.days.map(Number).indexOf(Number(day))>=0:true);
}
function pickSubject(last){
 if(!planWeights||!planWeights.length)return null;
 const total=planWeights.reduce((a,b)=>a+b.w,0);
 planWeights.forEach(x=>{x.cur+=x.w});
 const cands=planWeights.filter(x=>x.sub!==last);
 const list=cands.length?cands:planWeights;
 let best=list[0];list.forEach(x=>{if(x.cur>best.cur)best=x});
 best.cur-=total;
 return best.sub;
}
function generateDayPlan(day){
 const start=mins(plannerSettings.start),end=mins(plannerSettings.end),length=Number(plannerSettings.length);
 if(end<=start)return null;
 const busy=(lessons||[]).filter(l=>Number(l.day)===Number(day)).map(l=>({start:mins(l.start),end:mins(l.end)})).filter(x=>x.end>start&&x.start<end).sort((a,b)=>a.start-b.start);
 const slots=[];let cursor=start;
 busy.forEach(b=>{const a=Math.max(start,b.start),z=Math.min(end,b.end);if(a>cursor)slots.push([cursor,a]);cursor=Math.max(cursor,z)});
 if(cursor<end)slots.push([cursor,end]);
 let out=[];let lastSubject=null;planWeights=dayEligible(day);if(!planWeights.length)return [];
 const hints=['ابدأ بفهم الفكرة ثم لخّصها بكلماتك','حل أسئلة متنوعة وراجع أخطاءك','اختبر نفسك من غير النظر إلى الكتاب','راجع أهم النقاط وثبّت المعلومات'];let subjectIndex=0;/* kept for compatibility */
 slots.forEach(([slotStart,slotEnd])=>{let pos=slotStart,session=0;while(slotEnd-pos>=25){let remaining=slotEnd-pos;let duration=remaining>=length?length:remaining;if(duration<25)break;let chosen=pickSubject(lastSubject);if(!chosen)break;lastSubject=chosen;let title=chosen.name==='مذاكرة مادة تختارها'?'جلسة مذاكرة':`مذاكرة ${chosen.name}`;addPlanBlock(out,pos,duration,'study',title,(chosen.goal?'الهدف: '+chosen.goal+' · ':'')+hints[Math.floor(Math.random()*hints.length)]);pos+=duration;session++;if(slotEnd-pos>=12&&slotEnd-pos>=25){let rest=Math.min([10,15,20][Math.floor(Math.random()*3)],slotEnd-pos-25);if(rest>=8){addPlanBlock(out,pos,rest,'break','استراحة قصيرة','استراحة مرنة قبل الجلسة التالية');pos+=rest;}}}});
 return out.sort((a,b)=>a.start-b.start);
}
function generateAllPlans(){
 plannerSettings={start:$('planStart').value,end:$('planEnd').value,length:$('studyLength').value};
 if(mins(plannerSettings.end)<=mins(plannerSettings.start)){alert('نهاية المذاكرة لازم تكون بعد بدايتها.');return;}
 const period=$('planPeriod')?.value||'weekly';localStorage.setItem('jadwaly_plan_period',period);let startDate=new Date(($('planStartDate')?.value||new Date().toISOString().slice(0,10))+'T12:00:00');
 if(Number.isNaN(startDate.getTime())){alert('اختار تاريخ بداية صحيح.');return;}
 if(period==='monthly'){startDate.setDate(1);$('planStartDate').value=startDate.toISOString().slice(0,10)}localStorage.setItem('jadwaly_plan_start_date',startDate.toISOString().slice(0,10));
 resetSubjectPool();
 generatedPlans={};DAYS.forEach((_,i)=>generatedPlans[i]=generateDayPlan(i));
 let dated={};
 const count=period==='daily'?1:period==='weekly'?7:new Date(startDate.getFullYear(),startDate.getMonth()+1,0).getDate();
 for(let i=0;i<count;i++){let d=new Date(startDate);d.setDate(d.getDate()+i);let day=(d.getDay()+1)%7;dated[`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`]=period==='daily'?generateDayPlan(day):generatedPlans[day]||[];}
 localStorage.setItem('jadwaly_print_date_plans',JSON.stringify(dated));localStorage.setItem('jadwaly_plan_meta',JSON.stringify({createdAt:new Date().toISOString(),period:period,startDate:localStorage.getItem('jadwaly_plan_start_date')||''}));
 let selectedDay=(startDate.getDay()+1)%7;$('plannerDay').value=String(selectedDay);savePlanner();renderPlanner();
 const sourceDay=document.getElementById('printSourceDay');if(sourceDay)sourceDay.value=String(selectedDay);
 const printDate=document.getElementById('printStartDate');if(printDate)printDate.value=startDate.toISOString().slice(0,10);
 const periodButton=document.querySelector(`.period-choice[data-period="${period}"]`);if(periodButton)periodButton.click();
 if(typeof window.refreshPrintEntries==='function')window.refreshPrintEntries();
 if(typeof syncPeriod==='function')syncPeriod();
 $('planSummary').textContent=`تم إنشاء جدول ${period==='daily'?'يومي':period==='weekly'?'أسبوعي':'شهري'} يبدأ ${startDate.toLocaleDateString('ar-EG')}، مع استبعاد مواعيد الدروس من جلسات المذاكرة.`;
}
function updatePlanFollowCard(){
 const el=$('planFollowCard');if(!el)return;
 let meta=null;try{meta=JSON.parse(localStorage.getItem('jadwaly_plan_meta')||'null')}catch(e){}
 const hasPlan=Object.keys(generatedPlans||{}).some(k=>(generatedPlans[k]||[]).length);
 if(!hasPlan){el.style.display='none';el.textContent='';return}
 const periodName={daily:'يومي',weekly:'أسبوعي',monthly:'شهري'}[(meta&&meta.period)||localStorage.getItem('jadwaly_plan_period')||'weekly']||'أسبوعي';
 const when=meta&&meta.createdAt?new Date(meta.createdAt).toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'}):'';
 el.style.display='';
 el.innerHTML='<b>الجدول اللي بتتابعه:</b> جدول '+periodName+(when?' اتعمل في '+when:'')+'. الجدول محفوظ وثابت — مش بيتغيّر لوحده كل يوم، وبيتجدّد بس لما تضغط «أنشئ جدول مذاكرة».';
}
function renderPlanner(){
 updatePlanFollowCard();
 const day=Number($('plannerDay').value),plan=generatedPlans[day];
 if(!plan){$('planSummary').textContent='لسه مفيش جدول مذاكرة لليوم ده. اضغط «أنشئ جدول مذاكرة».';$('planTimeline').innerHTML='';return;}
 const counts={study:plan.filter(x=>x.type==='study').length};
 $('planSummary').textContent=`خطة مذاكرة ${DAYS[day]}: ${counts.study} جلسة مذاكرة. تقدر تنشئ جدولًا جديدًا بتوزيع مختلف في أي وقت.`;
 const labels={study:'مذاكرة',break:'استراحة'};
 $('planTimeline').innerHTML=plan.length?plan.map(x=>`<div class="plan-row ${x.type}"><div class="plan-time">${timeText(x.start)} – ${timeText(x.end)}<div class="plan-kind">${labels[x.type]}</div></div><div><div class="plan-title">${esc(x.title)}</div><div class="plan-desc">${esc(x.desc)}</div></div></div>`).join(''):'<div class="empty">مفيش فترات داخل الوقت المحدد.</div>';
}
$('generatePlan').addEventListener('click',generateAllPlans);
$('planStart').value=plannerSettings.start;$('planEnd').value=plannerSettings.end;$('studyLength').value=String(plannerSettings.length||50);if($('planStartDate')){let now=new Date();let localToday=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;$('planStartDate').value=localStorage.getItem('jadwaly_plan_start_date')||localToday;}if($('planPeriod'))$('planPeriod').value=localStorage.getItem('jadwaly_plan_period')||'weekly';


// إدارة المواد وتوزيع الأولويات
function renderSubjects(){
 const box=$('subjectList');if(!box)return;
 $('subjectCount').textContent=subjects.length+' مادة';
 box.innerHTML=subjects.length?subjects.map((x,i)=>`<div class="subject-card"><strong>${esc(x.name)}</strong><small>${x.level==='weak'?'محتاج تركيز أكتر':x.level==='medium'?'مستوى متوسط':'متمكن'} · ${x.sessions} جلسة أسبوعيًا</small>${x.goal?`<p class="muted-note">${esc(x.goal)}</p>`:''}<button class="mini delete" onclick="removeSubject(${i})">حذف المادة</button></div>`).join(''):'<div class="empty">أضف موادك عشان الموقع يوزّع جلسات المذاكرة عليها.</div>';
 let done=tasks.filter(t=>t.done).length,total=tasks.length,pct=total?Math.round(done/total*100):0;
 $('progressSummary').innerHTML=`<div style="display:flex;justify-content:space-between;gap:10px"><b>${done} من ${total} مهمة مكتملة</b><strong>${pct}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><p class="muted-note">كل ما تضيف مهام مذاكرة وتعلّم عليها بعد الإنجاز، النسبة دي هتتحدّث تلقائيًا.</p>`;
}
window.removeSubject=i=>{if(confirm('تحذف المادة من قائمة الأولويات؟')){subjects.splice(i,1);save();renderSubjects()}};
$('schoolTrack').value=localStorage.getItem('jadwaly_track')||'عام';$('schoolTrack').addEventListener('change',e=>localStorage.setItem('jadwaly_track',e.target.value));
// مؤقت تركيز
let timerRemaining=1500,timerHandle=null;
function showTimer(){let m=Math.floor(timerRemaining/60),sec=timerRemaining%60;$('focusClock').textContent=String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0')}
// تم استبدال معالج المؤقت القديم بإصدار يدعم التركيز والراحة.
// تم استبدال معالج المؤقت القديم بإصدار يدعم التركيز والراحة.
// تم استبدال معالج المؤقت القديم بإصدار يدعم التركيز والراحة.
// تم استبدال معالج المؤقت القديم بإصدار يدعم التركيز والراحة.
// عداد الامتحان القديم: عناصر واجهته أزيلت في الإصدار الجديد، لذلك نربطها فقط إذا كانت موجودة.
function updateExam(){let d=localStorage.getItem('jadwaly_exam_date'),dateField=$('examDate'),countdown=$('examCountdown');if(d&&dateField&&countdown){dateField.value=d;let diff=Math.ceil((new Date(d+'T00:00:00')-new Date(new Date().toDateString()))/86400000);countdown.textContent=diff>0?'متبقي '+diff+' يوم على الموعد اللي اخترته.':diff===0?'الموعد اللي اخترته هو النهارده.':'التاريخ اللي اخترته عدى؛ حدّثه لو محتاج.'}}
$('saveExam')?.addEventListener('click',()=>{let dateField=$('examDate');if(!dateField)return;let d=dateField.value;if(!d){alert('اختار تاريخ الأول.');return}localStorage.setItem('jadwaly_exam_date',d);updateExam()});updateExam();
// نسخ احتياطي واسترجاع كل بيانات جدولي بلس

render();
renderPlanner();

// ===================== Jadwaly Plus enhancement layer =====================
// Existing storage keys and original data structures are retained. New data uses additive keys.
let exams = JSON.parse(localStorage.getItem('jadwaly_exams') || '[]');
let grades = JSON.parse(localStorage.getItem('jadwaly_grades') || '[]');
let notes = JSON.parse(localStorage.getItem('jadwaly_notes') || '[]');
let focusSessions = JSON.parse(localStorage.getItem('jadwaly_focus_sessions') || '[]');
let reminderSettings = JSON.parse(localStorage.getItem('jadwaly_reminders') || 'null') || {enabled:false, lessonLead:10, taskLead:1440};
let activeTaskFilter = 'all';
let calendarCursor = new Date(); calendarCursor.setDate(1);
let calendarSelected = new Date();
let reminderSent = new Set(JSON.parse(sessionStorage.getItem('jadwaly_reminder_sent') || '[]'));
let timerMode = 'focus';
let timerRunning = false;
let timerDeadline = 0;
let swRegistration = null;

function savePlus(){
  localStorage.setItem('jadwaly_exams',JSON.stringify(exams));
  localStorage.setItem('jadwaly_grades',JSON.stringify(grades));
  localStorage.setItem('jadwaly_notes',JSON.stringify(notes));
  localStorage.setItem('jadwaly_focus_sessions',JSON.stringify(focusSessions));
  localStorage.setItem('jadwaly_reminders',JSON.stringify(reminderSettings));
  window.jadwalyCloudScheduleSave?.();
}
function safeId(){return 'j'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function isoDate(d){let x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`}
function displayDate(s){if(!s)return 'بدون تاريخ';let d=new Date(s+'T00:00:00');return new Intl.DateTimeFormat('ar-EG',{year:'numeric',month:'short',day:'numeric'}).format(d)}
function dayLessonsFor(date){let n=(date.getDay()+1)%7;return lessons.filter(x=>Number(x.day)===n)}
function selectedLessonDays(){return [...document.querySelectorAll('.lesson-day-check:checked')].map(x=>Number(x.value))}
function renderLessonDayRows(selected=[]){
  $('lessonDays').innerHTML=DAYS.map((d,i)=>{let v=selected.find(x=>Number(x.day)===i);let checked=!!v;return `<div class="lesson-day-row"><label class="day-check"><input class="lesson-day-check" type="checkbox" value="${i}" ${checked?'checked':''}> ${d}</label><label>من <input type="time" class="day-start" data-day="${i}" value="${v?.start||'16:00'}" ${checked?'':'disabled'}></label><label>إلى <input type="time" class="day-end" data-day="${i}" value="${v?.end||'17:00'}" ${checked?'':'disabled'}></label></div>`}).join('');
  $('lessonDays').querySelectorAll('.lesson-day-check').forEach(ch=>ch.addEventListener('change',()=>{let row=ch.closest('.lesson-day-row');row.querySelectorAll('input[type=time]').forEach(x=>x.disabled=!ch.checked)}));
}
function renderOtherSubjectChoices(){
  const track=$('schoolTrack')?.value||localStorage.getItem('jadwaly_track')||'عام';
  const options={
    'عام':['الرياضيات','التاريخ','الجغرافيا','الإحصاء','الفلسفة والمنطق','اللغة الأجنبية الثانية','الاقتصاد'],
    'أزهر':['الفقه','التفسير','الحديث','التوحيد','النحو','الصرف','البلاغة','الأدب والنصوص','القرآن الكريم','الرياضيات'],
    'خاص':[]
  };
  const box=$('otherSubjectChoices');
  let arr=options[track]||[];
  box.innerHTML=(arr.length?arr.map(n=>`<button type="button" data-quick-subject="${esc(n)}">${esc(n)}</button>`).join(''):'<span>اكتب اسم المادة الخاصة بك في خانة اسم المادة.</span>')+`<button type="button" id="customSubjectHint">＋ مادة مخصصة</button>`;
  box.querySelectorAll('[data-quick-subject]').forEach(b=>b.addEventListener('click',()=>{$('subject').value=b.dataset.quickSubject}));
  $('customSubjectHint')?.addEventListener('click',()=>$('subject').focus());
}
function openModal(l){
  $('lessonModal').classList.add('show');$('lessonId').value=l?.id||'';$('modalTitle').textContent=l?'تعديل موعد الدرس':'إضافة درس / مواعيد متكررة';
  $('subject').value=l?.subject||'';$('teacher').value=l?.teacher||'';$('day').value=l?.day??today;$('location').value=l?.location||'';$('start').value=l?.start||'16:00';$('end').value=l?.end||'17:00';$('modalConflict').innerHTML='';
  renderLessonDayRows(l?[{day:Number(l.day),start:l.start,end:l.end}]:[]);renderOtherSubjectChoices();
  $('otherSubjectChoices').classList.add('hidden');
}
$('otherSubjectsToggle').addEventListener('click',()=>{$('otherSubjectChoices').classList.toggle('hidden');renderOtherSubjectChoices()});
$('quickSubjects').querySelectorAll('[data-quick-subject]').forEach(b=>b.addEventListener('click',()=>{$('subject').value=b.dataset.quickSubject}));
$('schoolTrack').addEventListener('change',renderOtherSubjectChoices);
$('lessonForm').onsubmit=e=>{
  e.preventDefault();let id=$('lessonId').value,subject=$('subject').value.trim();
  if(!subject){$('modalConflict').innerHTML='<div class="notice bad">اكتب اسم المادة.</div>';return}
  let days=selectedLessonDays().map(day=>({day,start:$(`lessonDays`).querySelector(`.day-start[data-day="${day}"]`).value,end:$(`lessonDays`).querySelector(`.day-end[data-day="${day}"]`).value}));
  if(!days.length){$('modalConflict').innerHTML='<div class="notice bad">اختار يومًا واحدًا على الأقل.</div>';return}
  for(const x of days){if(!x.start||!x.end||mins(x.end)<=mins(x.start)){$('modalConflict').innerHTML=`<div class="notice bad">راجع وقت ${DAYS[x.day]}: النهاية لازم تكون بعد البداية.</div>`;return}}
  let conflicts=[];for(const x of days){let candidate={...x,subject};let found=conflictsFor(candidate,id);if(found.length)conflicts.push({day:x.day,other:found[0]})}
  if(conflicts.length){let c=conflicts[0];$('modalConflict').innerHTML=`<div class="notice bad">⚠️ تعارض يوم ${DAYS[c.day]} مع درس ${esc(c.other.subject)}. عدّل الوقت قبل الحفظ.</div>`;return}
  const common={subject,teacher:$('teacher').value.trim(),location:$('location').value.trim()};
  if(id){const chosen=days[0];lessons=lessons.map(x=>x.id===id?{...x,...common,day:chosen.day,start:chosen.start,end:chosen.end}:x)}
  else days.forEach(x=>lessons.push({id:safeId(),...common,...x}));
  save();render();closeModal();renderCalendar();
};

// Subject colour mapping and custom colour persistence.
const baseRender=render;
render=function(){baseRender();renderTaskExtras();renderFullProgress();renderCalendar();};
function subjectColor(name,day=0){
  var nm=String(name||'');
  try{var arr=(typeof subjects!=='undefined'&&Array.isArray(subjects))?subjects:[];var x=arr.find(function(s){return s.name===nm});if(x&&x.color)return x.color}catch(e){}
  var names=[];
  try{(typeof subjects!=='undefined'?subjects:[]).forEach(function(s){names.push(String(s.name))})}catch(e){}
  try{(typeof lessons!=='undefined'?lessons:[]).forEach(function(l){names.push(String(l.subject))})}catch(e){}
  var uniq=[];names.forEach(function(n){if(uniq.indexOf(n)<0)uniq.push(n)});
  uniq.sort();
  var i=uniq.indexOf(nm); if(i<0)i=0;
  return SUBJECT_COLORS[i%SUBJECT_COLORS.length]
}
const baseLessonCard=lessonCard;
lessonCard=function(l){let c=subjectColor(l.subject,l.day);let extra=[l.teacher,l.location].filter(Boolean).map(esc).join(' · ');return `<div class="lesson" style="--c-line:${c};--c-soft:${c}1f"><b>${esc(l.subject)}</b><small>${fmt(l.start)}${extra?' · '+extra:''}</small></div>`};
function renderTaskExtras(){
  const box=$('studyList');if(!box)return;
  let arr=tasks.filter(t=>activeTaskFilter==='all'||(activeTaskFilter==='done'?t.done:!t.done));
  const priorityOrder={'عاجلة':0,'مهمة':1,'عادية':2};
  arr.sort((a,b)=>(priorityOrder[a.priority||'عادية']-priorityOrder[b.priority||'عادية'])||String(a.dueDate||'9999-12-31').localeCompare(String(b.dueDate||'9999-12-31')));
  if(!arr.length){box.innerHTML='<div class="empty">لا توجد مهام في هذا العرض.</div>';return}
  box.innerHTML=arr.map(t=>`<div class="list-item"><label style="display:flex;align-items:center;gap:10px;flex:1;min-width:0"><input type="checkbox" ${t.done?'checked':''} onchange="toggleTask('${esc(t.id)}')" style="width:18px;height:18px;accent-color:#7564dc"><span style="min-width:0"><b style="${t.done?'text-decoration:line-through;color:#999':''}">${esc(t.title)}</b><small>${esc(t.subject||'مهمة مذاكرة')}${t.dueDate?' · الموعد: '+displayDate(t.dueDate):''}</small></span></label><span class="priority-tag ${esc(t.priority||'عادية')}">${esc(t.priority||'عادية')}</span><div class="actions"><button class="mini" onclick="editTask('${esc(t.id)}')">تعديل</button><button class="mini delete" onclick="deleteTask('${esc(t.id)}')">حذف</button></div></div>`).join('');
}
window.editTask=id=>{let t=tasks.find(x=>x.id===id);if(!t)return;$('studyForm').querySelector('button[type="submit"]').textContent='حفظ التعديل';$('studyInput').value=t.title;$('studySubject').value=t.subject||'';$('studyDue').value=t.dueDate||'';$('studyPriority').value=t.priority||'عادية';$('studyForm').dataset.editId=id;$('studyInput').focus()};
window.deleteTask=id=>{if(confirm('متأكد إنك عايز تحذف المهمة؟')){tasks=tasks.filter(t=>t.id!==id);save();render()}};
$('studyForm').onsubmit=e=>{e.preventDefault();let title=$('studyInput').value.trim();if(!title)return;let id=$('studyForm').dataset.editId;let item={title,subject:$('studySubject').value.trim(),dueDate:$('studyDue').value,priority:$('studyPriority').value};if(id)tasks=tasks.map(t=>t.id===id?{...t,...item}:t);else tasks.push({id:safeId(),...item,done:false});$('studyInput').value='';$('studySubject').value='';$('studyDue').value='';$('studyPriority').value='عادية';delete $('studyForm').dataset.editId;$('studyForm').querySelector('button[type="submit"]').textContent='إضافة';save();render()};
document.querySelectorAll('[data-task-filter]').forEach(b=>b.addEventListener('click',()=>{activeTaskFilter=b.dataset.taskFilter;renderTaskExtras()}));

// Subjects and their independent colors.
$('addSubject').onclick=()=>{let name=$('newSubject').value.trim();if(!name){alert('اكتب اسم المادة الأول.');return}if(subjects.some(x=>x.name.toLowerCase()===name.toLowerCase())){alert('المادة دي مضافة بالفعل.');return}const dayPicks=[...document.querySelectorAll('.subject-day:checked')].map(x=>Number(x.value));subjects.push({name,level:$('subjectLevel').value,sessions:Number($('subjectSessions').value),goal:$('subjectGoal').value.trim(),color:$('subjectColor').value,days:dayPicks});document.querySelectorAll('.subject-day:checked').forEach(x=>x.checked=false);$('newSubject').value='';$('subjectGoal').value='';save();renderSubjects();render()};
renderSubjects=function(){
 const box=$('subjectList');if(!box)return;$('subjectCount').textContent=subjects.length+' مادة';
 box.innerHTML=subjects.length?subjects.map((x,i)=>`<div class="subject-card"><strong><i class="subject-swatch" style="background:${esc(x.color||'#7564dc')}"></i>${esc(x.name)}</strong><small>${x.level==='weak'?'محتاج تركيز أكتر':x.level==='medium'?'مستوى متوسط':'متمكن'} · ${x.sessions||1} جلسة أسبوعيًا</small>${x.goal?`<p class="muted-note">${esc(x.goal)}</p>`:''}<div class="tool-row" style="margin-top:9px"><label class="muted-note">اللون <input type="color" value="${esc(x.color||'#7564dc')}" aria-label="لون ${esc(x.name)}" onchange="changeSubjectColor(${i},this.value)" style="width:36px;height:28px;padding:2px;border:0;background:transparent"></label><button class="mini delete" onclick="removeSubject(${i})">حذف المادة</button></div></div>`).join(''):'<div class="empty">أضف موادك عشان الموقع يوزّع جلسات المذاكرة عليها.</div>';
 let done=tasks.filter(t=>t.done).length,total=tasks.length,pct=total?Math.round(done/total*100):0;$('progressSummary').innerHTML=`<div style="display:flex;justify-content:space-between;gap:10px"><b>${done} من ${total} مهمة مكتملة</b><strong>${pct}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><p class="muted-note">كل ما تكمّل مهمة هتتحدّث النسبة تلقائيًا.</p>`;
};
window.changeSubjectColor=(i,color)=>{if(subjects[i]){subjects[i].color=color;save();renderSubjects();render()}};

// Planner: manual insertion, movement/editing and deleting user-created non-lesson blocks.
const baseRenderPlanner=renderPlanner;
renderPlanner=function(){baseRenderPlanner();let day=Number($('plannerDay').value),plan=generatedPlans[day];if(!plan)return;$('planTimeline').innerHTML=plan.map((x,i)=>`<div class="plan-row ${esc(x.type)}"><div class="plan-time">${timeText(x.start)} – ${timeText(x.end)}<div class="plan-kind">${({study:'مذاكرة',lesson:'درس مسجل',meal:'وجبة',break:'استراحة',rest:'وقت مرن'}[x.type]||'جلسة')}</div></div><div style="flex:1"><div class="plan-title">${esc(x.title)}</div><div class="plan-desc">${esc(x.desc||'')}</div></div>${x.type!=='lesson'?`<div class="plan-actions"><button class="mini" data-plan-edit="${i}">تعديل / نقل</button><button class="mini delete" data-plan-delete="${i}">حذف</button></div>`:''}</div>`).join('');
 $('planTimeline').querySelectorAll('[data-plan-edit]').forEach(b=>b.onclick=()=>editPlanBlock(day,Number(b.dataset.planEdit)));
 $('planTimeline').querySelectorAll('[data-plan-delete]').forEach(b=>b.onclick=()=>deletePlanBlock(day,Number(b.dataset.planDelete)));
};
function planBlockConflict(day,start,end,ignore=-1){let p=generatedPlans[day]||[];return p.some((x,i)=>i!==ignore&&start<x.end&&end>x.start)}
function editPlanBlock(day,index){let p=generatedPlans[day],x=p?.[index];if(!x)return;let newTitle=prompt('اسم الجلسة:',x.title);if(newTitle===null)return;let a=prompt('وقت البداية بصيغة 24 ساعة (مثال 16:00):',`${String(Math.floor(x.start/60)).padStart(2,'0')}:${String(x.start%60).padStart(2,'0')}`);if(a===null)return;let b=prompt('وقت النهاية بصيغة 24 ساعة:',`${String(Math.floor(x.end/60)).padStart(2,'0')}:${String(x.end%60).padStart(2,'0')}`);if(b===null)return;if(!/^\d\d:\d\d$/.test(a)||!/^\d\d:\d\d$/.test(b)||mins(b)<=mins(a)){alert('صيغة الوقت غير صحيحة.');return}let st=mins(a),en=mins(b);if(lessons.some(l=>l.day===day&&st<mins(l.end)&&en>mins(l.start))){alert('الوقت يتعارض مع درس مسجل.');return}if(planBlockConflict(day,st,en,index)){alert('الوقت يتعارض مع جلسة أخرى في الخطة.');return}x.title=newTitle.trim()||x.title;x.start=st;x.end=en;p.sort((u,v)=>u.start-v.start);savePlanner();renderPlanner()}
function deletePlanBlock(day,index){if(!confirm('تحذف الجلسة من الخطة؟'))return;generatedPlans[day].splice(index,1);savePlanner();renderPlanner()}
$('plannerDay').addEventListener('change',()=>renderPlanner());
$('addManualPlan').addEventListener('click',()=>{let day=Number($('plannerDay').value),title=$('manualPlanTitle').value.trim(),start=$('manualPlanStart').value,end=$('manualPlanEnd').value,type=$('manualPlanType').value;if(!title||!start||!end||mins(end)<=mins(start)){alert('اكتب اسم الجلسة وتأكد من الوقت.');return}let a=mins(start),b=mins(end);let current=generatedPlans[day]||[],over=current.filter(x=>a<x.end&&b>x.start);if(over.some(x=>x.type!=='rest')){alert('الجلسة تتعارض مع مذاكرة أو راحة محددة. جرّب وقتًا آخر أو عدّل الخطة أولًا.');return}let revised=[];current.forEach(x=>{if(x.type==='rest'&&a<x.end&&b>x.start){if(x.start<a)revised.push({...x,end:a});if(x.end>b)revised.push({...x,start:b})}else revised.push(x)});revised.push({start:a,end:b,type,title,desc:'جلسة أضفتها يدويًا'});generatedPlans[day]=revised.sort((x,y)=>x.start-y.start);$('manualPlanTitle').value='';savePlanner();renderPlanner();$('planSummary').textContent+=' تم حفظ جلستك اليدوية.'});

// Focus timer with separate focus/rest durations and session tracking.
function focusSeconds(){return Number($('timerMinutes').value)*60}function restSeconds(){return Number($('restMinutes').value)*60}
function updateTimerView(){let m=Math.floor(timerRemaining/60),sec=timerRemaining%60;$('focusClock').textContent=String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0');$('timerMode').textContent=timerMode==='focus'?'فترة التركيز':'فترة الراحة'}
function stopTimer(){clearInterval(timerHandle);timerHandle=null;timerRunning=false}
function finishTimerPhase(){stopTimer();if(timerMode==='focus'){focusSessions.push({id:safeId(),date:isoDate(new Date()),at:new Date().toISOString(),minutes:Number($('timerMinutes').value)});savePlus();timerMode='rest';timerRemaining=restSeconds();renderFullProgress();alert('انتهت فترة التركيز! خُد وقت الراحة المحدد.')}else{timerMode='focus';timerRemaining=focusSeconds();alert('انتهت الراحة. تقدر تبدأ فترة تركيز جديدة.')}updateTimerView()}
function tickTimer(){timerRemaining=Math.max(0,Math.ceil((timerDeadline-Date.now())/1000));updateTimerView();if(timerRemaining<=0)finishTimerPhase()}
function startTimer(){if(timerRunning)return;timerRunning=true;timerDeadline=Date.now()+timerRemaining*1000;timerHandle=setInterval(tickTimer,250)}
$('timerStart').onclick=()=>{if(timerRemaining<=0)timerRemaining=timerMode==='focus'?focusSeconds():restSeconds();startTimer()};
$('timerResume').onclick=()=>startTimer();$('timerPause').onclick=()=>{if(timerRunning){timerRemaining=Math.max(0,Math.ceil((timerDeadline-Date.now())/1000));stopTimer();updateTimerView()}};
$('timerReset').onclick=()=>{stopTimer();timerMode='focus';timerRemaining=focusSeconds();updateTimerView()};
$('timerMinutes').onchange=()=>{stopTimer();timerMode='focus';timerRemaining=focusSeconds();updateTimerView()};$('restMinutes').onchange=()=>{if(timerMode==='rest'&&!timerRunning){timerRemaining=restSeconds();updateTimerView()}};
timerRemaining=focusSeconds();updateTimerView();

// Multiple exams while keeping the legacy single-date setting intact.
if(!exams.length&&localStorage.getItem('jadwaly_exam_date')){exams.push({id:'legacy-exam',subject:'امتحان',name:'الموعد المحفوظ سابقًا',date:localStorage.getItem('jadwaly_exam_date'),notes:'موعد محفوظ من الإصدار السابق'});savePlus()}
function renderExams(){let box=$('examList');if(!box)return;let sorted=[...exams].sort((a,b)=>a.date.localeCompare(b.date));box.innerHTML=sorted.length?sorted.map(x=>{let diff=Math.ceil((new Date(x.date+'T00:00:00')-new Date(new Date().toDateString()))/86400000);return `<div class="list-item"><div><b>${esc(x.subject)} · ${esc(x.name||'امتحان')}</b><small>${displayDate(x.date)} · ${diff>0?'متبقي '+diff+' يوم':diff===0?'موعده اليوم':'انتهى الموعد'}${x.notes?' · '+esc(x.notes):''}</small></div><div class="actions"><button class="mini" onclick="editExam('${esc(x.id)}')">تعديل</button><button class="mini" onclick="makeRevisionTasks('${esc(x.id)}')">خطة مراجعة</button><button class="mini delete" onclick="deleteExam('${esc(x.id)}')">حذف</button></div></div>`}).join(''):'<div class="empty">لم تضف امتحانات بعد.</div>'}
$('examForm').onsubmit=e=>{e.preventDefault();let date=$('examWhen').value;if(!date)return;exams.push({id:safeId(),subject:$('examSubject').value.trim(),name:$('examName').value.trim(),date,notes:$('examNotes').value.trim()});savePlus();$('examForm').reset();renderExams();renderCalendar()};
window.editExam=id=>{let x=exams.find(e=>e.id===id);if(!x)return;let subject=prompt('المادة:',x.subject);if(subject===null)return;let name=prompt('اسم الامتحان:',x.name||'');if(name===null)return;let date=prompt('التاريخ بصيغة YYYY-MM-DD:',x.date);if(date===null)return;if(!/^\d{4}-\d\d-\d\d$/.test(date)){alert('صيغة التاريخ غير صحيحة.');return}x.subject=subject.trim();x.name=name.trim();x.date=date;savePlus();renderExams();renderCalendar()};
window.deleteExam=id=>{if(confirm('تحذف الامتحان؟')){exams=exams.filter(x=>x.id!==id);savePlus();renderExams();renderCalendar()}};
window.makeRevisionTasks=id=>{let x=exams.find(e=>e.id===id);if(!x)return;let base=new Date(x.date+'T00:00:00');let added=0;for(let n=5;n>=1;n--){let d=new Date(base);d.setDate(d.getDate()-n);let date=isoDate(d);if(date<isoDate(new Date()))continue;tasks.push({id:safeId(),title:`مراجعة ${x.subject} قبل ${x.name||'الامتحان'}`,subject:x.subject,dueDate:date,priority:n<=2?'عاجلة':'مهمة',done:false});added++}save();render();alert(added?`تمت إضافة ${added} مهام مراجعة إلى قائمة المهام.`:'موعد الامتحان قريب جدًا أو مضى؛ لم تتم إضافة مهام بتاريخ سابق.')};
function updateExamPlus(){let d=localStorage.getItem('jadwaly_exam_date'),df=$('examDate'),cd=$('examCountdown');if(d&&df&&cd){df.value=d;let diff=Math.ceil((new Date(d+'T00:00:00')-new Date(new Date().toDateString()))/86400000);$('examCountdown').textContent=diff>0?'متبقي '+diff+' يوم على الموعد اللي اخترته.':diff===0?'الموعد اللي اخترته هو النهارده.':'التاريخ اللي اخترته عدى؛ حدّثه لو محتاج.'}renderExams()}

// Grades: averages are calculated from normalized percentages to handle differing maxima.
$('gradeForm').onsubmit=e=>{e.preventDefault();let score=Number($('gradeValue').value),max=Number($('gradeMax').value);if(!Number.isFinite(score)||!Number.isFinite(max)||max<=0||score<0||score>max){alert('تأكد أن الدرجة بين صفر والنهاية العظمى.');return}grades.push({id:safeId(),subject:$('gradeSubject').value.trim(),name:$('gradeName').value.trim(),score,max,date:$('gradeDate').value});savePlus();$('gradeForm').reset();renderGrades()};
function renderGrades(){let box=$('gradeList');if(!box)return;let arr=[...grades].sort((a,b)=>b.date.localeCompare(a.date));box.innerHTML=arr.length?arr.map(x=>`<div class="list-item"><div><b>${esc(x.subject)} · ${esc(x.name||'اختبار')}</b><small>${x.score} من ${x.max} · ${((x.score/x.max)*100).toFixed(1)}% · ${displayDate(x.date)}</small></div><button class="mini delete" onclick="deleteGrade('${esc(x.id)}')">حذف</button></div>`).join(''):'<div class="empty">لم تسجل درجات بعد.</div>';
 let map={};grades.forEach(x=>{(map[x.subject]||(map[x.subject]=[])).push(x)});let stat=$('gradeStats');stat.innerHTML=Object.keys(map).length?Object.entries(map).map(([name,list])=>{let avg=list.reduce((a,x)=>a+x.score/x.max*100,0)/list.length;let sorted=[...list].sort((a,b)=>a.date.localeCompare(b.date));let trend=sorted.map(x=>`${displayDate(x.date)}: ${(x.score/x.max*100).toFixed(1)}%`).join(' ← ');return `<div class="subject-card"><strong>${esc(name)}</strong><div><b>${avg.toFixed(1)}%</b> متوسط ${list.length} اختبار</div><div class="grade-bar"><span style="width:${Math.max(0,Math.min(100,avg))}%"></span></div><div class="grade-trend">${esc(trend)}</div></div>`}).join(''):'<div class="empty">ستظهر إحصائيات كل مادة بعد تسجيل الدرجات.</div>';
}
window.deleteGrade=id=>{if(confirm('تحذف نتيجة الاختبار؟')){grades=grades.filter(x=>x.id!==id);savePlus();renderGrades()}};

// Monthly calendar.
function renderCalendar(){let grid=$('calendarGrid');if(!grid)return;let y=calendarCursor.getFullYear(),m=calendarCursor.getMonth();$('calendarLabel').textContent=new Intl.DateTimeFormat('ar-EG',{month:'long',year:'numeric'}).format(calendarCursor);let heads=DAYS.map(d=>`<div class="calendar-day head">${d}</div>`).join('');let first=new Date(y,m,1),offset=(first.getDay()+1)%7,start=new Date(y,m,1-offset);let cells='';for(let i=0;i<42;i++){let d=new Date(start);d.setDate(start.getDate()+i);let key=isoDate(d),isOther=d.getMonth()!==m,isToday=key===isoDate(new Date()),sel=key===isoDate(calendarSelected);let ev=[];dayLessonsFor(d).forEach(x=>ev.push(`درس: ${x.subject}`));exams.filter(x=>x.date===key).forEach(x=>ev.push(`امتحان: ${x.subject}`));tasks.filter(x=>x.dueDate===key).forEach(x=>ev.push(`${x.done?'✓ مهمة مكتملة: ':'مهمة: '}${x.title}`));cells+=`<button type="button" class="calendar-day ${isOther?'other':''} ${isToday?'today':''} ${sel?'selected':''}" data-calendar-date="${key}"><strong>${d.getDate()}</strong><div class="calendar-events">${ev.slice(0,3).map(t=>`<span>${esc(t)}</span>`).join('')}</div></button>`}grid.innerHTML=heads+cells;grid.querySelectorAll('[data-calendar-date]').forEach(b=>b.onclick=()=>{calendarSelected=new Date(b.dataset.calendarDate+'T00:00:00');renderCalendar();showCalendarDetails(calendarSelected)})}
function showCalendarDetails(date){let key=isoDate(date),ls=dayLessonsFor(date),ex=exams.filter(x=>x.date===key),ts=tasks.filter(x=>x.dueDate===key);let lines=[...ls.map(x=>`درس ${x.subject}: ${fmt(x.start)} – ${fmt(x.end)}`),...ex.map(x=>`امتحان ${x.subject} ${x.name||''}`),...ts.map(x=>`مهمة ${x.title} (${x.done?'مكتملة':'متبقية'})`)];$('calendarDetails').innerHTML=`<b>${displayDate(key)}</b><br>${lines.length?lines.map(esc).join('<br>'):'لا توجد أحداث مسجلة لهذا اليوم.'}`}
$('calendarPrev').onclick=()=>{calendarCursor.setMonth(calendarCursor.getMonth()-1);renderCalendar()};$('calendarNext').onclick=()=>{calendarCursor.setMonth(calendarCursor.getMonth()+1);renderCalendar()};

// Notes with auto-save while editing an existing note.
function resetNoteForm(){$('noteId').value='';$('noteTitle').value='';$('noteSubject').value='';$('noteBody').value=''}
function renderNotes(){let box=$('noteList');if(!box)return;box.innerHTML=notes.length?[...notes].sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||'')).map(x=>`<div class="list-item"><div style="flex:1;min-width:0"><b>${esc(x.title)}</b><small>${esc(x.subject||'بدون مادة')} · ${x.updatedAt?displayDate(x.updatedAt.slice(0,10)):''}</small><div class="note-preview">${esc((x.body||'').slice(0,220))}${(x.body||'').length>220?'…':''}</div></div><div class="actions"><button class="mini" onclick="editNote('${esc(x.id)}')">فتح / تعديل</button><button class="mini delete" onclick="deleteNote('${esc(x.id)}')">حذف</button></div></div>`).join(''):'<div class="empty">دفترك لسه فاضي.</div>'}
$('noteForm').onsubmit=e=>{e.preventDefault();let id=$('noteId').value,item={title:$('noteTitle').value.trim(),subject:$('noteSubject').value.trim(),body:$('noteBody').value,updatedAt:new Date().toISOString()};if(id)notes=notes.map(x=>x.id===id?{...x,...item}:x);else notes.push({id:safeId(),...item});savePlus();resetNoteForm();renderNotes()};
function autoSaveNote(){let id=$('noteId').value;let title=$('noteTitle').value.trim(),body=$('noteBody').value;if(!id){if(!title&&!body.trim())return;id=safeId();$('noteId').value=id;notes.push({id,title,subject:$('noteSubject').value.trim(),body,updatedAt:new Date().toISOString()})}else{let n=notes.find(x=>x.id===id);if(!n)return;n.title=title;n.subject=$('noteSubject').value.trim();n.body=body;n.updatedAt=new Date().toISOString()}savePlus()}['noteTitle','noteSubject','noteBody'].forEach(id=>$(id).addEventListener('input',autoSaveNote));
window.editNote=id=>{let x=notes.find(n=>n.id===id);if(!x)return;$('noteId').value=id;$('noteTitle').value=x.title;$('noteSubject').value=x.subject||'';$('noteBody').value=x.body||'';};
window.deleteNote=id=>{if(confirm('تحذف الملاحظة؟')){notes=notes.filter(x=>x.id!==id);savePlus();renderNotes()}};
$('clearNote').onclick=resetNoteForm;

// Progress dashboard and weekly focus sessions.
function renderFullProgress(){let box=$('fullProgress');if(!box)return;let done=tasks.filter(t=>t.done).length,total=tasks.length,remaining=total-done,pct=total?Math.round(done/total*100):0;let weekAgo=new Date();weekAgo.setDate(weekAgo.getDate()-6);let recent=focusSessions.filter(x=>new Date(x.date+'T00:00:00')>=new Date(isoDate(weekAgo)+'T00:00:00'));let weekDone=tasks.filter(t=>t.doneAt&&new Date(t.doneAt)>=new Date(isoDate(weekAgo)+'T00:00:00')).length;let minsDone=recent.reduce((a,x)=>a+Number(x.minutes||0),0);box.innerHTML=`<div class="stats"><div class="stat"><div><strong>${done}</strong><span>مهام مكتملة</span></div></div><div class="stat"><div><strong>${remaining}</strong><span>مهام متبقية</span></div></div><div class="stat"><div><strong>${pct}%</strong><span>نسبة الإنجاز</span></div></div></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><div class="subject-grid" style="margin-top:14px"><div class="subject-card"><strong>${recent.length}</strong><small>جلسة تركيز منجزة خلال آخر 7 أيام</small></div><div class="subject-card"><strong>${minsDone}</strong><small>دقيقة تركيز خلال آخر 7 أيام</small></div></div><p class="muted-note">ملخص الأسبوع: ${weekDone} مهمة أُنجزت خلال آخر سبعة أيام، و${recent.length} جلسة تركيز مسجلة.</p>`}

// Notifications: in-page checks only; no false promise of background delivery.
function notificationAvailable(){return 'Notification' in window}
function updateNotificationStatus(){let msg='';if(!notificationAvailable())msg='متصفحك لا يدعم إشعارات الويب؛ ستظهر التذكيرات داخل الموقع فقط.';else if(!window.isSecureContext)msg='إشعارات النظام تتطلب HTTPS أو localhost. الملف المباشر يعمل بخصائصه الأخرى، لكن الإشعارات تحتاج استضافة آمنة.';else if(Notification.permission==='denied')msg='تم رفض الإذن. غيّر صلاحية الموقع من إعدادات المتصفح.';else if(Notification.permission!=='granted')msg='لم يتم منح إذن الإشعارات بعد.';else if(swRegistration)msg='تم السماح بالإشعارات وتجهيز التنبيهات. التذكير بالمواعيد بيتفحص طول ما الصفحة مفتوحة.';else msg='تم السماح بالإشعارات. بيتجهّز التنبيه دلوقت؛ محتاج ملف jadwaly-sw.js جانب الصفحة عشان إشعارات الموبايل تشتغل.';$('notificationStatus').textContent=msg;$('notificationsEnabled').checked=!!reminderSettings.enabled;$('lessonReminderLead').value=String(reminderSettings.lessonLead);$('taskReminderLead').value=String(reminderSettings.taskLead)}
async function initServiceWorker(){if(!window.isSecureContext||!('serviceWorker' in navigator))return null;try{const existing=await navigator.serviceWorker.getRegistrations();if(existing&&existing.length){swRegistration=existing[0];updateNotificationStatus();return swRegistration}swRegistration=await navigator.serviceWorker.register('./jadwaly-sw.js');await navigator.serviceWorker.ready;updateNotificationStatus();return swRegistration}catch(err){swRegistration=null;updateNotificationStatus();return null}}
function showInAppReminder(title,body){let toast=document.createElement('div');toast.className='reminder-toast';toast.innerHTML=`<b>${esc(title)}</b>${esc(body)}`;document.body.appendChild(toast);setTimeout(()=>toast.remove(),7000)}
$('enableNotifications').onclick=async()=>{if(!notificationAvailable()){alert('المتصفح لا يدعم الإشعارات؛ ستظهر التذكيرات داخل الموقع فقط.');return}if(!window.isSecureContext){alert('افتح الموقع من عنوان HTTPS أو localhost لمنح إذن الإشعارات.');updateNotificationStatus();return}try{let p=await Notification.requestPermission();if(p==='granted')await initServiceWorker();updateNotificationStatus();if(p==='granted')alert('تم منح الإذن. سإشعارات الموبايل بتشتغل لما يكون ملف التنبيهات موجود جانب الصفحة.')}catch(e){alert('تعذر طلب إذن الإشعارات من المتصفح.')}};
$('notificationsEnabled').onchange=e=>{reminderSettings.enabled=e.target.checked;savePlus();updateNotificationStatus()};$('lessonReminderLead').onchange=e=>{reminderSettings.lessonLead=Number(e.target.value);savePlus()};$('taskReminderLead').onchange=e=>{reminderSettings.taskLead=Number(e.target.value);savePlus()};
function sendNotice(title,body,key){if(reminderSent.has(key))return;reminderSent.add(key);sessionStorage.setItem('jadwaly_reminder_sent',JSON.stringify([...reminderSent]));if(!notificationAvailable()||Notification.permission!=='granted'){showInAppReminder(title,body);return}const options={body,tag:key};(async()=>{try{if(!swRegistration&&window.isSecureContext&&('serviceWorker' in navigator))swRegistration=await navigator.serviceWorker.getRegistration();if(swRegistration&&swRegistration.showNotification){await swRegistration.showNotification(title,options)}else{new Notification(title,options)}}catch(err){showInAppReminder(title,body)}})()}
function checkReminders(){if(!reminderSettings.enabled||!notificationAvailable()||Notification.permission!=='granted')return;let now=new Date(),todayIndex=(now.getDay()+1)%7,nowM=now.getHours()*60+now.getMinutes();lessons.filter(x=>x.day===todayIndex).forEach(x=>{let diff=mins(x.start)-nowM;if(diff>=0&&diff<=Number(reminderSettings.lessonLead)){let key=`lesson-${isoDate(now)}-${x.id}`;sendNotice('موعد درس قريب',`${x.subject} يبدأ بعد ${diff} دقيقة`,key)}});tasks.filter(x=>x.dueDate).forEach(x=>{let target=new Date(x.dueDate+'T09:00:00'),diff=Math.round((target-now)/60000);if(!x.done&&diff>=0&&diff<=Number(reminderSettings.taskLead)){let key=`task-${x.id}-${x.dueDate}`;sendNotice('تذكير بمهمة مذاكرة',`${x.title} · ${x.subject||''}`,key)}})}
updateNotificationStatus();initServiceWorker();setInterval(checkReminders,30000);

// Search through real records and open the matching section.
const tabTitles={cards:'بطاقات المراجعة',prayer:'مواقيت الصلاة',download:'تحميل التطبيق',home:'أهلاً بيك 👋',lessons:'دروسك كلها',study:'مهام مذاكرتك',planner:'منظّم يومك الذكي',printStudioPage:'طباعة الجداول',subjects:'خطة المواد',tools:'النسخ الاحتياطي',exams:'الامتحانات',grades:'درجاتي',calendar:'التقويم الشهري',notes:'دفتر الملاحظات',helpGuide:'شرح استخدام الموقع',settings:'الإعدادات'};
function openTab(name){
 if(!tabTitles[name]||!$(name))return;
 document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x.id===name));
 document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x.dataset.tab===name));
 $('pageTitle').textContent=tabTitles[name];
 if(name==='printStudioPage'&&typeof syncPeriod==='function'){try{syncPeriod()}catch(e){}}
 const morePages=['subjects','tools','exams','grades','calendar','notes','printStudioPage','helpGuide','settings','download'];
 const moreButton=$('mobileMoreToggle');
 if(moreButton)moreButton.classList.toggle('active',morePages.includes(name));
 const moreMenu=$('mobileMoreMenu');
 if(moreMenu){moreMenu.classList.remove('show');moreMenu.setAttribute('aria-hidden','true');}
 if(moreButton)moreButton.setAttribute('aria-expanded','false');
 if(name==='exams')renderExams();if(name==='grades')renderGrades();if(name==='notes')renderNotes();if(name==='calendar')renderCalendar();if(name==='home'){renderFullProgress();window.renderAchievements?.()}if(name==='settings')updateNotificationStatus();
 window.scrollTo({top:0,behavior:'smooth'});
}
document.querySelectorAll('[data-tab]').forEach(b=>{b.addEventListener('click',()=>openTab(b.dataset.tab))});

// Mobile: keep the bottom bar short; the More menu contains the remaining pages.
$('mobileMoreToggle').addEventListener('click',()=>{
 const menu=$('mobileMoreMenu'),opening=!menu.classList.contains('show');
 menu.classList.toggle('show',opening);menu.setAttribute('aria-hidden',String(!opening));
 $('mobileMoreToggle').setAttribute('aria-expanded',String(opening));
 $('mobileMoreToggle').classList.toggle('active',opening||['subjects','tools','exams','grades','calendar','notes','printStudioPage','helpGuide','download'].includes(document.querySelector('.tab.active')?.id));
});
document.addEventListener('click',e=>{
 if(!e.target.closest('#mobileMoreMenu')&&!e.target.closest('#mobileMoreToggle')){
  const menu=$('mobileMoreMenu');if(menu){menu.classList.remove('show');menu.setAttribute('aria-hidden','true');}
  const b=$('mobileMoreToggle');if(b){b.setAttribute('aria-expanded','false');b.classList.toggle('active',['subjects','tools','exams','grades','calendar','notes','printStudioPage','helpGuide','download'].includes(document.querySelector('.tab.active')?.id));}
 }
});

// Welcome screen is shown on each fresh site entry; entering reveals the existing app.
document.body.classList.add('welcome-open');
$('enterApp').addEventListener('click',()=>{
 const welcome=$('welcomeScreen');welcome.classList.add('leaving');
 document.body.classList.add('app-entered');document.body.classList.remove('welcome-open');
 setTimeout(()=>{welcome.hidden=true;},420);
});

// Sound feature intentionally excluded from this release.
localStorage.removeItem('jadwaly_ui_sound');

$('globalSearch').addEventListener('input',e=>{let q=e.target.value.trim().toLowerCase(),box=$('searchResults');if(!q){box.classList.add('hidden');box.innerHTML='';return}let matches=[];lessons.filter(x=>x.subject.toLowerCase().includes(q)||String(x.teacher||'').toLowerCase().includes(q)).slice(0,8).forEach(x=>matches.push({type:'lessons',label:`درس: ${x.subject} · ${DAYS[x.day]} · ${fmt(x.start)}`}));tasks.filter(x=>x.title.toLowerCase().includes(q)||String(x.subject||'').toLowerCase().includes(q)).slice(0,8).forEach(x=>matches.push({type:'study',label:`مهمة: ${x.title}`}));subjects.filter(x=>x.name.toLowerCase().includes(q)).slice(0,8).forEach(x=>matches.push({type:'subjects',label:`مادة: ${x.name}`}));if(!matches.length){box.innerHTML='<div class="empty-search">لا توجد نتيجة مطابقة.</div>';box.classList.remove('hidden');return}box.innerHTML=matches.slice(0,15).map((x,i)=>`<button type="button" data-search-index="${i}">${esc(x.label)}</button>`).join('');box.classList.remove('hidden');box.querySelectorAll('[data-search-index]').forEach(b=>b.onclick=()=>{openTab(matches[Number(b.dataset.searchIndex)].type);box.classList.add('hidden');$('globalSearch').value='';});});
const JW_MOON='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" style="vertical-align:-2px;margin-inline-end:5px"><path d="M20 14.5A8 8 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/></svg>';
const JW_SUN='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" style="vertical-align:-2px;margin-inline-end:5px"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/></svg>';
const syncThemeButtons=()=>{const dark=document.body.classList.contains('dark');$('themeToggle').innerHTML=dark?JW_SUN+'المظهر الفاتح':JW_MOON+'المظهر الداكن';$('topThemeToggle').innerHTML=dark?JW_SUN+'الوضع الفاتح':JW_MOON+'الوضع الليلي'}; const toggleJadwalyTheme=()=>{document.body.classList.toggle('dark');localStorage.setItem('jadwaly_theme',document.body.classList.contains('dark')?'dark':'light');syncThemeButtons()}; $('themeToggle').onclick=toggleJadwalyTheme; $('topThemeToggle').onclick=toggleJadwalyTheme; if(localStorage.getItem('jadwaly_theme')==='dark')document.body.classList.add('dark'); syncThemeButtons();


// Expanded backup while retaining the old backup format and fields.
$('exportBackup').onclick=()=>{let data={version:5,createdAt:new Date().toISOString(),cards:JSON.parse(localStorage.getItem('jadwaly_cards')||'[]'),lessons,tasks,subjects,plans:generatedPlans,datedPlans:JSON.parse(localStorage.getItem('jadwaly_print_date_plans')||'{}'),plannerSettings,planPeriod:localStorage.getItem('jadwaly_plan_period')||'weekly',planStartDate:localStorage.getItem('jadwaly_plan_start_date')||'',track:localStorage.getItem('jadwaly_track')||'عام',examDate:localStorage.getItem('jadwaly_exam_date')||'',exams,grades,notes,focusSessions,reminderSettings,theme:localStorage.getItem('jadwaly_theme')||'light'};let blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});let url=URL.createObjectURL(blob);let a=document.createElement('a');a.href=url;a.download='jadwaly-plus-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('importBackup').onchange=async e=>{let file=e.target.files[0];if(!file)return;try{let data=JSON.parse(await file.text());if(!data||!Array.isArray(data.lessons)||!Array.isArray(data.tasks))throw new Error('bad');if(!confirm('سيتم استبدال البيانات الحالية بالنسخة المختارة. نزّل نسخة حالية أولًا إن كنت تحتاجها. هل تتابع؟'))return;lessons=data.lessons;tasks=data.tasks;subjects=Array.isArray(data.subjects)?data.subjects:[];generatedPlans=data.plans&&typeof data.plans==='object'?data.plans:{};if(data.datedPlans&&typeof data.datedPlans==='object')localStorage.setItem('jadwaly_print_date_plans',JSON.stringify(data.datedPlans));if(data.planPeriod)localStorage.setItem('jadwaly_plan_period',data.planPeriod);if(data.planStartDate)localStorage.setItem('jadwaly_plan_start_date',data.planStartDate);if(data.plannerSettings)plannerSettings=data.plannerSettings;localStorage.setItem('jadwaly_track',data.track||'عام');if(data.examDate)localStorage.setItem('jadwaly_exam_date',data.examDate);else localStorage.removeItem('jadwaly_exam_date');exams=Array.isArray(data.exams)?data.exams:[];if(!exams.length&&data.examDate)exams.push({id:'legacy-exam',subject:'امتحان',name:'الموعد المحفوظ سابقًا',date:data.examDate,notes:'موعد محفوظ من الإصدار السابق'});grades=Array.isArray(data.grades)?data.grades:[];notes=Array.isArray(data.notes)?data.notes:[];focusSessions=Array.isArray(data.focusSessions)?data.focusSessions:[];if(Array.isArray(data.cards))localStorage.setItem('jadwaly_cards',JSON.stringify(data.cards));if(window.jadwalyCardsRender)window.jadwalyCardsRender();;if(data.reminderSettings)reminderSettings=data.reminderSettings;save();savePlanner();savePlus();render();renderPlanner();renderSubjects();renderExams();renderGrades();renderNotes();updateExam();$('schoolTrack').value=data.track||'عام';if(data.theme){localStorage.setItem('jadwaly_theme',data.theme);document.body.classList.toggle('dark',data.theme==='dark')}updateNotificationStatus();alert('تم استرجاع النسخة الاحتياطية بنجاح.')}catch(err){alert('الملف مش نسخة احتياطية صحيحة من جدولي بلس.')}finally{e.target.value=''}};

// Ensure all added screens are painted on first load, and task completion updates every statistic.
const oldToggleTask=window.toggleTask;
window.toggleTask=id=>{tasks=tasks.map(t=>t.id===id?{...t,done:!t.done,doneAt:!t.done?new Date().toISOString():''}:t);save();render();renderFullProgress();renderAchievements()};
render();renderPlanner();renderSubjects();renderExams();renderGrades();renderNotes();renderCalendar();renderFullProgress();window.renderAchievements?.();updateExamPlus();$('saveExam')?.addEventListener('click',()=>{renderExams();renderCalendar()});
// Recalculate the weekly calendar when opening it; date is user-local.


// مكتبة 30 قالبًا مرئيًا: 10 يومية + 10 أسبوعية + 10 شهرية.
(()=>{
 const dayNames=['السبت','الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];
 const templates=[
{name:'فينتج/مذكراتي',layout:'jw-custom',paper:'#f5ecd9',ink:'#3b2f26',accent:'#a4562f',emoji:'✦',tag:'أسبوعي · تصميم 1',period:'weekly',custom:1},
{name:'أسبوعي بلطف',layout:'jw-custom',paper:'#f6f1fb',ink:'#3d3557',accent:'#8b6fd6',emoji:'✦',tag:'أسبوعي · تصميم 2',period:'weekly',custom:2},
{name:'جدولي بلس',layout:'jw-custom',paper:'#ffffff',ink:'#241d3d',accent:'#7b4fd8',emoji:'✦',tag:'أسبوعي · تصميم 3',period:'weekly',custom:3},
{name:'أسبوعي الهادي',layout:'jw-custom',paper:'#f7f2ea',ink:'#4a3f35',accent:'#a98a63',emoji:'✦',tag:'أسبوعي · تصميم 4',period:'weekly',custom:4},
{name:'خريطة أسبوعي',layout:'jw-custom',paper:'#151b2e',ink:'#eae6da',accent:'#c9a227',emoji:'✦',tag:'أسبوعي · تصميم 5',period:'weekly',custom:5},
{name:'حديقة أسبوعي',layout:'jw-custom',paper:'#f2f7f1',ink:'#2f4436',accent:'#5f8f6f',emoji:'✦',tag:'أسبوعي · تصميم 6',period:'weekly',custom:6},
{name:'دفتر الفحم',layout:'jw-custom',paper:'#22242a',ink:'#efe7d8',accent:'#c9754b',emoji:'✦',tag:'أسبوعي · تصميم 7',period:'weekly',custom:7},
{name:'أسبوع معلّق على الحيط',layout:'jw-custom',paper:'#f4efe6',ink:'#3a342c',accent:'#c0704f',emoji:'✦',tag:'أسبوعي · تصميم 8',period:'weekly',custom:8},
{name:'أعمدة الأسبوع',layout:'jw-custom',paper:'#f7f5ef',ink:'#2f3327',accent:'#6f7f4f',emoji:'✦',tag:'أسبوعي · تصميم 9',period:'weekly',custom:9},
{name:'قهوة الصباح',layout:'jw-custom',paper:'#fbf1e6',ink:'#4a352a',accent:'#c07a4e',emoji:'✦',tag:'أسبوعي · تصميم 10',period:'weekly',custom:10},
{name:'خط الزمن',layout:'jw-custom',paper:'#f6f2e8',ink:'#2f3440',accent:'#b96a4b',emoji:'✦',tag:'أسبوعي · تصميم 11',period:'weekly',custom:11},
{name:'قائمة الأسبوع',layout:'jw-custom',paper:'#f5f7ea',ink:'#333a25',accent:'#8a7433',emoji:'✦',tag:'أسبوعي · تصميم 12',period:'weekly',custom:12},
 // يومي: القالبان الأولان مستوحيان مباشرة من مرجعي الدب اللطيف والورقة اليومية.
 {name:'المنظّم اليومي اللطيف',period:'daily',layout:'cute-daily',emoji:'🧸',paper:'#fff8ed',ink:'#654d42',accent:'#a66f73',tag:'دب ومربعات يومية'},
 {name:'يومي الدب البنفسجي',period:'daily',layout:'bear-daily',emoji:'🐻',paper:'#f6eaff',ink:'#56347e',accent:'#9865c5',tag:'رسومات بنفسجية وأهداف'},
 {name:'دفتر يومي بالملصقات',period:'daily',layout:'scrap-daily',emoji:'🎀',paper:'#fff0f5',ink:'#78485f',accent:'#d58eaf',tag:'سكراب بوك وملصقات'},
 {name:'مخطط اليوم المقسّم',period:'daily',layout:'blocks-daily',emoji:'🌷',paper:'#fff6ed',ink:'#72533e',accent:'#d69a75',tag:'بطاقات وأقسام واضحة'},
 {name:'جدول الساعات',period:'daily',layout:'timeline-daily',emoji:'⏰',paper:'#edf5ff',ink:'#405879',accent:'#7698c7',tag:'خط زمني للمذاكرة'},
 {name:'كراسة الإنجاز',period:'daily',layout:'notebook-daily',emoji:'📒',paper:'#fffdf3',ink:'#66563c',accent:'#c5a96d',tag:'سطور كراسة وملاحظات'},
 {name:'حديقة المذاكرة',period:'daily',layout:'garden-daily',emoji:'🌼',paper:'#f0f8ec',ink:'#4d6747',accent:'#83a879',tag:'زهور وأوراق نبات'},
 {name:'رحلة النجوم',period:'daily',layout:'stars-daily',emoji:'🌙',paper:'#f0edff',ink:'#4c477f',accent:'#9285d1',tag:'نجوم وسماء ليلية'},
 {name:'يومي بالأهداف',period:'daily',layout:'goals-daily',emoji:'🏆',paper:'#fff4d9',ink:'#72551f',accent:'#d1a342',tag:'أهداف ومكافآت'},
 {name:'الملاحظات الملونة',period:'daily',layout:'sticky-daily',emoji:'📝',paper:'#f4f4ff',ink:'#4e5272',accent:'#999bd0',tag:'قصاصات وملاحظات'},
 // أسبوعي: القالب البنفسجي ذو صفوف الأيام مستوحى مباشرة من المرجع الثاني.
 {name:'جدول الأسبوع الكيوت',period:'weekly',layout:'purple-week',emoji:'🧸',paper:'#f5e7ff',ink:'#57347e',accent:'#9562c3',tag:'صفوف الأيام وأهداف'},
 {name:'أسبوع الدببة',period:'weekly',layout:'bear-week',emoji:'🐻',paper:'#fff2e8',ink:'#75513f',accent:'#d5a17f',tag:'شخصيات وملصقات'},
 {name:'أسبوع السكراب بوك',period:'weekly',layout:'scrap-week',emoji:'✂️',paper:'#fff0f5',ink:'#75465e',accent:'#cb8eaa',tag:'قصاصات وشرائط ورقية'},
 {name:'مربعات الأسبوع',period:'weekly',layout:'grid-week',emoji:'📅',paper:'#edf5ff',ink:'#405b7b',accent:'#7f9fc8',tag:'7 بطاقات منفصلة'},
 {name:'أجندة الأسبوع',period:'weekly',layout:'agenda-week',emoji:'📔',paper:'#fff9e9',ink:'#6b5635',accent:'#c6a66d',tag:'أجندة منظمة'},
 {name:'أسبوع الزهور',period:'weekly',layout:'flower-week',emoji:'🌸',paper:'#f5f8ed',ink:'#526849',accent:'#91a77c',tag:'زخارف نباتية'},
 {name:'أسبوع النجوم',period:'weekly',layout:'stars-week',emoji:'⭐',paper:'#efedff',ink:'#4d477f',accent:'#9287d0',tag:'نجوم وأشرطة'},
 {name:'خطة المواد الأسبوعية',period:'weekly',layout:'subject-week',emoji:'📚',paper:'#f0f8f8',ink:'#3d6665',accent:'#7eaaa6',tag:'أعمدة مواد ومهام'},
 {name:'لوحة الإنجاز',period:'weekly',layout:'board-week',emoji:'🏅',paper:'#fff5df',ink:'#705522',accent:'#c9a04c',tag:'لوحة متابعة أسبوعية'},
 {name:'أسبوع الحكاية',period:'weekly',layout:'story-week',emoji:'🌈',paper:'#f8efff',ink:'#654c80',accent:'#aa86c9',tag:'مسار أسبوعي مصوّر'},
 // شهري: تصميمات تقويمية مع روح مجموعة اليومي/الأسبوعي/الشهري في المرجع الثالث.
 {name:'التقويم الشهري الكيوت',period:'monthly',layout:'cute-month',emoji:'🧸',paper:'#fff5ed',ink:'#6a4e43',accent:'#a96f69',tag:'تقويم دببة وملصقات'},
 {name:'شهر الدب البنفسجي',period:'monthly',layout:'bear-month',emoji:'🐻',paper:'#f5eaff',ink:'#57377b',accent:'#9567c2',tag:'تقويم بنفسجي لطيف'},
 {name:'تقويم السكراب',period:'monthly',layout:'scrap-month',emoji:'🎀',paper:'#fff0f5',ink:'#75465d',accent:'#d28da9',tag:'ورق وملصقات'},
 {name:'مربعات الشهر',period:'monthly',layout:'calendar-month',emoji:'🗓️',paper:'#eff5ff',ink:'#405778',accent:'#829fc7',tag:'تقويم شبكي واضح'},
 {name:'أجندة الشهر',period:'monthly',layout:'agenda-month',emoji:'📒',paper:'#fff9e9',ink:'#6d5736',accent:'#c6a76e',tag:'أهداف وملاحظات شهرية'},
 {name:'حديقة الشهر',period:'monthly',layout:'garden-month',emoji:'🌷',paper:'#f0f7ed',ink:'#4d6748',accent:'#8aa77d',tag:'أوراق وزهور'},
 {name:'خريطة الإنجاز',period:'monthly',layout:'progress-month',emoji:'🏆',paper:'#fff4dc',ink:'#71531f',accent:'#c99f43',tag:'إنجازات ومكافآت'},
 {name:'شهر النجوم',period:'monthly',layout:'stars-month',emoji:'🌙',paper:'#f0edff',ink:'#4c477f',accent:'#9084cf',tag:'سماء ونجوم'},
 {name:'تقويم المواد',period:'monthly',layout:'subjects-month',emoji:'📚',paper:'#eef8f8',ink:'#3d6664',accent:'#7ca9a5',tag:'توزيع المواد خلال الشهر'},
 {name:'رحلة الشهر',period:'monthly',layout:'journey-month',emoji:'🚀',paper:'#f2efff',ink:'#51477c',accent:'#9385c5',tag:'مسار وأهداف شهرية'}
 ];

 // 20 إضافات لكل نوع؛ كل قالب له اسم وتكوين بصري مستقل، وليس مجرد تبديل ألوان.
 const extraDailyNames=[
  ['تقسيم اليوم إلى فترات','daily-periods','🌤️','#fff7e8','#70563c','#d4a56d'],['الأولويات الثلاث','daily-priorities','🎯','#f4f0ff','#514477','#8f7bc4'],['لوحة المهام','daily-kanban','📋','#edf7f5','#365f5a','#75a89d'],['المسار الزمني','daily-rail','⏱️','#edf3ff','#3d5276','#7898c8'],['قائمة الإنجاز','daily-checks','✅','#f2f8eb','#4d6440','#8da96e'],['أجندة اليوم','daily-agenda','📔','#fff4ee','#78513e','#d49a7d'],['بطاقات التركيز','daily-focus','🧠','#f0f5fb','#3d5870','#7e9bb2'],['صباح ومساء','daily-morning-evening','🌅','#fff1e8','#81523c','#d99470'],['خريطة يومي','daily-map','🗺️','#f2efff','#51457a','#9385ca'],['المخطط الهادئ','daily-minimal','✦','#f7f7f7','#414650','#9aa3ad'],['دائرة التركيز','daily-circle','⭕','#fff0f4','#754b61','#cb8ba7'],['جلسات بومودورو','daily-pomodoro','🍅','#fff0ed','#7b453b','#d78372'],['بطاقات المواد','daily-subjects','📚','#eef7fb','#3c5e72','#80aabd'],['دفتر الملاحظات','daily-notes','✎','#fff9e9','#705d36','#c6a968'],['أهم ثلاثة','daily-top-three','⭐','#fff6d9','#6e571e','#c9a544'],['لوحة اليوم','daily-dashboard','▦','#f0f1ff','#4c4d7a','#8e90ca'],['عادات اليوم','daily-habits','🌱','#eef8ef','#42634a','#86ae8b'],['خريطة المراجعة','daily-revision','🧩','#f4efff','#60477d','#a18ac7'],['الدفتر المسطّر','daily-ruled','📓','#fffdf3','#655b42','#c6b47c'],['الشبكة اليومية','daily-matrix','▤','#eef4f7','#405967','#83a1b1']
 ];
 const extraWeeklyNames=[
  ['خط زمني للأسبوع','weekly-timeline','⏳','#eef3ff','#405578','#8198c5'],['سبعة أعمدة','weekly-columns','▥','#f2f4fb','#47516d','#8b97bb'],['بطاقات 2×4','weekly-cards','▦','#fff3ec','#76513e','#d39a7b'],['مصفوفة المواد','weekly-matrix','📚','#eef8f7','#3e625e','#82aaa4'],['شرائط الأيام','weekly-strips','▬','#f8f2ff','#624b7d','#a58ac6'],['أجندة مفصلة','weekly-detailed-agenda','📔','#fff9e9','#6d5838','#c7a86e'],['لوحة كانبان أسبوعية','weekly-kanban','📋','#f0f6f5','#3e5d58','#7ca79d'],['توزيع التركيز','weekly-focus','🎯','#f2efff','#54477a','#9384c8'],['بطاقات ملونة','weekly-color-cards','🗂️','#fff1f4','#76495d','#d18ba5'],['مخطط رأسي','weekly-vertical','↕️','#eef5fb','#3f5b71','#84a4b9'],['تقويم وأهداف','weekly-calendar-goals','🗓️','#fff8e9','#6d5a36','#c6a66b'],['جدول حصص المذاكرة','weekly-timetable','⏰','#edf4ff','#40567a','#7f9ac7'],['أيام العمل والعطلة','weekly-weekend','☀️','#fff4e8','#75533a','#d3a06d'],['أعمدة المواد','weekly-subject-columns','📖','#eef8f5','#3c6257','#80a999'],['قائمة التحقق اليومية','weekly-checklist','☑️','#f5f5ff','#55557b','#9999c9'],['متابعة الأهداف','weekly-goals','🏆','#fff7df','#71561f','#caa84e'],['مسار الأسبوع','weekly-path','🌈','#f5efff','#604b7d','#a58ac7'],['أيام وأولويات','weekly-priorities','⭐','#fff3ee','#76513e','#d19a7e'],['شريط الأيام السبعة','weekly-ribbon','🎗️','#f3f5fa','#46536d','#8b9ab8'],['لوحة التقدم الأسبوعي','weekly-progress','📈','#eff8f1','#45634c','#87ae8e']
 ];
 const extraMonthlyNames=[
  ['تقويم مع لوحة جانبية','month-sidebar','🗓️','#f2efff','#51477a','#9182c7'],['قائمة الأسابيع','month-weeks-list','📋','#fff8e9','#705a38','#c7a96e'],['تقويم وأهداف جانبية','month-goals-side','🎯','#eef5ff','#405879','#819bc6'],['صفوف الأسابيع الخمسة','month-five-rows','▤','#f3f5fb','#4b5671','#929cba'],['متابعة العادات الشهرية','month-habits','🌱','#eff8ef','#456448','#89ad8a'],['متابعة المواد','month-subject-tracker','📚','#eef8f7','#3e625e','#80aaa4'],['محطات الشهر','month-milestones','🚩','#fff2e9','#76513e','#d49a7c'],['أجندة أسبوعية للشهر','month-week-agenda','📔','#fff9ec','#6e5937','#c8a96d'],['أربعة أسابيع','month-four-weeks','▦','#f2efff','#55487b','#9587c8'],['لوحة إنجاز الشهر','month-board','🏆','#fff6dc','#70551e','#c9a448'],['تقويم مع هدف الشهر','month-focus','⭐','#f0f3ff','#48557a','#8999c9'],['قائمة أيام الشهر','month-day-list','☑️','#f5f5f5','#4f5660','#a0a6ad'],['ملخص الأسابيع','month-week-cards','🗂️','#fff2f5','#74495d','#ce8ba4'],['شبكة تواريخ بسيطة','month-minimal-grid','▦','#f6f7f9','#46505b','#a0a9b3'],['تقويم وملاحظات','month-notes-side','✎','#fff9e9','#6e5b3b','#c7ad78'],['تحدي 31 يومًا','month-challenge','🔥','#fff0eb','#7b493d','#d88975'],['خط زمني شهري','month-timeline','⏳','#eef4ff','#405778','#819bc5'],['مؤشر المواد الشهري','month-subjects-progress','📊','#eef8f8','#3e6462','#80aaa7'],['مواعيد مهمة','month-important-dates','📌','#fff4e9','#74533c','#d1a071'],['لوحة شهر متكاملة','month-dashboard','▦','#f2efff','#55487b','#9485c8']
 ];
 for(const [name,layout,emoji,paper,ink,accent] of extraDailyNames) templates.push({name,period:'daily',layout,emoji,paper,ink,accent,tag:'تخطيط يومي مستقل'});
 for(const [name,layout,emoji,paper,ink,accent] of extraWeeklyNames) templates.push({name,period:'weekly',layout,emoji,paper,ink,accent,tag:'تخطيط أسبوعي مستقل'});
 for(const [name,layout,emoji,paper,ink,accent] of extraMonthlyNames) templates.push({name,period:'monthly',layout,emoji,paper,ink,accent,tag:'تخطيط شهري مستقل'});

 const names={daily:'اليومي',weekly:'الأسبوعي',monthly:'الشهري'};
 let period='daily',chosen=0,activeStart=new Date();activeStart.setHours(12,0,0,0);
 const $p=id=>document.getElementById(id),grid=$p('printTemplateGrid');if(!grid)return;
 const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const parseDate=v=>{let [y,m,d]=String(v||'').split('-').map(Number);return y&&m&&d?new Date(y,m-1,d,12):new Date()};
 const appDay=d=>(d.getDay()+1)%7;
 const duration=()=>period==='daily'?1:period==='weekly'?7:new Date(parseDate($p('printStartDate').value).getFullYear(),parseDate($p('printStartDate').value).getMonth()+1,0).getDate();
 const datePlans=()=>{try{return JSON.parse(localStorage.getItem('jadwaly_print_date_plans')||'{}')}catch(e){return {}}};
 const planForDate=d=>{let key=iso(d),saved=datePlans()[key],plan=Array.isArray(saved)?saved:(Array.isArray(generatedPlans[appDay(d)])?generatedPlans[appDay(d)]:[]);let busy=(lessons||[]).filter(l=>Number(l.day)===appDay(d)).map(l=>({start:mins(l.start),end:mins(l.end)}));return plan.filter(x=>!busy.some(b=>Number(x.start)<b.end&&Number(x.end)>b.start));};
 const studyOnly=plan=>plan.filter(x=>x.type==='study'||x.type==='break');
 const mottoList=['كل صفحة بتذاكرها بتقرّبك من حلمك ✨','أنت قادر على تحقيق أحلامك، خطوة بخطوة 💜','مش لازم تكون مثالي؛ المهم تستمر 🌷','إنجاز صغير النهارده يصنع فرق كبير بكرة ⭐','ابدأ بما تستطيع، وسيكبر إنجازك مع الوقت 🌱','ثق في تعبك، أنت تتقدم كل يوم 🏆','كل يوم فرصة جديدة لبداية أجمل 🌸','رتّب وقتك، وافتخر بكل خطوة تنجزها'];
 function motto(){let v=$p('printMotto').value;return v==='random'?mottoList[Math.floor(Math.random()*mottoList.length)]:v}
 function dates(){let start=parseDate($p('printStartDate').value);let n=duration();return Array.from({length:n},(_,i)=>{let d=new Date(start);d.setDate(d.getDate()+i);return d})}
 function templateThumb(t,i){let cls=t.layout;let cells=period==='daily'?['خطة اليوم','أولوياتي','جدولي','مهامي','ملاحظاتي']:period==='weekly'?['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت']:['1','2','3','4','5','6','7','8','9'];return `<button type="button" class="print-template ${i===chosen?'selected':''}" data-template="${i}" aria-label="اختيار قالب ${safe(t.name)}"><div class="thumb-paper ${cls}" style="--tp:${t.paper};--ti:${t.ink};--ta:${t.accent}"><div class="thumb-head"><span>${t.emoji}</span><b>${safe(t.name)}</b><span>✦</span></div><div class="thumb-body">${cells.map((x,j)=>`<div class="thumb-cell"><b>${safe(x)}</b><i></i><i></i></div>`).join('')}</div><div class="thumb-stickers">${t.emoji} ✿ ♡ ✦</div></div><strong>${safe(t.name)}</strong><small>${safe(t.tag)}</small></button>`}
 function renderGrid(){document.querySelectorAll('.period-choice').forEach(b=>b.classList.toggle('active',b.dataset.period===period));let list=templates.map((t,i)=>({t,i})).filter(x=>x.t.period===period);$p('printTemplateCount').textContent=list.length+' قالبًا مختلفًا · '+names[period];grid.innerHTML=list.map(({t,i})=>templateThumb(t,i)).join('');grid.querySelectorAll('[data-template]').forEach(b=>b.addEventListener('click',()=>{chosen=Number(b.dataset.template);renderGrid();renderPreview()}));}
 function lineRows(plan){return studyOnly(plan).map(x=>`<div class="paper-line"><span>${timeText(x.start)} – ${timeText(x.end)}</span><b>${x.type==='break'?'استراحة ☕':safe(x.title)}</b></div>`).join('')}
 function dayCard(d,compact=false){let p=planForDate(d),rows=lineRows(p);return `<article class="paper-day-card"><header><b>${dayNames[appDay(d)]}</b><strong>${d.getDate()} / ${d.getMonth()+1}</strong><span>${templates[chosen].emoji}</span></header>${rows||'<div class="paper-empty-lines">جلسات المذاكرة<br>________________</div>'}</article>`}
 function dailyBody(d){let plan=planForDate(d),rows=lineRows(plan);let t=templates[chosen];let dateLabel=`${dayNames[appDay(d)]} · ${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;let blocks=studyOnly(plan);let priorities=blocks.filter(x=>x.type==='study').slice(0,3);return `<div class="daily-reference-layout ${t.layout}"><div class="daily-top-grid"><section class="paper-box date-box"><b>تاريخ اليوم</b><strong>${dateLabel}</strong></section><section class="paper-box mood-box"><b>أنا أقدر أحقق هدفي ✨</b><span>ابدأ بخطوة صغيرة</span></section><section class="paper-box priority-box"><b>أهم أولوياتي</b>${priorities.map(x=>`<div>☐ ${safe(x.title)}</div>`).join('')||'<div>☐ __________________</div><div>☐ __________________</div>'}</section></div><div class="daily-columns"><section class="paper-box timeline-box"><h3>⏰ جدولي اليومي</h3>${rows||'<div class="paper-empty-lines">أضف جلسات المذاكرة من المنظّم</div>'}</section><section class="daily-side"><section class="paper-box"><h3>♡ قائمة المهام</h3><div class="paper-writing-lines">☐ __________________<br>☐ __________________<br>☐ __________________</div></section><section class="paper-box"><h3>🌱 ملاحظات وأفكار</h3><div class="paper-writing-lines">__________________<br>__________________<br>__________________</div></section><section class="paper-box"><h3>🏆 مكافأتي بعد الإنجاز</h3><div>__________________</div></section></section></div><div class="daily-bottom-grid"><section class="paper-box"><b>ماذا تعلمت اليوم؟</b><div>________________________</div></section><section class="paper-box"><b>تقييم يومي</b><div>😊　🙂　😐　⭐　♡</div></section></div></div>`}
 function weeklyBody(ds){let layout=templates[chosen].layout;if(['grid-week','agenda-week','story-week','board-week'].includes(layout)){return `<div class="weekly-card-layout ${layout}">${ds.map(d=>{let p=studyOnly(planForDate(d)),stud=p.filter(x=>x.type==='study');return `<section class="weekly-visual-card"><header><b>${dayNames[appDay(d)]}</b><span>${d.getDate()}/${d.getMonth()+1} ${templates[chosen].emoji}</span></header>${stud.map(x=>`<div class="weekly-visual-line"><small>${timeText(x.start)}–${timeText(x.end)}</small><b>${safe(x.title)}</b></div>`).join('')||'<div class="paper-empty-lines">☐ جلسة مذاكرة<br>☐ مراجعة</div>'}</section>`}).join('')}</div><div class="weekly-extra"><section class="paper-box"><b>أهداف الأسبوع 🎯</b><p>1. ____________________</p><p>2. ____________________</p><p>3. ____________________</p></section><section class="paper-box"><b>مكافآتي وملاحظاتي 🎁</b><p>________________________</p><p>________________________</p></section></div>`}return `<div class="weekly-reference-layout ${layout}"><div class="weekly-table-head"><span>اليوم</span><span>المواد الدراسية</span><span>المهام المطلوبة</span><span>المدة الزمنية</span><span>ملاحظات</span></div>${ds.map(d=>{let p=studyOnly(planForDate(d)),stud=p.filter(x=>x.type==='study');return `<div class="weekly-table-row"><div class="weekly-day-label"><b>${dayNames[appDay(d)]}</b><small>${d.getDate()}/${d.getMonth()+1}</small><span>${templates[chosen].emoji}</span></div><div>${stud.map(x=>`<p>${safe(x.title.replace(/^مذاكرة /,''))}</p>`).join('')||'____________'}</div><div>${stud.map(x=>`<p>☐ ${safe(x.title)}</p>`).join('')||'☐ __________'}</div><div>${stud.map(x=>`<p>${timeText(x.start)}–${timeText(x.end)}</p>`).join('')||'________'}</div><div>________________</div></div>`}).join('')}</div><div class="weekly-extra"><section class="paper-box"><b>أهداف الأسبوع 🎯</b><p>1. ____________________</p><p>2. ____________________</p><p>3. ____________________</p></section><section class="paper-box"><b>مكافآتي وملاحظاتي 🎁</b><p>________________________</p><p>________________________</p></section></div>`}
 function monthBody(ds){let first=ds[0],offset=appDay(first),cells=Array(offset).fill(null).concat(ds);while(cells.length%7)cells.push(null);return `<div class="monthly-reference-layout ${templates[chosen].layout}"><div class="month-weekdays">${dayNames.map(d=>`<b>${d}</b>`).join('')}</div><div class="month-calendar">${cells.map(d=>{if(!d)return '<div class="month-empty"></div>';let studies=studyOnly(planForDate(d)).filter(x=>x.type==='study');return `<div class="month-date"><b>${d.getDate()}</b><small>${studies.slice(0,2).map(x=>safe(x.title.replace(/^مذاكرة /,''))).join('<br>')||'هدف اليوم: ____'}</small><span>${templates[chosen].emoji}</span></div>`}).join('')}</div><div class="month-goals"><section class="paper-box"><b>أهداف الشهر 🎯</b><p>1. __________________　2. __________________　3. __________________</p></section><section class="paper-box"><b>إنجازاتي وملاحظاتي ✨</b><p>________________________________________</p><p>________________________________________</p></section></div></div>`}
 function renderPreview(){let t=templates[chosen]||templates[0],ds=dates(),start=ds[0],title=$p('printTitle').value.trim()||'رحلتي نحو التفوق',dateText=period==='daily'?`${start.getDate()}/${start.getMonth()+1}/${start.getFullYear()}`:period==='weekly'?`${ds[0].getDate()}/${ds[0].getMonth()+1} — ${ds[ds.length-1].getDate()}/${ds[ds.length-1].getMonth()+1}`:`${start.toLocaleDateString('ar-EG',{month:'long',year:'numeric'})}`;if(t.custom&&window.JWD&&window.JWD[t.custom-1]){try{const ctx=jwCtx(ds);$p('printPreview').innerHTML=`<div class="jw-clip" id="jwClip"><div class="jw-frame" id="jwFrame"><div class="paper-preview jw-custom jw-d${t.custom}" id="printablePlanner">${window.JWD[t.custom-1].body(ctx.days,ctx)}</div></div></div>`;jwFit();return;}catch(e){console.error('jw design',e);}}let body=period==='daily'?dailyBody(start):period==='weekly'?weeklyBody(ds):monthBody(ds);$p('printPreview').innerHTML=`<div class="paper-preview ${t.layout}" id="printablePlanner" style="--paper:${t.paper};--ink:${t.ink};--accent:${t.accent}"><div class="paper-deco"><span>${t.emoji} ✿</span><span>✦ ${safe(t.name)} ✦</span><span>♡ ${t.emoji}</span></div><h2>${safe(title)}</h2><div class="paper-sub">جدول ${names[period]} · ${dateText}</div><div class="paper-motto">${safe(motto())}</div>${body}<div class="paper-footer">أنا أستطيع ✦ جدولي بلس ✦ خطوة نحو التفوق</div></div>`}
 function syncPeriod(){let d=parseDate($p('printStartDate').value);if(period==='monthly'){d.setDate(1);$p('printStartDate').value=iso(d)}$p('printSourceDay').disabled=period==='monthly';$p('printDurationLabel').textContent=period==='daily'?'يوم واحد':period==='weekly'?'7 أيام':`${duration()} يومًا · شهر كامل`;renderGrid();renderPreview()}
 document.querySelectorAll('.period-choice').forEach(b=>b.addEventListener('click',()=>{period=b.dataset.period;chosen=templates.findIndex(t=>t.period===period);syncPeriod()}));
 let initialDate=new Date();initialDate.setHours(12,0,0,0);$p('printStartDate').value=iso(initialDate);$p('printDurationLabel').textContent='يوم واحد';
 ['printTitle','printMotto','printStartDate'].forEach(id=>{let el=$p(id);if(el)el.addEventListener('input',()=>{if(period==='monthly'&&id==='printStartDate'){let d=parseDate(el.value);d.setDate(1);el.value=iso(d)}$p('printDurationLabel').textContent=period==='daily'?'يوم واحد':period==='weekly'?'7 أيام':`${duration()} يومًا · شهر كامل`;renderPreview()});if(el)el.addEventListener('change',()=>{if(period==='monthly'&&id==='printStartDate'){let d=parseDate(el.value);d.setDate(1);el.value=iso(d)}$p('printDurationLabel').textContent=period==='daily'?'يوم واحد':period==='weekly'?'7 أيام':`${duration()} يومًا · شهر كامل`;renderPreview()})});
 $p('printSourceDay').addEventListener('change',()=>{let today=parseDate($p('printStartDate').value);let diff=(Number($p('printSourceDay').value)-appDay(today)+7)%7;today.setDate(today.getDate()+diff);$p('printStartDate').value=iso(today);renderPreview()});
 window.refreshPrintEntries=function(){renderPreview()};$p('loadGeneratedPlan').addEventListener('click',()=>{let ds=dates();let msg=ds.some(d=>Array.isArray(generatedPlans[appDay(d)]));if(!msg)alert('أنشئ جدول المذاكرة أولًا من المنظّم.');renderPreview()});
 function printPlanner(){
 let node=$p('printablePlanner');if(!node)return;
 // Inside the Android app the WebView has no print dialog, so the PDF path is the one that works there.
 if(window.Capacitor||/wv\)|; wv/.test(navigator.userAgent)){try{exportPlannerPdf();return}catch(e){}}
 // Move the planner into its own print root: the app's surrounding layout is hidden with
 // visibility rules that still take space, which pushed the plan onto a later page.
 let root=$p('printOnlyRoot');
 if(!root){root=document.createElement('div');root.id='printOnlyRoot';document.body.appendChild(root)}
 let slot=document.createElement('div');slot.id='printOnlySlot';slot.style.display='none';
 node.parentNode.insertBefore(slot,node);root.appendChild(node);
 document.body.classList.add('printing-planner');
 window.__jadwalyPrintRestore=function(){
  document.body.classList.remove('printing-planner');
  if(slot.parentNode)slot.parentNode.replaceChild(node,slot);else root.appendChild(node);
 };
 requestAnimationFrame(()=>requestAnimationFrame(()=>{window.print()}))
}
 $p('printSelectedPlanner').addEventListener('click',printPlanner);
 $p('downloadPlannerPdf').addEventListener('click',()=>{try{exportPlannerPdf()}catch(e){alert('تعذّر إنشاء الملف. جرّب تقليل عدد الأيام.')}});window.addEventListener('afterprint',()=>{document.body.classList.remove('printing-planner');const r=window.__jadwalyPrintRestore;if(r){window.__jadwalyPrintRestore=null;r()}});


// ---- PDF export: draws the plan on canvas (so Arabic shapes correctly) and writes a real PDF file ----
function pdfBytesFromPages(pages){
 const enc=new TextEncoder();
 const parts=[];let cursor=0;
 const put=t=>{const b=typeof t==='string'?enc.encode(t):t;parts.push(b);cursor+=b.length};
 const bodies=[];
 const add=b=>{bodies.push(b);return bodies.length};
 add('');add('');
 const kids=[];
 pages.forEach(cv=>{
  const w=cv.width,h=cv.height;
  const imgId=add(null);const contentId=add(null);const pageId=add(null);
  kids.push(pageId);
  const jpg=Uint8Array.from(atob(cv.toDataURL('image/jpeg',0.85).split(',')[1]),c=>c.charCodeAt(0));
  bodies[imgId-1]={img:jpg,w,h};
  const content=`q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
  bodies[contentId-1]=`<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  bodies[pageId-1]=`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>`;
 });
 bodies[0]='<< /Type /Catalog /Pages 2 0 R >>';
 bodies[1]=`<< /Type /Pages /Count ${kids.length} /Kids [${kids.map(k=>k+' 0 R').join(' ')}] >>`;
 put('%PDF-1.4\n');
 const offs=[];
 bodies.forEach((body,i)=>{
  offs.push(cursor);
  put(`${i+1} 0 obj\n`);
  if(body&&body.img){
   put(`<< /Type /XObject /Subtype /Image /Width ${body.w} /Height ${body.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${body.img.length} >>\nstream\n`);
   parts.push(body.img);cursor+=body.img.length;
   put('\nendstream\nendobj\n');
  }else{put(body+'\nendobj\n')}
 });
 const xrefPos=cursor;
 let xref=`xref\n0 ${bodies.length+1}\n0000000000 65535 f \n`;
 offs.forEach(o=>{xref+=String(o).padStart(10,'0')+' 00000 n \n'});
 put(xref);
 put(`trailer\n<< /Size ${bodies.length+1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);
 const total=parts.reduce((a,p)=>a+p.length,0);
 const out=new Uint8Array(total);let o=0;
 parts.forEach(p=>{out.set(p,o);o+=p.length});
 return out;
}
function plannerPages(){
 const W=794,H=1123,M=46;
 const title=($p('printTitle')?.value||'رحلتي نحو التفوق').trim();
 const dayNames=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
 let dated={};try{dated=JSON.parse(localStorage.getItem('jadwaly_print_date_plans')||'{}')}catch(e){}
 const keys=Object.keys(dated).sort();
 if(!keys.length)throw new Error('empty');
 const pages=[];let cv,ctx,y;
 const newPage=()=>{
  cv=document.createElement('canvas');cv.width=W;cv.height=H;ctx=cv.getContext('2d');
  ctx.direction='rtl';ctx.textAlign='right';ctx.textBaseline='alphabetic';
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);
  y=M+8;
  ctx.fillStyle='#1b1b2f';ctx.font='bold 24px system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
  ctx.fillText(title,W-M,y);y+=16;
  ctx.strokeStyle='#8b6dff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(W-M,y);ctx.lineTo(M,y);ctx.stroke();y+=30;
  pages.push(cv);
 };
 newPage();
 const hm=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
 keys.forEach(k=>{
  const d=new Date(k+'T12:00:00');
  if(isNaN(d.getTime()))return;
  const items=(dated[k]||[]).filter(x=>x&&typeof x==='object');
  const need=26+items.length*22+18;
  if(y+need>H-M)newPage();
  ctx.fillStyle='#5b3df5';ctx.font='bold 16px system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
  ctx.fillText(dayNames[d.getDay()]+' · '+d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear(),W-M,y);y+=22;
  ctx.font='14px system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
  items.forEach(it=>{
   if(y>H-M-20)newPage();
   ctx.fillStyle=it.type==='break'?'#7a7a8c':'#20202e';
   ctx.fillText(hm(it.start)+' – '+hm(it.end)+'   '+(it.title||''),W-M,y);y+=20;
  });
  y+=12;
 });
 return pages;
}
function exportPlannerPdf(){
 const pages=plannerPages();
 const bytes=pdfBytesFromPages(pages);
 const blob=new Blob([bytes],{type:'application/pdf'});
 const name='jadwaly-plan-'+new Date().toISOString().slice(0,10)+'.pdf';
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),8000);
 // In the Android app a download link may be ignored, so show the pages to save by long-press.
 if(window.Capacitor||/wv\)|; wv/.test(navigator.userAgent))showPdfPages(pages);
 return pages.length;
}
function showPdfPages(pages){
 let ov=document.getElementById('pdfPagesOverlay');
 if(ov)ov.remove();
 ov=document.createElement('div');
 ov.id='pdfPagesOverlay';
 ov.style.cssText='position:fixed;inset:0;z-index:9999;background:#0d0d16f2;overflow:auto;padding:14px;direction:rtl';
 const box=document.createElement('div');
 box.style.cssText='max-width:720px;margin:0 auto;color:#fff;font-family:system-ui,sans-serif';
 box.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px"><b>جدولك جاهز</b><button id="pdfPagesClose" style="background:#5b3df5;color:#fff;border:0;border-radius:10px;padding:8px 14px;font-size:15px">إغلاق</button></div><p style="opacity:.8;font-size:14px;margin:0 0 10px">لو التحميل ما نزلش، اضغط مطوّلًا على الصورة واختار «تنزيل الصورة».</p>';
 pages.forEach((cv,i)=>{
  const img=document.createElement('img');
  img.src=cv.toDataURL('image/png');
  img.style.cssText='width:100%;border-radius:12px;margin-bottom:12px;background:#fff';
  box.appendChild(img);
 });
 ov.appendChild(box);
 document.body.appendChild(ov);
 document.getElementById('pdfPagesClose').onclick=()=>ov.remove();
}
 // مكتبة عبارات موسعة: أكثر من 100 عبارة، مع منع تكرار العبارة مباشرةً قدر الإمكان.
 const expandedMottos = ['كل صفحة تنجزها تقرّبك من هدفك.', 'ابدأ الآن، فالبداية نصف الطريق.', 'خطوة صغيرة كل يوم تصنع فرقًا كبيرًا.', 'لا تقارن بدايتك بمنتصف طريق غيرك.', 'تعبك اليوم استثمار في مستقبلك.', 'ركز على تقدمك، لا على سرعتك.', 'كل سؤال تحله يزيد فهمك.', 'أنت تتعلم حتى عندما تخطئ.', 'الاستمرار أقوى من الحماس المؤقت.', 'اجعل هدفك واضحًا وخطوتك القادمة بسيطة.', 'استراحة قصيرة ثم عودة أقوى.', 'لا تنتظر الوقت المثالي؛ اصنع بداية مناسبة.', 'إنجاز اليوم هدية تقدمها لنفسك غدًا.', 'كل دقيقة تركيز لها قيمة.', 'افهم الفكرة، ثم درّب نفسك عليها.', 'المراجعة الذكية تثبّت ما تعلمته.', 'لا بأس أن تتقدم ببطء، المهم ألا تتوقف.', 'رتّب أولوياتك ودع الباقي يأتي بالتدريج.', 'أنت أقرب مما تظن إذا واصلت العمل.', 'اجعل لكل جلسة هدفًا واضحًا.', 'النجاح يتكوّن من عادات صغيرة.', 'ابدأ بالأهم، وستشعر بالفرق.', 'كل محاولة تعلمك طريقة أفضل.', 'أخطاؤك إشارات تخبرك أين تتطور.', 'ثق بخطتك وعدّلها عندما تحتاج.', 'اليوم فرصة جديدة لتتعلم شيئًا.', 'لا تحمل يومك أكثر مما يحتمل؛ نظّمه.', 'المذاكرة بتركيز أفضل من ساعات بلا هدف.', 'اقرأ لتفهم، لا لتُنهي الصفحات فقط.', 'كل مراجعة تقوّي ذاكرتك.', 'خذ نفسًا، ثم أكمل خطوة واحدة.', 'الإنجاز لا يحتاج ضجيجًا؛ يحتاج استمرارًا.', 'أنت قادر على فهم ما يبدو صعبًا بالتدرّج.', 'قسّم المهمة الكبيرة إلى خطوات صغيرة.', 'ابدأ بخمس دقائق، وقد تكمل أكثر.', 'كل جلسة مكتملة تستحق التقدير.', 'اجعل فضولك أقوى من خوفك من الصعوبة.', 'التقدم الحقيقي يتراكم يومًا بعد يوم.', 'خطتك مرشد وليست قيدًا؛ عدّلها بذكاء.', 'امنح كل مادة وقتًا يناسب احتياجها.', 'اسأل، جرّب، لخّص، ثم اختبر نفسك.', 'لا تجعل التأجيل يسرق وقتك القادم.', 'ما تتعلمه اليوم يبني خيارات الغد.', 'ركز في المهمة التي أمامك فقط.', 'لا يلزم أن تنجز كل شيء دفعة واحدة.', 'كل مرة تعود فيها للمذاكرة هي انتصار للاستمرار.', 'الهدوء والتركيز يصنعان جلسة جيدة.', 'اجعل هاتفك بعيدًا خلال جلسة التركيز.', 'اكتب ما فهمته بكلماتك.', 'التكرار المتباعد يساعدك على التذكر.', 'أنت لا تبدأ من الصفر؛ لديك خبرة من كل محاولة.', 'احتفل بالتقدم الصغير أيضًا.', 'الراحة جزء من الخطة وليست عدوًا لها.', 'ابدأ بما تعرفه لتبني ثقتك.', 'الصعب يصبح أوضح عندما تقسّمه.', 'كل يوم منظم يخفف ضغط الغد.', 'لا تبحث عن الكمال؛ ابحث عن التحسن.', 'أعطِ نفسك فرصة حقيقية للفهم.', 'اسعَ للفهم العميق لا للحفظ العابر.', 'خطوة اليوم تصنع عادة الغد.', 'راجع أخطاءك؛ فهي خريطة التحسن.', 'ضع علامة على ما أنجزته وواصل.', 'اجعل هدف الجلسة قابلًا للقياس.', 'حين تتشتت، ارجع إلى أولويتك.', 'كل دقيقة تستثمرها بوعي تُحسب لك.', 'لا تستسلم أمام سؤال؛ جرّب طريقة أخرى.', 'الفهم يحتاج صبرًا وتدريبًا.', 'ابدأ من نقطة واضحة، لا من كل شيء.', 'أنت تتقدم حتى لو لم تلاحظ ذلك فورًا.', 'اجعل نهاية كل جلسة بداية أسهل للتالية.', 'التخطيط الجيد يترك مساحة للحياة أيضًا.', 'خذ وقتك في الفهم ثم أسرع في الحل.', 'التركيز مهارة تقوى بالممارسة.', 'لا تترك سؤالًا صعبًا يحدد يومك كله.', 'كل صفحة مراجعة تقرّب المعلومة منك.', 'حوّل هدفك الكبير إلى مهمة اليوم.', 'التنظيم يقلل الحيرة ويزيد وضوح الطريق.', 'أنت تستحق أن ترى أثر تعبك.', 'ابدأ بهدوء، وواصل بثبات.', 'كل إنجاز صغير دليل أنك تتحرك للأمام.', 'اجعل اليوم أفضل قليلًا من الأمس.', 'المعرفة تكبر بالسؤال والتجربة.', 'لا تخلط بين يوم صعب وطريق فاشل.', 'خذ استراحة واعُد بعقل حاضر.', 'الوقت الذي تخطط له بوعي يصبح أوضح.', 'المراجعة القصيرة المنتظمة تصنع فرقًا.', 'اسعَ للتقدم لا لإرضاء المقارنات.', 'لا تؤجل أول خطوة إلى الغد.', 'أنت قادر على بناء روتين يناسبك.', 'ابدأ بالأصعب عندما يكون ذهنك صافيًا.', 'اجعل لكل مادة موعدًا وهدفًا.', 'اختبر نفسك لتعرف ما يحتاج مراجعة.', 'كل إجابة صحيحة بدأت بمحاولة.', 'الاستمرارية تصنع نتائج لا تصنعها الاندفاعة.', 'لا تنسَ أن تنام وترتاح جيدًا.', 'التعلم رحلة، وكل جلسة محطة مفيدة.', 'نظّم مكتبك لتسهّل بداية الجلسة.', 'ضع علامة إنجازك بفخر.', 'لا بأس بتغيير الخطة إذا تغيرت ظروفك.', 'ابدأ من جديد كلما احتجت.', 'كل يوم تتعلم فيه هو يوم لم يضع.', 'استثمر انتباهك في شيء يستحق حلمك.', 'قسّم وقتك كي تمنح كل مهمة حقها.', 'الإنجاز الواضح يبدأ بهدف واضح.', 'لا تنتظر الدافع؛ ابدأ وسيأتي النشاط.', 'اجعل التقدم عادة لا مناسبة.', 'التكرار الواعي يرسّخ المعلومة.', 'أنت أقوى من لحظة تشتت عابرة.', 'خذ من الماضي درسًا واتركه خلفك.', 'استمر؛ فالمهارة تُبنى بالتدريب.', 'كل دقيقة فهم توفر عليك وقتًا لاحقًا.', 'كن صبورًا مع نفسك وأمينًا مع هدفك.', 'النتيجة تبدأ من قرار صغير اليوم.', 'خطتك الناجحة هي التي تناسب واقعك.', 'أعطِ الأولوية لما يحتاجه فهمك الآن.', 'أنهِ جلسة واحدة بإتقان ثم انتقل للتالية.', 'لا تجعل كثرة المهام تمنعك من البدء.', 'راجع تقدمك وعدّل خطوتك القادمة.', 'اجعل لكل يوم مساحة لإنجاز حقيقي.', 'أنت تبني مستقبلك بعاداتك اليومية.', 'الهدوء بداية التركيز.', 'اكتب هدفك أمامك وابدأ العمل.', 'كل مراجعة تمنحك فرصة ثانية للفهم.', 'لا تقف عند الخطأ؛ استخرج منه درسًا.', 'تقدمك لا يحتاج أن يشبه تقدم أحد.', 'اختر مهمة واحدة وامنحها انتباهك.', 'النجاح نتيجة خطوات متكررة.', 'ما تفعله بانتظام يصنع الفارق.', 'أكمل ما بدأت، ولو بخطوة بسيطة.', 'أنت قادر على جعل هذا اليوم مثمرًا.'];
 let lastMottoIndex = -1;
 function motto(){
   const select=$p('printMotto');
   if(!select || select.value==='random'){
     let n=Math.floor(Math.random()*expandedMottos.length);
     if(expandedMottos.length>1 && n===lastMottoIndex)n=(n+1+Math.floor(Math.random()*(expandedMottos.length-1)))%expandedMottos.length;
     lastMottoIndex=n; return expandedMottos[n]+' ✨';
   }
   return select.value;
 }
 // معاينات مصغرة مختلفة في بنية الورقة، لا تعتمد على تبديل اللون وحده.
 function templateThumb(t,i){if(t.custom){return `<button type="button" class="print-template ${i===chosen?'selected':''}" data-template="${i}" aria-label="اختيار قالب ${safe(t.name)}"><div class="thumb-paper" style="background:${t.paper};color:${t.ink};border:2px solid ${t.accent}"><div class="thumb-head" style="color:${t.accent}"><span>✦</span><b>${safe(t.name)}</b><span>✦</span></div><div class="thumb-body"><div class="thumb-cell" style="color:${t.ink}"><b>أسبوع كامل</b><i style="background:${t.accent}"></i><i style="background:${t.ink}33"></i></div></div><div class="thumb-stickers" style="color:${t.accent}">جدول · مهام · ملاحظات</div></div><strong>${safe(t.name)}</strong><small>${safe(t.tag)}</small></button>`}
   const idx=templates.filter(x=>x.period===period).findIndex(x=>x===t);
   let art='';
   if(period==='daily'){
     const variants=[
       `<div class="mini-bear">🧸</div><div class="mini-top"><i>التاريخ</i><i>أولوياتي</i><i>مزاجي</i></div><div class="mini-columns"><i>⏰ جدول الساعات<br>━━━━<br>━━━━<br>━━━━</i><i>☐ مهامي<br>☐ ملاحظاتي<br>♡ مكافأتي</i></div><div class="mini-footer">✦ أنا أستطيع ✦</div>`,
       `<div class="mini-ribbon">خطة يومي ♡</div><div class="mini-sticky-grid"><i>أهم 3 مهام</i><i>جلسات اليوم</i><i>استراحاتي</i><i>ملاحظات</i></div><div class="mini-footer">🐻 خطوة نحو هدفي</div>`,
       `<div class="mini-tape">DAILY JOURNAL</div><div class="mini-scrap"><i>To do</i><i>Focus</i><i>Notes</i><i>Today</i><i>Reward</i></div>`,
       `<div class="mini-ribbon">تقسيم يومي</div><div class="mini-bigblock">أولوية اليوم</div><div class="mini-two"><i>جلسات</i><i>مهام</i></div><div class="mini-footer">ملاحظاتي ♡</div>`,
       `<div class="mini-timeline">${[1,2,3,4,5].map(n=>`<i><b>${String(n+6).padStart(2,'0')}:00</b> جلسة مذاكرة</i>`).join('')}</div>`,
       `<div class="mini-notebook">دفتر يومي<br>${'━━━━━━<br>'.repeat(5)}✎`,
       `<div class="mini-flower">🌼</div><div class="mini-sticky-grid"><i>صباحي</i><i>ظهيرتي</i><i>مسائي</i><i>أهدافي</i></div>`,
       `<div class="mini-stars">☾ ✦ يومي ✦ ☽</div><div class="mini-two"><i>مهماتي</i><i>جدولي</i></div><div class="mini-footer">✧ ✦ ✧</div>`,
       `<div class="mini-ribbon">🏆 لوحة الإنجاز</div><div class="mini-progress">${[1,2,3,4].map(()=>'<i>□□□□□□</i>').join('')}</div><div class="mini-footer">مكافأتي</div>`,
       `<div class="mini-sticky-grid"><i>ملاحظة 1</i><i>ملاحظة 2</i><i>ملاحظة 3</i><i>ملاحظة 4</i><i>هدف اليوم</i><i>تقييم</i></div>`

       ,...Array.from({length:20},(_,n)=>{const k=n+11;const blocks=[`<div class="mini-periods"><i>صباح</i><i>ظهر</i><i>مساء</i></div>`,`<div class="mini-priority-stack"><i>01 الأولوية</i><i>02 الأولوية</i><i>03 الأولوية</i></div>`,`<div class="mini-kanban"><i>سأبدأ</i><i>قيد التنفيذ</i><i>تم</i></div>`,`<div class="mini-rail">${[1,2,3,4,5].map(x=>`<i>${x} ━━━</i>`).join('')}</div>`,`<div class="mini-checks">${[1,2,3,4,5,6].map(x=>`<i>□ مهمة ${x}</i>`).join('')}</div>`,`<div class="mini-agenda">${[1,2,3,4].map(x=>`<i>وقت ${x} · جلسة</i>`).join('')}</div>`,`<div class="mini-focus">تركيز 1<br>تركيز 2<br>تركيز 3</div>`,`<div class="mini-morning"><i>☀ صباح</i><i>☾ مساء</i></div>`,`<div class="mini-map">هدف اليوم<div>مهامي</div><div>ملاحظاتي</div></div>`,`<div class="mini-minimal">هدف اليوم<br>━━━━━━<br>جلسات<br>━━━━━━</div>`,`<div class="mini-circle">◎<small>التركيز</small></div>`,`<div class="mini-pomodoro">🍅 جلسة 1<br>🍅 جلسة 2<br>☕ راحة</div>`,`<div class="mini-subjects">عربي ━━━<br>فيزياء ━━━<br>كيمياء ━━━</div>`,`<div class="mini-notes">ملاحظاتي<br>${'━━━━━━<br>'.repeat(4)}</div>`,`<div class="mini-top-three">① مهمة<br>② مهمة<br>③ مهمة</div>`,`<div class="mini-dashboard">3 جلسات<br>2 هدف<br>1 مكافأة</div>`,`<div class="mini-habits">□ مذاكرة<br>□ مراجعة<br>□ حل</div>`,`<div class="mini-revision">افهم → لخّص<br>حل → راجع</div>`,`<div class="mini-ruled">${'━━━━━━━━<br>'.repeat(6)}</div>`,`<div class="mini-matrix">وقت | مهمة<br>━━ | ━━━<br>━━ | ━━━</div>`];return `<div class="mini-ribbon">${k} · ${['فترات','أولويات','كانبان','مسار','إنجاز','أجندة','تركيز','صباح ومساء','خريطة','هادئ','دائرة','بومودورو','مواد','ملاحظات','أهم 3','لوحة','عادات','مراجعة','دفتر','شبكة'][n]}</div>${blocks[n]}`})

     ]; art=variants[idx%30];
   } else if(period==='weekly'){
     const variants=[
       `<div class="mini-ribbon">جدول المذاكرة الأسبوعي</div><div class="mini-week-table">${dayNames.map(d=>`<i><b>${d}</b><span>مواد · مهام · وقت</span></i>`).join('')}</div><div class="mini-footer">🎯 أهدافي　♡ مكافآتي</div>`,
       `<div class="mini-bear">🐻</div><div class="mini-week-cards">${dayNames.map(d=>`<i>${d}<small>جلسة<br>جلسة</small></i>`).join('')}</div>`,
       `<div class="mini-tape">MY WEEK</div><div class="mini-scrap">${dayNames.map(d=>`<i>${d}<br>☐ مهمة<br>☐ مراجعة</i>`).join('')}</div>`,
       `<div class="mini-week-cards">${dayNames.map(d=>`<i>✦ ${d}<small>━━━━<br>━━━━</small></i>`).join('')}</div>`,
       `<div class="mini-ribbon">أجندة الأسبوع</div><div class="mini-week-agenda">${dayNames.map(d=>`<i><b>${d}</b> ━━━━━</i>`).join('')}</div>`,
       `<div class="mini-flower">🌸 أسبوع جميل</div><div class="mini-week-cards">${dayNames.map(d=>`<i>${d}<small>✿ ━━</small></i>`).join('')}</div>`,
       `<div class="mini-stars">☾ أسبوع النجوم ✦</div><div class="mini-week-cards">${dayNames.map(d=>`<i>${d}<small>✦ ━━</small></i>`).join('')}</div>`,
       `<div class="mini-subject-board"><b>المواد × الأيام</b>${['عربي','فيزياء','كيمياء','أحياء'].map(x=>`<i>${x}　━━━━</i>`).join('')}</div>`,
       `<div class="mini-ribbon">لوحة الإنجاز</div><div class="mini-week-cards">${dayNames.map(d=>`<i>🏅 ${d}<small>هدف اليوم</small></i>`).join('')}</div>`,
       `<div class="mini-story">🌈 رحلتي هذا الأسبوع</div><div class="mini-week-agenda">${dayNames.map((d,j)=>`<i>● ${d} ━━━━━</i>`).join('')}</div>`

       ,...Array.from({length:20},(_,n)=>{const names=['مسار الأيام','سبعة أعمدة','بطاقات 2×4','مصفوفة مواد','شرائط الأيام','أجندة مفصلة','كانبان','توزيع التركيز','بطاقات ملونة','مخطط رأسي','تقويم وأهداف','جدول زمني','أيام وعطلة','أعمدة مواد','قائمة تحقق','متابعة أهداف','مسار أسبوعي','أولويات الأيام','شريط الأيام','لوحة تقدم'];const shapes=[`<div class="mini-week-timeline">${dayNames.map(d=>`<i>${d} ━━</i>`).join('')}</div>`,`<div class="mini-week-columns">${dayNames.map(d=>`<i>${d}</i>`).join('')}</div>`,`<div class="mini-week-mosaic">${dayNames.map(d=>`<i>${d}<small>☐</small></i>`).join('')}</div>`,`<div class="mini-week-matrix">مواد × أيام<br>${dayNames.slice(0,5).join(' | ')}</div>`,`<div class="mini-week-strips">${dayNames.map(d=>`<i>${d} ━━━━━</i>`).join('')}</div>`,`<div class="mini-week-agenda">${dayNames.map(d=>`<i>${d} · جلسة</i>`).join('')}</div>`,`<div class="mini-week-kanban"><i>أبدأ</i><i>أعمل</i><i>أنجز</i></div>`,`<div class="mini-week-focus">${dayNames.map((d,i)=>`<i>${d} ${i+1}</i>`).join('')}</div>`,`<div class="mini-week-color">${dayNames.map(d=>`<i>${d}</i>`).join('')}</div>`,`<div class="mini-week-vertical">${dayNames.map(d=>`<i>↓ ${d}</i>`).join('')}</div>`,`<div class="mini-week-calendar">${dayNames.map(d=>`<i>${d} □</i>`).join('')}</div>`,`<div class="mini-week-table">${dayNames.map(d=>`<i>${d} | وقت | مادة</i>`).join('')}</div>`,`<div class="mini-weekend"><i>أيام الأسبوع</i><i>العطلة</i></div>`,`<div class="mini-week-subject">عربي · فيزياء<br>كيمياء · أحياء</div>`,`<div class="mini-week-check">${dayNames.map(d=>`<i>□ ${d}</i>`).join('')}</div>`,`<div class="mini-week-goals">هدف 1<br>هدف 2<br>هدف 3</div>`,`<div class="mini-week-path">${dayNames.map((d,i)=>`<i>${i+1} ${d}</i>`).join('')}</div>`,`<div class="mini-week-priority">${dayNames.map(d=>`<i>${d} ★</i>`).join('')}</div>`,`<div class="mini-week-ribbon">${dayNames.map(d=>`<i>${d}</i>`).join('')}</div>`,`<div class="mini-week-progress">${dayNames.map(d=>`<i>${d} ▰▱▱</i>`).join('')}</div>`];return `<div class="mini-ribbon">${names[n]}</div>${shapes[n]}`})

     ]; art=variants[idx%30];
   } else {
     const variants=[
       `<div class="mini-bear">🧸</div><div class="mini-ribbon">تقويم الشهر</div><div class="mini-month-grid">${Array.from({length:30},(_,n)=>`<i>${n+1}</i>`).join('')}</div><div class="mini-footer">أهداف الشهر ♡</div>`,
       `<div class="mini-stars">🐻 شهر الإنجاز</div><div class="mini-month-grid">${Array.from({length:30},(_,n)=>`<i>${n+1}</i>`).join('')}</div>`,
       `<div class="mini-tape">MONTHLY SCRAPBOOK</div><div class="mini-month-stickers">${Array.from({length:6},(_,n)=>`<i>✿<br>هدف ${n+1}</i>`).join('')}</div>`,
       `<div class="mini-ribbon">تقويم الشهر</div><div class="mini-month-grid">${Array.from({length:35},(_,n)=>`<i>${n<31?n+1:''}</i>`).join('')}</div>`,
       `<div class="mini-ribbon">أجندة الشهر</div><div class="mini-month-agenda">${['الأسبوع الأول','الأسبوع الثاني','الأسبوع الثالث','الأسبوع الرابع'].map(d=>`<i>${d} ━━━━━</i>`).join('')}</div>`,
       `<div class="mini-flower">🌷 شهر جديد</div><div class="mini-month-grid">${Array.from({length:30},(_,n)=>`<i>${n+1} ✿</i>`).join('')}</div>`,
       `<div class="mini-ribbon">🏆 تحدي الإنجاز</div><div class="mini-progress">${Array.from({length:8},(_,n)=>`<i>الأسبوع ${n+1}　□□□□</i>`).join('')}</div>`,
       `<div class="mini-stars">☾ خريطة الشهر ✦</div><div class="mini-month-grid">${Array.from({length:30},(_,n)=>`<i>${n+1} ✦</i>`).join('')}</div>`,
       `<div class="mini-subject-board"><b>متابعة المواد</b>${['عربي','فيزياء','كيمياء','أحياء','فرنساوي'].map(x=>`<i>${x}　□□□□</i>`).join('')}</div>`,
       `<div class="mini-story">🚀 رحلة الشهر</div><div class="mini-month-agenda">${['انطلاقة','تقدم','مراجعة','إنجاز'].map(d=>`<i>✦ ${d} ━━━━━</i>`).join('')}</div>`

       ,...Array.from({length:20},(_,n)=>{const names=['تقويم جانبي','قائمة الأسابيع','أهداف جانبية','صفوف خمسة','عادات شهرية','متابعة المواد','محطات الشهر','أجندة الأسابيع','أربعة أسابيع','لوحة الإنجاز','هدف الشهر','قائمة الأيام','ملخص الأسابيع','شبكة بسيطة','تقويم وملاحظات','تحدي 31 يوم','خط زمني','مؤشر المواد','مواعيد مهمة','لوحة شهرية'];const shapes=[`<div class="mini-month-side"><i>تقويم</i><i>أهداف</i></div>`,`<div class="mini-month-agenda">${[1,2,3,4,5].map(i=>`<i>أسبوع ${i}</i>`).join('')}</div>`,`<div class="mini-month-side"><i>أهداف الشهر</i><i>ملاحظات</i></div>`,`<div class="mini-month-weeks">${[1,2,3,4,5].map(i=>`<i>الأسبوع ${i} ━━</i>`).join('')}</div>`,`<div class="mini-month-habits">${Array.from({length:20},()=>'<i>□</i>').join('')}</div>`,`<div class="mini-month-subjects">عربي ▰▱<br>فيزياء ▰▱<br>كيمياء ▰▱</div>`,`<div class="mini-month-milestones">بداية<br>منتصف<br>نهاية</div>`,`<div class="mini-month-agenda">${[1,2,3,4].map(i=>`<i>أسبوع ${i} · مهام</i>`).join('')}</div>`,`<div class="mini-month-four">${[1,2,3,4].map(i=>`<i>${i}</i>`).join('')}</div>`,`<div class="mini-month-board">أهداف<br>إنجازات<br>مكافآت</div>`,`<div class="mini-month-focus">هدف الشهر<br>━━━━━━━━</div>`,`<div class="mini-month-check">${Array.from({length:12},(_,i)=>`<i>□ ${i+1}</i>`).join('')}</div>`,`<div class="mini-month-summary">${[1,2,3,4,5].map(i=>`<i>أسبوع ${i}</i>`).join('')}</div>`,`<div class="mini-month-grid">${Array.from({length:28},(_,i)=>`<i>${i+1}</i>`).join('')}</div>`,`<div class="mini-month-notes">تقويم<br>ملاحظات<br>${'━━━━<br>'.repeat(4)}</div>`,`<div class="mini-month-challenge">${Array.from({length:20},()=>'<i>✓</i>').join('')}</div>`,`<div class="mini-month-timeline">${[1,2,3,4,5].map(i=>`<i>● أسبوع ${i}</i>`).join('')}</div>`,`<div class="mini-month-subjects">المواد<br>التقدم<br>المراجعة</div>`,`<div class="mini-month-important">تواريخ مهمة<br>____________</div>`,`<div class="mini-month-dashboard">30 يوم<br>4 أسابيع<br>هدف واحد</div>`];return `<div class="mini-ribbon">${names[n]}</div>${shapes[n]}`})

     ]; art=variants[idx%30];
   }
   return `<button type="button" class="print-template ${i===chosen?'selected':''}" data-template="${i}" aria-label="اختيار قالب ${safe(t.name)}"><div class="thumb-paper ${t.layout}" style="--tp:${t.paper};--ti:${t.ink};--ta:${t.accent}">${art}</div><strong>${safe(t.name)}</strong><small>${safe(t.tag)}</small></button>`;
 }
 function dailyBody(d){
   const plan=studyOnly(planForDate(d)),study=plan.filter(x=>x.type==='study'),rows=lineRows(plan),t=templates[chosen],dateLabel=`${dayNames[appDay(d)]} · ${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
   const timeList=()=>rows||'<div class="paper-empty-lines">أضف جلسات المذاكرة من المنظّم</div>';
   const tasks=study.slice(0,5).map(x=>`<p>☐ ${safe(x.title)}</p>`).join('')||'<p>☐ __________________</p><p>☐ __________________</p>';
   const layouts=[
    `<div class="ref-daily"><div class="ref-daily-banner"><span>🧸</span><div><b>منظّم يومي لطيف</b><small>${dateLabel}</small></div><span>🌼</span></div><div class="ref-daily-top"><section class="paper-box"><b>تاريخ اليوم</b><p>${dateLabel}</p></section><section class="paper-box"><b>أنا أقدر أحقق هدفي ♡</b><p>ابدأ بخطوة صغيرة وواثق في نفسك</p></section><section class="paper-box"><b>⭐ أهم 3 أولويات</b>${tasks}</section></div><div class="ref-daily-main"><section class="paper-box"><h3>⏰ جدولي اليومي</h3>${timeList()}</section><aside><section class="paper-box"><b>☐ قائمة المهام</b>${tasks}</section><section class="paper-box"><b>⚡ الطاقة والعادات</b><p>□ شرب المياه　□ راحة　□ تركيز</p><p>□ ترتيب المكان　□ مراجعة</p></section><section class="paper-box"><b>🌱 ملاحظات وأفكار</b><div class="paper-writing-lines">________________<br>________________<br>________________</div></section></aside></div><div class="ref-daily-bottom"><section class="paper-box"><b>🏆 أهم 3 إنجازات</b><p>1. ____________</p><p>2. ____________</p><p>3. ____________</p></section><section class="paper-box"><b>💡 ماذا تعلمت اليوم؟</b><p>________________</p><p>________________</p></section><section class="paper-box"><b>♡ تأمل يومي</b><p>كيف كان شعوري اليوم؟</p><p>😊　🙂　😐　😔</p><b>تعهد اليوم</b><p>سأبذل جهدي وأكمل خطوتي القادمة ♡</p></section></div><div class="ref-daily-reward"><b>🎁 مكافأتي بعد الإنجاز:</b> __________________________</div></div>`,
    `<div class="daily-split"><header>🐻 <b>يومي البنفسجي</b> <span>${dateLabel}</span></header><div class="split-focus"><b>تركيز اليوم</b><h3>خطوة واحدة كل مرة</h3></div><div class="split-columns"><section class="paper-box"><b>⏰ خطتي الزمنية</b>${timeList()}</section><section class="paper-box"><b>أولوياتي</b>${tasks}<b>ملاحظاتي</b><p>________________</p><p>________________</p></section></div><div class="split-quote">♡ أنا قادر على التقدم ♡</div></div>`,
    `<div class="daily-scrap"><header><span>DAILY JOURNAL</span><b>${dateLabel}</b><span>🎀</span></header><div class="scrap-grid"><section class="paper-box"><b>TO DO LIST</b>${tasks}</section><section class="paper-box"><b>TOP PRIORITIES</b>${tasks}</section><section class="paper-box wide"><b>MY STUDY TIMELINE</b>${timeList()}</section><section class="paper-box"><b>NOTES</b>________________<br>________________</section><section class="paper-box"><b>REWARD</b>________________</section></div></div>`,
    `<div class="daily-blocks"><div class="block-title">🌷 خطة يومي · ${dateLabel}</div><div class="block-hero"><b>أهم هدف اليوم</b><p>____________________________</p></div><div class="block-row"><section class="paper-box"><b>جلسات المذاكرة</b>${timeList()}</section><section class="paper-box"><b>المهام</b>${tasks}</section></div><div class="block-row"><section class="paper-box">ملاحظات<br>________________</section><section class="paper-box">تقييمي<br>☆ ☆ ☆ ☆ ☆</section><section class="paper-box">مكافأتي<br>________</section></div></div>`,
    `<div class="daily-timetable"><header><b>⏰ جدولي بالساعة</b><span>${dateLabel}</span></header>${study.map(x=>`<div class="timetable-row"><b>${timeText(x.start)}–${timeText(x.end)}</b><span>${safe(x.title)}</span><i>☐</i></div>`).join('')||'<div class="paper-empty-lines">لا توجد جلسات بعد</div>'}<div class="timetable-notes"><b>ملاحظاتي وأهدافي</b><p>_______________________________________________</p><p>_______________________________________________</p></div></div>`,
    `<div class="daily-notebook"><div class="notebook-margin">✎</div><header><b>كراسة إنجازاتي</b><small>${dateLabel}</small></header><h3>خطة المذاكرة</h3>${timeList()}<h3>ما أريد إنجازه</h3>${tasks}<h3>مساحة الملاحظات</h3><div class="ruled-lines">${'........................................................................<br>'.repeat(4)}</div></div>`,
    `<div class="daily-garden"><header>🌼 يوم مليء بالإنجاز 🌼<small>${dateLabel}</small></header><div class="garden-orbit"><section class="paper-box"><b>صباحي</b>________________</section><section class="paper-box"><b>مسائي</b>________________</section></div><section class="paper-box"><b>جلسات اليوم</b>${timeList()}</section><div class="garden-bottom"><section class="paper-box">أهدافي<br>${tasks}</section><section class="paper-box">ملاحظاتي<br>________________<br>________________</section></div></div>`,
    `<div class="daily-night"><header>☾ ✦ خطة تحت النجوم ✦ ☾<small>${dateLabel}</small></header><div class="night-focus">هدف اليوم<br><b>أتعلم شيئًا جديدًا</b></div><div class="night-grid"><section class="paper-box"><b>جلسات التركيز</b>${timeList()}</section><section class="paper-box"><b>قائمة الإنجاز</b>${tasks}</section></div><section class="paper-box">ملاحظات آخر اليوم<br>____________________________</section></div>`,
    `<div class="daily-achievement"><header>🏆 لوحة إنجاز اليوم <small>${dateLabel}</small></header><div class="achievement-score">هدفي اليوم<br><b>إنجاز ${study.length||'جلسة'} جلسات</b></div><div class="achievement-columns"><section class="paper-box"><b>المهام الأساسية</b>${tasks}</section><section class="paper-box"><b>التوقيت</b>${timeList()}</section></div><div class="achievement-reward">🎁 مكافأتي بعد الالتزام: __________________</div></div>`,
    `<div class="daily-sticky"><header>📝 لوحة الملاحظات اليومية <small>${dateLabel}</small></header><div class="sticky-grid"><section>أهم شيء اليوم<br>________________</section><section>لا أنسى<br>________________</section><section>جلساتي<br>${study.length} جلسات</section><section>مهمة إضافية<br>________________</section><section class="sticky-wide">جدول المذاكرة<br>${timeList()}</section><section class="sticky-wide">أفكاري وملاحظاتي<br>________________________________</section></div></div>`
    ,...[
     `<div class="extra-daily extra-daily-11"><header>🌤️ تقسيم اليوم إلى فترات <small>${dateLabel}</small></header><div class="period-columns"><section><b>الصباح</b>${timeList()}</section><section><b>الظهيرة</b>${tasks}</section><section><b>المساء</b>________________<br>________________</section></div><footer>أهم ما أريد إنجازه اليوم: __________________</footer></div>`,
     `<div class="extra-daily extra-daily-12"><header>🎯 الأولويات الثلاث · ${dateLabel}</header><div class="priority-stack"><section><b>01</b><span>الأولوية الأولى</span><p>${study[0]?safe(study[0].title):'________________'}</p></section><section><b>02</b><span>الأولوية الثانية</span><p>${study[1]?safe(study[1].title):'________________'}</p></section><section><b>03</b><span>الأولوية الثالثة</span><p>${study[2]?safe(study[2].title):'________________'}</p></section></div><aside>جلسات اليوم: ${timeList()}</aside></div>`,
     `<div class="extra-daily extra-daily-13"><header>📋 لوحة المهام <small>${dateLabel}</small></header><div class="kanban"><section><b>سأبدأ</b>${tasks}</section><section><b>قيد المذاكرة</b>${timeList()}</section><section><b>أنجزت</b>☐ __________<br>☐ __________</section></div><footer>ملاحظة اليوم: ______________________________</footer></div>`,
     `<div class="extra-daily extra-daily-14"><header>⏱️ المسار الزمني <small>${dateLabel}</small></header><div class="vertical-rail">${study.map((x,i)=>`<article><b>${timeText(x.start)}–${timeText(x.end)}</b><span>${safe(x.title)}</span><i>${i+1}</i></article>`).join('')||'<article>موعد الجلسة: __________________</article>'}</div><div class="rail-notes">ملاحظات ومهام إضافية<br>____________________________________________</div></div>`,
     `<div class="extra-daily extra-daily-15"><header>✅ قائمة الإنجاز <small>${dateLabel}</small></header><div class="checklist-columns"><section><b>مهام أساسية</b>${tasks}</section><section><b>جلسات المذاكرة</b>${timeList()}</section></div><div class="check-footer">مكافأتي بعد الإنجاز: __________________</div></div>`,
     `<div class="extra-daily extra-daily-16"><header>📔 أجندة اليوم <small>${dateLabel}</small></header><div class="agenda-rows">${study.map(x=>`<article><time>${timeText(x.start)} – ${timeText(x.end)}</time><b>${safe(x.title)}</b><span>☐ تم</span></article>`).join('')||'<article>☐ اكتب جلسة المذاكرة هنا</article>'}</div><aside><b>ملاحظات اليوم</b><p>____________________________________</p><p>____________________________________</p></aside></div>`,
     `<div class="extra-daily extra-daily-17"><header>🧠 بطاقات التركيز <small>${dateLabel}</small></header><div class="focus-cards"><section><b>تركيزي الأول</b>${study[0]?safe(study[0].title):'____________'}</section><section><b>تركيزي الثاني</b>${study[1]?safe(study[1].title):'____________'}</section><section><b>تركيزي الثالث</b>${study[2]?safe(study[2].title):'____________'}</section></div><div class="focus-bottom">وقت المراجعة: ____________　وقت الراحة: ____________</div></div>`,
     `<div class="extra-daily extra-daily-18"><header>🌅 صباحي ومسائي <small>${dateLabel}</small></header><div class="morning-evening"><section><h3>☀️ بداية اليوم</h3>أهم هدف: ____________<br>جلساتي: ${timeList()}</section><section><h3>🌙 نهاية اليوم</h3>ما أنجزته: ____________<br>ما أراجعه غدًا: ____________</section></div><div class="evening-note">تقييمي لليوم: ☆ ☆ ☆ ☆ ☆</div></div>`,
     `<div class="extra-daily extra-daily-19"><header>🗺️ خريطة يومي <small>${dateLabel}</small></header><div class="day-map"><div class="map-center">هدفي الرئيسي<br>____________</div><section>أبدأ بـ<br>${tasks}</section><section>جلساتي<br>${timeList()}</section><section>لا أنسى<br>____________<br>____________</section><section>مكافأتي<br>____________</section></div></div>`,
     `<div class="extra-daily extra-daily-20"><header>✦ المخطط الهادئ <small>${dateLabel}</small></header><div class="minimal-plan"><b>أهم مهمة</b><p>___________________________________</p><b>جدول المذاكرة</b>${timeList()}<b>ملاحظات</b><p>___________________________________</p><p>___________________________________</p></div></div>`,
     `<div class="extra-daily extra-daily-21"><header>⭕ دائرة التركيز <small>${dateLabel}</small></header><div class="circle-plan"><div><b>هدف اليوم</b><p>____________</p></div><div><b>المهام</b>${tasks}</div><div><b>جلسات اليوم</b>${timeList()}</div></div><footer>أنا أستطيع ✦</footer></div>`,
     `<div class="extra-daily extra-daily-22"><header>🍅 جلسات بومودورو <small>${dateLabel}</small></header><div class="pomodoro-list">${study.map((x,i)=>`<article><b>جلسة ${i+1}</b><span>${timeText(x.start)}–${timeText(x.end)}</span><strong>${safe(x.title)}</strong><small>تركيز □ □ □ □　راحة □</small></article>`).join('')||'<article>جلسة تركيز جديدة: __________________</article>'}</div><aside>عدد الجلسات المستهدف: ____　ملاحظات: __________________</aside></div>`,
     `<div class="extra-daily extra-daily-23"><header>📚 بطاقات المواد <small>${dateLabel}</small></header><div class="subject-cards">${(subjects.length?subjects.slice(0,4):[{name:'المادة الأولى'},{name:'المادة الثانية'},{name:'المادة الثالثة'},{name:'مراجعة'}]).map(x=>`<section><b>${safe(x.name)}</b><p>المطلوب: __________________</p><p>الوقت: __________</p></section>`).join('')}</div><div class="subject-day-note">جلسات اليوم: ${timeList()}</div></div>`,
     `<div class="extra-daily extra-daily-24"><header>✎ دفتر الملاحظات <small>${dateLabel}</small></header><div class="notes-first"><b>ما الذي أريد فهمه اليوم؟</b><p>________________________________________</p><p>________________________________________</p><b>جلسات المذاكرة</b>${timeList()}<b>أسئلة أعود إليها</b><p>________________________________________</p></div></div>`,
     `<div class="extra-daily extra-daily-25"><header>⭐ أهم ثلاثة <small>${dateLabel}</small></header><div class="top-three">${[0,1,2].map((n)=>`<section><span>${n+1}</span><div><b>${study[n]?safe(study[n].title):'أولوية اليوم'}</b><p>________________________</p></div></section>`).join('')}</div><div class="top-three-lower"><section>باقي المهام${tasks}</section><section>ملاحظاتي<br>________________<br>________________</section></div></div>`,
     `<div class="extra-daily extra-daily-26"><header>▦ لوحة اليوم <small>${dateLabel}</small></header><div class="dashboard-metrics"><section><b>${study.length}</b><small>جلسات</small></section><section><b>3</b><small>أولويات</small></section><section><b>1</b><small>هدف رئيسي</small></section></div><div class="dashboard-main"><section>المواعيد<br>${timeList()}</section><section>قائمة التنفيذ<br>${tasks}</section></div></div>`,
     `<div class="extra-daily extra-daily-27"><header>🌱 عادات اليوم <small>${dateLabel}</small></header><div class="habit-table"><b>العادة</b><b>أنجزت؟</b>${['مذاكرة بتركيز','مراجعة سريعة','حل تدريبات','ترتيب المكتب','تجهيز خطة الغد'].map(x=>`<span>${x}</span><span>□　□　□</span>`).join('')}</div><div class="habit-sessions">جلسات المذاكرة: ${timeList()}</div></div>`,
     `<div class="extra-daily extra-daily-28"><header>🧩 خريطة المراجعة <small>${dateLabel}</small></header><div class="revision-map"><section><b>أفهم</b><p>________________</p></section><section><b>ألخّص</b><p>________________</p></section><section><b>أحل</b><p>________________</p></section><section><b>أراجع</b><p>________________</p></section></div><div class="revision-sessions">خطة اليوم: ${timeList()}</div></div>`,
     `<div class="extra-daily extra-daily-29"><header>📓 الدفتر المسطّر <small>${dateLabel}</small></header><div class="ruled-journal"><b>هدف اليوم</b><p>________________________________________________</p><b>جلسات المذاكرة</b>${timeList()}<b>ملاحظات اليوم</b>${'<p>________________________________________________</p>'.repeat(5)}</div></div>`,
     `<div class="extra-daily extra-daily-30"><header>▤ الشبكة اليومية <small>${dateLabel}</small></header><div class="daily-matrix"><b>الفترة</b><b>المهمة</b><b>المدة</b>${study.map(x=>`<span>${timeText(x.start)}</span><span>${safe(x.title)}</span><span>${Math.max(0,Number(x.end)-Number(x.start))} دقيقة</span>`).join('')||'<span>________</span><span>________</span><span>____</span>'}</div><div class="matrix-bottom">أولوياتي: ____________　ملاحظاتي: __________________</div></div>`
    ]

   ];return `<div class="daily-reference-layout ${t.layout}">${layouts[templates.filter(x=>x.period==='daily').findIndex(x=>x===t)]||layouts[0]}</div>`;
 }
 function weeklyBody(ds){
   const t=templates[chosen],idx=templates.filter(x=>x.period==='weekly').findIndex(x=>x===t);
   const cards=ds.map(d=>{let studies=studyOnly(planForDate(d)).filter(x=>x.type==='study');return {d,studies}});
   const dayRows=cards.map(({d,studies})=>`<div class="weekly-table-row"><div class="weekly-day-label"><b>${dayNames[appDay(d)]}</b><small>${d.getDate()}/${d.getMonth()+1}</small><span>${t.emoji}</span></div><div>${studies.map(x=>`<p>${safe(x.title.replace(/^مذاكرة /,''))}</p>`).join('')||'____________'}</div><div>${studies.map(x=>`<p>☐ ${safe(x.title)}</p>`).join('')||'☐ __________'}</div><div>${studies.map(x=>`<p>${timeText(x.start)}–${timeText(x.end)}</p>`).join('')||'________'}</div><div>________________</div></div>`).join('');
   const dayCards=cards.map(({d,studies})=>`<section class="weekly-visual-card"><header><b>${dayNames[appDay(d)]}</b><span>${d.getDate()}/${d.getMonth()+1} ${t.emoji}</span></header>${studies.map(x=>`<div class="weekly-visual-line"><small>${timeText(x.start)}–${timeText(x.end)}</small><b>${safe(x.title)}</b></div>`).join('')||'<div class="paper-empty-lines">☐ جلسة مذاكرة<br>☐ مراجعة</div>'}</section>`).join('');
   const extras=`<div class="weekly-extra"><section class="paper-box"><b>أهداف الأسبوع 🎯</b><p>1. ____________________</p><p>2. ____________________</p><p>3. ____________________</p></section><section class="paper-box"><b>مكافآتي وملاحظاتي 🎁</b><p>________________________</p><p>________________________</p></section></div>`;
   const layouts=[
    `<div class="ref-weekly"><header><span>🐻</span><div><b>جدول المذاكرة الأسبوعي</b><small>أنت قادر على تحقيق أحلامك</small></div><span>👑</span></header><div class="ref-week-table"><div class="ref-week-head"><b>اليوم</b><b>المواد الدراسية</b><b>المهام المطلوبة</b><b>المدة</b><b>ملاحظات</b></div>${dayRows}</div><div class="ref-week-bottom"><section class="paper-box"><b>🎯 أهدافي</b>1. ________<br>2. ________<br>3. ________</section><section class="paper-box"><b>🎁 مكافآتي</b>________________</section><section class="paper-box"><b>📝 ملاحظات مهمة</b>________________</section></div></div>`,
    `<div class="weekly-bear-board"><header>🧸 أسبوع الدببة <small>من ${ds[0].toLocaleDateString('ar-EG')} إلى ${ds[6].toLocaleDateString('ar-EG')}</small></header><div class="bear-week-grid">${dayCards}</div>${extras}</div>`,
    `<div class="weekly-scrap"><header>✂️ MY WEEKLY STUDY JOURNAL</header><div class="scrap-week-grid">${dayCards}</div>${extras}</div>`,
    `<div class="weekly-seven-columns"><header>📅 أسبوعي في لمحة</header><div class="seven-columns">${cards.map(({d,studies})=>`<section><b>${dayNames[appDay(d)]}</b><small>${d.getDate()}/${d.getMonth()+1}</small>${studies.map(x=>`<p>${timeText(x.start)}<br>${safe(x.title)}</p>`).join('')||'<p>☐ جلسة</p>'}</section>`).join('')}</div>${extras}</div>`,
    `<div class="weekly-agenda"><header>📔 الأجندة الأسبوعية</header>${cards.map(({d,studies})=>`<section><b>${dayNames[appDay(d)]} · ${d.getDate()}/${d.getMonth()+1}</b><div>${studies.map(x=>`<p>${timeText(x.start)} — ${safe(x.title)}</p>`).join('')||'☐ __________________________________'}</div></section>`).join('')}${extras}</div>`,
    `<div class="weekly-flower"><header>🌸 أسبوعك المزهر 🌸</header><div class="flower-week-grid">${dayCards}</div>${extras}</div>`,
    `<div class="weekly-cosmos"><header>☾ ✦ مخطط أسبوع النجوم ✦ ☽</header><div class="cosmos-week">${dayCards}</div>${extras}</div>`,
    `<div class="weekly-subject-matrix"><header>📚 المواد × أيام الأسبوع</header><div class="subject-matrix-head"><b>المادة</b>${dayNames.map(x=>`<b>${x}</b>`).join('')}</div>${(subjects.length?subjects:[{name:'المادة الأولى'},{name:'المادة الثانية'},{name:'المادة الثالثة'},{name:'مراجعة'}]).slice(0,6).map(sub=>`<div class="subject-matrix-row"><b>${safe(sub.name)}</b>${dayNames.map((_,i)=>`<span>${cards[i].studies.some(x=>x.title.includes(sub.name))?'✓':'□'}</span>`).join('')}</div>`).join('')}<div class="matrix-notes">أهداف الأسبوع وملاحظاته: ______________________________________________</div></div>`,
    `<div class="weekly-scoreboard"><header>🏅 لوحة إنجاز الأسبوع</header><div class="scoreboard-days">${cards.map(({d,studies})=>`<section><b>${dayNames[appDay(d)]}</b><strong>${studies.length}</strong><small>جلسات</small><p>□ □ □ □</p></section>`).join('')}</div>${extras}</div>`,
    `<div class="weekly-journey"><header>🌈 رحلتك خلال الأسبوع</header><div class="journey-path">${cards.map(({d,studies},i)=>`<section><span>${i+1}</span><b>${dayNames[appDay(d)]}</b><small>${studies.length} جلسة مذاكرة</small><p>${studies.slice(0,2).map(x=>safe(x.title)).join('<br>')||'خطوة جديدة'}</p></section>`).join('')}</div>${extras}</div>`
    ,...[
     `<div class="extra-week extra-week-11"><header>⏳ خط زمني للأسبوع</header><div class="week-timeline">${cards.map(({d,studies})=>`<section><b>${dayNames[appDay(d)]}</b><small>${d.getDate()}/${d.getMonth()+1}</small>${studies.map(x=>`<p>${timeText(x.start)} · ${safe(x.title)}</p>`).join('')||'<p>جلسة: ______</p>'}</section>`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-12"><header>▥ سبعة أعمدة</header><div class="week-columns">${cards.map(({d,studies})=>`<section><b>${dayNames[appDay(d)]}</b>${studies.map(x=>`<p>${safe(x.title)}</p>`).join('')||'☐ ______'}</section>`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-13"><header>▦ بطاقات الأسبوع 2×4</header><div class="week-card-mosaic">${dayCards}</div>${extras}</div>`,
     `<div class="extra-week extra-week-14"><header>📚 مصفوفة المواد</header><div class="week-matrix"><b>المادة</b>${dayNames.map(d=>`<b>${d}</b>`).join('')}${(subjects.length?subjects:[{name:'المادة الأولى'},{name:'المادة الثانية'},{name:'المادة الثالثة'},{name:'مراجعة'}]).slice(0,6).map(sub=>`<strong>${safe(sub.name)}</strong>${cards.map(c=>`<span>${c.studies.some(x=>x.title.includes(sub.name))?'✓':'□'}</span>`).join('')}`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-15"><header>▬ شرائط الأيام</header><div class="week-strips">${cards.map(({d,studies},i)=>`<article><b>${dayNames[appDay(d)]}</b><span>${d.getDate()}/${d.getMonth()+1}</span><div>${studies.map(x=>safe(x.title)).join(' · ')||'جلسة مذاكرة: __________'}</div></article>`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-16"><header>📔 أجندة مفصلة</header><div class="week-detailed-agenda">${cards.map(({d,studies})=>`<section><h3>${dayNames[appDay(d)]} · ${d.getDate()}/${d.getMonth()+1}</h3>${studies.map(x=>`<p>□ ${timeText(x.start)} — ${safe(x.title)}</p>`).join('')||'<p>□ __________________________</p>'}</section>`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-17"><header>📋 لوحة كانبان أسبوعية</header><div class="week-kanban"><section><b>المهام المخططة</b>${dayRows}</section><section><b>مراجعة الأسبوع</b>□ ما أنجزته<br>□ ما يحتاج متابعة<br>□ ما أؤجله</section></div>${extras}</div>`,
     `<div class="extra-week extra-week-18"><header>🎯 توزيع التركيز</header><div class="focus-distribution">${cards.map(({d,studies})=>`<section><b>${dayNames[appDay(d)]}</b><strong>${studies.length}</strong><small>جلسات</small><p>${studies.slice(0,2).map(x=>safe(x.title)).join('<br>')||'________'}</p></section>`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-19"><header>🗂️ بطاقات ملونة للأيام</header><div class="color-day-cards">${dayCards}</div>${extras}</div>`,
     `<div class="extra-week extra-week-20"><header>↕️ المخطط الرأسي</header><div class="vertical-week">${cards.map(({d,studies},i)=>`<article><span>${i+1}</span><div><b>${dayNames[appDay(d)]} · ${d.getDate()}/${d.getMonth()+1}</b>${studies.map(x=>`<p>${timeText(x.start)} ${safe(x.title)}</p>`).join('')||'________________'}</div></article>`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-21"><header>🗓️ تقويم وأهداف الأسبوع</header><div class="weekly-calendar-grid">${cards.map(({d,studies})=>`<section><b>${dayNames[appDay(d)]}</b><strong>${d.getDate()}</strong><p>${studies.map(x=>safe(x.title)).join('<br>')||'________'}</p></section>`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-22"><header>⏰ جدول حصص المذاكرة</header><div class="week-time-table"><b>اليوم</b><b>الوقت</b><b>المهمة</b>${cards.map(({d,studies})=>studies.map(x=>`<span>${dayNames[appDay(d)]}</span><span>${timeText(x.start)}–${timeText(x.end)}</span><span>${safe(x.title)}</span>`).join('')||`<span>${dayNames[appDay(d)]}</span><span>____</span><span>________</span>`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-23"><header>☀️ أيام الأسبوع والعطلة</header><div class="week-work-rest"><section><h3>أيام الأسبوع</h3>${cards.slice(0,5).map(({d,studies})=>`<p><b>${dayNames[appDay(d)]}</b> ${studies.map(x=>safe(x.title)).join('، ')||'________'}</p>`).join('')}</section><section><h3>نهاية الأسبوع</h3>${cards.slice(5).map(({d,studies})=>`<p><b>${dayNames[appDay(d)]}</b> ${studies.map(x=>safe(x.title)).join('، ')||'________'}</p>`).join('')}</section></div>${extras}</div>`,
     `<div class="extra-week extra-week-24"><header>📖 أعمدة المواد</header><div class="subject-week-columns">${(subjects.length?subjects:[{name:'المادة الأولى'},{name:'المادة الثانية'},{name:'المادة الثالثة'}]).slice(0,5).map(sub=>`<section><b>${safe(sub.name)}</b>${cards.map(({d,studies})=>`<p>${dayNames[appDay(d)]}: ${studies.some(x=>x.title.includes(sub.name))?'✓':'□'}</p>`).join('')}</section>`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-25"><header>☑️ قائمة التحقق اليومية</header><div class="week-check-days">${cards.map(({d,studies})=>`<section><b>${dayNames[appDay(d)]}</b>${studies.map(x=>`<p>□ ${safe(x.title)}</p>`).join('')||'<p>□ جلسة مذاكرة</p>'}<p>□ مراجعة</p></section>`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-26"><header>🏆 متابعة الأهداف</header><div class="weekly-goal-board"><section><b>أهداف الأسبوع</b>1. __________<br>2. __________<br>3. __________</section><section><b>تقدم الأيام</b>${cards.map(({d,studies})=>`<p>${dayNames[appDay(d)]} · ${studies.length} جلسة　□□□□</p>`).join('')}</section></div>${extras}</div>`,
     `<div class="extra-week extra-week-27"><header>🌈 مسار الأسبوع</header><div class="week-path">${cards.map(({d,studies},i)=>`<article><i>${i+1}</i><b>${dayNames[appDay(d)]}</b><small>${studies.length} جلسة</small><p>${studies.slice(0,2).map(x=>safe(x.title)).join('<br>')||'خطوة جديدة'}</p></article>`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-28"><header>⭐ أيام وأولويات</header><div class="weekly-priority-pairs">${cards.map(({d,studies})=>`<section><b>${dayNames[appDay(d)]}</b><strong>أهم أولوية</strong><p>${studies[0]?safe(studies[0].title):'________________'}</p><small>باقي الجلسات: ${studies.length}</small></section>`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-29"><header>🎗️ شريط الأيام السبعة</header><div class="week-ribbon-list">${cards.map(({d,studies})=>`<article><b>${dayNames[appDay(d)]}</b><span>${d.getDate()}/${d.getMonth()+1}</span><p>${studies.map(x=>safe(x.title)).join(' · ')||'________________'}</p></article>`).join('')}</div>${extras}</div>`,
     `<div class="extra-week extra-week-30"><header>📈 لوحة التقدم الأسبوعي</header><div class="weekly-progress-bars">${cards.map(({d,studies})=>`<section><b>${dayNames[appDay(d)]}</b><span>${studies.length} جلسة</span><i style="--progress:${Math.min(100,studies.length*20)}%"></i></section>`).join('')}</div>${extras}</div>`
    ]

   ];return `<div class="weekly-reference-layout ${t.layout}">${layouts[idx]||layouts[0]}</div>`;
 }
 function monthBody(ds){
   const t=templates[chosen],idx=templates.filter(x=>x.period==='monthly').findIndex(x=>x===t),first=ds[0],offset=appDay(first),cells=Array(offset).fill(null).concat(ds);while(cells.length%7)cells.push(null);
   const calendar=`<div class="month-weekdays">${dayNames.map(d=>`<b>${d}</b>`).join('')}</div><div class="month-calendar">${cells.map(d=>{if(!d)return '<div class="month-empty"></div>';let studies=studyOnly(planForDate(d)).filter(x=>x.type==='study');return `<div class="month-date"><b>${d.getDate()}</b><small>${studies.slice(0,2).map(x=>safe(x.title.replace(/^مذاكرة /,''))).join('<br>')||'هدف اليوم: ____'}</small><span>${t.emoji}</span></div>`}).join('')}</div>`;
   const goals=`<div class="month-goals"><section class="paper-box"><b>أهداف الشهر 🎯</b><p>1. __________________　2. __________________　3. __________________</p></section><section class="paper-box"><b>إنجازاتي وملاحظاتي ✨</b><p>________________________________________</p><p>________________________________________</p></section></div>`;
   const weekRows=Array.from({length:Math.ceil(ds.length/7)},(_,i)=>{let week=ds.slice(i*7,i*7+7);return `<section class="month-week-row"><b>الأسبوع ${i+1}</b><span>${week.map(d=>d.getDate()).join(' · ')}</span><small>${week.reduce((n,d)=>n+studyOnly(planForDate(d)).filter(x=>x.type==='study').length,0)} جلسة مذاكرة</small></section>`}).join('');
   const layouts=[
    `<div class="ref-month"><header>🧸 التقويم الشهري اللطيف <small>${first.toLocaleDateString('ar-EG',{month:'long',year:'numeric'})}</small></header>${calendar}<div class="month-bottom-panels"><section class="paper-box"><b>🎯 أهداف الشهر</b>1. ________<br>2. ________<br>3. ________</section><section class="paper-box"><b>🎁 مكافأتي</b>________________</section><section class="paper-box"><b>📝 ملاحظاتي</b>________________</section></div></div>`,
    `<div class="month-bear"><header>🐻 شهر الدب البنفسجي</header><div class="month-bear-banner">كل يوم فرصة جديدة ✨</div>${calendar}${goals}</div>`,
    `<div class="month-scrap"><header>🎀 MONTHLY SCRAPBOOK</header><div class="scrap-month-layout">${calendar}<aside><section class="paper-box">أهم التواريخ<br>____________<br>____________</section><section class="paper-box">أهدافي<br>____________</section></aside></div>${goals}</div>`,
    `<div class="month-grid-clean"><header>🗓️ تقويم الشهر</header>${calendar}${goals}</div>`,
    `<div class="month-agenda"><header>📒 أجندة الشهر</header>${weekRows}${goals}</div>`,
    `<div class="month-garden"><header>🌷 حديقة الإنجاز الشهرية</header>${calendar}<div class="garden-month-goals">${goals}</div></div>`,
    `<div class="month-progress"><header>🏆 لوحة متابعة الشهر</header>${weekRows}<div class="month-progress-bars">${['الفهم','حل التدريبات','المراجعة','الالتزام'].map(x=>`<section><b>${x}</b><span>□□□□□□□□□□</span></section>`).join('')}</div>${goals}</div>`,
    `<div class="month-stars"><header>☾ ✦ خريطة الشهر ✦ ☽</header>${calendar}<div class="month-star-note">كل يوم نجمة جديدة في رحلتك ⭐</div>${goals}</div>`,
    `<div class="month-subjects"><header>📚 متابعة المواد خلال الشهر</header><div class="month-subject-list">${(subjects.length?subjects:[{name:'المادة الأولى'},{name:'المادة الثانية'},{name:'المادة الثالثة'},{name:'مراجعة'}]).map(x=>`<section><b>${safe(x.name)}</b><span>التقدم: □ □ □ □ □ □ □ □</span></section>`).join('')}</div>${goals}</div>`,
    `<div class="month-journey"><header>🚀 رحلة الشهر</header><div class="month-journey-path">${weekRows}</div>${calendar}${goals}</div>`
    ,...[
     `<div class="extra-month extra-month-11"><header>🗓️ تقويم مع لوحة جانبية</header><div class="month-sidebar-layout">${calendar}<aside><b>أهم أهدافي</b><p>1. ________</p><p>2. ________</p><p>3. ________</p><b>مواعيد مهمة</b><p>____________</p><p>____________</p></aside></div>${goals}</div>`,
     `<div class="extra-month extra-month-12"><header>📋 قائمة الأسابيع</header><div class="month-week-list">${weekRows}</div><div class="month-week-notes"><section>أهم إنجاز هذا الشهر<br>________________</section><section>أهم ما أراجعه<br>________________</section></div>${goals}</div>`,
     `<div class="extra-month extra-month-13"><header>🎯 تقويم وأهداف جانبية</header><div class="month-goals-side">${calendar}<aside><h3>أهداف الشهر</h3>1. ________<br>2. ________<br>3. ________<h3>ملاحظاتي</h3>____________<br>____________</aside></div>${goals}</div>`,
     `<div class="extra-month extra-month-14"><header>▤ صفوف الأسابيع الخمسة</header><div class="five-week-rows">${Array.from({length:Math.ceil(ds.length/7)},(_,i)=>`<section><b>الأسبوع ${i+1}</b><div>${ds.slice(i*7,i*7+7).map(d=>`<article><strong>${d.getDate()}</strong><small>${studyOnly(planForDate(d)).filter(x=>x.type==='study').length} جلسة</small></article>`).join('')}</div></section>`).join('')}</div>${goals}</div>`,
     `<div class="extra-month extra-month-15"><header>🌱 متابعة العادات الشهرية</header><div class="month-habit-grid"><b>العادة</b>${ds.map(d=>`<b>${d.getDate()}</b>`).join('')}${['مذاكرة','مراجعة','حل تدريبات','قراءة'].map(h=>`<strong>${h}</strong>${ds.map(d=>`<span>${studyOnly(planForDate(d)).length?'✓':'□'}</span>`).join('')}`).join('')}</div>${goals}</div>`,
     `<div class="extra-month extra-month-16"><header>📚 متابعة المواد</header><div class="month-subject-tracker">${(subjects.length?subjects:[{name:'المادة الأولى'},{name:'المادة الثانية'},{name:'المادة الثالثة'},{name:'المراجعة'}]).map(sub=>`<section><b>${safe(sub.name)}</b><span>أسبوع 1　□ □ □　أسبوع 2　□ □ □　أسبوع 3　□ □ □　أسبوع 4　□ □ □</span></section>`).join('')}</div>${calendar}${goals}</div>`,
     `<div class="extra-month extra-month-17"><header>🚩 محطات الشهر</header><div class="month-milestones">${weekRows}</div><div class="milestone-notes"><section>محطة البداية: __________</section><section>منتصف الشهر: __________</section><section>إنجاز نهاية الشهر: __________</section></div>${goals}</div>`,
     `<div class="extra-month extra-month-18"><header>📔 أجندة أسبوعية للشهر</header><div class="month-agenda-weeks">${Array.from({length:Math.ceil(ds.length/7)},(_,i)=>`<section><h3>الأسبوع ${i+1}</h3>${ds.slice(i*7,i*7+7).map(d=>`<p><b>${d.getDate()} · ${dayNames[appDay(d)]}</b> ${studyOnly(planForDate(d)).filter(x=>x.type==='study').map(x=>safe(x.title)).join('، ')||'________'}</p>`).join('')}</section>`).join('')}</div>${goals}</div>`,
     `<div class="extra-month extra-month-19"><header>▦ أربعة أسابيع</header><div class="four-week-columns">${Array.from({length:4},(_,i)=>`<section><b>الأسبوع ${i+1}</b>${ds.slice(i*7,(i+1)*7).map(d=>`<p><strong>${d.getDate()}</strong> ${studyOnly(planForDate(d)).filter(x=>x.type==='study').length} جلسة</p>`).join('')}</section>`).join('')}</div>${goals}</div>`,
     `<div class="extra-month extra-month-20"><header>🏆 لوحة إنجاز الشهر</header><div class="month-achievement-board">${weekRows}<section><b>أهداف تم تحقيقها</b>□ □ □ □ □</section><section><b>مكافأتي</b>________________</section></div>${goals}</div>`,
     `<div class="extra-month extra-month-21"><header>⭐ تقويم مع هدف الشهر</header><div class="month-focus-banner"><b>الهدف الرئيسي</b><span>________________________________</span></div>${calendar}<div class="month-focus-footer">أهم ثلاث أولويات: ① ______ ② ______ ③ ______</div>${goals}</div>`,
     `<div class="extra-month extra-month-22"><header>☑️ قائمة أيام الشهر</header><div class="month-day-checklist">${ds.map(d=>`<article><b>${d.getDate()}</b><span>${dayNames[appDay(d)]}</span><i>□ ${studyOnly(planForDate(d)).filter(x=>x.type==='study').length?'جلسات مسجلة':'خطة اليوم'}</i></article>`).join('')}</div>${goals}</div>`,
     `<div class="extra-month extra-month-23"><header>🗂️ ملخص الأسابيع</header><div class="month-week-summary">${Array.from({length:Math.ceil(ds.length/7)},(_,i)=>{let w=ds.slice(i*7,i*7+7),n=w.reduce((a,d)=>a+studyOnly(planForDate(d)).filter(x=>x.type==='study').length,0);return `<section><b>الأسبوع ${i+1}</b><strong>${n}</strong><small>جلسة مذاكرة</small><p>${w.map(d=>d.getDate()).join(' · ')}</p></section>`}).join('')}</div>${goals}</div>`,
     `<div class="extra-month extra-month-24"><header>▦ شبكة تواريخ بسيطة</header><div class="month-minimal-days">${dayNames.map(d=>`<b>${d}</b>`).join('')}${cells.map(d=>d?`<span><strong>${d.getDate()}</strong><small>${studyOnly(planForDate(d)).filter(x=>x.type==='study').length||''}</small></span>`:'<i></i>').join('')}</div>${goals}</div>`,
     `<div class="extra-month extra-month-25"><header>✎ تقويم وملاحظات</header><div class="month-notes-layout">${calendar}<aside><b>ملاحظات الشهر</b>${'<p>________________________________</p>'.repeat(7)}<b>أهم التواريخ</b><p>____________</p></aside></div>${goals}</div>`,
     `<div class="extra-month extra-month-26"><header>🔥 تحدي 31 يومًا</header><div class="month-challenge-grid">${ds.map(d=>`<section><b>${d.getDate()}</b><span>□</span><small>${studyOnly(planForDate(d)).filter(x=>x.type==='study').length} جلسة</small></section>`).join('')}</div><div class="challenge-note">هدفي هذا الشهر: ______________________________</div>${goals}</div>`,
     `<div class="extra-month extra-month-27"><header>⏳ خط زمني شهري</header><div class="month-timeline">${Array.from({length:Math.ceil(ds.length/7)},(_,i)=>`<article><i>${i+1}</i><div><b>الأسبوع ${i+1}</b><p>${ds.slice(i*7,i*7+7).map(d=>d.getDate()).join(' · ')}</p><small>${ds.slice(i*7,i*7+7).reduce((n,d)=>n+studyOnly(planForDate(d)).filter(x=>x.type==='study').length,0)} جلسة مذاكرة</small></div></article>`).join('')}</div>${goals}</div>`,
     `<div class="extra-month extra-month-28"><header>📊 مؤشر المواد الشهري</header><div class="month-subject-progress">${(subjects.length?subjects:[{name:'العربي'},{name:'الفيزياء'},{name:'الكيمياء'},{name:'الأحياء'}]).map((sub,i)=>`<section><b>${safe(sub.name)}</b><span>التقدم</span><i style="--progress:${20+i*15}%"></i></section>`).join('')}</div>${calendar}${goals}</div>`,
     `<div class="extra-month extra-month-29"><header>📌 مواعيد مهمة</header><div class="important-dates"><section><b>مواعيد أريد تذكرها</b>${'<p>____ / ____ : __________________</p>'.repeat(5)}</section><section><b>أهداف الشهر</b>1. ________<br>2. ________<br>3. ________</section></div>${calendar}${goals}</div>`,
     `<div class="extra-month extra-month-30"><header>▦ لوحة شهر متكاملة</header><div class="month-dashboard-stats"><section><b>${ds.length}</b><small>يومًا</small></section><section><b>${ds.reduce((n,d)=>n+studyOnly(planForDate(d)).filter(x=>x.type==='study').length,0)}</b><small>جلسة</small></section><section><b>${Math.ceil(ds.length/7)}</b><small>أسبوع</small></section></div><div class="month-dashboard-main">${calendar}<aside>أهم أهدافي<br>1. ________<br>2. ________<br>3. ________</aside></div>${goals}</div>`
    ]

   ];return `<div class="monthly-reference-layout ${t.layout}">${layouts[idx]||layouts[0]}</div>`;
 }

 window.__jw={dayNames,appDay,planForDate,timeText,tasks:()=>tasks,subjects:()=>subjects,setLessons:arr=>{lessons=arr.map((x,i)=>Object.assign({id:'jw'+i},x));try{renderGrid();renderPreview();}catch(e){console.error(e);}},getLessons:()=>lessons}; chosen=0;renderGrid();renderPreview();
})();

// Support the developer: open the payment panel and copy transfer details.
(function(){
 const modal=document.getElementById('supportModal');
 const open=document.getElementById('supportOpen');
 const close=document.getElementById('supportClose');
 const status=document.getElementById('supportStatus');
 if(!modal||!open||!close)return;
 const hide=()=>modal.classList.remove('show');
 open.addEventListener('click',()=>{modal.classList.add('show');status.textContent='';});
 close.addEventListener('click',hide);
 modal.addEventListener('click',e=>{if(e.target===modal)hide();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('show'))hide();});
 modal.querySelectorAll('.copy-support').forEach(btn=>btn.addEventListener('click',async()=>{
   const value=btn.getAttribute('data-copy')||'';
   try{
     if(navigator.clipboard&&window.isSecureContext) await navigator.clipboard.writeText(value);
     else{
       const field=document.createElement('textarea');field.value=value;field.style.position='fixed';field.style.opacity='0';
       document.body.appendChild(field);field.select();
       const copied=document.execCommand('copy');field.remove();
       if(!copied)throw new Error('copy unavailable');
     }
     status.textContent='تم نسخ الرقم. افتح تطبيق الدفع وأكمل التحويل بنفسك.';
   }catch(err){status.textContent='تعذر النسخ تلقائيًا. يمكنك تحديد الرقم ونسخه يدويًا.';}
 }));
})();
