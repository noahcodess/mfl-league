-- 112: what a broadcast needs to show League History during a game: the record book coming into the game (this game left
-- out when it's already been played, so a replay shows the same graphics), each player's season and career numbers coming
-- in (regular season), how many weeks and seasons of history there are, and the top 5 of every season (was top 3).

create or replace function public.history_build(p_exclude bigint default null) returns jsonb
language plpgsql stable security definer set search_path to '' as $f$
declare out jsonb;
begin
  with kv as materialized (
    select h.player_id, h.team_id, h.game_id, h.season, h.week, h.kind, h.ppos, e.key k, (e.value #>> '{}')::numeric v
    from public.history_lines(p_exclude) h, jsonb_each(h.stats) e where jsonb_typeof(e.value) = 'number'
  ), cats as materialized (select * from public.history_categories),
  ck as (select key cat, unnest(num) k, 'n' r from cats union all select key, unnest(den), 'd' from cats where den is not null),
  lr as (select coalesce(sum(v) filter (where k = 'sa') / nullif(sum(v) filter (where k = 'snaps'), 0), .02) r0 from kv where ppos in ('OT','OG','C')),
  sl as materialized (   -- season totals, one row per player, season and stat
    select player_id, season, k, case when k in ('rlong','plong','reclong','fglong') then max(v) else sum(v) end v from kv where kind = 'regular' group by 1, 2, 3
  ), lastteam as (select distinct on (player_id, season) player_id, season, team_id from kv order by player_id, season, week desc),
  pp as (select id, position from public.players),
  -- how many games a season has had so far (its busiest team), so rate minimums grow with the season like the NFL's
  wk as (select season, least(max(c), 12) g from (select season, team_id, count(distinct game_id) c from kv where kind = 'regular' group by 1, 2) x group by 1),
  tw as (select coalesce(sum(g), 0) total from wk),
  ga as (
    select ck.cat, kv.player_id, kv.team_id, kv.game_id, kv.season, kv.week, kv.kind, kv.ppos,
      sum(v) filter (where r = 'n') num, sum(v) filter (where r = 'd') den, max(v) filter (where r = 'n') mx,
      sum(v) filter (where r = 'n' and k = 'cmp') cmp, sum(v) filter (where r = 'n' and k = 'pyds') pyds, sum(v) filter (where r = 'n' and k = 'ptd') ptd, sum(v) filter (where r = 'n' and k = 'int') ints
    from kv join ck using (k) group by 1, 2, 3, 4, 5, 6, 7, 8
  ), gv as (
    select ga.*, c.lower, public.history_score(c.kind, ga.num, ga.den, ga.mx, ga.cmp, ga.pyds, ga.ptd, ga.ints, c.mult, c.min_g, lr.r0) val
    from ga join cats c on c.key = ga.cat and c.game_ok cross join lr where c.pos is null or ga.ppos = any(c.pos)
  ), gr as (
    select *, row_number() over (partition by cat order by case when lower then val end, case when not lower then val end desc, game_id, player_id) rk from gv where val is not null
  ), sa as (
    select ck.cat, sl.player_id, sl.season,
      sum(v) filter (where r = 'n') num, sum(v) filter (where r = 'd') den, max(v) filter (where r = 'n') mx,
      sum(v) filter (where r = 'n' and k = 'cmp') cmp, sum(v) filter (where r = 'n' and k = 'pyds') pyds, sum(v) filter (where r = 'n' and k = 'ptd') ptd, sum(v) filter (where r = 'n' and k = 'int') ints
    from sl join ck using (k) group by 1, 2, 3
  ), sv as (
    select sa.*, t.team_id, c.lower, c.kind, public.history_score(c.kind, sa.num, sa.den, sa.mx, sa.cmp, sa.pyds, sa.ptd, sa.ints, c.mult, least(c.min_s, ceil(c.min_s * wk.g / 12.0)), lr.r0) val
    from sa join cats c on c.key = sa.cat cross join lr join wk on wk.season = sa.season join pp on pp.id = sa.player_id left join lastteam t on t.player_id = sa.player_id and t.season = sa.season
    where c.pos is null or pp.position = any(c.pos)
  ), sr as (
    select *, row_number() over (partition by cat order by case when lower then val end, case when not lower then val end desc, season, player_id) rk,
      row_number() over (partition by cat, season order by case when lower then val end, case when not lower then val end desc, player_id) srk
    from sv where val is not null
  ), cl as (
    select player_id, k, case when k in ('rlong','plong','reclong','fglong') then max(v) else sum(v) end v, count(distinct season) yrs from sl group by 1, 2
  ), ca as (
    select ck.cat, cl.player_id, max(yrs) yrs,
      sum(v) filter (where r = 'n') num, sum(v) filter (where r = 'd') den, max(v) filter (where r = 'n') mx,
      sum(v) filter (where r = 'n' and k = 'cmp') cmp, sum(v) filter (where r = 'n' and k = 'pyds') pyds, sum(v) filter (where r = 'n' and k = 'ptd') ptd, sum(v) filter (where r = 'n' and k = 'int') ints
    from cl join ck using (k) group by 1, 2
  ), cv as (
    select ca.*, c.lower, c.kind, public.history_score(c.kind, ca.num, ca.den, ca.mx, ca.cmp, ca.pyds, ca.ptd, ca.ints, c.mult, least(c.min_c, ceil(c.min_s * tw.total / 12.0)), lr.r0) val
    from ca join cats c on c.key = ca.cat cross join lr cross join tw join pp on pp.id = ca.player_id where c.pos is null or pp.position = any(c.pos)
  ), cr as (
    select *, row_number() over (partition by cat order by case when lower then val end, case when not lower then val end desc, player_id) rk from cv where val is not null
  )
  select jsonb_build_object(
    'game', (select coalesce(jsonb_object_agg(cat, l), '{}') from (select cat, jsonb_agg(jsonb_build_object('p', player_id, 't', team_id, 'g', game_id, 's', season, 'w', week, 'k', kind, 'v', val, 'd', den) order by rk) l from gr where rk <= 5 group by cat) x),
    'season', (select coalesce(jsonb_object_agg(cat, l), '{}') from (select cat, jsonb_agg(jsonb_build_object('p', player_id, 't', team_id, 's', season, 'v', val, 'd', den, 'n', case when kind = 'line' then coalesce(num, 0) end) order by rk) l from sr where rk <= 5 group by cat) x),
    'leaders', (select coalesce(jsonb_object_agg(season, l), '{}') from (select season, jsonb_object_agg(cat, l) l from (
                 select season, cat, jsonb_agg(jsonb_build_object('p', player_id, 't', team_id, 'v', val, 'd', den, 'n', case when kind = 'line' then coalesce(num, 0) end) order by srk) l from sr where srk <= 5 group by season, cat) y group by season) x),
    'career', (select coalesce(jsonb_object_agg(cat, l), '{}') from (select cat, jsonb_agg(jsonb_build_object('p', player_id, 'v', val, 'y', yrs, 'd', den, 'n', case when kind = 'line' then coalesce(num, 0) end) order by rk) l from cr where rk <= 5 group by cat) x)
  ) into out;
  return out;
end $f$;


create or replace function public.history_context(p_game bigint, p_players text[]) returns jsonb
language plpgsql volatile security definer set search_path to '' as $f$
declare g public.games; b jsonb; tot jsonb; wk int; yrs int;
begin
  select * into g from public.games where id = p_game;
  if g.id is null then return null; end if;
  if exists (select 1 from public.game_results where game_id = p_game) then b := public.history_build(p_game);
  else b := public.history_board() -> 'players'; end if;
  with kv as (
    select h.player_id, h.season, e.key k, (e.value #>> '{}')::numeric v
    from public.history_lines(p_game) h, jsonb_each(h.stats) e
    where h.player_id = any(p_players) and h.kind = 'regular' and jsonb_typeof(e.value) = 'number'
  ), c as (
    select player_id, jsonb_object_agg(k, v) t from (select player_id, k, case when k in ('rlong','plong','reclong','fglong') then max(v) else sum(v) end v from kv group by 1, 2) x group by 1
  ), s as (
    select player_id, jsonb_object_agg(k, v) t from (select player_id, k, case when k in ('rlong','plong','reclong','fglong') then max(v) else sum(v) end v from kv where season = g.season group by 1, 2) x group by 1
  )
  select coalesce(jsonb_object_agg(c.player_id, jsonb_build_object('c', c.t, 's', coalesce(s.t, '{}'::jsonb))), '{}') into tot from c left join s using (player_id);
  select count(*), count(distinct season) into wk, yrs from (select distinct season, week from public.games where status = 'final' and kind = 'regular' and id <> p_game) x;
  return jsonb_build_object('board', b, 'people', public.history_people(b), 'totals', tot, 'season', g.season, 'kind', g.kind, 'weeks', wk, 'seasons', yrs,
    'cats', (select jsonb_agg(to_jsonb(x) order by x.sort) from public.history_categories x));
end $f$;
grant execute on function public.history_context(bigint, text[]) to anon, authenticated;
