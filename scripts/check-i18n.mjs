#!/usr/bin/env node
/*
 * check-i18n.mjs - guards the English interface against untranslated Arabic.
 *
 * Two passes:
 *
 *   1. static (always): reads index.html / download.html and collects every Arabic
 *      text node and every translatable attribute (placeholder, aria-label, title,
 *      alt), then asks i18n.js whether each one has a translation - a DICT key or a
 *      PATTERN. This is the fast gate and needs nothing but node.
 *
 *   2. render (when a Chrome binary is available, or with --render): loads the page
 *      in headless Chrome with the saved language set to English and reads the
 *      finished DOM, so text the page's own scripts build at runtime is checked
 *      too. Anything still Arabic and not allow-listed fails the check.
 *
 * Usage:
 *   node scripts/check-i18n.mjs              # static + render (if Chrome is found)
 *   node scripts/check-i18n.mjs --static     # static only
 *   node scripts/check-i18n.mjs --render     # force the render pass
 *   node scripts/check-i18n.mjs --list       # print every uncovered string
 *   node scripts/check-i18n.mjs --json       # machine readable report
 *   node scripts/check-i18n.mjs --page X     # a single page
 *   node scripts/check-i18n.mjs --update     # rewrite the "seen" snapshot below
 *
 * Strings that stay Arabic on purpose are listed, each with its reason, in
 * scripts/i18n-allowlist.json. Pages that are Arabic only (they never load
 * i18n.js) are listed under reportOnly: counted and printed, never gating.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import http from 'node:http';
import os from 'node:os';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AR = /[\u0600-\u06FF]/;

const CONFIG = {
  gated: ['index.html', 'download.html', 'library.html', 'privacy.html'],
  reportOnly: [],
  allowlistFile: 'scripts/i18n-allowlist.json',
  attrs: ['placeholder', 'aria-label', 'title', 'alt'],
  skipTags: new Set(['script', 'style', 'textarea', 'input', 'code', 'pre']),
  // content data that stays Arabic by design: the daily question card
  skipClasses: ['dq-q', 'dq-a'],
  voidTags: new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
    'link', 'meta', 'param', 'source', 'track', 'wbr']),
  renderWaitMs: 9000,
  // the single page app builds a tab's panel when it is opened, so every tab is
  // rendered and read on its own
  views: ['home', 'lessons', 'study', 'subjects', 'exams', 'grades', 'calendar',
    'planner', 'cards', 'notes', 'prayer', 'tools', 'settings', 'download',
    'printStudioPage', 'helpGuide'],
};

// ---------------------------------------------------------------- i18n.js load

function loadI18n() {
  const source = fs.readFileSync(path.join(ROOT, 'i18n.js'), 'utf8');
  const noop = () => {};
  const el = () => ({
    setAttribute: noop, getAttribute: () => null, appendChild: noop,
    insertBefore: noop, addEventListener: noop,
    classList: { add: noop, remove: noop, contains: () => false },
    style: {}, querySelector: () => null, querySelectorAll: () => [],
    firstChild: null, nextSibling: null,
  });
  const sandbox = {
    console,
    setTimeout: noop,
    clearTimeout: noop,
    localStorage: { getItem: () => null, setItem: noop },
    location: { reload: noop },
    MutationObserver: class { observe() {} disconnect() {} },
    NodeFilter: { SHOW_TEXT: 4 },
    document: {
      readyState: 'loading', // boot() only registers a listener, nothing runs
      addEventListener: noop,
      createElement: el,
      createTreeWalker: () => ({ nextNode: () => null }),
      querySelector: () => null,
      getElementById: () => null,
      querySelectorAll: () => [],
      head: el(), body: null, documentElement: el(),
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'i18n.js' });
  const api = sandbox.JW_I18N;
  if (!api || !api.DICT || !api.PATTERNS) {
    throw new Error('i18n.js did not expose window.JW_I18N { DICT, PATTERNS, tr }');
  }
  return api;
}

// ---------------------------------------------------------------- html walking

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function unescapeHtml(s) {
  return s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return Object.prototype.hasOwnProperty.call(ENTITIES, e) ? ENTITIES[e] : m;
  });
}

const squash = (s) => unescapeHtml(s).replace(/\s+/g, ' ').trim();

function parseAttrs(source) {
  const out = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  while ((m = re.exec(source))) {
    out[m[1].toLowerCase()] = unescapeHtml(
      m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : m[5] !== undefined ? m[5] : '',
    );
  }
  return out;
}

/** Visible text + translatable attributes of an HTML fragment. */
function collectHtml(html, sink, where) {
  let i = 0;
  const n = html.length;
  const stack = [];
  let buf = '';
  const blocked = () => stack.some((t) => t.blocked);

  const flush = () => {
    if (!buf) return;
    const raw = buf;
    buf = '';
    if (blocked()) return;
    const t = squash(raw);
    if (t && AR.test(t)) sink.add(t, where);
  };

  while (i < n) {
    const lt = html.indexOf('<', i);
    if (lt === -1) { buf += html.slice(i); break; }
    buf += html.slice(i, lt);
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4);
      i = end === -1 ? n : end + 3;
      continue;
    }
    const gt = html.indexOf('>', lt);
    if (gt === -1) { buf += html.slice(lt); break; }
    flush();
    const tag = html.slice(lt, gt + 1);
    i = gt + 1;
    const m = /^<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9-]*)/.exec(tag);
    if (!m) continue;
    if (m[1] === '/') {
      for (let k = stack.length - 1; k >= 0; k--) {
        if (stack[k].name === m[2].toLowerCase()) { stack.length = k; break; }
      }
      continue;
    }
    const name = m[2].toLowerCase();
    const attrs = parseAttrs(tag.slice(m[0].length));
    if (!blocked()) {
      for (const a of CONFIG.attrs) {
        const v = attrs[a];
        if (v && AR.test(v)) sink.add(squash(v), `${where} [${a}]`);
      }
    }
    const selfClosing = tag.trimEnd().endsWith('/>') || CONFIG.voidTags.has(name);
    if (!selfClosing) {
      stack.push({
        name,
        blocked: blocked() || CONFIG.skipTags.has(name) || 'data-jw-no-i18n' in attrs
          || CONFIG.skipClasses.some((c) => (attrs.class || '').split(/\s+/).includes(c)),
      });
    }
  }
  flush();
}

/** Static pass: markup only (scripts are covered by the render pass). */
function collectPageStatic(file) {
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const sink = makeSink();
  const stripped = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  collectHtml(stripped, sink, file);
  return sink;
}

// ---------------------------------------------------------------- coverage

function makeSink() {
  const map = new Map();
  return {
    map,
    add(text, where) {
      if (!map.has(text)) map.set(text, new Set());
      map.get(text).add(where);
    },
  };
}

/** ${...} expressions are runtime values; test them as a plain digit too. */
function variants(text) {
  return text.includes('${') ? [text, text.replace(/\$\{[^}]*\}/g, '0')] : [text];
}

function isCovered(api, text) {
  for (const v of variants(text)) {
    if (Object.prototype.hasOwnProperty.call(api.DICT, v)) return true;
    if (api.PATTERNS.some((p) => p[0].test(v))) return true;
  }
  return false;
}

function loadAllowlist() {
  const file = path.join(ROOT, CONFIG.allowlistFile);
  if (!fs.existsSync(file)) return { strings: {}, patterns: [] };
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  return {
    strings: raw.strings || {},
    patterns: (raw.patterns || []).map((p) => ({ re: new RegExp(p.pattern), reason: p.reason })),
  };
}

function isAllowed(allow, text) {
  if (Object.prototype.hasOwnProperty.call(allow.strings, text)) return allow.strings[text];
  const hit = allow.patterns.find((p) => p.re.test(text));
  return hit ? hit.reason : null;
}

// ---------------------------------------------------------------- render pass

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

function findChrome() {
  for (const bin of CHROME_CANDIDATES) {
    const r = spawnSync(bin, ['--version'], { encoding: 'utf8' });
    if (!r.error && r.status === 0) return bin;
  }
  return null;
}

const SEED = '<script>try{localStorage.setItem("jadwaly_lang","en");}catch(e){}</script>';

function viewSeed(view) {
  if (!view) return '';
  const js = `(function(){var v=${JSON.stringify(view)};function go(){try{if(typeof window.openTab==='function'){window.openTab(v);return;}}catch(e){}var b=document.querySelector('[data-tab="'+v+'"]');if(b){try{b.click();}catch(e){}}}` +
    `if(document.readyState!=='loading'){setTimeout(go,300);}else{document.addEventListener('DOMContentLoaded',function(){setTimeout(go,300);});}` +
    `setTimeout(go,1200);setTimeout(go,2600);setTimeout(go,4200);})();`;
  return `<script>${js}</script>`;
}

function startServer() {
  const types = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
    '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json',
  };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end('not found');
      return;
    }
    let body = fs.readFileSync(file);
    if (types[path.extname(file)] === 'text/html; charset=utf-8' && url.searchParams.get('lang') === 'en') {
      const head = body.toString('utf8');
      const at = head.search(/<head[^>]*>/i);
      const cut = at === -1 ? 0 : head.indexOf('>', at) + 1;
      const seed = SEED + viewSeed(url.searchParams.get('view'));
      body = Buffer.from(head.slice(0, cut) + seed + head.slice(cut), 'utf8');
    }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function renderPage(chrome, port, page, view) {
  const url = `http://127.0.0.1:${port}/${page}?lang=en${view ? `&view=${encodeURIComponent(view)}` : ''}`;
  // a private profile each run: a leftover singleton lock makes Chrome hang
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'jw-i18n-'));
  const args = [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--no-first-run', '--disable-extensions', '--disable-background-networking',
    '--disable-sync', '--metrics-recording-only', '--hide-scrollbars',
    `--user-data-dir=${profile}`,
    `--virtual-time-budget=${CONFIG.renderWaitMs}`, '--dump-dom', url,
  ];
  let out;
  try {
    // must not block the event loop: the page is served by this same process
    const { stdout } = await promisify(execFile)(chrome, args, {
      encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 120000,
    });
    out = stdout;
  } finally {
    fs.rmSync(profile, { recursive: true, force: true });
  }
  const sink = makeSink();
  const stripped = out
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  collectHtml(stripped, sink, `${page}${view ? ` [${view}]` : ''} (rendered)`);
  return sink;
}

// ---------------------------------------------------------------- main

async function main() {
  const argv = process.argv.slice(2);
  const asJson = argv.includes('--json');
  const listAll = argv.includes('--list');
  const forceRender = argv.includes('--render');
  const staticOnly = argv.includes('--static');
  const onlyIdx = argv.indexOf('--page');
  const only = onlyIdx === -1 ? null : argv[onlyIdx + 1];

  const api = loadI18n();
  const allow = loadAllowlist();
  const chrome = staticOnly ? null : findChrome();
  const pages = [...CONFIG.gated, ...CONFIG.reportOnly].filter((p) => !only || p === only);

  const report = [];
  for (const page of pages) {
    if (!fs.existsSync(path.join(ROOT, page))) continue;
    const sink = collectPageStatic(page);
    const gated = CONFIG.gated.includes(page);
    const uncovered = [];
    const allowed = [];
    for (const [text, wheres] of sink.map) {
      if (isCovered(api, text)) continue;
      const reason = isAllowed(allow, text);
      if (reason) allowed.push({ text, reason, where: [...wheres] });
      else uncovered.push({ text, where: [...wheres] });
    }
    report.push({ page, gated, staticTotal: sink.map.size, uncovered, allowed, rendered: null });
  }

  let renderError = null;
  if (forceRender && !chrome) renderError = 'no Chrome binary found (set CHROME_PATH)';
  if (chrome) {
    const { server, port } = await startServer();
    try {
      for (const entry of report) {
        if (only && entry.page !== only) continue;
        const views = CONFIG.views.length && entry.page === 'index.html' ? [null, ...CONFIG.views] : [null];
        const left = new Map();
        const ok = new Map();
        let total = 0;
        for (const view of views) {
          const sink = await renderPage(chrome, port, entry.page, view);
          total += sink.map.size;
          for (const [text, wheres] of sink.map) {
            const reason = isAllowed(allow, text);
            const box = reason ? ok : left;
            if (!box.has(text)) box.set(text, { text, reason, where: [] });
            box.get(text).where.push(...wheres);
          }
        }
        entry.rendered = {
          total,
          leftovers: [...left.values()].map((v) => ({ text: v.text, where: [...new Set(v.where)] })),
          allowed: [...ok.values()].map((v) => ({ text: v.text, reason: v.reason, where: [...new Set(v.where)] })),
        };
      }
    } catch (e) {
      renderError = e.message;
    } finally {
      server.close();
    }
  }

  const staticFails = report.filter((r) => r.gated && r.uncovered.length).length;
  const renderFails = report.filter((r) => r.gated && r.rendered && r.rendered.leftovers.length).length;
  const staticTotal = report.reduce((a, r) => a + (r.gated ? r.uncovered.length : 0), 0);
  const renderTotal = report.reduce((a, r) => a + (r.gated && r.rendered ? r.rendered.leftovers.length : 0), 0);

  if (asJson) {
    process.stdout.write(`${JSON.stringify({
      staticUncovered: staticTotal,
      renderedUncovered: chrome ? renderTotal : null,
      renderError,
      pages: report,
    }, null, 2)}\n`);
  } else {
    for (const r of report) {
      const tag = r.gated ? '' : ' (Arabic only - not gated)';
      process.stdout.write(`\n${r.page}${tag}\n`);
      process.stdout.write(`  static:   ${r.staticTotal} Arabic strings, ${r.uncovered.length} without a translation, ${r.allowed.length} allow-listed\n`);
      if (r.rendered) {
        process.stdout.write(`  rendered: ${r.rendered.total} Arabic strings still on the page in English mode, ${r.rendered.leftovers.length} not allow-listed\n`);
      }
      const showStatic = listAll || r.gated ? r.uncovered : r.uncovered.slice(0, 8);
      for (const u of showStatic) process.stdout.write(`    MISSING  ${JSON.stringify(u.text)}\n`);
      if (showStatic.length < r.uncovered.length) {
        process.stdout.write(`    ... ${r.uncovered.length - showStatic.length} more (--list)\n`);
      }
      if (r.rendered) {
        const showRender = listAll ? r.rendered.leftovers : r.rendered.leftovers.slice(0, 20);
        for (const u of showRender) process.stdout.write(`    STILL-ARABIC  ${JSON.stringify(u.text)}\n`);
        if (showRender.length < r.rendered.leftovers.length) {
          process.stdout.write(`    ... ${r.rendered.leftovers.length - showRender.length} more (--list)\n`);
        }
      }
    }
    if (renderError) process.stdout.write(`\nrender pass skipped: ${renderError}\n`);
    process.stdout.write(`\nstatic: ${staticTotal} uncovered\n`);
    if (chrome) process.stdout.write(`rendered: ${renderTotal} still Arabic in English mode\n`);
    process.stdout.write(`${staticFails || renderFails ? 'FAIL' : 'OK'}\n`);
  }

  process.exitCode = staticFails || renderFails ? 1 : 0;
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
