-- حالة المزوّدين لـ «اسأل جدولي» (نسخة المعاينة)
-- بتخلي السيرفر يعرف مين خلص عدّاده ومين لسه شغال، وبتعدّ كام إجابة اتقالت من كل مزوّد في اليوم.
-- الجدول والدالة مقفولين على الطلبة: الخدمة بس (service role) اللي بتلمسهم.

create table if not exists public.ai_provider_state (
  provider text primary key,
  day date,
  used_today integer not null default 0,
  blocked_until timestamptz,
  fails integer not null default 0,
  last_error text,
  last_ok_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.ai_provider_state enable row level security;
revoke all on public.ai_provider_state from anon, authenticated;

create or replace function public.ai_provider_event(
  p_provider text,
  p_kind text,
  p_error text default null,
  p_seconds integer default 120
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  today date := (now() at time zone 'Africa/Cairo')::date;
  v_used int;
  v_until timestamptz;
begin
  insert into public.ai_provider_state(provider, day, used_today) values (p_provider, today, 0)
  on conflict (provider) do nothing;

  select case when day is distinct from today then 0 else used_today end
    into v_used
    from public.ai_provider_state where provider = p_provider for update;

  if p_kind = 'ok' then
    update public.ai_provider_state
       set day = today, used_today = v_used + 1, blocked_until = null, fails = 0,
           last_ok_at = now(), updated_at = now()
     where provider = p_provider;
    return jsonb_build_object('ok', true, 'used_today', v_used + 1);
  end if;

  v_until := now() + make_interval(secs => greatest(30, least(p_seconds, 259200)));
  update public.ai_provider_state
     set day = today, used_today = v_used, blocked_until = v_until, fails = fails + 1,
         last_error = p_error, updated_at = now()
   where provider = p_provider;
  return jsonb_build_object('ok', true, 'blocked_until', v_until);
end
$fn$;

revoke all on function public.ai_provider_event(text, text, text, integer) from anon, authenticated;
