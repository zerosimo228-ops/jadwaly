/* اختبار الملف الواحد: GET بيربط الـwebhook، POST بيرد على رسالة. */
const calls = [];
globalThis.fetch = async (url, opts = {}) => {
  const body = opts.body ? JSON.parse(opts.body) : {};
  calls.push({ method: String(url).split('/').pop(), body });
  return { json: async () => ({ ok: true, result: { message_id: 1 } }) };
};
const mod = await import('../worker-standalone.js');
const env = { TELEGRAM_BOT_TOKEN: 'TEST:TOKEN' };

let res = await mod.default.fetch(new Request('https://jadwaly-bot.workers.dev/'), env);
const html = await res.text();
console.log('GET / →', res.status, /البوت متوصل وشغال/.test(html) ? 'صفحة تأكيد ✅' : 'صفحة ناقصة ❌');
console.log('  setWebhook:', calls.filter(c => c.method === 'setWebhook').map(c => c.body.url).join(', ') || '❌ ماتنادىش');

calls.length = 0;
res = await mod.default.fetch(new Request('https://jadwaly-bot.workers.dev/', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ update_id: 1, message: { message_id: 1, chat: { id: 42 }, from: { id: 7 }, text: 'الملخصات فين؟' } }),
}), env);
const out = await res.json();
const sent = calls.find(c => c.method === 'sendMessage');
console.log('POST message →', JSON.stringify(out));
console.log('  الرد:', sent ? sent.body.text.replace(/\n/g, ' ').slice(0, 90) + '…' : '❌ مفيش رد');
console.log('  أزرار:', sent && sent.body.reply_markup ? sent.body.reply_markup.inline_keyboard.flat().map(b => b.text).join(' | ') : '—');

res = await mod.default.fetch(new Request('https://jadwaly-bot.workers.dev/health'), { TELEGRAM_BOT_TOKEN: 'x' });
console.log('GET /health →', await res.text());
