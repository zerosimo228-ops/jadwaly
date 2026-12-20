/*!
 * بوت جدولي بلس على تيليجرام — مُعالج التحديثات (webhook).
 * ---------------------------------------------------------------------------
 * بيشتغل على: Cloudflare Workers (مجاني) أو Deno Deploy (مجاني) أو أي سيرفر Node.
 * مفيش مكتبات خارجية. التوكن بيتقرا من متغير بيئة TELEGRAM_BOT_TOKEN.
 *
 * التكلفة: صفر. Cloudflare Workers free plan + Workers AI free tier اختياري.
 */
import { KB } from './kb.mjs';
import { createBot, answerWithAI } from './core.mjs';

const TG = 'https://api.telegram.org/bot';

/* ---------------------------- أدوات تيليجرام ---------------------------- */

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function tg(token, method, payload) {
  const res = await fetch(`${TG}${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) console.error('telegram error', method, data.description || data);
  return data;
}

const DEV_URL = 'https://zerosimo228-ops.github.io/jadwaly/';

function keyboard(chips) {
  const rows = [];
  for (let i = 0; i < chips.length; i += 2) {
    rows.push(chips.slice(i, i + 2).map(c => ({ text: c.title, callback_data: 'e:' + c.id })));
  }
  rows.push([{ text: '📥 تحميل التطبيق', url: DEV_URL }]);
  return { inline_keyboard: rows };
}

/* ---------------------------- الرسائل ---------------------------- */

const WELCOME =
  'أهلًا بيك في <b>جدولي بلس</b> 👋\n' +
  'أنا مساعد التطبيق. اسألني عن أي حاجة:\n' +
  '• التنزيل والتثبيت على الموبايل أو الكمبيوتر\n' +
  '• المكتبة والملخصات وكتب الوزارة\n' +
  '• أسئلة اليوم والنقاط والمستوى\n' +
  '• الحساب والمزامنة\n' +
  '• أي مشكلة في التطبيق\n\n' +
  'اكتب سؤالك بالعامية عادي.';

const HELP =
  'أقدر أساعدك في:\n' +
  '• <b>التثبيت:</b> أندرويد، ويندوز، آيفون، مشاكل التثبيت\n' +
  '• <b>المكتبة:</b> الملخصات، كتب الوزارة، النماذج، امتحانات السنين، قنوات المدرسين\n' +
  '• <b>المميزات:</b> أسئلة اليوم، النقاط، الإنجازات، بطاقات المراجعة، مواقيت الصلاة، زغلول\n' +
  '• <b>الحساب:</b> إنشاء حساب، نسيان كلمة المرور، المزامنة بين الأجهزة، النسخ الاحتياطي\n' +
  '• <b>المشاكل:</b> التطبيق مش بيفتح، الإشعارات، الطباعة، بطء، «الاتصال مش آمن»\n\n' +
  'ولو سؤالك مش في معرفتي، أقولك بصراحة إني مش متأكد بدل ما أخمّن.';

/* ---------------------------- الحالة ---------------------------- */

/* تخزين بسيط للسياق: آخر موضوع لكل محادثة (اختياري — لو مفيش KV، البوت يشتغل عادي) */
async function getState(env, chatId) {
  if (!env.BOT_KV) return {};
  try {
    const raw = await env.BOT_KV.get('s:' + chatId);
    return raw ? JSON.parse(raw) : {};
  } catch (e) { return {}; }
}
async function setState(env, chatId, st) {
  if (!env.BOT_KV) return;
  try { await env.BOT_KV.put('s:' + chatId, JSON.stringify(st), { expirationTtl: 60 * 60 * 24 * 7 }); } catch (e) {}
}

/* حد بسيط للرسائل: 20 رسالة في الدقيقة لكل مستخدم */
async function allowed(env, userId) {
  if (!env.BOT_KV) return true;
  const key = 'r:' + userId;
  try {
    const n = parseInt((await env.BOT_KV.get(key)) || '0', 10);
    if (n >= 20) return false;
    await env.BOT_KV.put(key, String(n + 1), { expirationTtl: 60 });
    return true;
  } catch (e) { return true; }
}

/* ---------------------------- المحرّك ---------------------------- */

const FOLLOW_UP = /^(طب|طيب|و|يعني|وكمان|بعد كده|امال|وبعدين|ليه|ازاي|كيف)\b/;

function buildBot(env) {
  const aiCall = makeAICall(env);
  return createBot(KB, { ai: aiCall });
}

function makeAICall(env) {
  // 1) Cloudflare Workers AI (مجاني ضمن الحد اليومي، من غير أي مفتاح)
  if (env && env.AI) {
    return async ({ question, context }) => {
      const messages = [
        {
          role: 'system',
          content: 'أنت مساعد دعم تطبيق «جدولي بلس» المصري لتنظيم المذاكرة. '
            + 'اتكلم بالمصري البسيط. جاوب في ٣ أسطر كحد أقصى. '
            + 'ممنوع تخترع أي معلومة مش موجودة في المرجع. '
            + 'لو الإجابة مش في المرجع، اكتب بالحرف: مش متأكد، وقول للمستخدم يكتب سؤاله بصيغة تانية أو يكلّم المطور.',
        },
        { role: 'user', content: `المرجع:\n${context}\n\nسؤال الطالب: ${question}` },
      ];
      const out = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', { messages, max_tokens: 320 });
      const text = typeof out === 'string' ? out : (out && (out.response || out.result)) || '';
      if (!text || /مش متأكد/.test(text)) return '';
      return text;
    };
  }
  // 2) أي API متوافق مع OpenAI (Gemini / Groq / OpenRouter) — اختياري بالكامل
  if (env && env.AI_BASE_URL && env.AI_API_KEY && env.AI_MODEL) {
    return async ({ question, context }) => {
      const res = await fetch(`${env.AI_BASE_URL.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${env.AI_API_KEY}` },
        body: JSON.stringify({
          model: env.AI_MODEL,
          max_tokens: 320,
          temperature: 0.2,
          messages: [
            { role: 'system', content: 'أنت مساعد دعم تطبيق «جدولي بلس». اتكلم بالمصري، جاوب في ٣ أسطر، ومتخترعش حاجة مش في المرجع. لو مش موجودة اكتب: مش متأكد.' },
            { role: 'user', content: `المرجع:\n${context}\n\nسؤال الطالب: ${question}` },
          ],
        }),
      });
      const data = await res.json().catch(() => null);
      const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (!text || /مش متأكد/.test(text)) return '';
      return text;
    };
  }
  return null;
}

/* ---------------------------- ربط الـwebhook تلقائيًا ---------------------------- */
/* أول ما حد يفتح رابط الـworker، بنسجّل نفسنا عند تيليجرام.
   كده إسلام مش محتاج يفتح أي رابط setWebhook بمفتاحه. */
let registered = false;
async function ensureWebhook(env, origin) {
  if (registered || !env.TELEGRAM_BOT_TOKEN || env.AUTO_WEBHOOK === 'off') return;
  registered = true;
  try {
    const base = (env.SELF_URL || origin || '').replace(/\/+$/, '');
    if (!/^https:\/\//.test(base)) return;
    await tg(env.TELEGRAM_BOT_TOKEN, 'setWebhook', {
      url: base + '/',
      allowed_updates: ['message', 'callback_query'],
      drop_pending_updates: false,
      ...(env.TELEGRAM_WEBHOOK_SECRET ? { secret_token: env.TELEGRAM_WEBHOOK_SECRET } : {}),
    });
  } catch (e) { /* لو فشل، البوت بيفضل شغال والربط يتعمل يدوي */ }
}

/* ---------------------------- المُعالج ---------------------------- */

export async function handleUpdate(update, env) {
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, error: 'no token' };

  /* زر تحت رسالة */
  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message && cq.message.chat && cq.message.chat.id;
    const data = cq.data || '';
    await tg(token, 'answerCallbackQuery', { callback_query_id: cq.id });
    if (!chatId) return { ok: true };
    const bot = buildBot(env);
    if (data.startsWith('e:')) {
      const r = bot.replyById(data.slice(2));
      await tg(token, 'sendMessage', {
        chat_id: chatId,
        text: esc(r.text),
        parse_mode: 'HTML',
        reply_markup: keyboard(r.chips),
        disable_web_page_preview: true,
      });
    }
    return { ok: true };
  }

  const msg = update.message || update.edited_message;
  if (!msg || !msg.text) {
    if (msg && msg.chat) {
      await tg(token, 'sendMessage', { chat_id: msg.chat.id, text: 'اكتب سؤالك في رسالة نصية وأنا أجاوبك.' });
    }
    return { ok: true };
  }

  const chatId = msg.chat.id;
  const userId = msg.from && msg.from.id;
  const text = msg.text.trim();

  if (text === '/start' || text.startsWith('/start ')) {
    await tg(token, 'sendMessage', { chat_id: chatId, text: WELCOME, parse_mode: 'HTML', reply_markup: keyboard([
      { id: 'install-android', title: 'تنزيل التطبيق' },
      { id: 'library-what', title: 'المكتبة' },
      { id: 'library-summaries', title: 'الملخصات' },
      { id: 'account-sync', title: 'الحساب' },
    ]) });
    return { ok: true };
  }
  if (text === '/help' || text === '/about') {
    await tg(token, 'sendMessage', { chat_id: chatId, text: HELP, parse_mode: 'HTML' });
    return { ok: true };
  }
  if (!(await allowed(env, userId))) {
    await tg(token, 'sendMessage', { chat_id: chatId, text: 'استنى شوية قبل ما تبعت رسائل تانية 🙏' });
    return { ok: true };
  }

  const bot = buildBot(env);
  const st = await getState(env, chatId);

  /* سؤال متابعة قصير: نضيف عنوان آخر موضوع عشان نفهم «طب لو مش بيفتح؟» */
  let query = text;
  if (st.lastTitle && text.split(/\s+/).length <= 4 && FOLLOW_UP.test(text)) {
    query = st.lastTitle + ' ' + text;
  }

  let reply = await answerWithAI(bot, bot.ai, query);

  /* لو لسه مش واثق ومفيش نموذج: نقولها بصراحة ونقترح */
  let text_ = reply.text;
  if (!reply.confident) {
    text_ += '\n\nولو مش لاقي إجابتك، اكتب المشكلة بالتفصيل (نوع الموبايل + إيه اللي بيحصل) وهتوصل للمطور من «شرح استخدام الموقع» → «التحدث مع المطور».';
  } else if (reply.score && reply.score < 2.4 && reply.via !== 'ai') {
    text_ += '\n\nلو ده مش اللي بتقصده، اختار من اللي تحت.';
  }

  const sent = await tg(token, 'sendMessage', {
    chat_id: chatId,
    text: esc(text_),
    parse_mode: 'HTML',
    reply_markup: keyboard(reply.chips || []),
    disable_web_page_preview: true,
  });

  await setState(env, chatId, {
    lastId: reply.entryId || st.lastId || null,
    lastTitle: reply.title || st.lastTitle || null,
    lastAt: Date.now(),
    count: (st.count || 0) + 1,
    lastMsg: sent && sent.result ? sent.result.message_id : null,
  });

  return { ok: true, entry: reply.entryId || null, via: reply.via };
}

/* ---------------------------- Cloudflare Worker entry ---------------------------- */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET') {
      await ensureWebhook(env, url.origin);
      const ok = Boolean(env.TELEGRAM_BOT_TOKEN);
      if (url.pathname === '/health') {
        return new Response(JSON.stringify({ ok, bot: 'jadwaly-support', entries: KB.length, webhook: ok ? 'registered' : 'missing token' }), {
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const html = `<!doctype html><html dir="rtl" lang="ar"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>مساعد جدولي بلس</title>
<body style="font-family:Tahoma,Arial;background:#0e1124;color:#eef0ff;display:grid;place-items:center;height:100vh;margin:0">
<div style="max-width:460px;padding:28px;background:#171b33;border-radius:20px;text-align:center">
<div style="font-size:44px">${ok ? '✅' : '⚠️'}</div>
<h2 style="margin:10px 0 6px">${ok ? 'البوت متوصل وشغال' : 'ناقص التوكن'}</h2>
<p style="color:#a6abc9;font-size:14px;line-height:1.9;margin:0">
${ok
  ? `المساعد جاهز وبيجاوب على ${KB.length} موضوع عن التطبيق.<br>افتح تيليجرام وابعت رسالة للبوت: /start`
  : 'ضيف المتغير السري <b>TELEGRAM_BOT_TOKEN</b> من Settings → Variables and Secrets، وبعدها اعمل Refresh للصفحة دي.'}
</p>
</div></body></html>`;
      return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }
    if (request.method !== 'POST') return new Response('method not allowed', { status: 405 });

    // سر اختياري بين تيليجرام والـworker
    if (env.TELEGRAM_WEBHOOK_SECRET) {
      const got = request.headers.get('x-telegram-bot-api-secret-token');
      if (got !== env.TELEGRAM_WEBHOOK_SECRET) return new Response('forbidden', { status: 403 });
    }
    await ensureWebhook(env, url.origin);
    let update;
    try { update = await request.json(); } catch (e) { return new Response('bad json', { status: 400 }); }
    try {
      const r = await handleUpdate(update, env);
      return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json' } });
    } catch (e) {
      console.error('handler failed', e && e.stack || e);
      return new Response(JSON.stringify({ ok: false }), { status: 200 });
    }
  },
};
