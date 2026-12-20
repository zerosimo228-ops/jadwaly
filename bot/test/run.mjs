/* مشغّل اختبارات: بيقيس دقة المحرّك الجديد، ويقارن بالبوت القديم، وبيطبع نماذج قبل/بعد. */
import { KB } from '../kb.mjs';
import { createBot } from '../core.mjs';
import { CASES, HELD_OUT, HELD_OUT2, HELD_OUT3, HELD_OUT4 } from './cases.mjs';
import { loadOldBot } from './old-bot.mjs';

const bot = createBot(KB);
const old = loadOldBot(process.argv[2] || '/tmp/jadwaly/index.html');

let ok = 0, wrong = [], fbOk = 0, fbBad = [];
const rows = [];

for (const c of CASES) {
  const a = bot.answer(c.q);
  const o = old.answer(c.q);
  const passed = c.expectFallback
    ? a.confident === false
    : (a.entryId && c.want.includes(a.entryId));
  if (c.expectFallback) (a.confident === false ? fbOk++ : fbBad.push(c.q));
  else if (passed) ok++;
  else wrong.push({ q: c.q, want: c.want, got: a.entryId, score: a.score && a.score.toFixed(2) });
  rows.push({ q: c.q, old: o.kind, oldEntry: o.entry || '', newEntry: a.entryId || '(fallback)', score: a.score, passed });
}

const inScope = CASES.filter(c => !c.expectFallback).length;
const outScope = CASES.filter(c => c.expectFallback).length;

console.log(`\n=== دقة المحرّك الجديد ===`);
console.log(`أسئلة داخل النطاق: ${inScope} · صح: ${ok} (${(ok / inScope * 100).toFixed(1)}%)`);
console.log(`أسئلة خارج النطاق: ${outScope} · رفض بصراحة: ${fbOk}/${outScope}`);
if (wrong.length) {
  console.log(`\n--- أخطاء (${wrong.length}) ---`);
  wrong.forEach(w => console.log(`  «${w.q}» → ${w.got} (score ${w.score}) · متوقع ${w.want.join('/')}`));
}
if (fbBad.length) console.log(`\nخارج النطاق وردّ عليها: ${fbBad.join(' · ')}`);

// قياس التعميم على أسئلة لم تُستخدم في بناء الكلمات المفتاحية
let hoOk = 0; const hoWrong = [];
for (const c of HELD_OUT) {
  const a = bot.answer(c.q);
  if (a.entryId && c.want.includes(a.entryId)) hoOk++;
  else hoWrong.push({ q: c.q, want: c.want, got: a.entryId || '(fallback)', score: a.score && a.score.toFixed(2) });
}
console.log(`\n=== تعميم: أسئلة لم تُستخدم في كتابة الكلمات المفتاحية (${HELD_OUT.length}) ===`);
console.log(`صح: ${hoOk} (${(hoOk / HELD_OUT.length * 100).toFixed(1)}%)`);
hoWrong.forEach(w => console.log(`  «${w.q}» → ${w.got} (${w.score}) · متوقع ${w.want.join('/')}`));

let h2Ok = 0; const h2Wrong = [];
for (const c of HELD_OUT2) {
  const a = bot.answer(c.q);
  if (a.entryId && c.want.includes(a.entryId)) h2Ok++;
  else h2Wrong.push({ q: c.q, want: c.want, got: a.entryId || '(fallback)', score: a.score && a.score.toFixed(2) });
}
console.log(`\n=== تعميم (دفعة ٢، مكتوبة بعد التعديلات) ${HELD_OUT2.length} ===`);
console.log(`صح: ${h2Ok} (${(h2Ok / HELD_OUT2.length * 100).toFixed(1)}%)`);
h2Wrong.forEach(w => console.log(`  «${w.q}» → ${w.got} (${w.score}) · متوقع ${w.want.join('/')}`));

let h3Ok = 0; const h3Wrong = [];
for (const c of HELD_OUT3) {
  const a = bot.answer(c.q);
  if (a.entryId && c.want.includes(a.entryId)) h3Ok++;
  else h3Wrong.push({ q: c.q, want: c.want, got: a.entryId || '(fallback)', score: a.score && a.score.toFixed(2) });
}
console.log(`\n=== تعميم (دفعة ٣، لم تُستخدم في أي تعديل) ${HELD_OUT3.length} ===`);
console.log(`صح: ${h3Ok} (${(h3Ok / HELD_OUT3.length * 100).toFixed(1)}%)`);
h3Wrong.forEach(w => console.log(`  «${w.q}» → ${w.got} (${w.score}) · متوقع ${w.want.join('/')}`));

let h4Ok = 0; const h4Wrong = [];
for (const c of HELD_OUT4) {
  const a = bot.answer(c.q);
  if (a.entryId && c.want.includes(a.entryId)) h4Ok++;
  else h4Wrong.push({ q: c.q, want: c.want, got: a.entryId || '(fallback)', score: a.score && a.score.toFixed(2) });
}
console.log(`\n=== تعميم (دفعة ٤، لم تُستخدم في أي تعديل) ${HELD_OUT4.length} ===`);
console.log(`صح: ${h4Ok} (${(h4Ok / HELD_OUT4.length * 100).toFixed(1)}%)`);
h4Wrong.forEach(w => console.log(`  «${w.q}» → ${w.got} (${w.score}) · متوقع ${w.want.join('/')}`));

const oldUnknown = rows.filter(r => r.old === 'unknown').length;
const oldData = rows.filter(r => r.old === 'data').length;
const oldKb = rows.filter(r => r.old === 'kb').length;
const newConf = rows.filter(r => r.newEntry !== '(fallback)').length;
console.log(`\n=== مقارنة بالبوت الحالي (${CASES.length} سؤال) ===`);
console.log(`البوت الحالي: رد من القاعدة ${oldKb} · رد من بيانات الطالب ${oldData} · «مش فاهم» ${oldUnknown}`);
console.log(`المحرّك الجديد: رد بثقة ${newConf} · رفض بصراحة ${CASES.length - newConf}`);

const samples = ['ازاي انزل التطبيق؟', 'الملخصات فين؟', 'التطبيق مش بيفتح عندي', 'ازاي اوصل لحسابي؟', 'الاشعارات مش بتوصل خالص', 'التحديث الجديد مش راضي يتثبت بيقولي التطبيق مش متثبت'];
console.log(`\n=== قبل / بعد ===`);
for (const q of samples) {
  const o = old.answer(q);
  const a = bot.answer(q);
  console.log(`\nس: ${q}`);
  console.log(`  قبل (${o.kind}): ${o.text.replace(/\n/g, ' ').slice(0, 150)}`);
  console.log(`  بعد (${a.entryId}): ${a.text.replace(/\n/g, ' ').slice(0, 220)}`);
  console.log(`  اقتراحات: ${a.chips.map(c => c.title).join(' · ')}`);
}

if (process.env.JSON_OUT) {
  console.log('\nJSON_OUT\n' + JSON.stringify({ rows, ok, inScope, fbOk, outScope }, null, 1));
}
process.exit(wrong.length === 0 && fbBad.length === 0 ? 0 : 1);
