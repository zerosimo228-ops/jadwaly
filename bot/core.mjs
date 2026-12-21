/*!
 * جدولي بلس · محرّك مساعد الدعم (jadwaly support brain)
 * ---------------------------------------------------------------------------
 * محرّك واحد بيشتغل في كل مكان: المتصفح، Node، Cloudflare Workers، Deno Deploy.
 * مفيش أي اعتماديات خارجية. مفيش أي مفتاح API مطلوب.
 *
 * الفكرة:
 *  1) تطبيع عربي كامل (همزات، تاء مربوطة، ياء، تشكيل، أرقام عربية، علامات).
 *  2) تجذيع خفيف (شيل السوابق واللواحق) عشان «التثبيت» = «ثبت» = «بتثبت».
 *  3) فهرسة القاعدة: عنوان + كلمات مفتاحية + وسوم + تصنيف بأوزان مختلفة.
 *  4) ترتيب بـ IDF (الكلمة النادرة تفرق أكتر) + مكافأة عبارة مطابقة.
 *  5) تسامح مع الغلط المطبعي (مسافة تحرير / تشابه ثلاثي) للكلمات الطويلة.
 *  6) نوايا (تثبيت/مشكلة/حساب/ميزة) بتزوّد وزن الإدخالات اللي من نفس النوع.
 *  7) لو الثقة واطية: مبنخمّنش — بنقول مش متأكد ونقترح أقرب ٣ مواضيع.
 */

/* ============================ 1. تطبيع عربي ============================ */

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function normalize(input) {
  let s = String(input == null ? '' : input).toLowerCase();
  s = s.replace(/[\u064B-\u0652\u0670\u0640\u200f\u200e]/g, '');       // تشكيل + تطويل + اتجاه
  s = s.replace(/[أإآٱٲٳ]/g, 'ا').replace(/[ىئ]/g, 'ي').replace(/ؤ/g, 'و');
  s = s.replace(/ة/g, 'ه');
  s = s.replace(/[٠-٩]/g, d => AR_DIGITS.indexOf(d));
  s = s.replace(/[۰-۹]/g, d => PERSIAN_DIGITS.indexOf(d));
  s = s.replace(/[^\p{L}\p{N}\s]/gu, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

/* كلمات وظيفية مالهاش وزن في المطابقة */
const STOP = new Set(`
ايه اي ايش ايهو هو هي هما انا انت انتي انتم احنا احنه ازاي ازاى ازايش كيف ليه ليش لماذا
من في على علي عن الى الي عند عندي عندك عندكم مع من غير ولا او و ف ب ل ك د
هو ده دي دا ديه دول هذ1 هذه ذلك تلك اللي اللى اللي
ممكن ياريت لو اذا ان انا كان كانت يكون بتكون بقي بقى كده كدا برضو برضه طيب تمام ماشي
عليا عليكي عليه عليها فين وين امتي متي ايه؟ كذلك ايضا كذلك بس كمان جدا اوي قوي خالص
جزء حاجه حاجة شي شيء بتاع بتاعة بتاعتي
`.split(/\s+/).filter(Boolean));

const PREFIX = ['وال', 'بال', 'كال', 'فال', 'لل', 'ال', 'و', 'ف', 'ب', 'ل', 'ك'];
const SUFFIX = ['ها', 'هم', 'هن', 'كم', 'كن', 'نا', 'ات', 'ين', 'ون', 'يه', 'ك', 'ه', 'ي'];

/* تجذيع خفيف: بيشيل السوابق واللواحق اللي مش بتغيّر المعنى */
export function stem(w) {
  let t = w;
  for (let pass = 0; pass < 2; pass++) {
    let changed = false;
    for (const p of PREFIX) {
      if (t.length - p.length >= 3 && t.startsWith(p)) { t = t.slice(p.length); changed = true; break; }
    }
    for (const s of SUFFIX) {
      if (t.length - s.length >= 3 && t.endsWith(s)) { t = t.slice(0, -s.length); changed = true; break; }
    }
    if (!changed) break;
  }
  return t;
}

export function tokenize(text) {
  const n = normalize(text);
  if (!n) return [];
  return n.split(' ').filter(w => w.length > 1 && !STOP.has(w));
}

/* ===================== 2. تسامح مع الغلط المطبعي ===================== */

function editDistanceAtMost1(a, b) {
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0, j = 0, diff = 0;
  while (i < la && j < lb) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diff > 1) return false;
    if (la > lb) i++;
    else if (lb > la) j++;
    else { i++; j++; }
  }
  return diff + (la - i) + (lb - j) <= 1;
}

function trigrams(s) {
  const out = [];
  const p = '  ' + s + '  ';
  for (let i = 0; i < p.length - 2; i++) out.push(p.slice(i, i + 3));
  return out;
}

function trigramSim(a, b) {
  const A = trigrams(a), B = trigrams(b);
  if (!A.length || !B.length) return 0;
  const m = new Map();
  A.forEach(g => m.set(g, (m.get(g) || 0) + 1));
  let hit = 0;
  B.forEach(g => { const c = m.get(g); if (c) { hit++; m.set(g, c - 1); } });
  return (2 * hit) / (A.length + B.length);
}

/* تشابه الحروف (4-جرام) — بيتحمل اختلاف الصياغة وترتيب الكلام */
function ngrams(s, n = 4) {
  const p = ' ' + s.replace(/\s+/g, ' ') + ' ';
  const out = [];
  for (let i = 0; i < p.length - n + 1; i++) out.push(p.slice(i, i + n));
  return out;
}
function cosineGram(a, b) {
  const A = ngrams(a), B = ngrams(b);
  if (!A.length || !B.length) return 0;
  const m = new Map();
  A.forEach(g => m.set(g, (m.get(g) || 0) + 1));
  let dot = 0, na = 0, nb = 0;
  m.forEach(c => { na += c * c; });
  const m2 = new Map();
  B.forEach(g => m2.set(g, (m2.get(g) || 0) + 1));
  m2.forEach((c, g) => { nb += c * c; const x = m.get(g); if (x) dot += x * c; });
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

/* ========================== 3. بناء الفهرس ========================== */

const FIELD_WEIGHT = { title: 3.2, key: 2.4, tag: 1.6, cat: 1.1 };

function addTerms(vec, text, weight, factor = 1) {
  tokenize(text).forEach(w => {
    const s = stem(w);
    for (const t of new Set([w, s])) {
      if (!t || t.length < 2) continue;
      vec.set(t, Math.max(vec.get(t) || 0, weight * factor));
    }
  });
}

const stripAl = s => s.split(' ').map(w => w.replace(/^ال/, '')).join(' ').trim();
const uniqPhrases = list => {
  const out = [];
  const seen = new Set();
  list.forEach(p => {
    [p, stripAl(p)].forEach(v => { if (v.length >= 6 && !seen.has(v)) { seen.add(v); out.push(v); } });
  });
  return out;
};

export function buildIndex(kb) {
  const entries = kb.map(e => {
    const vec = new Map();
    addTerms(vec, e.t || '', FIELD_WEIGHT.title);
    (e.k || []).forEach(k => addTerms(vec, k, FIELD_WEIGHT.key));
    (e.tag || []).forEach(t => addTerms(vec, t, FIELD_WEIGHT.tag));
    addTerms(vec, e.cat || '', FIELD_WEIGHT.cat);
    const phrases = uniqPhrases((e.k || []).map(normalize).filter(p => p.length >= 6));
    // أمثلة أسئلة حقيقية لكل موضوع: أقوى وسيلة لمطابقة الصياغات المختلفة
    const examples = (e.q || []).map(normalize).filter(x => x.length >= 8);
    return { ...e, vec, phrases, examples, mag: 1 + 0.18 * Math.log(1 + vec.size) };
  });

  const df = new Map();
  entries.forEach(e => e.vec.forEach((_, term) => df.set(term, (df.get(term) || 0) + 1)));
  const N = entries.length;
  const idf = term => Math.log(1 + N / (1 + (df.get(term) || 0)));

  const byTag = new Map();
  entries.forEach(e => (e.tag || []).forEach(t => {
    if (!byTag.has(t)) byTag.set(t, []);
    byTag.get(t).push(e.id);
  }));

  const byId = new Map(entries.map(e => [e.id, e]));
  return { entries, idf, byTag, byId, N };
}

/* ============================ 4. النوايا ============================ */

export const INTENTS = [
  { id: 'install', tag: 'install', re: /(نزل|تنزيل|تحميل|احمل|حمل|تثبيت|ثبت|اسطب|install|download|apk|setup|zip)/ },
  { id: 'problem', tag: 'problem', re: /(مش بيفتح|مش شغال|مش راضي|واقف|بيهنج|هنج|باظ|عطل|خطا|خطأ|ايرور|error|باج|bug|مش بيحمل|مش بيظهر|مش بيشتغل|مش بيدخل|مش بيفتح|مقفول|بيكرش|كرش|بطيء|بطيئ|تقيل|بيعلق)/ },
  { id: 'account', tag: 'account', re: /(حساب|اكاونت|account|باسورد|باسوورد|password|كلمه المرور|كلمه السر|نسيت|تسجيل|دخول|login|مزامن|sync|خروج)/ },
  { id: 'money', tag: 'free', re: /(فلوس|بفلوس|مدفوع|اشتراك|price|سعر|تكلفه|مجاني|مجانا|مجانى|ببلاش|دفع)/ },
  { id: 'content', tag: 'library', re: /(مكتبه|ملخص|ملخصات|كتاب|كتب|امتحانات السنين|نماذج|مراجعه|قناه|قنوات|تلخيص)/ },
  { id: 'feature', tag: 'feature', re: /(ميزه|ميزات|فايده|بيعمل ايه|بيشتغل ازاي|ازاي بيعمل|شرح)/ },
  { id: 'study', tag: 'study', re: /(اذاكر|مذاكره|تنظيم|خطه|مراجعه|مش عارف ابدا|مضغوط|متوتر|قلقان|تعبان)/ },
  { id: 'greet', tag: null, re: /^(السلام عليكم|سلام|هاي|هلا|اهلا|اهلين|صباح الخير|مساء الخير|ازيك|اخبارك|عامل ايه|hello|hi)\b/ },
  { id: 'thanks', tag: null, re: /(شكرا|متشكر|تسلم|جزاك الله|ميرسي|thanks)/ },
  { id: 'who', tag: null, re: /(مين انت|انت مين|اسمك ايه|انت بوت|بتعمل ايه|انت مين يا|انت ايه)/ },
  { id: 'contact', tag: 'contact', re: /(اكلم مين|اتواصل|تواصل|شكوي|شكوى|اقتراح|ابلغ|ابلغ عن|بلغ عن|مشكله في الموقع|دعم)/ },
];

function detectIntents(nq) {
  const hit = [];
  for (const it of INTENTS) if (it.re.test(nq)) hit.push(it);
  return hit;
}


/* قاموس مرادفات: بيوسّع السؤال بكلمات من نفس المعنى (عامية ← فصحى/مصطلح التطبيق) */
const SYNONYMS = {
  'اتوقف': ['مشكلة', 'بيفتح'], 'اوقف': ['مشكلة', 'بيفتح'], 'بيكرش': ['مشكلة', 'بيفتح'], 'كرش': ['مشكلة'],
  'بقفل': ['بيقفل', 'مشكلة'], 'يقفل': ['بيقفل', 'مشكلة'], 'اغلق': ['بيقفل'],
  'اذونات': ['اذن', 'اشعارات'], 'صلاحيات': ['اذن'], 'اذن': ['اشعارات'],
  'اثبت': ['تثبيت'], 'اسطب': ['تثبيت'], 'تنصيب': ['تثبيت'], 'نصب': ['تثبيت'], 'بتثبت': ['تثبيت'], 'يتثبت': ['تثبيت'], 'مثبت': ['تثبيت'],
  'نزل': ['تحميل'], 'انزل': ['تحميل'], 'احمل': ['تحميل'], 'حمل': ['تحميل'], 'بتنزيل': ['تحميل'], 'بينزل': ['تحميل'],
  'ابك': ['تطبيق'], 'برنامج': ['تطبيق'], 'ابليكيشن': ['تطبيق'], 'ابلكيشن': ['تطبيق'],
  'موبايل': ['اندرويد'], 'تليفون': ['اندرويد'], 'هاتف': ['اندرويد'], 'جوال': ['اندرويد'],
  'كمبيوتر': ['ويندوز'], 'لابتوب': ['ويندوز'], 'بي': ['ويندوز'],
  'مساحه': ['حجم', 'بطيء'], 'حجم': ['مساحه'],
  'اسرع': ['بطيء', 'سرعة'], 'سرعة': ['بطيء'], 'بطء': ['بطيء'], 'بطيئ': ['بطيء'],
  'اختفى': ['مش موجود'], 'ضاع': ['مش موجود'], 'ضاعت': ['مش موجود'], 'مش': ['مشكلة'],
  'باسورد': ['كلمة المرور'], 'سيكريت': ['كلمة المرور'], 'باسوورد': ['كلمة المرور'],
  'اشعار': ['اشعارات'], 'تنبيه': ['اشعارات'], 'تنبيهات': ['اشعارات'], 'نوتيفيكيشن': ['اشعارات'], 'بتنبيه': ['اشعارات'],
  'مراجعه': ['مراجعة', 'ملخصات'], 'مراجعة': ['ملخصات'], 'تلخيص': ['ملخصات'],
  'ملخص': ['ملخصات'], 'مذكره': ['ملخصات'], 'مذكرة': ['ملخصات'],
  'كتاب': ['كتب'], 'بي': ['كتب'],
  'حصه': ['درس'], 'محاضره': ['درس'], 'محاضرة': ['درس'],
  'امتحان': ['امتحانات'], 'اختبار': ['امتحانات'], 'فاينل': ['امتحانات'],
  'درجه': ['درجات'], 'درجة': ['درجات'], 'نتيجه': ['درجات'], 'نتيجة': ['درجات'], 'معدل': ['درجات'],
  'مستوايا': ['مستوى', 'درجات'], 'مستواي': ['مستوى', 'درجات'], 'مستوي': ['مستوى'],
  'لغه': ['لغة'], 'انجلش': ['انجليزي'], 'english': ['انجليزي'],
  'مجانا': ['مجاني'], 'ببلاش': ['مجاني'], 'فلوس': ['مجاني', 'بفلوس'], 'اشتراك': ['بفلوس'],
  'جهازين': ['مزامنة'], 'تليفونين': ['مزامنة'], 'تابلت': ['مزامنة'],
  'مطور': ['تواصل'], 'صاحب': ['تواصل'], 'شكوي': ['تواصل'], 'اقترح': ['تواصل'],
  'منين': [], 'امتي': ['وقت'],
};

/* ============================ 5. الترتيب ============================ */

function matchQuality(qterm, entry) {
  if (entry.vec.has(qterm)) return 1;
  const sq = stem(qterm);
  if (entry.vec.has(sq)) return 0.95;
  let best = 0;
  for (const term of entry.vec.keys()) {
    if (term.length < 4 || qterm.length < 4) continue;
    if (term.startsWith(qterm) || qterm.startsWith(term)) { best = Math.max(best, 0.8); continue; }
    if (qterm.length >= 5 && term.length >= 5) {
      if (Math.abs(term.length - qterm.length) <= 2 && editDistanceAtMost1(term, qterm)) { best = Math.max(best, 0.72); continue; }
      if (qterm.length >= 6) {
        const sim = trigramSim(term, qterm);
        if (sim >= 0.62) best = Math.max(best, 0.6 * sim + 0.2);
      }
    }
  }
  return best;
}

export function rank(index, query) {
  const nq = normalize(query);
  const base = tokenize(query);
  const expanded = [];
  base.forEach(w => {
    expanded.push(w);
    const syn = SYNONYMS[w] || SYNONYMS[stem(w)];
    if (syn) syn.forEach(x => expanded.push(x));
  });
  const qt = [...new Set(expanded)];
  if (!qt.length) return [];
  const nqAl = stripAl(nq);
  const intents = detectIntents(nq);
  const intentTags = new Set(intents.map(i => i.tag).filter(Boolean));

  const totalIdf = qt.reduce((a, q) => a + index.idf(q), 0) || 1;
  const scored = index.entries.map(e => {
    let score = 0;
    let matchedIdf = 0;
    for (const q of qt) {
      const ql = index.idf(q);
      const quality = matchQuality(q, e);
      if (quality > 0) { score += ql * quality; if (quality >= 0.6) matchedIdf += ql; }
    }
    const coverage = matchedIdf / totalIdf;
    // مكافأة العبارة الكاملة: «ازاي انزل التطبيق» فيها «انزل التطبيق»
    for (const p of e.phrases) {
      if (nq.includes(p) || nqAl.includes(p)) score += 2.6 * (p.split(' ').length);
    }
    // تشابه مع أمثلة الأسئلة: تغطية كلمات + تشابه حروف
    for (const ex of e.examples || []) {
      const exT = [...new Set(tokenize(ex))];
      if (!exT.length) continue;
      let hit = 0, tot = 0;
      for (const t of exT) {
        const w = index.idf(t);
        tot += w;
        if (qt.some(q => q === t || stem(q) === stem(t) || (q.length > 3 && t.length > 3 && (q.startsWith(t) || t.startsWith(q))))) hit += w;
      }
      const cover = tot ? hit / tot : 0;
      if (cover < 0.34) continue;
      const gram = cosineGram(nq, ex);
      if (cover >= 0.55 || gram >= 0.45) score += 2.4 * cover + 2.2 * Math.max(0, gram - 0.3);
    }

    // تطابق العنوان بالكامل
    const nt = normalize(e.t || '');
    if (nt && (nq === nt || nq.includes(nt))) score += 3.4;
    // نية السؤال بترجّح الإدخال اللي من نفس النوع
    if (intentTags.size && (e.tag || []).some(t => intentTags.has(t))) score += 1.15;
    return { entry: e, score: score / e.mag, coverage };
  });

  return scored.filter(s => s.score > 0.35).sort((a, b) => b.score - a.score);
}

/* ======================= 6. تجميع الرد ======================= */

export const THRESHOLD = 1.35;
export const MIN_COVERAGE = 0.3;

function chipsFor(index, entry, limit = 3) {
  const out = [];
  const seen = new Set([entry.id]);
  (entry.n || []).forEach(id => {
    const e = index.byId.get(id);
    if (e && !seen.has(id)) { seen.add(id); out.push({ id: e.id, title: e.t }); }
  });
  if (out.length < limit) {
    // أقرب المواضيع بنفس الوسم
    const pool = [];
    index.entries.forEach(e => {
      if (seen.has(e.id)) return;
      const shared = (e.tag || []).filter(t => (entry.tag || []).includes(t)).length;
      if (shared) pool.push({ e, shared });
    });
    pool.sort((a, b) => b.shared - a.shared);
    pool.slice(0, limit - out.length).forEach(p => { seen.add(p.e.id); out.push({ id: p.e.id, title: p.e.t }); });
  }
  return out.slice(0, limit);
}

const GENERIC_CHIPS = [
  { id: 'install-android', title: 'تنزيل التطبيق' },
  { id: 'library-what', title: 'المكتبة' },
  { id: 'daily-questions', title: 'أسئلة اليوم' },
  { id: 'account-sync', title: 'الحساب والمزامنة' },
];

export function createBot(kb, options = {}) {
  const index = buildIndex(kb);
  const threshold = options.threshold || THRESHOLD;
  const minCoverage = options.minCoverage != null ? options.minCoverage : MIN_COVERAGE;
  const ai = options.ai || null;

  function replyById(id, ctx = {}) {
    const e = index.byId.get(id);
    if (!e) return notFound(index, ctx);
    return shape(index, e, { score: 99, via: 'id' }, ctx);
  }

  function shape(index, entry, meta, ctx) {
    let text = entry.a || entry.t;
    if (ctx.mode === 'steps' && entry.s) text = entry.s;
    const chips = chipsFor(index, entry);
    return {
      text,
      chips,
      entryId: entry.id,
      title: entry.t,
      tab: entry.tab || null,
      link: entry.link || null,
      score: meta.score,
      confident: true,
      via: meta.via,
    };
  }

  function notFound(index, ctx = {}) {
    const top = (ctx.suggestions || []).slice(0, 3);
    const chips = top.length ? top : GENERIC_CHIPS;
    return {
      text: 'مش متأكد إني فهمت قصدك بالظبط، ومش هخمّن.\n'
        + 'تقصد أي حاجة من دول؟ اختار واحدة وأنا أجاوبك بالتفصيل، أو اكتب سؤالك بطريقة تانية.',
      chips,
      entryId: null,
      confident: false,
      via: 'fallback',
    };
  }

  function answer(query, ctx = {}) {
    const nq = normalize(query);
    if (!nq) {
      return {
        text: 'أهلًا بيك في جدولي بلس 👋\nأنا مساعد التطبيق: اسألني عن أي حاجة — التنزيل والتثبيت، المكتبة والملخصات، أسئلة اليوم، الحساب والمزامنة، أو أي مشكلة بتقابلك.',
        chips: GENERIC_CHIPS,
        entryId: 'greet',
        confident: true,
        via: 'greet',
      };
    }

    const intents = detectIntents(nq);
    if (intents.some(i => i.id === 'greet') && nq.split(' ').length <= 3) {
      return {
        text: 'وعليكم السلام 👋\nأنا مساعد جدولي بلس. اسألني عن التنزيل، المكتبة، الملخصات، أسئلة اليوم، الحساب، أو أي مشكلة في التطبيق.',
        chips: GENERIC_CHIPS,
        entryId: 'greet',
        confident: true,
        via: 'greet',
      };
    }
    if (intents.some(i => i.id === 'thanks') && nq.split(' ').length <= 4) {
      return {
        text: 'العفو 🙌 لو احتجت أي حاجة تانية في التطبيق أنا هنا.',
        chips: GENERIC_CHIPS,
        entryId: 'thanks',
        confident: true,
        via: 'thanks',
      };
    }
    if (intents.some(i => i.id === 'who')) {
      const e = index.byId.get('about-bot');
      if (e) return shape(index, e, { score: 99, via: 'who' }, ctx);
    }

    const ranked = rank(index, query);
    const top = ranked[0];
    const sure = top && top.score >= threshold && (top.coverage >= minCoverage || top.score >= 5);
    if (sure) {
      const best = ranked[0];
      const second = ranked[1];
      // لو في تعادل قريب بين إدخالين، بنعرض التاني كاقتراح بدل ما نخمّن
      const out = shape(index, best.entry, { score: best.score, via: 'match' }, ctx);
      if (second && second.score > best.score * 0.82 && second.entry.id !== best.entry.id) {
        const exists = out.chips.some(c => c.id === second.entry.id);
        if (!exists) out.chips = [{ id: second.entry.id, title: second.entry.t }, ...out.chips].slice(0, 3);
      }
      return out;
    }

    const suggestions = ranked.slice(0, 3).map(r => ({ id: r.entry.id, title: r.entry.t }));
    return notFound(index, { ...ctx, suggestions });
  }

  return { answer, replyById, index, ai, threshold, aiMinScore: options.aiMinScore || 2.6 };
}

/* ============= 7. مساعد اختياري بنموذج مجاني (اختياري تمامًا) ============= */
/* لو اتظبط aiCall (Cloudflare Workers AI أو أي API مجاني)، بنستخدمه لما المطابقة
   تكون واطية. بياخد أفضل ٥ إدخالات من القاعدة كمرجع، وممنوع يخترع. */
export async function answerWithAI(bot, aiCall, query, ctx = {}) {
  const base = bot.answer(query, ctx);
  if (!aiCall) return base;
  // النموذج بيتنادى في الحالتين: لما المحرّك مش واثق، أو لما الثقة في النص الأوسط
  // (مطابقة ممكن تكون غلط) — وده اللي بيقلل الإجابات الغلط.
  const gray = !base.confident || (base.score || 0) < (bot.aiMinScore || 2.6);
  if (!gray) return base;
  const ranked = rank(bot.index, query).slice(0, 5);
  const context = ranked.map(r => `• ${r.entry.t}: ${r.entry.a}`).join('\n');
  try {
    const text = await aiCall({ question: query, context });
    if (!text || !text.trim()) return base;
    return { ...base, text: text.trim(), via: 'ai', confident: true };
  } catch (e) {
    return base;
  }
}
