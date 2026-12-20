/*!
 * سيرفر صغير بيشتغل محليًا أو على أي استضافة Node مجانية، بيستقبل webhook تيليجرام.
 * التشغيل: TELEGRAM_BOT_TOKEN=xxx PORT=8787 node bot/server.mjs
 * بعدها:   https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<host>/telegram
 */
import http from 'node:http';
import { handleUpdate } from './worker.mjs';

const PORT = Number(process.env.PORT || 8787);
const SECRET = process.env.TELEGRAM_WEBHOOK_SECRET || '';

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, bot: 'jadwaly-support' }));
    return;
  }
  if (req.method !== 'POST' || !req.url.startsWith('/telegram')) {
    res.writeHead(404).end('not found');
    return;
  }
  if (SECRET && req.headers['x-telegram-bot-api-secret-token'] !== SECRET) {
    res.writeHead(403).end('forbidden');
    return;
  }
  let body = '';
  req.on('data', c => { body += c; if (body.length > 1e6) req.destroy(); });
  req.on('end', async () => {
    let update = {};
    try { update = JSON.parse(body || '{}'); } catch (e) {}
    res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}');
    try { await handleUpdate(update, process.env); } catch (e) { console.error(e); }
  });
});

server.listen(PORT, () => console.log(`bot listening on :${PORT}  POST /telegram`));
