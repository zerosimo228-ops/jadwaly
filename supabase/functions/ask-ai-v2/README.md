# ask-ai-v2 — المساعد الذكي لـ «اسأل جدولي» (نسخة المعاينة)

الدالة دي هي اللي بترد على الأسئلة اللي قاموس التطبيق المحلي (`ask/kb.json` + بوت البانل) مش عارفها.
شغالة على **المعاينة بس** دلوقتي: `preview/app.html` بينادي عليها من `preview/js/ask-ai.js`.
النسخة المنشورة (`ask-ai`) لسه زي ما هي، والتطبيق المنشور (`index.html`) لسه مالوش أي نداء ذكاء اصطناعي.

## إيه اللي بتعمله

1. **مزوّدين مجانيين بالترتيب + تبديل أوتوماتيك.** كل مزوّد مفتاحه موجود في secrets بيتحط في القايمة.
   أول ما مزوّد يرجع `429` (عدّاده خلص) بيتوقف ٣٠ دقيقة والسؤال بيروح للي بعده،
   ولو مفتاحه غلط أو الموديل مش موجود بيتوقف يوم كامل. العدّاد اليومي للتطبيق كله بيكبر
   تلقائيًا كل ما يبقى فيه مزوّدين أكتر، يعني السقف بقى مجموع المزوّدين مش واحد.
2. **المحادثة في التطبيق مش عند المزوّد.** العميل بيخزن المحادثة في `localStorage`
   (`jadwaly_ai_chat_v1`، لكل حساب لوحده) وبيبعت آخر ٨ تبادلات مع كل سؤال.
   السيرفر مبيسجلش ولا بيخزن أي كلام من الطالب، فأي مزوّد يكمّل مكان اللي قبله.
3. **الذكاء الاصطناعي مش بيشتغل غير لما المحلي ميعرفش.** أسئلة التطبيق نفسه
   (إزاي أضيف درس، درجاتي، جدولي) بتتجاوب محليًا من غير أي مفتاح ولا عدّاد.

## المزوّدون

| المزوّد | المفتاح (secret) | الموديل الافتراضي |
| --- | --- | --- |
| Gemini (٣ موديلات، كل واحد عدّاد لوحده) | `GEMINI_API_KEY` | `gemini-3.1-flash-lite` → `gemini-3.5-flash-lite` → `gemini-3.8-flash` |
| Groq | `GROQ_API_KEY` | `openai/gpt-oss-120b` → `openai/gpt-oss-20b` |
| OpenRouter (موديلات مجانية) | `OPENROUTER_API_KEY` | `z-ai/glm-5.3:free` → `nvidia/nemotron-3.5-lightning:free` |
| Cerebras | `CEREBRAS_API_KEY` | `gpt-oss-120b` |
| Cloudflare Workers AI | `CF_ACCOUNT_ID` + `CF_API_TOKEN` | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` |

المزوّد اللي مفتاحه مش موجود بيتخطّى من غير أي خطأ. تقدر تغيّر الموديلات من
`ASK_GEMINI_MODELS` / `ASK_GROQ_MODELS` / `ASK_OPENROUTER_MODELS` / `ASK_CEREBRAS_MODEL` / `ASK_CF_MODEL`.

الحدود اليومية: `ASK_DAILY_PER_STUDENT` (افتراضي ١٥ سؤال للطالب) و`ASK_DAILY_GLOBAL`
(افتراضي ٤٥٠ + ١٢٠ لكل مزوّد زيادة عن التلاتة).

## التشغيل من الأول (لو الدالة اتمسحت أو محتاج تنزلها تاني)

```bash
# ١) الجدول والدالة اللي بيقروا حالة المزوّدين (مرة واحدة)
#    شغّل provider_state.sql في SQL editor بتاع المشروع

# ٢) المفاتيح
#    Project Settings → Edge Functions → Secrets
#    GEMINI_API_KEY (موجود أصلًا) + أي مزوّد تاني تحبه

# ٣) النشر
curl -X POST "https://api.supabase.com/v1/projects/<ref>/functions" \
  -H "Authorization: Bearer <access-token>" -H "Content-Type: application/json" \
  -d "{\"slug\":\"ask-ai-v2\",\"name\":\"ask-ai-v2\",\"verify_jwt\":false,\"body\":$(jq -Rs . < index.ts)}"
```

## الرد

```json
{ "answer": "...", "used": 3, "limit": 15, "provider": "gemini:gemini-3.1-flash-lite", "model": "gemini-3.1-flash-lite" }
```

- `out: true` يعني السؤال برّه نطاق المساعد، ومش بيتحسب على عدّاد الطالب.
- `error: quota | busy | upstream | no_provider` مع `message` عربي جاهز للعرض.

## حالة المزوّدين

```sql
select provider, used_today, blocked_until, fails, last_error from ai_provider_state order by provider;
```

## لما تتقرر النسخة النهائية

- في التطبيق المنشور: بدّل `ask-ai-v2` بـ `ask-ai` في `js/ask-ai.js` (أو انشر نفس الكود على الـ slug القديم).
- ضيف `<script src="js/ask-ai.js"></script>` في `index.html` (زي ما هو في `preview/app.html`)،
  و`js/ask-ai.js` في `scripts/site-manifest.txt` عشان يدخل في البيلد.
