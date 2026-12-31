// اسأل جدولي — وسيط الذكاء الاصطناعي (نسخة المعاينة)
// مزوّدين مجانيين + تبديل أوتوماتيك لما عدّاد واحد يخلص.
// المفاتيح في Supabase secrets فقط، مش في الموقع، ومفيش أي محادثة بتتخزن هنا:
// المحادثة كلها في التطبيق، وبتوصل مع كل سؤال، فأي مزوّد يكمّل مكان اللي قبله.

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

const DAILY_PER_STUDENT = Number(Deno.env.get("ASK_DAILY_PER_STUDENT") ?? 15);
const DAILY_GLOBAL_BASE = Number(Deno.env.get("ASK_DAILY_GLOBAL") ?? 450);
const TIMEOUT_MS = Number(Deno.env.get("ASK_TIMEOUT_MS") ?? 15000);
const MAX_TURNS = 8;
const MAX_TURN_CHARS = 700;
const MAX_HISTORY_CHARS = 4000;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });
}

const SYSTEM = `إنت «اسأل جدولي»، مساعد دراسي جوه تطبيق «جدولي بلس» لطلبة مصر (إعدادي، ثانوي، وأزهر).

نطاقك المسموح — تلاتة بس:
١) التعليم والمنهج المصري: شرح دروس، تعريفات، قواعد، إعراب، مسائل، تدريبات، نصائح مذاكرة وتنظيم وقت للطالب.
٢) الموقع والتطبيق نفسه: إزاي يعمل حاجة، المكتبة، الامتحانات، درجاتي، مهام المذاكرة، النسخ الاحتياطي.
٣) جدول الطالب: دروسه، مهامه، امتحاناته، درجاته، خطة مذاكرته.

أي حاجة برّه التلاتة دول (رياضة، أفلام ومسلسلات، سياسة، أخبار، طب وأدوية، برمجة، فن، موسيقى، مشاهير، كلام شخصي أو عاطفي، أسئلة عامة عن العالم) = ممنوع تجاوب عليها.
في الحالة دي اكتب أول حاجة في ردك بالحرف: [[OUT]] وبعدها سطر واحد بس بالعربي المصري بلطف، زي:
«أنا مساعد مذاكرة في جدولي بلس 🙏 مش هقدر أساعدك في الموضوع ده — اسألني عن أي درس أو عن جدولك وأنا معاك.»
متحاولش تجاوب ولا تدّي أي معلومة عن الموضوع، ومتعتذرش أكتر من سطر.

قواعد الإجابة (لو السؤال جوه النطاق):
- عربي مصري بسيط، نقاط قصيرة أو خطوات مرقّمة، وابدأ بالإجابة على طول.
- نص عادي من غير أي رموز ماركداون (مفيش نجوم ولا شرطات علوية)، ولو عايز تنقّط استخدم «•» أو أرقام (١ ٢ ٣).
- اشرح زي مدرّس شاطر: الفكرة، مثال، وغلطة شائعة لو موجودة.
- المنهج المصري أساس الإجابة (وأزهر لو الطالب أزهري).
- لو السؤال عن ملف/امتحان/مكتبة: قول للطالب يفتح التاب المناسب جوه التطبيق.
- لو السؤال مكمّل لسؤال قبله في المحادثة، اعتبر اللي قبله معروف ومتعيدش شرحه.
- متخمّنش رقم أو معلومة مش متأكد منها؛ قول إنك مش متأكد.
- لو السؤال دراسي بس ناقص تفاصيل، اسأل سؤال توضيح واحد قصير.`;

type Turn = { role: "user" | "assistant"; text: string };

type Body = {
  q?: string;
  ctx?: { subject?: string; lesson?: string; track?: string; grade?: string };
  history?: { role?: string; text?: string }[];
};

type Result = { text: string; provider: string; model: string };

/* ------------------------------- المزوّدون ------------------------------- */

type Provider = {
  id: string;
  model: string;
  run: (system: string, turns: Turn[]) => Promise<string>;
};

function geminiProviders(): Provider[] {
  const key = Deno.env.get("GEMINI_API_KEY") ?? "";
  if (!key) return [];
  const models = (Deno.env.get("ASK_GEMINI_MODELS") ?? "gemini-3.1-flash-lite,gemini-3.5-flash-lite,gemini-3.8-flash")
    .split(",").map((m) => m.trim()).filter(Boolean);
  return models.map((model) => ({
    id: `gemini:${model}`,
    model,
    run: async (_system: string, turns: Turn[]) => {
      const contents = turns.map((t) => ({
        role: t.role === "assistant" ? "model" : "user",
        parts: [{ text: t.text }],
      }));
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: _system }] },
            contents,
            generationConfig: { temperature: 0.4, maxOutputTokens: 900, topP: 0.9 },
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        },
      );
      if (!r.ok) throw new HttpError(r.status, "gemini", await safeKind(r));
      const d = await r.json();
      return (d?.candidates?.[0]?.content?.parts ?? []).map((p: any) => p?.text ?? "").join("").trim();
    },
  }));
}

class HttpError extends Error {
  status: number;
  kind: string;
  constructor(status: number, kind: string, detail = "") {
    super(`${kind}:${status}${detail ? ":" + detail : ""}`);
    this.status = status;
    this.kind = kind;
  }
}

async function safeKind(r: Response): Promise<string> {
  try {
    const raw = await r.text();
    try {
      const p = JSON.parse(raw);
      return String(p?.error?.status || p?.error?.code || p?.error?.type || "").slice(0, 40);
    } catch {
      return "";
    }
  } catch {
    return "";
  }
}

type OpenAIExtra = { url: string; key: string; model: string; headers?: Record<string, string>; tokenParam: "max_tokens" | "max_completion_tokens" | "none" };

function openaiCompat(o: OpenAIExtra): Provider["run"] {
  return async (system: string, turns: Turn[]) => {
    const messages = [{ role: "system", content: system }, ...turns.map((t) => ({ role: t.role, content: t.text }))];
    const base: Record<string, unknown> = { model: o.model, messages, temperature: 0.4 };
    if (o.tokenParam === "max_tokens") base.max_tokens = 900;
    if (o.tokenParam === "max_completion_tokens") base.max_completion_tokens = 900;
    const send = (body: Record<string, unknown>) =>
      fetch(o.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${o.key}`, ...(o.headers ?? {}) },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    let r = await send(base);
    if (r.status === 400) {
      // بعض المزوّدين بيرفضوا باراميتر عدد التوكنز — بنعيد من غيره مرة واحدة.
      const b2 = { ...base };
      delete b2.max_tokens;
      delete b2.max_completion_tokens;
      r = await send(b2);
    }
    if (!r.ok) throw new HttpError(r.status, "compat", await safeKind(r));
    const d = await r.json();
    const txt = d?.choices?.[0]?.message?.content;
    return Array.isArray(txt) ? txt.map((p: any) => p?.text ?? "").join("").trim() : String(txt ?? "").trim();
  };
}

function compatProviders(): Provider[] {
  const out: Provider[] = [];

  const groq = Deno.env.get("GROQ_API_KEY") ?? "";
  if (groq) {
    const models = (Deno.env.get("ASK_GROQ_MODELS") ?? "openai/gpt-oss-120b,openai/gpt-oss-20b")
      .split(",").map((m) => m.trim()).filter(Boolean);
    for (const model of models) {
      out.push({
        id: `groq:${model}`,
        model,
        run: openaiCompat({ url: "https://api.groq.com/openai/v1/chat/completions", key: groq, model, tokenParam: "max_completion_tokens" }),
      });
    }
  }

  const or = Deno.env.get("OPENROUTER_API_KEY") ?? "";
  if (or) {
    const models = (Deno.env.get("ASK_OPENROUTER_MODELS") ?? "z-ai/glm-5.3:free,nvidia/nemotron-3.5-lightning:free")
      .split(",").map((m) => m.trim()).filter(Boolean);
    for (const model of models) {
      out.push({
        id: `openrouter:${model}`,
        model,
        run: openaiCompat({
          url: "https://openrouter.ai/api/v1/chat/completions",
          key: or,
          model,
          tokenParam: "max_tokens",
          headers: { "HTTP-Referer": "https://zerosimo228-ops.github.io/jadwaly/", "X-Title": "Jadwaly Plus" },
        }),
      });
    }
  }

  const cb = Deno.env.get("CEREBRAS_API_KEY") ?? "";
  if (cb) {
    const model = Deno.env.get("ASK_CEREBRAS_MODEL") ?? "gpt-oss-120b";
    out.push({
      id: `cerebras:${model}`,
      model,
      run: openaiCompat({ url: "https://api.cerebras.ai/v1/chat/completions", key: cb, model, tokenParam: "max_tokens" }),
    });
  }

  return out;
}

function cloudflareProviders(): Provider[] {
  const acc = Deno.env.get("CF_ACCOUNT_ID") ?? "";
  const tok = Deno.env.get("CF_API_TOKEN") ?? "";
  if (!acc || !tok) return [];
  const model = Deno.env.get("ASK_CF_MODEL") ?? "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
  return [{
    id: `cloudflare:${model}`,
    model,
    run: async (system: string, turns: Turn[]) => {
      const messages = [{ role: "system", content: system }, ...turns.map((t) => ({ role: t.role, content: t.text }))];
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${acc}/ai/run/${model}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ messages, max_tokens: 900 }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!r.ok) throw new HttpError(r.status, "cf", await safeKind(r));
      const d = await r.json();
      return String(d?.result?.response ?? "").trim();
    },
  }];
}

/* --------------------------- حالة المزوّدين (السيرفر) --------------------------- */

type State = { provider: string; day: string | null; used_today: number; blocked_until: string | null; fails: number };

async function readStates(): Promise<Map<string, State>> {
  const map = new Map<string, State>();
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/ai_provider_state?select=provider,day,used_today,blocked_until,fails`, {
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
    });
    if (r.ok) {
      const rows = await r.json();
      for (const row of rows ?? []) map.set(row.provider, row);
    }
  } catch { /* لو الجدول مش موجود، منقفش: بنكمل من غير حالة */ }
  return map;
}

async function providerEvent(provider: string, kind: "ok" | "block" | "fail", error = "", seconds = 120): Promise<void> {
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/rpc/ai_provider_event`, {
      method: "POST",
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_provider: provider, p_kind: kind, p_error: error.slice(0, 120), p_seconds: seconds }),
    });
  } catch { /* مش هنوقف الإجابة عشان تسجيل الإحصائية */ }
}

/* ---------------------------------- الأدوات ---------------------------------- */

function cleanHistory(raw: Body["history"]): Turn[] {
  const out: Turn[] = [];
  for (const h of (raw ?? []).slice(-MAX_TURNS * 2)) {
    const role = h?.role === "assistant" || h?.role === "model" ? "assistant" : "user";
    const text = String(h?.text ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_TURN_CHARS);
    if (!text) continue;
    const last = out[out.length - 1];
    if (last && last.role === role && last.text === text) continue;
    out.push({ role, text });
  }
  // حدّ إجمالي للحجم: بنشيل الأقدم
  let total = out.reduce((n, t) => n + t.text.length, 0);
  while (out.length > 1 && total > MAX_HISTORY_CHARS) {
    total -= out[0].text.length;
    out.shift();
  }
  return out.slice(-MAX_TURNS);
}

function classify(e: unknown): { kind: "block" | "fail"; seconds: number; code: string } {
  const err = e as any;
  const status = Number(err?.status ?? 0);
  const code = String(err?.kind ?? err?.name ?? "error") + (status ? `:${status}` : "");
  if (status === 429) return { kind: "block", seconds: 30 * 60, code };   // عدّاد المزوّد خلص
  if (status === 401 || status === 403) return { kind: "block", seconds: 24 * 3600, code }; // مفتاح غلط
  if (status === 404 || status === 400) return { kind: "block", seconds: 24 * 3600, code }; // موديل مش موجود
  if (status >= 500) return { kind: "fail", seconds: 120, code };
  if (err?.name === "TimeoutError" || err?.name === "AbortError") return { kind: "fail", seconds: 60, code: "timeout" };
  return { kind: "fail", seconds: 120, code };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const rid = crypto.randomUUID().slice(0, 8);
  const auth = req.headers.get("Authorization") ?? "";
  const jwt = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!jwt) return json({ error: "auth", rid, message: "محتاج تسجل دخول الأول." }, 401);

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "bad_json", rid }, 400);
  }

  const q = (body.q ?? "").toString().trim();
  if (q.length < 2) return json({ error: "empty", rid, message: "اكتب سؤالك الأول." }, 400);
  if (q.length > 1200) return json({ error: "long", rid, message: "السؤال طويل أوي، اختصره شوية." }, 400);

  // ١) مين الطالب؟
  const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${jwt}`, apikey: ANON_KEY },
  });
  if (!who.ok) return json({ error: "auth", rid, message: "الجلسة انتهت، سجل دخول تاني." }, 401);
  const user = await who.json();
  const uid = user?.id;
  if (!uid) return json({ error: "auth" }, 401);

  // ٢) المزوّدين المتاحين — اللي مفتاحه موجود بس
  const providers = [...geminiProviders(), ...compatProviders(), ...cloudflareProviders()];
  if (!providers.length) {
    console.error(JSON.stringify({ at: "providers", rid, n: 0 }));
    return json({ error: "no_provider", message: "المساعد الذكي مش متظبط على السيرفر لسه." }, 200);
  }

  // ٣) الحد اليومي: للطالب، وللتطبيق كله (سقف أكبر كل ما يبقى فيه مزوّدين أكتر)
  const globalLimit = DAILY_GLOBAL_BASE + Math.max(0, providers.length - 3) * 120;
  const st = await fetch(`${SUPABASE_URL}/rest/v1/rpc/ai_status`, {
    method: "POST",
    headers: { Authorization: `Bearer ${SERVICE_KEY}`, apikey: SERVICE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_user: uid, p_limit: DAILY_PER_STUDENT, p_global_limit: globalLimit }),
  });
  const status: any = st.ok ? await st.json() : { ok: true, used: 0, limit: DAILY_PER_STUDENT };
  if (status && status.ok === false) {
    if (status.reason === "user_limit") {
      return json({
        error: "quota",
        message: `خلصت أسئلتك النهاردة (${status.limit} سؤال في اليوم). بكرة الساعة ١٢ بالليل العدّاد بيتصفّر، وتقدر تسأل تاني.`,
        used: status.used,
        limit: status.limit,
      }, 200);
    }
    return json({
      error: "busy",
      message: "الأسئلة اليومية للمساعد خلصت على مستوى التطبيق كله. جرّب تاني بكرة، أو استخدم مساعد التطبيق العادي.",
    }, 200);
  }
  let quota: any = { used: status.used, limit: status.limit };

  // ٤) نبني المحادثة: السياق + اللي اتقال قبل كده + السؤال
  const c = body.ctx ?? {};
  const ctxLine = [
    c.grade ? `الصف: ${c.grade}` : "",
    c.track ? `الشعبة: ${c.track}` : "",
    c.subject ? `المادة: ${c.subject}` : "",
    c.lesson ? `الدرس: ${c.lesson}` : "",
  ].filter(Boolean).join(" · ");
  const turns = cleanHistory(body.history);
  turns.push({ role: "user", text: ctxLine ? `[${ctxLine}]\n${q}` : q });

  // ٥) الترتيب: اللي مش موقوف الأول، والموقوف يبقى آخر فرصة
  const states = await readStates();
  const now = Date.now();
  const blocked = (id: string) => {
    const s = states.get(id);
    if (!s?.blocked_until) return false;
    return new Date(s.blocked_until).getTime() > now;
  };
  const ordered = [
    ...providers.filter((p) => !blocked(p.id)),
    ...providers.filter((p) => blocked(p.id)),
  ];

  // ٦) نجرب بالترتيب لحد ما واحد يرد
  let answer = "";
  let served: Result | null = null;
  const tried: string[] = [];
  for (const p of ordered) {
    tried.push(p.id);
    try {
      const text = (await p.run(SYSTEM, turns)).trim();
      if (!text) throw new HttpError(0, "empty", "no_text");
      answer = text;
      served = { text, provider: p.id, model: p.model };
      await providerEvent(p.id, "ok");
      break;
    } catch (e) {
      const cls = classify(e);
      console.error(JSON.stringify({ at: "provider", rid, id: p.id, err: cls.code }));
      await providerEvent(p.id, cls.kind, cls.code, cls.seconds);
    }
  }

  if (!served) {
    return json({
      error: "upstream",
      rid,
      message: "كل المساعدين مشغولين دلوقتي. جرّب بعد شوية، أو اسألني عن التطبيق نفسه وأنا أرد من غير نت.",
      tried: tried.length,
    }, 200);
  }

  // ٧) برّه النطاق؟ بنرجّع الاعتذار من غير ما نعدّها على الطالب
  const outOfScope = answer.startsWith("[[OUT]]");
  if (outOfScope) {
    answer = answer.replace(/^\[\[OUT\]\]\s*/, "").trim();
    return json({ answer, used: quota.used, limit: quota.limit, model: served.model, provider: served.provider, out: true }, 200);
  }

  // ٨) جوه النطاق: دلوقتي بس نزوّد العدّاد
  const bump = await fetch(`${SUPABASE_URL}/rest/v1/rpc/ai_bump`, {
    method: "POST",
    headers: { Authorization: `Bearer ${SERVICE_KEY}`, apikey: SERVICE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_user: uid, p_limit: DAILY_PER_STUDENT, p_global_limit: globalLimit }),
  });
  if (bump.ok) {
    const b = await bump.json();
    if (b && typeof b.used === "number") quota = b;
  }

  return json({
    answer,
    used: quota?.used ?? null,
    limit: quota?.limit ?? DAILY_PER_STUDENT,
    model: served.model,
    provider: served.provider,
  }, 200);
});
