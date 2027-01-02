// jw-push-send — إرسال تذكيرات جدولي بلس كإشعارات نظام (Web Push / VAPID)
// - المفاتيح في Supabase secrets فقط: VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT
// - service_role جوه الدالة بس، مش في أي كود متصفح.
// - بيقرأ student_data (قراءة فقط) ويحسب المستحق، ويبعت لاشتراكات jw_push_subs.
// - أي فشل لاشتراك واحد مش بيوقف الباقي.

import webpush from "npm:web-push@3.6.7";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const CRON_SECRET = Deno.env.get("JW_CRON_SECRET") ?? "";
const VAPID_PUBLIC = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const VAPID_PRIVATE = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@example.com";
const WINDOW_MIN = Number(Deno.env.get("JW_PUSH_WINDOW_MIN") ?? 10);

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

const H = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "content-type": "application/json" };

type Sub = { id: number; user_id: string; endpoint: string; p256dh: string; auth: string; tz: string };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });
}

// الوقت المحلي في منطقة المستخدم: نرجّع {day, minutes} للأسبوع المصري (0=الأحد)
function localNow(tz: string): { iso: string; day: number; minutes: number } {
  const now = new Date();
  let parts: { type: string; value: string }[] = [];
  try {
    parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour12: false, weekday: "short", hour: "2-digit", minute: "2-digit", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", hour12: false, weekday: "short", hour: "2-digit", minute: "2-digit", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  }
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const day = Math.max(0, days.indexOf(get("weekday")));
  const minutes = Number(get("hour")) * 60 + Number(get("minute"));
  const iso = `${get("year")}-${get("month")}-${get("day")}`;
  return { iso, day, minutes };
}

function dueMessages(storage: Record<string, string>, tz: string): { title: string; body: string; tag: string }[] {
  const out: { title: string; body: string; tag: string }[] = [];
  let reminders = { enabled: false, lessonLead: 10, taskLead: 1440 };
  try { if (storage["jadwaly_reminders"]) reminders = { ...reminders, ...JSON.parse(storage["jadwaly_reminders"]) }; } catch { /* ignore */ }
  if (!reminders.enabled) return out;
  const now = localNow(tz);
  const inside = (diff: number) => diff >= 0 && diff < WINDOW_MIN;

  try {
    const lessons = JSON.parse(storage["jadwaly_lessons"] || "[]");
    if (Array.isArray(lessons)) {
      for (const x of lessons) {
        const start = String(x.start || "");
        const m = /^(\d{1,2}):(\d{2})/.exec(start);
        if (!m) continue;
        const startM = Number(m[1]) * 60 + Number(m[2]);
        const diff = startM - now.minutes - Number(reminders.lessonLead || 0);
        if (Number(x.day) === now.day && inside(diff)) {
          out.push({ title: "موعد درس قريب", body: `${x.subject || "درس"} يبدأ بعد ${Number(reminders.lessonLead || 0)} دقيقة`, tag: `lesson-${now.iso}-${x.id}` });
        }
      }
    }
  } catch { /* ignore */ }

  try {
    const tasks = JSON.parse(storage["jadwaly_tasks"] || "[]");
    if (Array.isArray(tasks)) {
      for (const t of tasks) {
        if (!t || !t.dueDate || t.done) continue;
        const target = Date.parse(`${t.dueDate}T09:00:00`);
        if (!isFinite(target)) continue;
        const diff = Math.round((target - Date.now()) / 60000) - Number(reminders.taskLead || 0);
        if (inside(diff)) out.push({ title: "تذكير بمهمة مذاكرة", body: `${t.title || "مهمة"}${t.subject ? " · " + t.subject : ""}`, tag: `task-${t.id}-${t.dueDate}` });
      }
    }
  } catch { /* ignore */ }

  return out;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  /* بوابة الحماية: البوابة بتاعة Supabase بترفض أي طلب من غير JWT.
     ولو اتحدد JW_CRON_SECRET، لازم الـ header السري كمان يطابقه. */
  const secret = req.headers.get("x-jw-cron") ?? "";
  if (CRON_SECRET && secret !== CRON_SECRET) return json({ ok: false, error: "unauthorized" }, 401);
  if (!CRON_SECRET && !req.headers.get("authorization")) return json({ ok: false, error: "unauthorized" }, 401);

  const subsRes = await fetch(`${SUPABASE_URL}/rest/v1/jw_push_subs?select=id,user_id,endpoint,p256dh,auth,tz&limit=5000`, { headers: H });
  if (!subsRes.ok) return json({ ok: false, error: "subs_read", status: subsRes.status }, 500);
  const subs = (await subsRes.json()) as Sub[];

  let sent = 0, failed = 0, removed = 0, skipped = 0;
  const dead: number[] = [];

  for (const sub of subs) {
    try {
      const dataRes = await fetch(`${SUPABASE_URL}/rest/v1/student_data?select=data&user_id=eq.${encodeURIComponent(sub.user_id)}`, { headers: H });
      if (!dataRes.ok) { skipped++; continue; }
      const rows = await dataRes.json();
      const storage = rows?.[0]?.data?.storage;
      if (!storage || typeof storage !== "object") { skipped++; continue; }
      const msgs = dueMessages(storage, sub.tz || "Africa/Cairo");
      if (!msgs.length) { skipped++; continue; }
      for (const m of msgs.slice(0, 3)) {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            JSON.stringify({ title: m.title, body: m.body, tag: m.tag, dir: "rtl", lang: "ar", url: "./preview/app.html" }),
          );
          sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) { dead.push(sub.id); break; }
          failed++;
        }
      }
    } catch { failed++; }
  }

  if (dead.length) {
    const del = await fetch(`${SUPABASE_URL}/rest/v1/jw_push_subs?id=in.(${dead.join(",")})`, { method: "DELETE", headers: H });
    if (del.ok) removed = dead.length;
  }
  return json({ ok: true, subs: subs.length, sent, failed, removed, skipped });
});
