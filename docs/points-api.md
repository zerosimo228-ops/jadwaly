# Jadwaly Plus — points & leaderboard API (server)

Live in the Supabase project, `public` schema, called like every other Jadwaly RPC:
`POST {SUPABASE_URL}/rest/v1/rpc/<name>` with `apikey: <publishable key>` and
`Authorization: Bearer <student session access_token>`.

Points are earned only through `lb_award`. The server decides the value from the
action, stores it in its own event log (`source`, `points`, Cairo day, timestamp,
`ref`), and computes totals and ranking from that log. A client can never send a total.

## Point rules

| source | p_ref | p_meta | points | daily cap |
|---|---|---|---|---|
| `task_done` | task id | `{}` | 10 | 60 |
| `focus_session` | session id | `{"minutes":45}` | 2 per 5 min, max 20 | 60 |
| `exam_score` | exam id | `{"correct":18,"total":20}` | up to 30 by score (total must be >= 3) | 60 |
| `mistake_review` | mistake id | `{}` | 5 | 30 |
| `daily_question` | question id | `{"level":"سهل"}` (سهل/متوسط/صعب/ممتاز) | 2/3/4/5 | 60 |
| `streak_day` | — | — | automatic: 10 + 2x streak, max 24 | 24 |

Overall cap 200 points per student per day. `p_ref` is the idempotency key: the
same ref again returns `awarded: 0, duplicate: true`, so retries are safe.

Student level (same ladder as the app): مبتدئ 0 · متعلم 40 · متمرس 120 · متقدم 260 · متمكن 480.

Achievements: 12 achievements x 3 levels, checked after every award and stored per
student. Ids: `first_step, organizer, focus, examiner, high_marks, perfect,
mistakes, streak, regular, solver, points_hunter, top_ten`.

## Endpoints

### lb_award(p_source text, p_ref text, p_meta jsonb) -> jsonb
```json
{
  "ok": true, "source": "task_done", "awarded": 10, "day": "2026-12-30",
  "duplicate": false, "capped": false,
  "totals": {"today": 22, "week": 22, "all_time": 22, "today_cap": 200,
             "source_today": 10, "source_cap": 60},
  "level": {"idx": 0, "name": "مبتدئ", "next": 40, "need": 18},
  "streak": {"days": 1, "best": 1, "today": true},
  "achievements": [{"id": "first_step", "title": "أول خطوة", "icon": "🌱", "level": 1}],
  "name": "يوسف محمد", "stage": "ثانوي · الثالثة"
}
```
`achievements` holds only levels unlocked by this call, so it drives the celebration UI.

### lb_board(p_stage text, p_period text default 'daily') -> rows
`p_period` = `daily` (default) or `weekly`. Each row:
```json
{"pos": 1, "name": "يوسف محمد", "points": 312, "is_me": false,
 "achievements": [{"id":"organizer","title":"منظّم","icon":"📚","level":2,"max":3}]}
```
Top 10 of the stage. `pos` 1..3 is the honoured trio. The board is frozen for the
day: it shows standings as of the end of yesterday (Cairo) and does not move until
the next midnight. The weekly board uses the same freeze, and its week starts
Saturday 00:00 Cairo.

### lb_me(p_stage text) -> one row
```json
{"points": 198, "live_pos": 6, "total": 37, "snap_pos": 6, "day": "2026-12-30",
 "week_points": 60, "week_pos": 4, "stage": "ثانوي · الثالثة",
 "level": {...}, "achievements": [...]}
```
`live_pos` is the position right now; `snap_pos` is the frozen board position.

### lb_profile_get() -> jsonb
`{signed_in, name, stage, totals{all_time,week,today,today_cap}, level,
streak{days,best,last_day,today}, counters{tasks,focus_minutes,exams,exams_high,
exams_perfect,mistakes,questions,days_active,top10_days}, rank{live,today,week,total},
achievements[{id,title,title_en,icon,levels,level,max,value,next_at}]}`

### lb_profile_set(p_name text, p_stage text) -> profile jsonb
Stores the display name (cleaned, 24 chars max) and the stage string the board groups
by. Call on sign-in and whenever either changes.

### lb_progress(p_days int, p_metric text) -> jsonb
`{metric, from, to, days, series:[{day,value,cum}], total, prev_total, delta, daily_cap}`
metrics: `points` | `tasks` | `focus` | `exams` | `mistakes` | `questions`.
`prev_total` is the same length window right before this one, for the comparison.

### lb_submit(p_name text, p_stage text, p_points int) — legacy
Kept so the page that is live today keeps working. It now only stores name+stage and
credits at most 30 points a day from the client's local total, and it turns itself off
for any day the new client reports a real action. Stop calling it once `lb_award` is wired.

### lb_health() -> jsonb
Aggregate counters for checks: `{day, events_today, points_today, by_source_today,
students_with_points, points_total, max_points, board_rows_today, last_event_at}`.

## What the app must do

1. `lb_profile_set(name, stage)` on sign-in and when either changes.
2. `lb_award(source, ref, meta)` after each action, with a stable id as `ref`.
3. Read the board with `lb_board` / `lb_me` / `lb_profile_get` / `lb_progress`.
4. Stop calling `lb_submit`.
5. Do not compute or send point totals; the server owns values, caps and ranking.
