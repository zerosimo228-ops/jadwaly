#!/usr/bin/env node
/**
 * Jadwaly Plus — «غلطاتي» (my mistakes) test.
 *
 * Runs the real mistakes module out of index.html (the block between the
 * jw-mistakes-core markers) and the real sync block (between the «sync» and
 * «legacy import» markers), so what is tested is the code the page runs, not a
 * copy of it.
 *
 *   node tests/mistakes.test.mjs index.html
 *
 * What it proves:
 *   1. a mistake survives the daily reset (today's session is rebuilt every day,
 *      the mistakes list is not)
 *   2. the same question wrong twice updates one item instead of duplicating it
 *   3. a right answer marks the item «اتظبط» and takes it out of the exam pool
 *   4. an item can be fixed by hand, and reopens if it is answered wrong again
 *   5. two devices keep the same mistakes through the account, item by item
 *   6. the mistakes never land in the daily-session keys
 */

import fs from 'node:fs';
import path from 'node:path';

const CORE_START = '/* jw-mistakes-core:start */';
const CORE_END = '/* jw-mistakes-core:end */';
const SYNC_START = '/* ---------------------------------------------------------------- sync --- */';
const SYNC_END = '/* -------------------------------------------------------- legacy import --- */';

function slice(html, start, end, label) {
  const i = html.indexOf(start);
  const j = html.indexOf(end, i);
  if (i < 0 || j < 0) throw new Error(label + ' markers not found');
  return html.slice(i + start.length, j);
}

// the module is a factory: it must be defined by the page's own code
function coreFactory(html) {
  const src = slice(html, CORE_START, CORE_END, 'mistakes core');
  return new Function(src + '\nreturn jwMistakesCore;')();
}

function extractExclude(html) {
  const i = html.indexOf('var EXCLUDE = [');
  if (i < 0) throw new Error('EXCLUDE not found');
  const j = html.indexOf('];', i);
  const literal = html.slice(i + 'var EXCLUDE = '.length, j + 1);
  return new Function('SESS_KEY', 'FP_KEY', 'TS_KEY', 'return ' + literal)(
    'jadwaly_sb_session', 'jadwaly_sync_fp', 'jadwaly_sync_ts');
}

function makeStorage() {
  const obj = {};
  const def = (name, fn) => Object.defineProperty(obj, name, { value: fn, enumerable: false });
  def('getItem', (k) => (Object.prototype.hasOwnProperty.call(obj, k) ? obj[k] : null));
  def('setItem', (k, v) => { obj[k] = String(v); });
  def('removeItem', (k) => { delete obj[k]; });
  def('clear', () => { for (const k of Object.keys(obj)) delete obj[k]; });
  def('key', (i) => Object.keys(obj)[i] ?? null);
  Object.defineProperty(obj, 'length', { get: () => Object.keys(obj).length, enumerable: false });
  return obj;
}

class FakeServer {
  constructor() { this.records = {}; this.t = 1766000000000; }
  now() { this.t += 1; return this.t; }
  get() { return { ok: true, records: JSON.parse(JSON.stringify(this.records)), now: this.now() }; }
  post(records) {
    for (const k of Object.keys(records)) {
      const rec = records[k];
      const ts = Number(rec && rec.ts);
      if (!Number.isFinite(ts)) continue;
      const cur = this.records[k];
      if (!cur || ts > cur.ts) this.records[k] = { d: String(rec.d), ts: Math.round(ts) };
    }
    const out = {};
    for (const k of Object.keys(records)) if (this.records[k]) out[k] = this.records[k];
    return { ok: true, records: out, now: this.now() };
  }
}

/* One phone or PC: its own storage, the app's sync code, and the mistakes core
   on the same storage — exactly the pair the page runs. */
class Device {
  constructor(name, server, syncRegion, exclude) {
    this.name = name;
    this.server = server;
    this.ls = makeStorage();
    this.ls.setItem('jadwaly_sync_owner', 'user-1');
    const self = this;
    this.window = {
      sessionStorage: makeStorage(),
      getComputedStyle: () => ({ display: 'block', visibility: 'visible' }),
      location: { reload: () => {} },
      addEventListener: () => {},
      setTimeout: (fn) => { fn(); return 1; },
      clearTimeout: () => {},
      setInterval: () => 1,
    };
    this.document = {
      getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
      activeElement: null, visibilityState: 'visible', addEventListener: () => {},
    };
    const deps = {
      ls: () => self.ls,
      readJSON: (k, f) => { try { const r = self.ls.getItem(k); if (!r) return f; const v = JSON.parse(r); return v && typeof v === 'object' ? v : f; } catch (e) { return f; } },
      writeJSON: (k, v) => { try { self.ls.setItem(k, JSON.stringify(v)); } catch (e) {} },
      api: async (p, o) => {
        o = o || {};
        if ((o.method || 'GET') === 'GET') return self.server.get();
        return self.server.post((o.body && o.body.records) || {});
      },
      session: () => ({ user_id: 'user-1', email: 'student@example.com', access_token: 't' }),
      currentOwner: () => self.ls.getItem('jadwaly_sync_owner') || '',
      EXCLUDE: exclude || [],
      TS_KEY: 'jadwaly_sync_ts', FP_KEY: 'jadwaly_sync_fp',
      OWNER_KEY: 'jadwaly_sync_owner', BACKUP_KEY: 'jadwaly_prev_owner_backup',
      serverNow: () => Number(self.ls.getItem('jadwaly_srv_now')) || 0,
      setServerNow: (n) => { n = Number(n) || 0; if (n > (Number(self.ls.getItem('jadwaly_srv_now')) || 0)) self.ls.setItem('jadwaly_srv_now', String(n)); },
      render: () => {}, status: () => {},
      window: self.window, document: self.document, navigator: { onLine: true },
    };
    const src = `
      var pushing = false, lastSync = 0;
      const { ls, readJSON, writeJSON, api, session, currentOwner, EXCLUDE, TS_KEY, FP_KEY, OWNER_KEY, BACKUP_KEY, serverNow, setServerNow, render, status, window, document, navigator } = deps;
      ${syncRegion}
      return { pull, push, collect };
    `;
    this.sync = new Function('deps', src)(deps);
    this.core = self.coreOf(this.ls);
  }
  coreOf(ls) {
    const deps = {
      read: (k, d) => { try { const r = ls.getItem(k); if (!r) return d; const v = JSON.parse(r); return v == null ? d : v; } catch (e) { return d; } },
      write: (k, v) => { ls.setItem(k, JSON.stringify(v)); },
      now: () => CLOCK,
      changed: () => {},
    };
    return coreFactory(HTML)(deps);
  }
  async syncBoth() { await this.sync.pull(); await this.sync.push(true); }
}

/* the question banks the page feeds the recorder: [year, subject, level, text,
   options, correct, explanation] for the daily bank, and the same shape for the
   level chain with stage/subject/level names instead of indices */
const DAYQ_BANK = {
  years: [['الثالث الثانوي', 'ثانوي']],
  subjects: ['كيمياء', 'فيزياء'],
  levels: ['سهل', 'متوسط', 'صعب'],
  items: [],
};
const Q1 = [0, 0, 1, 'إيه الرقم الهيدروجيني للمحلول الحمضي؟', ['يساوي 14', 'أكبر من 7', 'يساوي 7', 'أقل من 7'], 3, 'الحمض pH أقل من 7.', []];
const Q2 = [0, 1, 2, 'إيه الإشعاع الحراري؟', ['انتقال حرارة بالجمل', 'انتقال حرارة بالإشعاع', 'توصيل', 'حمل'], 1, 'الإشعاع مش محتاج وسط.', []];
const LAD_BANK = {
  stages: ['ثانوي'], subjects: ['كيمياء'], levels: ['سهل', 'متوسط', 'صعب', 'ممتاز'], items: [],
};
const LQ = [0, 0, 0, 'إيه رمز عنصر الصوديوم؟', ['Na', 'So', 'S', 'Nd'], 0, 'الصوديوم Na.', []];

let HTML = '';
let CLOCK = 1766000000000;

/* ------------------------------------------------------------------ cases --- */

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail });
}

function freshDevice(name, server, syncRegion, exclude) {
  const d = new Device(name, server, syncRegion, exclude);
  return d;
}

function caseSurvivesDayChange(syncRegion, exclude) {
  const server = new FakeServer();
  const A = freshDevice('phone', server, syncRegion, exclude);
  CLOCK = 1766000000000;
  A.core.record('dayq', Q1, DAYQ_BANK, 0, false);
  A.core.record('dayq', Q2, DAYQ_BANK, 0, false);
  const before = A.core.list().map((x) => x.id).sort();

  // a new day: the app's own daily session is rebuilt from scratch
  CLOCK += 24 * 60 * 60 * 1000;
  A.ls.setItem('jadwaly_ladder_v1', JSON.stringify({ d: String(CLOCK), items: [], i: 0, ans: [] }));
  A.ls.setItem('jadwaly_dayq_plan_v1', JSON.stringify({ d: '2026-12-24', items: [], ans: [] }));
  const after = A.core.list().map((x) => x.id).sort();
  const st = A.core.stats();
  const ok = before.length === 2 && after.join() === before.join() && st.open === 2;
  check('1. الغلطة بتفضل بعد تغيير اليوم', ok, { before, after, open: st.open });
  return ok;
}

function caseSameQuestionTwice(syncRegion, exclude) {
  const server = new FakeServer();
  const A = freshDevice('phone', server, syncRegion, exclude);
  CLOCK = 1766000000000;
  A.core.record('dayq', Q1, DAYQ_BANK, 0, false);
  const t1 = A.core.list()[0].updatedAt;
  CLOCK += 60000;
  A.core.record('dayq', Q1, DAYQ_BANK, 1, false);
  const all = A.core.list();
  const ok = all.length === 1 && all[0].n === 2 && all[0].p === 1 && all[0].updatedAt > t1 && all[0].w === CLOCK;
  check('2. نفس السؤال تاني بيتحدّث مش بيتكرر', ok, { count: all.length, n: all[0] && all[0].n, picked: all[0] && all[0].p });
  return ok;
}

function caseRightAnswerClears(syncRegion, exclude) {
  const server = new FakeServer();
  const A = freshDevice('phone', server, syncRegion, exclude);
  CLOCK = 1766000000000;
  A.core.record('dayq', Q1, DAYQ_BANK, 0, false);
  A.core.record('dayq', Q2, DAYQ_BANK, 0, false);
  const id = A.core.list()[0].id;
  // the same question answered right later in a normal session
  A.core.record('dayq', Q1, DAYQ_BANK, 3, true);
  const item = A.core.get(id);
  const pool = A.core.examPool();
  const ok = !!item && item.f === 1 && pool.length === 1 && pool[0].id !== id;
  check('3. الإجابة الصح بتعلّمه «اتظبط» وبتشيله من الامتحان', ok, { fixed: item && item.f, pool: pool.length });
  return ok;
}

function caseFixByHandAndReopen(syncRegion, exclude) {
  const server = new FakeServer();
  const A = freshDevice('phone', server, syncRegion, exclude);
  CLOCK = 1766000000000;
  A.core.record('dayq', Q1, DAYQ_BANK, 0, false);
  const id = A.core.list()[0].id;
  A.core.mark(id, true, 0);
  const fixed = A.core.get(id).f;
  const poolAfterFix = A.core.examPool().length;
  CLOCK += 1000;
  A.core.mark(id, false, 2);
  const reopened = A.core.get(id);
  const ok = fixed === 1 && poolAfterFix === 0 && reopened.f === 0 && reopened.n === 2;
  check('4. «علّمها اتظبطت» وترجع لو غلط تاني', ok, { fixed, poolAfterFix, f: reopened.f, n: reopened.n });
  return ok;
}

async function caseSyncs(syncRegion, exclude) {
  const server = new FakeServer();
  const A = freshDevice('phone', server, syncRegion, exclude);
  const B = freshDevice('pc', server, syncRegion, exclude);
  CLOCK = 1766000000000;
  A.core.record('dayq', Q1, DAYQ_BANK, 0, false);
  await A.syncBoth();
  await B.syncBoth();
  const bHas = B.core.list().map((x) => x.id);
  const bItem = B.core.list()[0] || {};

  // the PC fixes it; the phone must see that
  CLOCK += 5000;
  B.core.mark(bItem.id, true, 0);
  await B.syncBoth();
  await A.syncBoth();
  const aAfter = A.core.get(bItem.id) || {};

  // and a new mistake made on the phone reaches the PC
  CLOCK += 5000;
  A.core.record('dayq', Q2, DAYQ_BANK, 0, false);
  await A.syncBoth();
  await B.syncBoth();
  const bIds = B.core.list().map((x) => x.id).sort();
  const ok = bHas.length === 1 && aAfter.f === 1 && bIds.length === 2
    && bIds.join() === A.core.list().map((x) => x.id).sort().join();
  check('5. الغلطات بتتزامن بين الموبايل والكمبيوتر', ok, { onPc: bIds.length, fixedOnPhone: aAfter.f });
  return ok;
}

async function caseNoDuplicateAcrossDevices(syncRegion, exclude) {
  const server = new FakeServer();
  const A = freshDevice('phone', server, syncRegion, exclude);
  const B = freshDevice('pc', server, syncRegion, exclude);
  CLOCK = 1766000000000;
  A.core.record('dayq', Q1, DAYQ_BANK, 0, false);
  CLOCK += 3000;
  B.core.record('dayq', Q1, DAYQ_BANK, 1, false);   // same question, other device
  await A.syncBoth();
  await B.syncBoth();
  await A.syncBoth();
  const aIds = A.core.list().map((x) => x.id);
  const bIds = B.core.list().map((x) => x.id);
  const ok = aIds.length === 1 && bIds.length === 1 && aIds[0] === bIds[0];
  check('6. نفس الغلطة على جهازين بتفضل عنصر واحد', ok, { phone: aIds.length, pc: bIds.length });
  return ok;
}

function caseKeepsDailyKeysClean(syncRegion, exclude) {
  const server = new FakeServer();
  const A = freshDevice('phone', server, syncRegion, exclude);
  CLOCK = 1766000000000;
  A.ls.setItem('jadwaly_ladder_v1', JSON.stringify({ d: '1', items: [0], i: 0, ans: [] }));
  const ladderBefore = A.ls.getItem('jadwaly_ladder_v1');
  A.core.record('dayq', Q1, DAYQ_BANK, 0, false);
  const ok = A.ls.getItem('jadwaly_ladder_v1') === ladderBefore
    && JSON.parse(A.ls.getItem('jadwaly_mistakes_v1')).length === 1;
  check('7. «غلطاتي» مش بتلمس مفاتيح جلسة اليوم', ok, { ladderUntouched: ok });
  return ok;
}

/* -------------------------------------------------------------------- run --- */

async function main() {
  const file = process.argv[2] || 'index.html';
  HTML = fs.readFileSync(path.resolve(file), 'utf8');
  const syncRegion = slice(HTML, SYNC_START, SYNC_END, 'sync');
  const exclude = extractExclude(HTML);
  console.log(`\n== ${file}  (core ${slice(HTML, CORE_START, CORE_END, 'core').split('\n').length} lines, sync ${syncRegion.split('\n').length} lines) ==\n`);

  const runs = [
    ['survivesDayChange', () => caseSurvivesDayChange(syncRegion, exclude)],
    ['sameQuestionTwice', () => caseSameQuestionTwice(syncRegion, exclude)],
    ['rightAnswerClears', () => caseRightAnswerClears(syncRegion, exclude)],
    ['fixByHandAndReopen', () => caseFixByHandAndReopen(syncRegion, exclude)],
    ['syncs', () => caseSyncs(syncRegion, exclude)],
    ['noDuplicateAcrossDevices', () => caseNoDuplicateAcrossDevices(syncRegion, exclude)],
    ['keepsDailyKeysClean', () => caseKeepsDailyKeysClean(syncRegion, exclude)],
  ];
  for (const [name, run] of runs) {
    try { await run(); } catch (e) { check(name, false, { error: String((e && e.message) || e) }); }
  }
  let pass = 0;
  for (const r of results) {
    if (r.ok) pass++;
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}`);
    console.log('      ' + JSON.stringify(r.detail));
  }
  console.log(`\n${pass}/${results.length} passed\n`);
  process.exitCode = pass === results.length ? 0 : 1;
}

main();
