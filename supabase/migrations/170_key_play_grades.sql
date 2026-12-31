-- Key play success: every play a coach called himself gets a grade when his game goes final (src/lib/keyPlayGrade.js). The grades are the commissioner's alone. Coach of the Year only
-- gets one rounded number per team (0 to 1), so nobody can read a coach's success rate out of the award race.
create table if not exists public.key_play_log (
  game_id bigint not null references public.games(id) on delete cascade, n int not null, season int not null, week int not null, team_id text not null, coach_id text,
  play text not null, type text not null, quarter int, clock int, down int, togo int, spot int, grade int not null check (grade between 0 and 100), ok boolean not null, primary key (game_id, n)
);
alter table public.key_play_log enable row level security;
revoke all on public.key_play_log from public, anon, authenticated;
create index if not exists key_play_log_coach on public.key_play_log (coach_id, season);

-- Saves a final game's grades (the commissioner's screen sends them along with the result). Preseason never counts.
create or replace function public.key_plays_save(p_game bigint, p_rows jsonb) returns int language plpgsql security definer set search_path = '' as $f$
declare g public.games; made int;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  select * into g from public.games where id = p_game;
  if g.id is null or g.status <> 'final' then raise exception 'That game isn''t final yet'; end if;
  if g.kind = 'preseason' or exists (select 1 from public.key_play_log where game_id = p_game) then return 0; end if;
  insert into public.key_play_log (game_id, n, season, week, team_id, coach_id, play, type, quarter, clock, down, togo, spot, grade, ok)
  select g.id, r.n, g.season, g.week, t.id, c.coach_id, left(r.play, 60), left(r.type, 12), r.quarter, r.clock, r.down, r.togo, r.spot, r.grade, r.grade >= 50
    from jsonb_to_recordset(coalesce(p_rows, '[]')) r(n int, side text, play text, type text, quarter int, clock int, down int, togo int, spot int, grade int)
    join public.teams t on t.id = case r.side when 'home' then g.home_team when 'away' then g.away_team end
    left join public.coaches c on c.team_id = t.id
  on conflict do nothing;
  get diagnostics made = row_count; return made;
end $f$;

-- One coach's key plays, for his profile (commissioner only): every season's totals, by kind of play, and his latest calls.
create or replace function public.key_plays_of(p_coach text) returns jsonb language plpgsql stable security definer set search_path = '' as $f$
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  return jsonb_build_object(
    'seasons', (select coalesce(jsonb_agg(to_jsonb(x) order by x.season desc), '[]') from (select season, count(*)::int n, count(*) filter (where ok)::int ok, round(avg(grade))::int grade from public.key_play_log where coach_id = p_coach group by season) x),
    'types', (select coalesce(jsonb_object_agg(x.type, jsonb_build_object('n', x.n, 'ok', x.ok)), '{}') from (select type, count(*)::int n, count(*) filter (where ok)::int ok from public.key_play_log where coach_id = p_coach group by type) x),
    'recent', (select coalesce(jsonb_agg(to_jsonb(x) order by x.season desc, x.week desc, x.n desc), '[]') from (select l.season, l.week, l.n, l.play, l.type, l.quarter, l.clock, l.down, l.togo, l.spot, l.grade, l.ok, case when l.team_id = g.home_team then g.away_team else g.home_team end foe
      from public.key_play_log l join public.games g on g.id = l.game_id where l.coach_id = p_coach order by l.season desc, l.week desc, l.n desc limit 8) x));
end $f$;

-- What Coach of the Year gets: one number a team, 0 to 1 in steps of 0.05, for its head coach's regular season. A handful of calls is pulled back toward average.
create or replace function public.key_play_marks(p_season int) returns jsonb language sql stable security definer set search_path = '' as $f$
  select coalesce(jsonb_object_agg(x.team_id, x.mark), '{}') from (
    select l.team_id, round(greatest(0, least(1, 0.5 + (((count(*) filter (where l.ok) + 4)::numeric / (count(*) + 8)) - 0.5) * 1.5)) * 20) / 20 mark
      from public.key_play_log l join public.coaches c on c.team_id = l.team_id and c.coach_id = l.coach_id where l.season = p_season and l.week <= 12 group by l.team_id) x;
$f$;
do $do$
declare f text; r record; d text;
begin
  foreach f in array array['key_plays_save(bigint, jsonb)', 'key_plays_of(text)', 'key_play_marks(int)'] loop execute format('revoke all on function public.%s from public, anon; grant execute on function public.%s to authenticated', f, f); end loop;
  grant execute on function public.key_play_marks(int) to anon;   -- the award race is on the public League tab
  for r in select * from (values
    ('game_unfinalize', 'delete from public.game_results where game_id = p_game;', 'delete from public.key_play_log where game_id = p_game; delete from public.game_results where game_id = p_game;'),
    ('sandbox_enter', $a$('dead_cap',$a$, $b$('key_play_log', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.key_play_log t)), ('dead_cap',$b$),
    ('sandbox_exit', $a$select rows into b from public.sandbox_backup where name = 'player_game_stats';$a$, $b$delete from public.key_play_log where true; insert into public.key_play_log select l.* from jsonb_populate_recordset(null::public.key_play_log, coalesce((select rows from public.sandbox_backup where name = 'key_play_log'), '[]')) l where exists (select 1 from public.games g where g.id = l.game_id);
    select rows into b from public.sandbox_backup where name = 'player_game_stats';$b$)
  ) v(fn, was, now) loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = r.fn;
    if (length(d) - length(replace(d, r.was, ''))) / length(r.was) <> 1 then raise exception '170: % changed, look at it first (%)', r.fn, left(r.was, 60); end if;
    execute replace(d, r.was, r.now);
  end loop;
  if public.in_sandbox() then insert into public.sandbox_backup (name, rows) values ('key_play_log', '[]') on conflict do nothing; end if;   -- TEST mode is on right now: leaving it clears whatever gets graded in it
end $do$;
