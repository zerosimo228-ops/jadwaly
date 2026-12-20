/* اختبار مسار النموذج المجاني من غير أي مفتاح: بنحقن دالة بديلة ونتأكد إن
   (1) السؤال الغامض بيروح للنموذج، (2) لو النموذج رجّع فاضي/فشل بنرجع للاقتراحات،
   (3) السؤال الواضح مش بيستهلك أي استدعاء. */
import { KB } from '../kb.mjs';
import { createBot, answerWithAI } from '../core.mjs';

const bot = createBot(KB);
let calls = 0;
const okAI = async ({ question, context }) => { calls++; return `رد من النموذج عن: ${question} (مرجع ${context.split('\n').length} سطر)`; };
const emptyAI = async () => { calls++; return ''; };
const failAI = async () => { calls++; throw new Error('boom'); };

const vague = 'هل ينفع اركب البرنامج على ساعة سمارت';
const clear = 'ازاي انزل التطبيق؟';

let r = await answerWithAI(bot, okAI, vague);
console.log('غامض + نموذج شغال  →', r.via, '| استدعاءات:', calls, '|', r.text.slice(0, 60));
console.log('واضح + نموذج شغال  →', (await answerWithAI(bot, okAI, clear)).via, '| استدعاءات:', calls, '(المفروض ماتزيدش)');
calls = 0;
r = await answerWithAI(bot, emptyAI, vague);
console.log('غامض + نموذج فاضي  →', r.via, '| اقتراحات:', r.chips.map(c => c.title).join(' · '));
r = await answerWithAI(bot, failAI, vague);
console.log('غامض + نموذج فشل   →', r.via, '| اقتراحات:', r.chips.map(c => c.title).join(' · '));
r = await answerWithAI(bot, null, vague);
console.log('غامض + مفيش نموذج  →', r.via, '| اقتراحات:', r.chips.map(c => c.title).join(' · '));
