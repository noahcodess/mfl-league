-- The record book (league and franchise) and the broadcast's history, read from the ledger (121/122) instead of
-- re-adding every stat line ever played. Same output as migration 120, now fast at any number of seasons.

create or replace function public.history_records(p_exclude bigint default null, p_team text default null) returns jsonb
language plpgsql stable security definer set search_path to '' as $f$
declare out jsonb; sc text := coalesce(p_team, ''); xp text[] := '{}'; xs public.history_season[] := '{}';
begin
  -- leaving one game out (the book as it stood before that game): only its players' totals change
  if p_exclude is not null then
    select coalesce(array_agg(player_id), '{}') into xp from public.player_game_stats where game_id = p_exclude;
    if cardinality(xp) > 0 then xs := array(select h from public.history_season_calc(xp, null, p_exclude) h); end if;
  end if;
  with cats as materialized (select * from public.history_categories),
  -- how many games a season has had so far (its busiest team), so rate minimums grow with the season like the NFL's
  wk as materialized (
    select season, least(max(c), 12) g from (
      select g.season, t.team, count(*) c from public.games g cross join lateral (values (g.home_team), (g.away_team)) t(team)
      where g.status = 'final' and g.kind = 'regular' and g.id is distinct from p_exclude
        and exists (select 1 from public.player_game_stats s join public.players p on p.id = s.player_id where s.game_id = g.id and s.team_id = t.team)
      group by 1, 2) x group by 1
  ), tw as (select coalesce(sum(g), 0) total from wk),
  lr as (   -- the league's offensive-line sack rate, every game counted
    select coalesce(sum(o.sa) / nullif(sum(o.snaps), 0), .02) r0
    from public.players p join public.history_ol o on o.player_id = p.id where p.position in ('OT','OG','C') and o.game_id is distinct from p_exclude
  ), gr as (
    select c.key cat, c.lower, x.* from cats c cross join lateral (
      (select a.player_id, a.team_id, a.game_id, a.season, a.week, a.kind, a.val, a.den from public.history_game a join public.players pp on pp.id = a.player_id
        where a.cat = c.key and not c.lower and (p_team is null or a.team_id = p_team) and a.game_id is distinct from p_exclude and (c.pos is null or pp.position = any(c.pos))
        order by a.val desc, a.game_id, a.player_id limit 5)
      union all
      (select a.player_id, a.team_id, a.game_id, a.season, a.week, a.kind, a.val, a.den from public.history_game a join public.players pp on pp.id = a.player_id
        where a.cat = c.key and c.lower and (p_team is null or a.team_id = p_team) and a.game_id is distinct from p_exclude and (c.pos is null or pp.position = any(c.pos))
        order by a.val, a.game_id, a.player_id limit 5)) x
    where c.game_ok
  ), sv as (
    select h.player_id, h.season, h.team_id, h.num, h.den, c.key cat, c.kind, c.lower,
      case when c.kind = 'line' then public.history_score('line', h.num, h.den, h.mx, null, null, null, null, c.mult, least(c.min_s, ceil(c.min_s * wk.g / 12.0)), lr.r0)
           when c.kind in ('ratio', 'rating') and not (h.den >= coalesce(least(c.min_s, ceil(c.min_s * wk.g / 12.0)), 1)) then null
           else h.val end val
    from (select * from public.history_season where scope = sc and not (player_id = any(xp)) union all select * from unnest(xs) where scope = sc) h
    join cats c on c.key = h.cat and c.season_ok join wk on wk.season = h.season join public.players pp on pp.id = h.player_id cross join lr
    where c.pos is null or pp.position = any(c.pos)
  ), sr as (
    select *, row_number() over (partition by cat order by case when lower then val end, case when not lower then val end desc, season, player_id) rk,
      row_number() over (partition by cat, season order by case when lower then val end, case when not lower then val end desc, player_id) srk
    from sv where val is not null
  ), cv as (
    select h.player_id, h.yrs, h.num, h.den, c.key cat, c.kind, c.lower,
      case when c.kind = 'line' then public.history_score('line', h.num, h.den, h.mx, null, null, null, null, c.mult, least(c.min_c, ceil(c.min_s * tw.total / 12.0)), lr.r0)
           when c.kind in ('ratio', 'rating') and not (h.den >= coalesce(least(c.min_c, ceil(c.min_s * tw.total / 12.0)), 1)) then null
           else h.val end val
    from (select * from public.history_career where scope = sc and not (player_id = any(xp))
          union all select * from public.history_career_calc(xs) where scope = sc) h
    join cats c on c.key = h.cat join public.players pp on pp.id = h.player_id cross join lr cross join tw
    where c.pos is null or pp.position = any(c.pos)
  ), cr as (
    select *, row_number() over (partition by cat order by case when lower then val end, case when not lower then val end desc, player_id) rk from cv where val is not null
  )
  select jsonb_build_object(
    'game', (select coalesce(jsonb_object_agg(cat, l), '{}') from (select cat, jsonb_agg(jsonb_build_object('p', player_id, 't', team_id, 'g', game_id, 's', season, 'w', week, 'k', kind, 'v', val, 'd', den)
      order by case when lower then val end, case when not lower then val end desc, game_id, player_id) l from gr group by cat) x),
    'season', (select coalesce(jsonb_object_agg(cat, l), '{}') from (select cat, jsonb_agg(jsonb_build_object('p', player_id, 't', team_id, 's', season, 'v', val, 'd', den, 'n', case when kind = 'line' then coalesce(num, 0) end) order by rk) l from sr where rk <= 5 group by cat) x),
    'leaders', case when p_team is not null then '{}'::jsonb else (select coalesce(jsonb_object_agg(season, l), '{}') from (select season, jsonb_object_agg(cat, l) l from (
                 select season, cat, jsonb_agg(jsonb_build_object('p', player_id, 't', team_id, 'v', val, 'd', den, 'n', case when kind = 'line' then coalesce(num, 0) end) order by srk) l from sr where srk <= 5 group by season, cat) y group by season) x) end,
    'career', (select coalesce(jsonb_object_agg(cat, l), '{}') from (select cat, jsonb_agg(jsonb_build_object('p', player_id, 'v', val, 'y', yrs, 'd', den, 'n', case when kind = 'line' then coalesce(num, 0) end) order by rk) l from cr where rk <= 5 group by cat) x)
  ) into out;
  return out;
end $f$;

-- Stat lines for just these players (the old history_lines read every line ever played)
create or replace function public.history_lines_for(p_players text[], p_exclude bigint default null)
returns table (player_id text, team_id text, game_id bigint, season integer, week integer, kind text, ppos text, stats jsonb)
language sql stable security definer set search_path to '' as $$
  select s.player_id, s.team_id, s.game_id, g.season, g.week, g.kind, p.position, public.history_line_stats(s.stats, p.position, s.team_id, g.home_team, r.teams)
  from public.player_game_stats s join public.games g on g.id = s.game_id and g.status = 'final'
  join public.players p on p.id = s.player_id left join public.game_results r on r.game_id = s.game_id
  where s.player_id = any(p_players) and (p_exclude is null or s.game_id <> p_exclude)
$$;
revoke execute on function public.history_lines_for(text[], bigint) from public, anon, authenticated;

-- The league record book: cached until a game is saved, rebuilt from the ledger (fixing the ledger first if it ever needs it)
create or replace function public.history_board() returns jsonb
language plpgsql security definer set search_path to '' as $f$
declare st text; c public.history_cache; b jsonb;
begin
  perform public.history_ledger_heal();
  st := public.history_stamp();
  select * into c from public.history_cache where id = 1;
  if c.stamp = st then return c.data; end if;
  b := public.history_build(null);
  b := jsonb_build_object('players', b, 'teams', public.history_teams(), 'people', public.history_people(b), 'stamp', st, 'built', now(),
    'cats', (select jsonb_agg(to_jsonb(x) order by x.sort) from public.history_categories x));
  insert into public.history_cache (id, stamp, data, built_at) values (1, st, b, now())
  on conflict (id) do update set stamp = excluded.stamp, data = excluded.data, built_at = excluded.built_at;
  return b;
end $f$;

-- One team's record book, same idea
create or replace function public.history_team_board(p_team text) returns jsonb language plpgsql volatile security definer set search_path to '' as $f$
declare st text; c public.history_team_cache; b jsonb;
begin
  if not exists (select 1 from public.teams where id = p_team) then return null; end if;
  perform public.history_ledger_heal();
  st := public.history_stamp();
  select * into c from public.history_team_cache where team_id = p_team;
  if c.stamp = st then return c.data; end if;
  b := public.history_records(null, p_team);
  b := jsonb_build_object('records', b, 'people', public.history_people(b), 'team', p_team, 'stamp', st, 'built', now());
  insert into public.history_team_cache (team_id, stamp, data, built_at) values (p_team, st, b, now())
  on conflict (team_id) do update set stamp = excluded.stamp, data = excluded.data, built_at = excluded.built_at;
  return b;
end $f$;

-- What a broadcast needs (same as 120), reading only the players in the game
create or replace function public.history_context(p_game bigint, p_players text[]) returns jsonb
language plpgsql volatile security definer set search_path to '' as $f$
declare g public.games; b jsonb; tot jsonb; wk int; yrs int; act jsonb; fr jsonb := '{}'; t text; played boolean; fact jsonb; tof jsonb;
begin
  select * into g from public.games where id = p_game;
  if g.id is null then return null; end if;
  perform public.history_ledger_heal();
  played := exists (select 1 from public.game_results where game_id = p_game);
  if played then b := public.history_build(p_game); else b := public.history_board() -> 'players'; end if;
  foreach t in array array[g.home_team, g.away_team] loop
    fr := fr || jsonb_build_object(t, case when played then public.history_records(p_game, t) else public.history_team_board(t) -> 'records' end);
  end loop;
  with mine as (   -- the team each player plays for in this game
    select p.id player_id, coalesce((select s.team_id from public.player_game_stats s where s.game_id = p_game and s.player_id = p.id), p.team_id) team_id
    from public.players p where p.id = any(p_players)
  ), kv as (
    select h.player_id, h.season, (h.team_id = m.team_id) here, e.key k, (e.value #>> '{}')::numeric v
    from public.history_lines_for(p_players, p_game) h join mine m on m.player_id = h.player_id, jsonb_each(h.stats) e
    where h.kind = 'regular' and jsonb_typeof(e.value) = 'number'
  ), agg as (
    select player_id, k,
      case when k in ('rlong','plong','reclong','fglong') then max(v) else sum(v) end c,
      case when k in ('rlong','plong','reclong','fglong') then max(v) filter (where season = g.season) else sum(v) filter (where season = g.season) end s,
      case when k in ('rlong','plong','reclong','fglong') then max(v) filter (where here) else sum(v) filter (where here) end fc,
      case when k in ('rlong','plong','reclong','fglong') then max(v) filter (where here and season = g.season) else sum(v) filter (where here and season = g.season) end fs
    from kv group by 1, 2
  )
  select coalesce(jsonb_object_agg(player_id, jsonb_build_object('c', c, 's', s, 'fc', fc, 'fs', fs)), '{}') into tot from (
    select player_id, jsonb_object_agg(k, c) c, coalesce(jsonb_object_agg(k, s) filter (where s is not null), '{}') s,
      coalesce(jsonb_object_agg(k, fc) filter (where fc is not null), '{}') fc, coalesce(jsonb_object_agg(k, fs) filter (where fs is not null), '{}') fs
    from agg group by player_id) x;
  select coalesce(jsonb_object_agg(p.id, coalesce((select s.team_id from public.player_game_stats s where s.game_id = p_game and s.player_id = p.id), p.team_id)), '{}') into tof
  from public.players p where p.id = any(p_players);
  select count(*), count(distinct season) into wk, yrs from (select distinct season, week from public.games where status = 'final' and kind = 'regular' and id <> p_game) x;
  -- career record holders still playing this season: their record can't "fall" while they're racing for it
  select coalesce(jsonb_agg(distinct h.player_id), '[]') into act from public.history_lines_for(
    array(select x.value -> 0 ->> 'p' from jsonb_each(coalesce(b -> 'career', '{}')) x), p_game) h where h.season = g.season;
  select coalesce(jsonb_agg(distinct h.player_id), '[]') into fact from public.history_lines_for(
    array(select x.value -> 0 ->> 'p' from jsonb_each(fr) f, jsonb_each(coalesce(f.value -> 'career', '{}')) x), p_game) h where h.season = g.season;
  return jsonb_build_object('board', b, 'people', public.history_people(b) || coalesce((select jsonb_object_agg(pk, pv) from jsonb_each(fr) f, jsonb_each(public.history_people(f.value)) p(pk, pv)), '{}'), 'totals', tot, 'season', g.season, 'kind', g.kind,
    'weeks', wk, 'seasons', yrs, 'active', act, 'franchise', fr, 'factive', fact, 'teamof', tof,
    'cats', (select jsonb_agg(to_jsonb(x) order by x.sort) from public.history_categories x));
end $f$;
grant execute on function public.history_board() to anon, authenticated;
grant execute on function public.history_team_board(text) to anon, authenticated;
grant execute on function public.history_context(bigint, text[]) to anon, authenticated;
