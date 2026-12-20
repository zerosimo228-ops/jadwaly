/*!
 * تشغيل البوت بالـlong polling — مناسب للاختبار المحلي أو لـGitHub Actions.
 * الاستخدام:  TELEGRAM_BOT_TOKEN=xxx node bot/poll.mjs
 * لو حابب تشتغل من غير توكن (تجربة المحرّك بس):  node bot/poll.mjs --demo
 */
import { handleUpdate } from './worker.mjs';

const token = process.env.TELEGRAM_BOT_TOKEN || '';
const API = `https://api.telegram.org/bot${token}`;

/* ---------- وضع التجربة: محادثة في التيرمنال من غير تيليجرام ---------- */
if (process.argv.includes('--demo')) {
  const { KB } = await import('./kb.mjs');
  const { createBot } = await import('./core.mjs');
  const bot = createBot(KB);
  const readline = await import('node:readline/promises');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log('مساعد جدولي بلس — اكتب سؤالك (Ctrl+C للخروج)\n');
  let last = null;
  while (true) {
    const q = await rl.question('انت: ');
    if (!q.trim()) continue;
    const r = bot.answer(q);
    console.log(`\nالبوت: ${r.text}`);
    if (r.chips && r.chips.length) console.log(`[${r.chips.map(c => c.title).join(' · ')}]`);
    console.log(`(${r.entryId || 'fallback'} · ${(r.score || 0).toFixed ? (r.score || 0).toFixed(2) : r.score})\n`);
    last = r.entryId;
  }
}

if (!token) {
  console.error('مفيش TELEGRAM_BOT_TOKEN. للتجربة المحلية: node bot/poll.mjs --demo');
  process.exit(1);
}

let offset = 0;
let stopping = false;
const deadline = Number(process.env.POLL_SECONDS || 0) * 1000;
const started = Date.now();

async function loop() {
  while (!stopping) {
    if (deadline && Date.now() - started > deadline) break;
    try {
      const res = await fetch(`${API}/getUpdates?timeout=45&offset=${offset}&allowed_updates=${encodeURIComponent('["message","callback_query"]')}`);
      const data = await res.json();
      if (!data.ok) {
        console.error('getUpdates failed', data.description);
        await new Promise(r => setTimeout(r, 3000));
        continue;
      }
      for (const u of data.result || []) {
        offset = Math.max(offset, u.update_id + 1);
        const r = await handleUpdate(u, process.env);
        console.log('update', u.update_id, '→', JSON.stringify(r));
      }
    } catch (e) {
      console.error('poll error', e && e.message);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
  console.log('poll stopped at offset', offset);
}

process.on('SIGINT', () => { stopping = true; });
await loop();
