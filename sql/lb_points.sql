-- Jadwaly Plus — points + leaderboard server (as deployed 2026-12-30)
-- Applied to Supabase project yepvyqctkdgwovjsiely, schema public.
-- Run order matters: tables -> award -> reads. Every statement is idempotent.
-- Security: all tables have RLS on with no client grants; every function is
-- SECURITY DEFINER and takes the student from auth.uid(). Points exist only as
-- rows the server writes into lb_events, so a client can never set a total.
-- ============ Jadwaly points/leaderboard server v2 — batch A: tables ============
create table if not exists public.lb_events (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null,
  points int not null check (points >= 0),
  ref text not null default '',
  day date not null,
  created_at timestamptz not null default now(),
  meta jsonb not null default '{}'::jsonb
);
create unique index if not exists lb_events_uidx on public.lb_events(user_id, source, ref);
create index if not exists lb_events_day_idx on public.lb_events(day, user_id);
create index if not exists lb_events_user_day_idx on public.lb_events(user_id, day, source);
alter table public.lb_events enable row level security;

create table if not exists public.lb_sources (
  source text primary key,
  title_ar text not null,
  daily_cap int not null,
  per_event int not null,
  sort int not null default 100
);
insert into public.lb_sources(source,title_ar,daily_cap,per_event,sort) values
 ('daily_question','أسئلة اليوم',60,5,10),
 ('task_done','مهمة خلصتها',60,10,20),
 ('focus_session','جلسة تركيز',60,20,30),
 ('exam_score','درجة امتحان',60,30,40),
 ('mistake_review','مراجعة غلطة',30,5,50),
 ('streak_day','أيام متتالية',24,24,60),
 ('legacy_client','نقاط التطبيق القديم',30,30,900)
on conflict (source) do update set title_ar=excluded.title_ar, daily_cap=excluded.daily_cap,
  per_event=excluded.per_event, sort=excluded.sort;

create table if not exists public.lb_counters (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tasks_done int not null default 0,
  focus_minutes int not null default 0,
  exams_done int not null default 0,
  exams_high int not null default 0,
  exams_perfect int not null default 0,
  mistakes_reviewed int not null default 0,
  questions_answered int not null default 0,
  days_active int not null default 0,
  streak int not null default 0,
  best_streak int not null default 0,
  top10_days int not null default 0,
  last_active_day date,
  updated_at timestamptz not null default now()
);
alter table public.lb_counters enable row level security;

create table if not exists public.lb_achievements (
  id text primary key,
  title_ar text not null,
  title_en text,
  icon text not null default '🏅',
  metric text not null,
  levels int[] not null,
  sort int not null default 100
);
insert into public.lb_achievements(id,title_ar,title_en,icon,metric,levels,sort) values
 ('first_step','أول خطوة','First step','🌱','tasks_done',array[1,10,50],10),
 ('organizer','منظّم','Organizer','📚','tasks_done',array[5,25,100],20),
 ('focus','تركيز','Focus','⏱️','focus_minutes',array[60,600,2400],30),
 ('examiner','ممتحن','Examiner','📝','exams_done',array[5,25,100],40),
 ('high_marks','درجات عالية','High marks','🎯','exams_high',array[3,15,50],50),
 ('perfect','علامة كاملة','Perfect score','💯','exams_perfect',array[1,5,20],60),
 ('mistakes','بتراجع غلطاتك','Mistake reviewer','🔁','mistakes_reviewed',array[10,50,200],70),
 ('streak','مثابر','Streak','🔥','streak',array[3,7,30],80),
 ('regular','منتظم','Regular','📅','days_active',array[7,30,100],90),
 ('solver','حلّال','Solver','🧠','questions_answered',array[50,300,1500],100),
 ('points_hunter','جامع نقاط','Points hunter','⭐','points',array[100,500,2000],110),
 ('top_ten','من العشرة','Top ten','🏆','top10_days',array[1,5,20],120)
on conflict (id) do update set title_ar=excluded.title_ar, title_en=excluded.title_en, icon=excluded.icon,
  metric=excluded.metric, levels=excluded.levels, sort=excluded.sort;

create table if not exists public.lb_user_achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id text not null references public.lb_achievements(id) on delete cascade,
  level int not null default 0,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);
alter table public.lb_user_achievements enable row level security;

create table if not exists public.lb_weekly (
  day date not null,
  week text not null,
  stage text not null,
  pos int not null,
  user_id uuid not null,
  name text not null,
  points int not null,
  primary key (day, stage, user_id)
);
alter table public.lb_weekly enable row level security;

alter table public.lb_scores add column if not exists week_points int not null default 0;
alter table public.lb_scores add column if not exists week_key text;
alter table public.lb_daily add column if not exists created_at timestamptz not null default now();

do $$ begin
  begin
    create unique index if not exists lb_daily_uidx on public.lb_daily(day, stage, user_id);
  exception when others then null;
  end;
end $$;

-- carry existing student points into the event log once, so standings survive
insert into public.lb_events(user_id, source, points, ref, day, meta)
select s.user_id, 'legacy_client', greatest(0, s.points), 'migrate-'||s.user_id::text,
       (now() at time zone 'Africa/Cairo')::date - 1, jsonb_build_object('client_total', s.points, 'migrated', true)
from public.lb_scores s
where coalesce(s.points,0) > 0
on conflict (user_id, source, ref) do nothing;

select 'batchA ok' as status;


-- ============ batch B: helpers + lb_award ============
create or replace function public.lb_cairo_day() returns date
language sql stable as $f$ select (now() at time zone 'Africa/Cairo')::date $f$;

create or replace function public.lb_week_key(d date) returns text
language sql immutable as $f$ select to_char(d - ((extract(dow from d)::int + 1) % 7), 'IYYY-MM-DD') $f$;

create or replace function public.lb_level(p int) returns jsonb
language sql immutable as $f$
  select case
    when coalesce(p,0) >= 480 then jsonb_build_object('idx',4,'name','متمكن','next',null,'need',0)
    when coalesce(p,0) >= 260 then jsonb_build_object('idx',3,'name','متقدم','next',480,'need',480-coalesce(p,0))
    when coalesce(p,0) >= 120 then jsonb_build_object('idx',2,'name','متمرس','next',260,'need',260-coalesce(p,0))
    when coalesce(p,0) >= 40  then jsonb_build_object('idx',1,'name','متعلم','next',120,'need',120-coalesce(p,0))
    else jsonb_build_object('idx',0,'name','مبتدئ','next',40,'need',40-coalesce(p,0)) end
$f$;

create or replace function public.lb_ach_json(p_uid uuid) returns jsonb
language sql stable security definer set search_path = public as $f$
  select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'title',a.title_ar,'icon',a.icon,
           'level',ua.level,'max',coalesce(array_length(a.levels,1),1)) order by a.sort),'[]'::jsonb)
  from public.lb_user_achievements ua
  join public.lb_achievements a on a.id = ua.achievement_id
  where ua.user_id = p_uid and ua.level > 0
$f$;

create or replace function public.lb_award(p_source text, p_ref text default null, p_meta jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  uid uuid := auth.uid();
  d date := (now() at time zone 'Africa/Cairo')::date;
  wk text;
  src public.lb_sources%rowtype;
  v_ref text := left(btrim(coalesce(p_ref,'')), 64);
  meta jsonb := coalesce(p_meta, '{}'::jsonb);
  raw int := 0;
  already int := 0;
  allowed int := 0;
  ins int := 0;
  v_dup boolean := false;
  tot_all int := 0;
  tot_week int := 0;
  tot_today int := 0;
  src_today int := 0;
  c public.lb_counters%rowtype;
  v_streak int := 0;
  v_streak_award int := 0;
  v_new jsonb := '[]'::jsonb;
  a record;
  i int;
  v_val int;
  v_lvl int;
  v_old int;
  s_points int := 0;
  v_name text;
  v_stage text;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if length(meta::text) > 2000 then raise exception 'meta_too_big' using errcode = '22023'; end if;
  select * into src from public.lb_sources where source = left(coalesce(p_source,''), 40);
  if not found then raise exception 'unknown_source' using errcode = '22023'; end if;
  if src.source <> 'streak_day' and v_ref = '' then raise exception 'missing_ref' using errcode = '22023'; end if;
  wk := public.lb_week_key(d);

  if (select count(*) from public.lb_events where user_id = uid and day = d) > 300 then
    raise exception 'too_many_events' using errcode = '22023';
  end if;

  insert into public.lb_counters(user_id) values (uid) on conflict (user_id) do nothing;
  select * into c from public.lb_counters where user_id = uid;

  if src.source = 'daily_question' then
    raw := case coalesce(meta->>'level','')
             when 'سهل' then 2 when 'متوسط' then 3 when 'صعب' then 4 when 'ممتاز' then 5
             else greatest(0, least(5, coalesce((meta->>'points')::int, 0))) end;
  elsif src.source = 'task_done' then
    raw := 10;
  elsif src.source = 'focus_session' then
    raw := greatest(2, least(src.per_event, (greatest(1, least(180, coalesce((meta->>'minutes')::int, 0))) / 5) * 2));
  elsif src.source = 'exam_score' then
    if coalesce((meta->>'total')::int, 0) < 3 then
      raw := 0;
    else
      raw := round(least(coalesce((meta->>'correct')::int,0), (meta->>'total')::int)::numeric * 30 / (meta->>'total')::int)::int;
    end if;
  elsif src.source = 'mistake_review' then
    raw := 5;
  else
    raw := 0;
  end if;
  raw := greatest(0, least(src.per_event, raw));

  select coalesce(sum(points),0) into already from public.lb_events
   where user_id = uid and day = d and source = src.source;
  allowed := greatest(0, least(raw, src.daily_cap - already));

  if allowed > 0 then
    insert into public.lb_events(user_id, source, points, ref, day, meta)
    values (uid, src.source, allowed, v_ref, d, meta)
    on conflict (user_id, source, ref) do nothing;
    get diagnostics ins = row_count;
    if ins = 0 then v_dup := true; allowed := 0; end if;
  end if;

  if ins = 1 then
    update public.lb_counters set
      tasks_done = tasks_done + case when src.source = 'task_done' then 1 else 0 end,
      focus_minutes = focus_minutes + case when src.source = 'focus_session'
                        then greatest(1, least(180, coalesce((meta->>'minutes')::int, 0))) else 0 end,
      exams_done = exams_done + case when src.source = 'exam_score' then 1 else 0 end,
      exams_high = exams_high + case when src.source = 'exam_score'
                        and coalesce((meta->>'total')::int,0) >= 3
                        and coalesce((meta->>'correct')::int,0)::numeric * 100 / (meta->>'total')::int >= 80 then 1 else 0 end,
      exams_perfect = exams_perfect + case when src.source = 'exam_score'
                        and coalesce((meta->>'total')::int,0) >= 3
                        and coalesce((meta->>'correct')::int,0) >= (meta->>'total')::int then 1 else 0 end,
      mistakes_reviewed = mistakes_reviewed + case when src.source = 'mistake_review' then 1 else 0 end,
      questions_answered = questions_answered + case when src.source = 'daily_question' then 1 else 0 end,
      days_active = days_active + case when last_active_day is null or last_active_day < d then 1 else 0 end,
      streak = case when last_active_day is null then 1
                    when last_active_day = d then greatest(streak, 1)
                    when last_active_day = d - 1 then streak + 1
                    else 1 end,
      best_streak = greatest(best_streak, case when last_active_day is null then 1
                    when last_active_day = d then greatest(streak, 1)
                    when last_active_day = d - 1 then streak + 1
                    else 1 end),
      last_active_day = case when last_active_day is null or last_active_day < d then d else last_active_day end,
      updated_at = now()
    where user_id = uid;

    select streak into v_streak from public.lb_counters where user_id = uid;
    if not exists (select 1 from public.lb_events where user_id = uid and source = 'streak_day' and day = d) then
      v_streak_award := least(24, 10 + least(coalesce(v_streak,1), 7) * 2);
      insert into public.lb_events(user_id, source, points, ref, day, meta)
      values (uid, 'streak_day', v_streak_award, d::text, d, jsonb_build_object('streak', v_streak))
      on conflict (user_id, source, ref) do nothing;
    end if;

    insert into public.lb_scores(user_id, name, stage, points, week_points, week_key, updated_at)
    values (uid, 'طالب', 'ثانوي', 0, 0, wk, now())
    on conflict (user_id) do nothing;

    update public.lb_scores s set
      points = (select coalesce(sum(points),0)::int from public.lb_events e where e.user_id = uid),
      week_points = (select coalesce(sum(points),0)::int from public.lb_events e
                      where e.user_id = uid and public.lb_week_key(e.day) = wk),
      week_key = wk,
      updated_at = now()
    where s.user_id = uid;

    select * into c from public.lb_counters where user_id = uid;
    select coalesce(points,0) into s_points from public.lb_scores where user_id = uid;

    for a in select id, metric, levels, title_ar, icon from public.lb_achievements order by sort loop
      v_val := case a.metric
        when 'tasks_done' then c.tasks_done
        when 'focus_minutes' then c.focus_minutes
        when 'exams_done' then c.exams_done
        when 'exams_high' then c.exams_high
        when 'exams_perfect' then c.exams_perfect
        when 'mistakes_reviewed' then c.mistakes_reviewed
        when 'questions_answered' then c.questions_answered
        when 'days_active' then c.days_active
        when 'streak' then c.best_streak
        when 'top10_days' then c.top10_days
        when 'points' then s_points
        else 0 end;
      v_lvl := 0;
      for i in 1 .. coalesce(array_length(a.levels,1), 0) loop
        if v_val >= a.levels[i] then v_lvl := i; end if;
      end loop;
      v_old := 0;
      select level into v_old from public.lb_user_achievements where user_id = uid and achievement_id = a.id;
      if v_lvl > coalesce(v_old, 0) then
        insert into public.lb_user_achievements(user_id, achievement_id, level, unlocked_at)
        values (uid, a.id, v_lvl, now())
        on conflict (user_id, achievement_id) do update set level = excluded.level, unlocked_at = now();
        v_new := v_new || jsonb_build_array(jsonb_build_object('id', a.id, 'title', a.title_ar, 'icon', a.icon, 'level', v_lvl));
      end if;
    end loop;
  end if;

  select coalesce(sum(points),0)::int into tot_all from public.lb_events where user_id = uid;
  select coalesce(sum(points),0)::int into tot_week from public.lb_events
   where user_id = uid and public.lb_week_key(day) = wk;
  select coalesce(sum(points),0)::int into tot_today from public.lb_events where user_id = uid and day = d;
  select coalesce(sum(points),0)::int into src_today from public.lb_events
   where user_id = uid and day = d and source = src.source;
  select name, stage into v_name, v_stage from public.lb_scores where user_id = uid;
  select * into c from public.lb_counters where user_id = uid;

  return jsonb_build_object(
    'ok', true,
    'source', src.source,
    'awarded', allowed,
    'day', d,
    'duplicate', v_dup,
    'capped', (allowed < raw and not v_dup),
    'totals', jsonb_build_object('today', tot_today, 'week', tot_week, 'all_time', tot_all,
              'today_cap', 200, 'source_today', src_today, 'source_cap', src.daily_cap),
    'level', public.lb_level(tot_all),
    'streak', jsonb_build_object('days', coalesce(c.streak,0), 'best', coalesce(c.best_streak,0),
              'today', (c.last_active_day = d)),
    'achievements', v_new,
    'name', v_name,
    'stage', v_stage
  );
end
$fn$;

select 'batchB ok' as status;


-- ============ batch C: read API ============
create or replace function public.lb_ach_list(p_uid uuid) returns jsonb
language sql stable security definer set search_path = public as $f$
  with c as (select * from public.lb_counters where user_id = p_uid),
       s as (select coalesce(points,0) as points from public.lb_scores where user_id = p_uid)
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', a.id, 'title', a.title_ar, 'title_en', a.title_en, 'icon', a.icon,
      'levels', to_jsonb(a.levels), 'level', coalesce(ua.level,0),
      'max', coalesce(array_length(a.levels,1),1),
      'value', v.val,
      'next_at', case when coalesce(ua.level,0) < coalesce(array_length(a.levels,1),1)
                      then a.levels[coalesce(ua.level,0)+1] else null end
    ) order by a.sort), '[]'::jsonb)
  from public.lb_achievements a
  left join public.lb_user_achievements ua on ua.achievement_id = a.id and ua.user_id = p_uid
  left join c on true
  left join s on true
  cross join lateral (select case a.metric
      when 'tasks_done' then coalesce(c.tasks_done,0)
      when 'focus_minutes' then coalesce(c.focus_minutes,0)
      when 'exams_done' then coalesce(c.exams_done,0)
      when 'exams_high' then coalesce(c.exams_high,0)
      when 'exams_perfect' then coalesce(c.exams_perfect,0)
      when 'mistakes_reviewed' then coalesce(c.mistakes_reviewed,0)
      when 'questions_answered' then coalesce(c.questions_answered,0)
      when 'days_active' then coalesce(c.days_active,0)
      when 'streak' then coalesce(c.best_streak,0)
      when 'top10_days' then coalesce(c.top10_days,0)
      when 'points' then coalesce(s.points,0)
      else 0 end as val) v
$f$;

drop function if exists public.lb_board(text);
create or replace function public.lb_board(p_stage text default null, p_period text default 'daily')
returns table(pos int, name text, points int, is_me boolean, achievements jsonb)
language plpgsql security definer set search_path = public as $fn$
declare
  d date := (now() at time zone 'Africa/Cairo')::date;
  st text := left(btrim(coalesce(p_stage,'')), 40);
  uid uuid := auth.uid();
  per text := lower(btrim(coalesce(p_period,'daily')));
  wk text := public.lb_week_key((now() at time zone 'Africa/Cairo')::date);
begin
  if st = '' then st := 'ثانوي'; end if;
  if per in ('weekly','week','w') then
    perform pg_advisory_xact_lock(hashtext('lbw:'||d::text||':'||st));
    if not exists (select 1 from public.lb_weekly where day = d and stage = st) then
      insert into public.lb_weekly(day, week, stage, pos, user_id, name, points)
      select d, wk, st, row_number() over (order by t.points desc, t.updated_at asc, t.user_id)::int,
             t.user_id, t.name, t.points
      from (
        select s.user_id, s.name, s.updated_at, coalesce(sum(e.points),0)::int as points
        from public.lb_scores s
        join public.lb_events e on e.user_id = s.user_id and e.day < d
             and public.lb_week_key(e.day) = wk
        where s.stage = st
        group by s.user_id, s.name, s.updated_at
        having coalesce(sum(e.points),0) > 0
        order by points desc, s.updated_at asc
        limit 10
      ) t;
    end if;
    return query
      select r.pos, r.name, r.points, (r.user_id = uid), public.lb_ach_json(r.user_id)
      from public.lb_weekly r where r.day = d and r.stage = st order by r.pos;
  else
    perform pg_advisory_xact_lock(hashtext('lbd:'||d::text||':'||st));
    if not exists (select 1 from public.lb_daily where day = d and stage = st) then
      insert into public.lb_daily(day, stage, pos, user_id, name, points)
      select d, st, row_number() over (order by t.points desc, t.updated_at asc, t.user_id)::int,
             t.user_id, t.name, t.points
      from (
        select s.user_id, s.name, s.updated_at, coalesce(sum(e.points),0)::int as points
        from public.lb_scores s
        join public.lb_events e on e.user_id = s.user_id and e.day < d
        where s.stage = st
        group by s.user_id, s.name, s.updated_at
        having coalesce(sum(e.points),0) > 0
        order by points desc, s.updated_at asc
        limit 10
      ) t;
      update public.lb_counters c set top10_days = c.top10_days + 1
      from public.lb_daily x
      where x.day = d and x.stage = st and x.user_id = c.user_id;
    end if;
    return query
      select r.pos, r.name, r.points, (r.user_id = uid), public.lb_ach_json(r.user_id)
      from public.lb_daily r where r.day = d and r.stage = st order by r.pos;
  end if;
end
$fn$;

drop function if exists public.lb_me(text);
create or replace function public.lb_me(p_stage text default null)
returns table(points int, live_pos int, total int, snap_pos int, day date,
              week_points int, week_pos int, stage text, level jsonb, achievements jsonb)
language plpgsql security definer set search_path = public as $fn$
declare
  d date := (now() at time zone 'Africa/Cairo')::date;
  st text := left(btrim(coalesce(p_stage,'')), 40);
  uid uuid := auth.uid();
  wk text := public.lb_week_key((now() at time zone 'Africa/Cairo')::date);
begin
  if uid is null then return; end if;
  if st = '' then st := 'ثانوي'; end if;
  return query
    select s.points,
      (select (count(*)+1)::int from public.lb_scores x where x.stage = st
         and (x.points > s.points or (x.points = s.points and x.updated_at <= s.updated_at))),
      (select count(*)::int from public.lb_scores x where x.stage = st),
      (select r.pos from public.lb_daily r where r.day = d and r.stage = st and r.user_id = uid limit 1),
      d,
      (case when s.week_key = wk then s.week_points else 0 end),
      (select (count(*)+1)::int from public.lb_scores x where x.stage = st and x.week_key = wk
         and (x.week_points > case when s.week_key = wk then s.week_points else 0 end
              or (x.week_points = case when s.week_key = wk then s.week_points else 0 end
                  and x.updated_at <= s.updated_at))),
      coalesce(s.stage, st),
      public.lb_level(s.points),
      public.lb_ach_json(uid)
    from public.lb_scores s where s.user_id = uid;
end
$fn$;

create or replace function public.lb_profile_get() returns jsonb
language plpgsql security definer set search_path = public as $fn$
declare
  uid uuid := auth.uid();
  d date := (now() at time zone 'Africa/Cairo')::date;
  wk text := public.lb_week_key((now() at time zone 'Africa/Cairo')::date);
  s public.lb_scores%rowtype;
  c public.lb_counters%rowtype;
  st text;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select * into s from public.lb_scores where user_id = uid;
  select * into c from public.lb_counters where user_id = uid;
  st := coalesce(s.stage, 'ثانوي');
  return jsonb_build_object(
    'signed_in', true,
    'name', coalesce(s.name, 'طالب'),
    'stage', st,
    'totals', jsonb_build_object(
      'all_time', coalesce(s.points,0),
      'week', case when s.week_key = wk then coalesce(s.week_points,0) else 0 end,
      'today', (select coalesce(sum(points),0)::int from public.lb_events where user_id = uid and day = d),
      'today_cap', 200),
    'level', public.lb_level(coalesce(s.points,0)),
    'streak', jsonb_build_object('days', coalesce(c.streak,0), 'best', coalesce(c.best_streak,0),
              'last_day', c.last_active_day, 'today', (c.last_active_day = d)),
    'counters', jsonb_build_object(
      'tasks', coalesce(c.tasks_done,0), 'focus_minutes', coalesce(c.focus_minutes,0),
      'exams', coalesce(c.exams_done,0), 'exams_high', coalesce(c.exams_high,0),
      'exams_perfect', coalesce(c.exams_perfect,0), 'mistakes', coalesce(c.mistakes_reviewed,0),
      'questions', coalesce(c.questions_answered,0), 'days_active', coalesce(c.days_active,0),
      'top10_days', coalesce(c.top10_days,0)),
    'rank', jsonb_build_object(
      'live', (select (count(*)+1)::int from public.lb_scores x where x.stage = st
                and (x.points > coalesce(s.points,0) or (x.points = coalesce(s.points,0) and x.updated_at <= s.updated_at))),
      'today', (select r.pos from public.lb_daily r where r.day = d and r.stage = st and r.user_id = uid limit 1),
      'week', (select r.pos from public.lb_weekly r where r.day = d and r.stage = st and r.user_id = uid limit 1),
      'total', (select count(*)::int from public.lb_scores x where x.stage = st)),
    'achievements', public.lb_ach_list(uid)
  );
end
$fn$;

create or replace function public.lb_profile_set(p_name text default null, p_stage text default null)
returns jsonb
language plpgsql security definer set search_path = public as $fn$
declare
  uid uuid := auth.uid();
  d date := (now() at time zone 'Africa/Cairo')::date;
  wk text := public.lb_week_key((now() at time zone 'Africa/Cairo')::date);
  st text;
  nm text;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  st := left(btrim(coalesce(p_stage,'')), 40);
  if st = '' then st := 'ثانوي'; end if;
  if p_name is not null and btrim(p_name) <> '' then
    nm := left(public.lb_clean_name(p_name), 24);
  else
    nm := null;
  end if;
  insert into public.lb_scores(user_id, name, stage, points, week_points, week_key, updated_at)
  values (uid, coalesce(nm, 'طالب'), st, 0, 0, wk, now())
  on conflict (user_id) do update
    set name = coalesce(nm, public.lb_scores.name),
        stage = excluded.stage,
        updated_at = now();
  return public.lb_profile_get();
end
$fn$;

create or replace function public.lb_submit(p_name text, p_stage text, p_points int default 0)
returns void
language plpgsql security definer set search_path = public as $fn$
declare
  uid uuid := auth.uid();
  d date := (now() at time zone 'Africa/Cairo')::date;
  wk text := public.lb_week_key((now() at time zone 'Africa/Cairo')::date);
  st text;
  nm text;
  prev int := 0;
  delta int := 0;
  allowed int := 0;
  already int := 0;
  cap int := 30;
begin
  if uid is null then return; end if;
  st := left(btrim(coalesce(p_stage,'')), 40);
  if st = '' then st := 'ثانوي'; end if;
  nm := left(public.lb_clean_name(p_name), 24);
  insert into public.lb_scores(user_id, name, stage, points, week_points, week_key, updated_at)
  values (uid, nm, st, 0, 0, wk, now())
  on conflict (user_id) do update
    set name = excluded.name, stage = excluded.stage, updated_at = now();

  -- bridge for the old client only: its local total counts as a bounded daily delta,
  -- and stops as soon as the new client reports a real action that day
  if exists (select 1 from public.lb_events where user_id = uid and day = d and source <> 'legacy_client') then
    return;
  end if;
  select coalesce(max((meta->>'client_total')::int),0) into prev
    from public.lb_events where user_id = uid and source = 'legacy_client';
  delta := greatest(0, coalesce(p_points,0) - prev);
  if delta = 0 then return; end if;
  select coalesce(sum(points),0) into already from public.lb_events
   where user_id = uid and day = d and source = 'legacy_client';
  select daily_cap into cap from public.lb_sources where source = 'legacy_client';
  allowed := greatest(0, least(delta, coalesce(cap,30) - already));
  if allowed <= 0 then return; end if;
  insert into public.lb_events(user_id, source, points, ref, day, meta)
  values (uid, 'legacy_client', allowed, 'c'||coalesce(p_points,0)::text, d,
          jsonb_build_object('client_total', coalesce(p_points,0)))
  on conflict (user_id, source, ref) do nothing;
  update public.lb_scores s set
    points = (select coalesce(sum(points),0)::int from public.lb_events e where e.user_id = uid),
    week_points = (select coalesce(sum(points),0)::int from public.lb_events e
                    where e.user_id = uid and public.lb_week_key(e.day) = wk),
    week_key = wk,
    updated_at = now()
  where s.user_id = uid;
end
$fn$;

select 'batchC ok' as status;


-- fix: rank off-by-one (exclude self), zero-point rows out of rank counts
drop function if exists public.lb_me(text);
create or replace function public.lb_me(p_stage text default null)
returns table(points int, live_pos int, total int, snap_pos int, day date,
              week_points int, week_pos int, stage text, level jsonb, achievements jsonb)
language plpgsql security definer set search_path = public as $fn$
declare
  d date := (now() at time zone 'Africa/Cairo')::date;
  st text := left(btrim(coalesce(p_stage,'')), 40);
  uid uuid := auth.uid();
  wk text := public.lb_week_key((now() at time zone 'Africa/Cairo')::date);
  myweek int := 0;
begin
  if uid is null then return; end if;
  if st = '' then st := 'ثانوي'; end if;
  select case when s.week_key = wk then coalesce(s.week_points,0) else 0 end into myweek
    from public.lb_scores s where s.user_id = uid;
  return query
    select s.points,
      (select (count(*)+1)::int from public.lb_scores x where x.stage = st and x.user_id <> uid
         and x.points > 0
         and (x.points > s.points or (x.points = s.points and x.updated_at <= s.updated_at))),
      (select count(*)::int from public.lb_scores x where x.stage = st and x.points > 0),
      (select r.pos from public.lb_daily r where r.day = d and r.stage = st and r.user_id = uid limit 1),
      d,
      coalesce(myweek, 0),
      (select (count(*)+1)::int from public.lb_scores x where x.stage = st and x.week_key = wk
         and x.user_id <> uid and x.week_points > 0
         and (x.week_points > coalesce(myweek,0)
              or (x.week_points = coalesce(myweek,0) and x.updated_at <= s.updated_at))),
      coalesce(s.stage, st),
      public.lb_level(s.points),
      public.lb_ach_json(uid)
    from public.lb_scores s where s.user_id = uid;
end
$fn$;

create or replace function public.lb_profile_get() returns jsonb
language plpgsql security definer set search_path = public as $fn$
declare
  uid uuid := auth.uid();
  d date := (now() at time zone 'Africa/Cairo')::date;
  wk text := public.lb_week_key((now() at time zone 'Africa/Cairo')::date);
  s public.lb_scores%rowtype;
  c public.lb_counters%rowtype;
  st text;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select * into s from public.lb_scores where user_id = uid;
  select * into c from public.lb_counters where user_id = uid;
  st := coalesce(s.stage, 'ثانوي');
  return jsonb_build_object(
    'signed_in', true,
    'name', coalesce(s.name, 'طالب'),
    'stage', st,
    'totals', jsonb_build_object(
      'all_time', coalesce(s.points,0),
      'week', case when s.week_key = wk then coalesce(s.week_points,0) else 0 end,
      'today', (select coalesce(sum(points),0)::int from public.lb_events where user_id = uid and day = d),
      'today_cap', 200),
    'level', public.lb_level(coalesce(s.points,0)),
    'streak', jsonb_build_object('days', coalesce(c.streak,0), 'best', coalesce(c.best_streak,0),
              'last_day', c.last_active_day, 'today', (c.last_active_day = d)),
    'counters', jsonb_build_object(
      'tasks', coalesce(c.tasks_done,0), 'focus_minutes', coalesce(c.focus_minutes,0),
      'exams', coalesce(c.exams_done,0), 'exams_high', coalesce(c.exams_high,0),
      'exams_perfect', coalesce(c.exams_perfect,0), 'mistakes', coalesce(c.mistakes_reviewed,0),
      'questions', coalesce(c.questions_answered,0), 'days_active', coalesce(c.days_active,0),
      'top10_days', coalesce(c.top10_days,0)),
    'rank', jsonb_build_object(
      'live', (select (count(*)+1)::int from public.lb_scores x where x.stage = st and x.user_id <> uid
                and x.points > 0
                and (x.points > coalesce(s.points,0)
                     or (x.points = coalesce(s.points,0) and x.updated_at <= s.updated_at))),
      'today', (select r.pos from public.lb_daily r where r.day = d and r.stage = st and r.user_id = uid limit 1),
      'week', (select r.pos from public.lb_weekly r where r.day = d and r.stage = st and r.user_id = uid limit 1),
      'total', (select count(*)::int from public.lb_scores x where x.stage = st and x.points > 0)),
    'achievements', public.lb_ach_list(uid)
  );
end
$fn$;

create or replace function public.lb_progress(p_days int default 30, p_metric text default 'points')
returns jsonb
language plpgsql security definer set search_path = public as $fn$
declare
  uid uuid := auth.uid();
  n int := greatest(1, least(365, coalesce(p_days,30)));
  m text := lower(btrim(coalesce(p_metric,'points')));
  d0 date := (now() at time zone 'Africa/Cairo')::date;
  d_from date := (now() at time zone 'Africa/Cairo')::date - (greatest(1, least(365, coalesce(p_days,30))) - 1);
  series jsonb;
  total int := 0;
  prev_total int := 0;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  with e as (
    select day, case m
      when 'tasks' then count(*) filter (where source = 'task_done')
      when 'exams' then count(*) filter (where source = 'exam_score')
      when 'mistakes' then count(*) filter (where source = 'mistake_review')
      when 'questions' then count(*) filter (where source = 'daily_question')
      when 'focus' then coalesce(sum(case when source = 'focus_session'
                    then coalesce((meta->>'minutes')::int, 0) else 0 end), 0)
      else coalesce(sum(points),0) end as v
    from public.lb_events
    where user_id = uid and day between d_from and d0
    group by day),
  j as (
    select g.day::date as day, coalesce(e.v,0)::int as v
    from generate_series(d_from, d0, '1 day') g(day)
    left join e on e.day = g.day::date),
  k as (
    select j.day, j.v, sum(j.v) over (order by j.day)::int as cum from j),
  r as (
    select coalesce(jsonb_agg(jsonb_build_object('day', k.day, 'value', k.v, 'cum', k.cum)
             order by k.day), '[]'::jsonb) as s
    from k)
  select r.s into series from r;

  select coalesce(sum(case
      when m = 'tasks' then (case when source = 'task_done' then 1 else 0 end)
      when m = 'exams' then (case when source = 'exam_score' then 1 else 0 end)
      when m = 'mistakes' then (case when source = 'mistake_review' then 1 else 0 end)
      when m = 'questions' then (case when source = 'daily_question' then 1 else 0 end)
      when m = 'focus' then (case when source = 'focus_session' then coalesce((meta->>'minutes')::int,0) else 0 end)
      else points end),0)::int
    into total
    from public.lb_events where user_id = uid and day between d_from and d0;

  select coalesce(sum(case
      when m = 'tasks' then (case when source = 'task_done' then 1 else 0 end)
      when m = 'exams' then (case when source = 'exam_score' then 1 else 0 end)
      when m = 'mistakes' then (case when source = 'mistake_review' then 1 else 0 end)
      when m = 'questions' then (case when source = 'daily_question' then 1 else 0 end)
      when m = 'focus' then (case when source = 'focus_session' then coalesce((meta->>'minutes')::int,0) else 0 end)
      else points end),0)::int
    into prev_total
    from public.lb_events where user_id = uid
     and day between d_from - n and d_from - 1;

  return jsonb_build_object(
    'metric', m, 'from', d_from, 'to', d0, 'days', n,
    'series', series, 'total', total, 'prev_total', prev_total,
    'delta', total - prev_total,
    'daily_cap', 200);
end
$fn$;
select 'fix2 ok' as status;
