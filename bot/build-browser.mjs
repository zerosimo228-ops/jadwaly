/* يبني نسخة المتصفح: ask/engine.js + ask/kb.json من نفس المصدر. */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const outDir = join(root, 'ask');
fs.mkdirSync(outDir, { recursive: true });

const core = fs.readFileSync(join(here, 'core.mjs'), 'utf8')
  .replace(/^import[^\n]*\n/gm, '')
  .replace(/^\/\*![\s\S]*?\*\/\n/, '')
  .replace(/^export /gm, '');

const banner = `/*! اسأل جدولي — محرّك المعرفة (نسخة المتصفح). مبني آليًا من bot/core.mjs */
(function () {
'use strict';
`;

const footer = `
window.JadwalyAsk = {
  version: '1.0',
  create: function (kb) {
    var bot = createBot(kb, { threshold: 1.35 });
    return {
      size: kb.length,
      answer: function (q) {
        var r = bot.answer(q);
        return {
          text: r.text,
          chips: (r.chips || []).map(function (c) { return { t: c.title, q: c.title }; }),
          confident: !!r.confident,
          entryId: r.entryId || null,
          title: r.title || null,
          score: r.score || 0,
          via: r.via || null
        };
      }
    };
  }
};
})();
`;

fs.writeFileSync(join(outDir, 'engine.js'), banner + core + footer);

const kbSrc = fs.readFileSync(join(here, 'kb.mjs'), 'utf8');
const KB = (await import('./kb.mjs')).KB;
fs.writeFileSync(join(outDir, 'kb.json'), JSON.stringify(KB));

console.log('ask/engine.js', (fs.statSync(join(outDir, 'engine.js')).size / 1024).toFixed(1) + ' KB');
console.log('ask/kb.json', (fs.statSync(join(outDir, 'kb.json')).size / 1024).toFixed(1) + ' KB', KB.length, 'موضوع');
