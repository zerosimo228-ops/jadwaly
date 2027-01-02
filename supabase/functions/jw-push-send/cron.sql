-- جدولة jw-push-send كل ١٠ دقايق (إضافي بالكامل — مفيش لمس لأي حاجة موجودة)
-- محتاج: pg_cron + pg_net، وسرّ JW_CRON_SECRET في secrets الـ edge function،
-- ونفس القيمة متخزنة في Supabase Vault تحت الاسم jw_cron_secret.
select cron.schedule(
  'jw-push-every-10-min',
  '*/10 * * * *',
  $$
  select net.http_post(
    url := 'https://yepvyqctkdgwovjsiely.supabase.co/functions/v1/jw-push-send',
    headers := jsonb_build_object(
      'content-type','application/json',
      'x-jw-cron', (select decrypted_secret from vault.decrypted_secrets where name = 'jw_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $$
);
