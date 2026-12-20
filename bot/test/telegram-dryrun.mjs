/* اختبار تشغيل كامل من غير توكن حقيقي: بنعمل stub لـfetch بتاع تيليجرام
   وبنمرّر تحديثات حقيقية الشكل، وبنشوف الرد اللي كان هيتنشر. */
import { handleUpdate } from '../worker.mjs';

const calls = [];
globalThis.fetch = async (url, opts = {}) => {
  const body = opts.body ? JSON.parse(opts.body) : {};
  calls.push({ method: String(url).split('/').pop(), body });
  return { json: async () => ({ ok: true, result: { message_id: calls.length } }) };
};

const env = { TELEGRAM_BOT_TOKEN: 'TEST:TOKEN' };

const msg = (text, id = 1) => ({
  update_id: id,
  message: { message_id: id, chat: { id: 555 }, from: { id: 777 }, text },
});
const cb = (data, id = 1) => ({
  update_id: id,
  callback_query: { id: 'cb' + id, data, message: { message_id: id, chat: { id: 555 } } },
});

const cases = [
  ['/start', msg('/start', 1)],
  ['ازاي انزل التطبيق؟', msg('ازاي انزل التطبيق؟', 2)],
  ['الملخصات فين؟', msg('الملخصات فين؟', 3)],
  ['التطبيق مش بيفتح', msg('التطبيق مش بيفتح', 4)],
  ['سؤال خارج النطاق', msg('الجو حر النهارده', 5)],
  ['زر من الأزرار', cb('e:install-blocked', 6)],
  ['سؤال متابعة قصير', msg('طب لو مش راضي يتثبت؟', 7)],
  ['/help', msg('/help', 8)],
];

for (const [label, upd] of cases) {
  calls.length = 0;
  const r = await handleUpdate(upd, env);
  const sent = calls.find(c => c.method === 'sendMessage');
  console.log(`\n### ${label}`);
  console.log('  نتيجة:', JSON.stringify(r));
  if (sent) {
    const txt = sent.body.text.replace(/\n/g, ' ⏎ ');
    console.log('  الرد:', txt.slice(0, 230) + (txt.length > 230 ? '…' : ''));
    const kb = sent.body.reply_markup && sent.body.reply_markup.inline_keyboard;
    if (kb) console.log('  أزرار:', kb.map(row => row.map(b => b.text).join(' | ')).join('  /  '));
    if (/<[a-z/]/i.test(sent.body.text) && !/<\/?(b|i|code|a)>/.test(sent.body.text)) {
      console.log('  ⚠️ تحذير: فيه HTML ممكن يتكسر');
    }
  } else {
    console.log('  (مفيش رد)');
  }
}
