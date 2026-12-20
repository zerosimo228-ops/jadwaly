/* محاكاة منطق البوت الحالي في index.html (jw-bot2) عشان نقدر نقارن «قبل / بعد».
   بيقرا الـKB والـRE من الملف نفسه، وبيستخدم نفس دالة التطبيع ونفس حد القبول (25). */
import fs from 'node:fs';

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const norm = v => String(v || '')
  .toLowerCase()
  .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/[٠-٩]/g, d => AR_DIGITS.indexOf(d))
  .replace(/[^\p{L}\p{N}\s]/gu, ' ')
  .replace(/\s+/g, ' ')
  .trim();

function sliceBalanced(src, startIdx, open, close) {
  let depth = 0;
  for (let i = startIdx; i < src.length; i++) {
    if (src[i] === open) depth++;
    else if (src[i] === close) {
      depth--;
      if (depth === 0) return src.slice(startIdx, i + 1);
    }
  }
  throw new Error('unbalanced');
}

export function loadOldBot(htmlPath) {
  const src = fs.readFileSync(htmlPath, 'utf8');
  const kbAt = src.indexOf('const KB = [');
  if (kbAt < 0) throw new Error('KB not found');
  const kbLit = sliceBalanced(src, src.indexOf('[', kbAt), '[', ']');
  const KB = new Function('return ' + kbLit)();

  const reAt = src.indexOf('const RE = {');
  const reLit = sliceBalanced(src, src.indexOf('{', reAt), '{', '}');
  const RE = new Function('return ' + reLit)();

  const scoreKB = (n, k) => {
    let best = 0;
    const title = norm(k.title);
    if (title && n.includes(title)) best = 90;
    k.keys.forEach(w => {
      const z = norm(w);
      if (!z) return;
      let s = 0;
      if (n === z) s = 100;
      else if (n.includes(z) && z.length >= 4) s = 65;
      else if (z.includes(n) && n.length >= 4) s = 45;
      if (s > best) best = s;
    });
    return best;
  };

  function answer(raw) {
    const n = norm(raw);
    if (RE.greet.test(n)) return { kind: 'greet', text: 'أهلًا بيك…' };
    if (RE.thanks.test(n)) return { kind: 'thanks', text: 'العفو…' };
    if (RE.who.test(n)) return { kind: 'who', text: 'أنا مساعد جدولي…' };
    if (RE.behind.test(n)) return { kind: 'data', text: '(رد من بيانات الطالب: المتأخر)' };
    if (RE.weakest.test(n)) return { kind: 'data', text: '(رد من بيانات الطالب: أضعف مادة)' };
    if (RE.grades.test(n)) return { kind: 'data', text: '(رد من بيانات الطالب: الدرجات)' };
    if (RE.howStudy.test(n)) return { kind: 'data', text: '(رد من بيانات الطالب: خطة مذاكرة)' };
    if (RE.how.test(n)) {
      const page = KB.find(k => norm(k.title) && n.includes(norm(k.title)));
      if (page) return { kind: 'kb', text: page.answer, entry: page.id };
    }
    if (RE.exams.test(n)) return { kind: 'data', text: '(رد من بيانات الطالب: الامتحانات)' };
    if (RE.tasks.test(n)) return { kind: 'data', text: '(رد من بيانات الطالب: المهام)' };
    if (RE.plan.test(n)) return { kind: 'data', text: '(رد من بيانات الطالب: خطة)' };
    if (RE.free.test(n)) return { kind: 'data', text: '(رد من بيانات الطالب: وقت فاضي)' };
    if (RE.notes.test(n)) return { kind: 'data', text: '(رد من بيانات الطالب: الملاحظات)' };
    if (RE.today.test(n)) return { kind: 'data', text: '(رد من بيانات الطالب: يومي)' };
    if (RE.outside.test(n)) return { kind: 'outside', text: 'مش بشتغل على الإنترنت…' };
    let best = null;
    KB.forEach(k => { const s = scoreKB(n, k); if (!best || s > best.s) best = { k, s }; });
    if (best && best.s >= 25) return { kind: 'kb', text: best.k.answer, entry: best.k.id };
    return { kind: 'unknown', text: 'مش متأكد إني فهمت السؤال ده، ومش هخمّن.' };
  }
  return { answer, KB, RE };
}
