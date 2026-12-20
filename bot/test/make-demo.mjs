import fs from 'node:fs';
import { KB } from '../kb.mjs';
import { createBot } from '../core.mjs';
import { loadOldBot } from './old-bot.mjs';

const bot = createBot(KB);
const old = loadOldBot('/tmp/jadwaly/index.html');

const Q = [
  'ازاي انزل التطبيق؟',
  'الملخصات فين؟',
  'التطبيق مش بيفتح عندي',
  'ازاي اوصل لحسابي؟',
  'التحديث الجديد مش راضي يتثبت بيقولي التطبيق مش متثبت',
  'عندي امتحان بكره ومش عارف اجيب وقت',
  'عايز احل مسألة فيزياء',
  'الجو حر النهارده',
];

const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

const bubble = (q, r) => `
<div class="row u"><div class="b u">${esc(q)}</div></div>
<div class="row b"><div class="b b">${esc(r.text).replace(/\n/g,'<br>')}
  ${r.chips && r.chips.length ? `<div class="kb">${r.chips.map(c=>`<span>${esc(c.title)}</span>`).join('')}</div>` : ''}
</div></div>`;

const rows = Q.map(q => {
  const r = bot.answer(q);
  return `<div class="pair">${bubble(q, r)}<div class="tag">${r.entryId || 'مش متأكد (اقتراحات)'} · ثقة ${(r.score||0).toFixed ? (r.score||0).toFixed(2) : r.score}</div></div>`;
}).join('');

const before = Q.slice(0,5).map(q => {
  const o = old.answer(q);
  const label = o.kind === 'unknown' ? '«مش فاهم»' : (o.kind === 'kb' ? `رد من موضوع: ${o.entry}` : o.kind);
  return `<tr><td>${esc(q)}</td><td>${esc(label)}</td></tr>`;
}).join('');

const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">
<style>
*{box-sizing:border-box}
body{margin:0;background:#0b1020;font-family:'Tajawal',Tahoma,Arial,sans-serif;color:#e9ebff;padding:22px}
.wrap{max-width:760px;margin:0 auto}
.phone{background:#17212b;border-radius:22px;overflow:hidden;box-shadow:0 20px 60px #0008;border:1px solid #23303f}
.hd{background:linear-gradient(135deg,#2b5278,#1d3a55);padding:14px 18px;display:flex;align-items:center;gap:12px}
.av{width:42px;height:42px;border-radius:50%;background:#7b68ee;display:grid;place-items:center;font-size:20px}
.hd b{display:block;font-size:15px}.hd small{color:#a9c3d9;font-size:11.5px}
.chat{padding:16px 14px 22px;background:#0e1621}
.pair{margin-bottom:18px}
.row{display:flex;margin:6px 0}
.row.u{justify-content:flex-start}
.row.b{justify-content:flex-end}
.b{max-width:88%;padding:10px 13px;border-radius:14px;font-size:13.5px;line-height:1.85}
.b.u{background:#2b5278;border-bottom-right-radius:4px}
.b.b{background:#182533;border-bottom-left-radius:4px;border:1px solid #22303f}
.kb{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px;border-top:1px solid #24313f;padding-top:9px}
.kb span{background:#233247;border:1px solid #2f4358;color:#9fc7ff;border-radius:999px;padding:5px 10px;font-size:11.5px}
.tag{font-size:10.5px;color:#5d7385;margin-top:3px;text-align:left;font-family:monospace}
h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:26px 0 10px;color:#9fc7ff}
p.sub{color:#8ba0b5;font-size:12.5px;margin:0 0 18px}
table{width:100%;border-collapse:collapse;font-size:12.5px;background:#121b26;border-radius:12px;overflow:hidden}
th,td{padding:9px 11px;text-align:right;border-bottom:1px solid #1e2a38}
th{background:#182533;color:#9fc7ff;font-size:12px}
td:last-child{color:#ffb4a2;font-family:monospace;font-size:11.5px}
.foot{margin-top:18px;font-size:11.5px;color:#6d8299;text-align:center}
</style></head><body><div class="wrap">
<h1>مساعد جدولي بلس على تيليجرام</h1>
<p class="sub">ردود حقيقية من المحرّك الجديد (مش صور مركّبة) — نفس اللي هيوصله للطالب</p>
<div class="phone">
  <div class="hd"><div class="av">🐻</div><div><b>مساعد جدولي بلس</b><small>بوت · بيرد في ثانية · مجاني</small></div></div>
  <div class="chat">${rows}</div>
</div>
<h2>قبل / بعد — نفس الأسئلة على البوت الحالي في الموقع</h2>
<table><tr><th>السؤال</th><th>رد البوت الحالي</th></tr>${before}</table>
<div class="foot">٦٦ موضوع في قاعدة المعرفة · ١٠٣ أسئلة اختبار · التكلفة صفر</div>
</div></body></html>`;

fs.writeFileSync('/tmp/jadwaly/bot/demo.html', html);
console.log('demo.html written', html.length);
