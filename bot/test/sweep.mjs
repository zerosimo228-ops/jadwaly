import { KB } from '../kb.mjs';
import { createBot, rank } from '../core.mjs';
import { CASES, HELD_OUT, HELD_OUT2, HELD_OUT3, HELD_OUT4 } from './cases.mjs';

const all = [...CASES, ...HELD_OUT, ...HELD_OUT2, ...HELD_OUT3, ...HELD_OUT4]
  .filter(c => !c.expectFallback);
const bot = createBot(KB);
console.log('threshold | right | asked | wrong');
for (let t = 0.8; t <= 4.01; t += 0.2) {
  let right = 0, asked = 0, wrong = 0;
  for (const c of all) {
    const r = rank(bot.index, c.q);
    const top = r[0];
    if (!top || top.score < t) { asked++; continue; }
    if (c.want.includes(top.entry.id)) right++; else wrong++;
  }
  const n = all.length;
  console.log(`${t.toFixed(1).padStart(9)} | ${(right / n * 100).toFixed(1).padStart(5)}% | ${(asked / n * 100).toFixed(1).padStart(5)}% | ${(wrong / n * 100).toFixed(1).padStart(5)}%`);
}
