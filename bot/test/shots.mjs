/* تشغيل التطبيق في كروم حقيقي (headless) وسؤال «اسأل جدولي» ٣ أسئلة،
   مع تصوير الشاشة بعد كل سؤال. بيتصل بكروم عن طريق CDP من غير أي مكتبات. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const PORT = 9333;
const URL_APP = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const OUT = process.argv[3] || '/tmp/shots';
fs.mkdirSync(OUT, { recursive: true });

const chrome = spawn('google-chrome', [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/cdp-profile-jw',
  '--window-size=430,932', 'about:blank',
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function targets() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json`);
      const list = await r.json();
      const page = list.find(t => t.type === 'page');
      if (page) return page;
    } catch (e) {}
    await sleep(250);
  }
  throw new Error('chrome did not start');
}

const page = await targets();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));

let id = 0;
const pending = new Map();
const logs = [];
ws.addEventListener('message', ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
  if (msg.method === 'Runtime.consoleAPICalled') {
    logs.push(msg.params.type + ': ' + (msg.params.args || []).map(a => a.value || a.description || '').join(' '));
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    logs.push('EXCEPTION: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
  }
});
const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });

const evalJS = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result && r.result.exceptionDetails) return { error: r.result.exceptionDetails.text };
  return r.result && r.result.result ? r.result.result.value : null;
};

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
const reqs = [];
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.method === 'Network.requestWillBeSent') reqs.push(m.params.request.url);
});
await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 2, mobile: true });
await send('Page.navigate', { url: URL_APP });
await sleep(3500);

console.log('العنوان:', await evalJS('document.title'));
console.log('طلبات الشبكة عند فتح الصفحة:', reqs.length, '· منها ask/:', reqs.filter(u => u.includes('/ask/')).length);
const t0 = Date.now();

const QUESTIONS = [
  'ازاي انزل التطبيق على الموبايل؟',
  'الملخصات فين في المكتبة؟',
  'البرنامج بيقفل لوحده وبيرجع يفتح',
  'عندي مشكلة في التطبيق',
  'امتحاناتي امتى؟',
];

for (let i = 0; i < QUESTIONS.length; i++) {
  const q = QUESTIONS[i];
  const ok = await evalJS(`(() => {
    const box = document.getElementById('jadwalyHelpBox');
    if (box && !box.classList.contains('show')) {
      const b = document.getElementById('desktopAskJadwaly') || document.getElementById('mobileAskJadwaly');
      if (b) b.click(); else box.classList.add('show');
    }
    const inp = document.getElementById('jadwalyHelpInput');
    const form = document.getElementById('jadwalyHelpForm');
    if (!inp || !form) return 'no-chat';
    inp.value = ${JSON.stringify(q)};
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    return 'sent';
  })()`);
  await sleep(3200);
  const last = await evalJS(`(() => {
    const msgs = [...document.querySelectorAll('#jadwalyHelpMessages .jh-msg')].filter(m => !m.classList.contains('jw2-typing'));
    const bots = msgs.filter(m => m.classList.contains('bot'));
    const b = bots[bots.length - 1];
    const chips = [...document.querySelectorAll('#jadwalyHelpMessages .jw2-chip')].slice(-3).map(c => c.textContent.trim());
    return b ? { text: b.textContent.trim().slice(0, 400), chips } : null;
  })()`);
  console.log(`\n[${i + 1}] س: ${q}  (${ok})`);
  console.log('    رد:', last ? last.text.replace(/\n/g, ' ⏎ ').slice(0, 260) : '—');
  if (last && last.chips && last.chips.length) console.log('    اقتراحات:', last.chips.join(' · '));
  if (i === 0) console.log('طلبات الشبكة بعد فتح الشات · منها ask/:', reqs.filter(u => u.includes('/ask/')).map(u => u.split('/').pop()).join(', '));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  if (shot.result && shot.result.data) {
    fs.writeFileSync(`${OUT}/ask-${i + 1}.png`, Buffer.from(shot.result.data, 'base64'));
    console.log('    صورة:', `${OUT}/ask-${i + 1}.png`);
  }
}

if (logs.length) {
  console.log('\n--- console ---');
  logs.slice(0, 12).forEach(l => console.log(' ', l.slice(0, 160)));
}

ws.close();
chrome.kill();
process.exit(0);
