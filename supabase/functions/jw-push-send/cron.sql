-- جدولة jw-push-send كل ١٠ دقايق (إضافي بالكامل — مفيش لمس لأي حاجة موجودة)
-- محتاج extensions: pg_cron + pg_net.
-- الأمان: البوابة بترفض أي طلب من غير JWT، فبنسيب الـ anon key (مفتاح عام، موجود في app.html أصلاً)
-- كـ Authorization، والدالة نفسها بتشيك عليه. لو حبيت طبقة زيادة، حط JW_CRON_SECRET في secrets
-- وحدّث الـ header هنا بنفس القيمة من Supabase Vault.
select cron.schedule(
  'jw-push-every-10-min',
  '*/10 * * * *',
  $$
  select net.http_post(
    url := 'https://yepvyqctkdgwovjsiely.supabase.co/functions/v1/jw-push-send',
    headers := jsonb_build_object(
      'content-type','application/json',
      'Authorization','Bearer sb_publishable_pzpqGxg4IvftFdb4YvQwDw_8nwqftE4',
      'x-jw-cron','cron'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $$
);
