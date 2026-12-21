#!/usr/bin/env node
/**
 * Jadwaly Plus — two-device sync test.
 *
 * Runs the real sync code out of index.html (the block between the «sync»
 * marker and the «legacy import» marker) twice, as two separate devices with
 * their own localStorage, against one fake server that copies the rules of
 * jadwaly-data.txt:
 *
 *   GET  /data             -> { records: {key:{d,ts}}, now }   (every key)
 *   POST /data {records}   -> upsert only when excluded.ts > study_records.ts
 *
 * Each scenario prints what ended up on each device, so the same script can be
 * pointed at the old index.html (to show work being lost) and at the fixed one
 * (to show it surviving).
 *
 *   node tests/sync-merge.test.mjs index.html
 */

import fs from 'node:fs';
import path from 'node:path';

const START = '/* ---------------------------------------------------------------- sync --- */';
const END = '/* -------------------------------------------------------- legacy import --- */';

/* ------------------------------------------------------------------ boot --- */

function extractRegion(html) {
  const i = html.indexOf(START);
  const j = html.indexOf(END, i);
  if (i < 0 || j < 0) throw new Error('sync region markers not found in ' + html.slice(0, 0));
  return html.slice(i + START.length, j);
}

// The device-only key list is the app's own (EXCLUDE in index.html); the test
// must not invent its own, or it would sync keys the app never syncs.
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
  constructor() { this.records = {}; this.t = 1766000000000; this.writes = 0; }
  now() { this.t += 1; return this.t; }
  get() {
    return { ok: true, records: JSON.parse(JSON.stringify(this.records)), now: this.now() };
  }
  post(records) {
    this.writes += 1;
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

/* One phone / PC. Holds its own localStorage and the app's in-memory arrays. */
class Device {
  constructor(name, server, region, exclude) {
    this.name = name;
    this.server = server;
    this.ls = makeStorage();
    this.reloads = 0;
    const self0 = this;
    this.window = {
      sessionStorage: makeStorage(),
      getComputedStyle: () => ({ display: 'block', visibility: 'visible' }),
      location: { reload: () => { self0.reloads += 1; self0.load(); } },
      addEventListener: () => {},
      setTimeout: (fn) => { fn(); return 1; },
      clearTimeout: () => {},
      setInterval: () => 1,
    };
    this.document = {
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      activeElement: null,
      visibilityState: 'visible',
      addEventListener: () => {},
    };
    this.exclude = exclude || [];
    this.sync = this.buildSync(region);
    this.load();
  }

  buildSync(region) {
    const self = this;
    const deps = {
      ls: () => self.ls,
      readJSON: (k, f) => { try { const r = self.ls.getItem(k); if (!r) return f; const v = JSON.parse(r); return v && typeof v === 'object' ? v : f; } catch (e) { return f; } },
      writeJSON: (k, v) => { try { self.ls.setItem(k, JSON.stringify(v)); } catch (e) {} },
      api: async (p, o) => {
        o = o || {};
        if (self.offline) { const e = new Error('network'); e.net = true; throw e; }
        if ((o.method || 'GET') === 'GET') return self.server.get();
        return self.server.post((o.body && o.body.records) || {});
      },
      session: () => self.signedIn ? { user_id: 'user-1', email: 'student@example.com', access_token: 't' } : null,
      currentOwner: () => self.ls.getItem('jadwaly_sync_owner') || '',
      EXCLUDE: self.exclude || [],
      TS_KEY: 'jadwaly_sync_ts',
      FP_KEY: 'jadwaly_sync_fp',
      OWNER_KEY: 'jadwaly_sync_owner',
      BACKUP_KEY: 'jadwaly_prev_owner_backup',
      serverNow: () => Number(self.ls.getItem('jadwaly_srv_now')) || 0,
      setServerNow: (n) => { n = Number(n) || 0; if (n > (Number(self.ls.getItem('jadwaly_srv_now')) || 0)) self.ls.setItem('jadwaly_srv_now', String(n)); },
      render: () => {},
      status: () => {},
      window: self.window,
      document: self.document,
      navigator: { onLine: true },
    };
    const src = `
      var pushing = false, lastSync = 0;
      const { ls, readJSON, writeJSON, api, session, currentOwner, EXCLUDE, TS_KEY, FP_KEY, OWNER_KEY, BACKUP_KEY, serverNow, setServerNow, render, status, window, document, navigator } = deps;
      ${region}
      return {
        pull, push,
        collect: (typeof collect === 'function' ? collect : null),
        mergeAll: (typeof mergeAll === 'function' ? mergeAll : null),
        applyServer: (typeof applyServer === 'function' ? applyServer : null)
      };
    `;
    const factory = new Function('deps', src);
    const api = factory(deps);
    return api;
  }

  get signedIn() { return this._signedIn !== false; }
  set signedIn(v) { this._signedIn = !!v; }

  /* the app's own layer: arrays in memory, written back on every save */
  load() {
    this.lessons = JSON.parse(this.ls.getItem('jadwaly_lessons') || '[]');
    this.tasks = JSON.parse(this.ls.getItem('jadwaly_tasks') || '[]');
    this.exams = JSON.parse(this.ls.getItem('jadwaly_exams') || '[]');
    this.grades = JSON.parse(this.ls.getItem('jadwaly_grades') || '[]');
    this.subjects = JSON.parse(this.ls.getItem('jadwaly_subjects') || '[]');
    this.notes = JSON.parse(this.ls.getItem('jadwaly_notes') || '[]');
  }

  save() {
    this.ls.setItem('jadwaly_lessons', JSON.stringify(this.lessons));
    this.ls.setItem('jadwaly_tasks', JSON.stringify(this.tasks));
    this.ls.setItem('jadwaly_exams', JSON.stringify(this.exams));
    this.ls.setItem('jadwaly_grades', JSON.stringify(this.grades));
    this.ls.setItem('jadwaly_subjects', JSON.stringify(this.subjects));
    this.ls.setItem('jadwaly_notes', JSON.stringify(this.notes));
  }

  addLesson(item) { this.lessons.push(item); this.save(); }
  editLesson(id, patch) { this.lessons = this.lessons.map((l) => (l.id === id ? { ...l, ...patch } : l)); this.save(); }
  deleteLesson(id) { this.lessons = this.lessons.filter((l) => l.id !== id); this.save(); }
  addTask(item) { this.tasks.push(item); this.save(); }
  editTask(id, patch) { this.tasks = this.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)); this.save(); }
  deleteTask(id) { this.tasks = this.tasks.filter((t) => t.id !== id); this.save(); }
  editNote(id, patch) { this.notes = this.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n)); this.save(); }

  async pull() { const r = await this.sync.pull(); this.load(); return r; }
  async push(force) { const r = await this.sync.push(force); this.load(); return r; }
  async syncBoth() { await this.pull(); await this.push(); this.load(); }

  lessonIds() { return this.lessons.map((l) => l.id).sort(); }
  lesson(id) { return this.lessons.find((l) => l.id === id); }
}

/* -------------------------------------------------------------- scenarios --- */

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
}

function setupPair(region, exclude) {
  const server = new FakeServer();
  const A = new Device('A (mobile)', server, region, exclude);
  const B = new Device('B (PC)', server, region, exclude);
  for (const d of [A, B]) { d.ls.setItem('jadwaly_sync_owner', 'user-1'); }
  A.addLesson({ id: 'base-1', subject: 'رياضيات', day: 0, start: '09:00', end: '10:00' });
  A.addTask({ id: 'task-1', title: 'حل أسئلة', subject: 'رياضيات', done: false });
  A.subjects.push({ name: 'رياضيات', level: 'weak', sessions: 3, goal: '' });
  A.save();
  return { server, A, B };
}

async function scenarioAddOnBoth(region, exclude) {
  const { A, B } = setupPair(region, exclude);
  await A.syncBoth();          // A uploads its starting work
  await B.syncBoth();          // B gets it
  const bHadBase = B.lesson('base-1') ? 1 : 0;
  A.addLesson({ id: 'from-a', subject: 'أحياء', day: 1, start: '11:00', end: '12:00' });
  B.addLesson({ id: 'from-b', subject: 'فيزياء', day: 2, start: '13:00', end: '14:00' });
  await A.push(); await B.push();       // both save at about the same time
  await A.pull(); await B.pull();
  const a = A.lessonIds(), b = B.lessonIds();
  const ok = bHadBase === 1 && a.includes('from-a') && a.includes('from-b') && b.includes('from-a') && b.includes('from-b');
  record('1. درس جديد على الجهازين', ok, { mobile: a, pc: b });
  return ok;
}

async function scenarioEditSame(region, exclude) {
  const { A, B } = setupPair(region, exclude);
  await A.syncBoth();
  await B.syncBoth();
  A.editLesson('base-1', { teacher: 'أ. محمود' });        // mobile: adds the teacher
  B.editLesson('base-1', { start: '15:00', end: '16:00' }); // PC: moves the time
  await A.push(); await B.push();
  await A.pull(); await B.pull();
  const a = A.lesson('base-1'), b = B.lesson('base-1');
  // nothing may vanish silently: the two edits must both still be somewhere
  const aHasTeacher = JSON.stringify(A.lessons).includes('أ. محمود');
  const aHasTime = A.lessons.some((l) => l.start === '15:00');
  const bHasTeacher = JSON.stringify(B.lessons).includes('أ. محمود');
  const bHasTime = B.lessons.some((l) => l.start === '15:00');
  const ok = aHasTeacher && aHasTime && bHasTeacher && bHasTime;
  record('2. نفس الدرس اتعدل على الجهازين', ok, {
    mobile: A.lessons.map((l) => `${l.id}:${l.start}/${l.teacher || '-'}`),
    pc: B.lessons.map((l) => `${l.id}:${l.start}/${l.teacher || '-'}`),
    keptBoth: ok,
  });
  return ok;
}

async function scenarioDeleteAndAdd(region, exclude) {
  const { A, B } = setupPair(region, exclude);
  await A.syncBoth();
  await B.syncBoth();
  A.deleteLesson('base-1');
  B.addLesson({ id: 'new-on-b', subject: 'كيمياء', day: 3, start: '10:00', end: '11:00' });
  await A.push(); await B.push();
  await A.pull(); await B.pull();
  await A.push(); await B.push();      // one more round, like a later save
  await A.pull(); await B.pull();
  const ok = !A.lesson('base-1') && !B.lesson('base-1') && A.lesson('new-on-b') && B.lesson('new-on-b');
  record('3. حذف على جهاز وإضافة على التاني', ok, { mobile: A.lessonIds(), pc: B.lessonIds() });
  return ok;
}

async function scenarioIdempotent(region, exclude) {
  const { server, A, B } = setupPair(region, exclude);
  await A.syncBoth();
  await B.syncBoth();
  const before = JSON.stringify(server.records);
  const writesBefore = server.writes;
  for (let i = 0; i < 3; i++) { await A.syncBoth(); await B.syncBoth(); }
  const after = JSON.stringify(server.records);
  const same = before === after;
  const noNewWrites = server.writes - writesBefore <= 1; // the very first push after setup may land once
  const ok = same && noNewWrites && A.lessonIds().length === B.lessonIds().length;
  record('4. مزامنة متكررة بدون تغيير', ok, {
    serverUnchanged: same, extraWrites: server.writes - writesBefore,
    mobile: A.lessonIds(), pc: B.lessonIds(),
  });
  return ok;
}

async function scenarioMigration(region, exclude) {
  // a phone that already has months of work from the old build
  const server = new FakeServer();
  const C = new Device('C (old build data)', server, region, exclude);
  C.ls.setItem('jadwaly_sync_owner', 'user-1');
  const oldLessons = [
    { id: 'old-1', subject: 'لغة عربية', day: 0, start: '08:00', end: '09:00' },
    { id: 'old-2', subject: 'تاريخ', day: 1, start: '10:00', end: '11:00' },
  ];
  C.ls.setItem('jadwaly_lessons', JSON.stringify(oldLessons));
  C.ls.setItem('jadwaly_tasks', JSON.stringify([{ id: 'old-task', title: 'مراجعة', done: true }]));
  C.ls.setItem('jadwaly_subjects', JSON.stringify([{ name: 'لغة عربية', level: 'medium', sessions: 2, goal: '' }]));
  C.ls.setItem('jadwaly_sync_ts', JSON.stringify({ jadwaly_lessons: 1766000000000, jadwaly_tasks: 1766000000000, jadwaly_subjects: 1766000000000 }));
  C.load();
  await C.pull(); await C.push();
  const D = new Device('D (fresh install)', server, region, exclude);
  D.ls.setItem('jadwaly_sync_owner', 'user-1');
  await D.pull();
  const keptOnC = C.lessonIds().join(',') === 'old-1,old-2';
  const arrivedOnD = D.lessonIds().join(',') === 'old-1,old-2' && D.tasks.length === 1;
  const schema = (() => { try { return JSON.parse(C.ls.getItem('jadwaly_sync_v2') || '{}').v || 0; } catch (e) { return 0; } })();
  const stamped = C.lessons.every((l) => Number(l.updatedAt) > 0);
  const ok = keptOnC && arrivedOnD && schema >= 2 && stamped;
  record('5. بيانات قديمة + ترقية', ok, { mobile: C.lessonIds(), freshInstall: D.lessonIds(), schema, everyItemStamped: stamped });
  return ok;
}

async function scenarioNoAccount(region, exclude) {
  const server = new FakeServer();
  const A = new Device('A', server, region, exclude);
  A.signedIn = false;
  A.addLesson({ id: 'local-1', subject: 'جغرافيا', day: 0, start: '09:00', end: '10:00' });
  const pushed = await A.push();
  const pulled = await A.pull();
  const ok = pushed === false && pulled === false && Object.keys(server.records).length === 0 && A.lesson('local-1');
  record('6. من غير حساب', ok, { serverEmpty: Object.keys(server.records).length === 0, localDataKept: !!A.lesson('local-1') });
  return ok;
}

async function scenarioBackupShape(region, exclude) {
  const { A, B } = setupPair(region, exclude);
  await A.syncBoth(); await B.syncBoth();
  A.deleteLesson('base-1');
  await A.push(); await A.pull(); await B.pull();
  const raw = A.ls.getItem('jadwaly_lessons');
  const parsed = JSON.parse(raw);
  const ok = Array.isArray(parsed) && parsed.every((l) => l && typeof l === 'object' && !('_tomb' in l) && !('deletedAt' in l));
  record('7. شكل البيانات المحفوظة (نسخة احتياطية)', ok, { isArray: Array.isArray(parsed), items: parsed.length });
  return ok;
}


async function scenarioOffline(region, exclude) {
  const { A, B } = setupPair(region, exclude);
  await A.syncBoth();
  await B.syncBoth();
  B.offline = true;
  B.addLesson({ id: 'offline-b', subject: 'إنجليزي', day: 4, start: '12:00', end: '13:00' });
  let failed = false;
  try { await B.push(); } catch (e) { failed = true; }
  B.offline = false;
  A.addLesson({ id: 'online-a', subject: 'علوم', day: 5, start: '08:00', end: '09:00' });
  A.deleteLesson('base-1');
  await A.syncBoth();
  await B.syncBoth();
  await A.pull();
  const ok = failed && !A.lesson('base-1') && !B.lesson('base-1') &&
    A.lesson('offline-b') && B.lesson('offline-b') && A.lesson('online-a') && B.lesson('online-a');
  record('8. جهاز أوفلاين ثم يرجع', ok, { mobile: A.lessonIds(), pc: B.lessonIds(), pushFailedWhileOffline: failed });
  return ok;
}

async function scenarioConflictConverges(region, exclude) {
  const { A, B } = setupPair(region, exclude);
  await A.syncBoth();
  await B.syncBoth();
  A.editLesson('base-1', { teacher: 'أ. محمود' });
  B.editLesson('base-1', { start: '15:00', end: '16:00' });
  await A.push(); await B.push();
  await A.pull(); await B.pull();
  const firstA = JSON.stringify(A.lessonIds()), firstB = JSON.stringify(B.lessonIds());
  for (let i = 0; i < 3; i++) { await A.syncBoth(); await B.syncBoth(); }
  const ok = firstA === JSON.stringify(A.lessonIds()) && firstB === JSON.stringify(B.lessonIds()) &&
    A.lessonIds().length === 2 && B.lessonIds().length === 2;
  record('9. بعد التعارض: مزامنة تانية ما بتكررش النسخ', ok, { mobile: A.lessonIds(), pc: B.lessonIds() });
  return ok;
}

async function scenarioTasks(region, exclude) {
  const { A, B } = setupPair(region, exclude);
  await A.syncBoth();
  await B.syncBoth();
  A.editTask('task-1', { done: true });
  B.addTask({ id: 'task-2', title: 'مراجعة الأحياء', subject: 'أحياء', done: false });
  await A.push(); await B.push();
  await A.pull(); await B.pull();
  const ok = A.tasks.length === 2 && B.tasks.length === 2 &&
    A.tasks.find((t) => t.id === 'task-1').done === true &&
    B.tasks.find((t) => t.id === 'task-1').done === true &&
    !!A.tasks.find((t) => t.id === 'task-2') && !!B.tasks.find((t) => t.id === 'task-2');
  record('10. مهمة اتعلّمت خلصت + مهمة جديدة', ok, { mobile: A.tasks.map((t) => t.id + (t.done ? '✓' : '')), pc: B.tasks.map((t) => t.id + (t.done ? '✓' : '')) });
  return ok;
}

async function scenarioNotes(region, exclude) {
  const { A, B } = setupPair(region, exclude);
  A.notes.push({ id: 'note-1', title: 'قوانين', subject: 'فيزياء', body: 'v = d/t', updatedAt: new Date().toISOString() });
  A.save();
  await A.syncBoth();
  await B.syncBoth();
  const gotNote = !!B.notes.find((n) => n.id === 'note-1');
  A.editNote('note-1', { body: 'v = d/t  —  المسافة على الزمن' });
  B.editNote('note-1', { title: 'قوانين الحركة' });
  await A.push(); await B.push();
  await A.pull(); await B.pull();
  const aText = JSON.stringify(A.notes), bText = JSON.stringify(B.notes);
  const ok = gotNote && aText.includes('قوانين الحركة') && aText.includes('المسافة على الزمن') &&
    bText.includes('قوانين الحركة') && bText.includes('المسافة على الزمن');
  record('11. ملاحظة اتعدلت على الجهازين', ok, { mobile: A.notes.map((n) => n.id), pc: B.notes.map((n) => n.id), keptBoth: ok });
  return ok;
}


async function scenarioNoteStamp(region, exclude) {
  // an old note has no updatedAt at all; the merge must not put a number where
  // the app reads a date string (renderNotes calls .slice on it)
  const { A, B } = setupPair(region, exclude);
  A.notes.push({ id: 'old-note', title: 'قديمة', subject: 'أحياء', body: 'نص' });
  A.save();
  await A.syncBoth();
  await B.syncBoth();
  A.editNote('old-note', { body: 'نص معدّل' });
  await A.push(); await B.pull();
  const n = A.notes.find((x) => x.id === 'old-note');
  const ok = !!n && typeof n.updatedAt === 'string' && !Number.isNaN(Date.parse(n.updatedAt));
  record('12. الملاحظات: updatedAt يفضل نص تاريخ', ok, { type: typeof (n && n.updatedAt), value: n && n.updatedAt });
  return ok;
}

/* ------------------------------------------------------------------- run --- */

async function main() {
  const file = process.argv[2] || 'index.html';
  const html = fs.readFileSync(path.resolve(file), 'utf8');
  const region = extractRegion(html);
  const exclude = extractExclude(html);
  console.log(`\n== ${file}  (sync block ${region.split('\n').length} lines) ==\n`);
  const runs = [
    scenarioAddOnBoth, scenarioEditSame, scenarioDeleteAndAdd,
    scenarioIdempotent, scenarioMigration, scenarioNoAccount, scenarioBackupShape,
    scenarioOffline, scenarioConflictConverges, scenarioTasks, scenarioNotes, scenarioNoteStamp,
  ];
  let pass = 0;
  for (const run of runs) {
    try {
      const ok = await run(region, exclude);
      if (ok) pass++;
    } catch (e) {
      record(run.name, false, { error: String(e && e.message || e) });
    }
  }
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}`);
    console.log('      ' + JSON.stringify(r.detail));
  }
  console.log(`\n${pass}/${results.length} passed\n`);
  process.exitCode = pass === results.length ? 0 : 1;
}

main();
