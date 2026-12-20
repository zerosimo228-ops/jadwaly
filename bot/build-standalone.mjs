/* يبني ملف واحد (worker-standalone.js) من غير أي import — عشان يتحط في
   Cloudflare Dashboard بلصق واحد من غير أي أدوات أو CLI. */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = f => fs.readFileSync(join(here, f), 'utf8');

const core = read('core.mjs');
const kb = read('kb.mjs');
let worker = read('worker.mjs');

const stripImports = s => s.replace(/^import[^\n]*\n/gm, '');
const stripHeader = s => s.replace(/^\/\*![\s\S]*?\*\/\n/, '');

const banner = `/*!
 * مساعد جدولي بلس — ملف واحد جاهز للنشر على Cloudflare Workers (خطة مجانية).
 * مبني آليًا من bot/core.mjs + bot/kb.mjs + bot/worker.mjs
 * للنشر: Workers & Pages → Create → Worker → الصق الملف ده → Deploy
 * ثم أضف المتغير السري TELEGRAM_BOT_TOKEN من Settings → Variables and Secrets.
 * بعد أول فتحة للرابط، الـworker بيسجّل الـwebhook بتاعه عند تيليجرام تلقائيًا.
 */
`;

const out = banner
  + stripHeader(core)
  + '\n/* ===================== قاعدة المعرفة ===================== */\n'
  + stripHeader(kb)
  + '\n/* ===================== معالج تيليجرام ===================== */\n'
  + stripImports(stripHeader(worker));

fs.writeFileSync(join(here, 'worker-standalone.js'), out);
console.log('worker-standalone.js', (out.length / 1024).toFixed(1) + ' KB');
