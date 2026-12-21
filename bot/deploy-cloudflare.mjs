/*!
 * نشر بوت جدولي بلس على Cloudflare Workers بالـAPI — من غير أي تدخل يدوي.
 * الاستخدام:  node deploy-cloudflare.mjs <cf-token-file> <tg-token-file>
 * الملفان بيقروا من المسار بس، والتوكن مبيتطبعش أبدًا.
 */
import fs from 'node:fs';
import path from 'node:path';

const [cfFile, tgFile] = process.argv.slice(2);
if (!cfFile || !tgFile) {
  console.error('usage: node deploy-cloudflare.mjs <cf-token-file> <tg-token-file>');
  process.exit(2);
}
const CF = fs.readFileSync(cfFile, 'utf8').trim();
const TG = fs.readFileSync(tgFile, 'utf8').trim();

const API = 'https://api.cloudflare.com/client/v4';
const SCRIPT = 'jadwaly-bot';

const h = { authorization: `Bearer ${CF}` };

async function cf(pathname, opts = {}) {
  const res = await fetch(API + pathname, { ...opts, headers: { ...h, ...(opts.headers || {}) } });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch (e) {}
  return { ok: res.ok && (!data || data.success !== false), status: res.status, data, raw: text };
}

function fail(step, r) {
  const errs = (r.data && r.data.errors || []).map(e => `${e.code}: ${e.message}`).join(' | ');
  console.log(`❌ ${step} — HTTP ${r.status} ${errs || r.raw.slice(0, 300)}`);
  process.exit(1);
}

/* 1) التوكن صح؟ */
let r = await cf('/user/tokens/verify');
if (!r.ok) fail('التحقق من توكن Cloudflare', r);
console.log('✅ توكن Cloudflare شغال —', r.data.result.status);

/* 2) الحساب */
r = await cf('/accounts');
if (!r.ok) fail('قراءة الحساب', r);
const accounts = r.data.result || [];
if (!accounts.length) fail('مفيش حساب', r);
const acc = accounts[0];
console.log('✅ الحساب:', acc.name, `(${acc.id})`);

/* 3) الـworkers.dev subdomain */
r = await cf(`/accounts/${acc.id}/workers/subdomain`);
let sub = r.ok ? (r.data.result && r.data.result.subdomain) : null;
if (!sub) {
  const want = 'jadwaly' + Math.random().toString(36).slice(2, 6);
  r = await cf(`/accounts/${acc.id}/workers/subdomain`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ subdomain: want }),
  });
  if (!r.ok) fail('إنشاء subdomain', r);
  sub = r.data.result.subdomain;
}
console.log('✅ الـsubdomain:', sub);

/* 4) رفع السكربت */
const code = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'worker-standalone.js'));
const form = new FormData();
form.append('metadata', new Blob([JSON.stringify({ main_module: 'worker-standalone.js', compatibility_date: '2024-11-01' })], { type: 'application/json' }));
form.append('worker-standalone.js', new Blob([code], { type: 'application/javascript+module' }), 'worker-standalone.js');
r = await cf(`/accounts/${acc.id}/workers/scripts/${SCRIPT}`, { method: 'PUT', body: form });
if (!r.ok) fail('رفع الكود', r);
console.log('✅ اترفع الكود');

/* 5) السر: توكن تيليجرام */
r = await cf(`/accounts/${acc.id}/workers/scripts/${SCRIPT}/secrets`, {
  method: 'PUT',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ name: 'TELEGRAM_BOT_TOKEN', text: TG, type: 'secret_text' }),
});
if (!r.ok) fail('ضبط التوكن السري', r);
console.log('✅ اتضبط TELEGRAM_BOT_TOKEN');

/* 6) تشغيل الرابط */
r = await cf(`/accounts/${acc.id}/workers/scripts/${SCRIPT}/subdomain`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ enabled: true, previews_enabled: false }),
});
if (!r.ok) fail('تشغيل workers.dev', r);
const url = `https://${SCRIPT}.${sub}.workers.dev`;
console.log('✅ الرابط شغال:', url);

/* 7) فتح الرابط → الـworker بيسجّل الـwebhook لوحده */
await new Promise(res => setTimeout(res, 4000));
let page = '';
for (let i = 0; i < 6; i++) {
  try {
    const res = await fetch(url + '/', { headers: { 'user-agent': 'jadwaly-deploy' } });
    page = await res.text();
    if (res.ok) break;
  } catch (e) {}
  await new Promise(res => setTimeout(res, 4000));
}
console.log(/البوت متوصل وشغال/.test(page) ? '✅ صفحة الـworker بترد «البوت متوصل وشغال»' : '⚠️ الصفحة مش زي المتوقع: ' + page.slice(0, 200));

/* 8) تأكيد الـwebhook من ناحية تيليجرام */
const wh = await (await fetch(`https://api.telegram.org/bot${TG}/getWebhookInfo`)).json();
const info = wh && wh.result ? wh.result : {};
console.log('ℹ️ webhook عند تيليجرام:', info.url || '(فاضي)', '· pending:', info.pending_update_count);
const me = await (await fetch(`https://api.telegram.org/bot${TG}/getMe`)).json();
console.log('ℹ️ البوت:', me && me.result ? '@' + me.result.username + ' (' + me.result.first_name + ')' : 'مش متأكد');

if (info.url !== url + '/') {
  // محاولة أخيرة: نسجّله إحنا
  const set = await (await fetch(`https://api.telegram.org/bot${TG}/setWebhook`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url: url + '/', allowed_updates: ['message', 'callback_query'] }),
  })).json();
  console.log(set.ok ? '✅ اتسجل الـwebhook يدويًا' : '❌ فشل تسجيل الـwebhook: ' + set.description);
}

console.log('\nFINAL_URL=' + url);
