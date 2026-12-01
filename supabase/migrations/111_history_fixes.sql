-- 111: League History fixes. Rate minimums (completion %, yards per carry, passer rating...) grow with the games played,
-- like the NFL's leaderboards: a full season needs 100 pass attempts, Week 3 needs 25, and a career needs the same per-game
-- pace across every game played (up to its full minimum). Bad stats (interceptions thrown, fumbles lost, times sacked,
-- drops, penalties) get flagged so the History page gives their #1 a poop instead of a crown, and they never send notices.

alter table public.history_categories add column if not exists bad boolean not null default false;
update public.history_categories set bad = true, notify = false where key = 'pass_int';
insert into public.history_categories (key, label, grp, kind, num, den, mult, lower, min_g, min_s, min_c, fmt, sort, game_ok, notify, pos, bad) values
  ('pass_sk', 'Times sacked', 'Passing', 'sum', '{sk}', null, 1, false, null, null, null, 'int', 19, true, false, null, true),
  ('rec_drops', 'Drops', 'Receiving', 'sum', '{drops}', null, 1, false, null, null, null, 'int', 37, true, false, null, true),
  ('all_fuml', 'Fumbles lost', 'Overall', 'sum', '{fuml}', null, 1, false, null, null, null, 'int', 84, true, false, null, true),
  ('all_pen', 'Penalties', 'Overall', 'sum', '{pen}', null, 1, false, null, null, null, 'int', 85, true, false, null, true)
on conflict (key) do update set label = excluded.label, grp = excluded.grp, num = excluded.num, sort = excluded.sort, notify = false, bad = true;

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
                 select season, cat, jsonb_agg(jsonb_build_object('p', player_id, 't', team_id, 'v', val, 'd', den, 'n', case when kind = 'line' then coalesce(num, 0) end) order by srk) l from sr where srk <= 3 group by season, cat) y group by season) x),
    'career', (select coalesce(jsonb_object_agg(cat, l), '{}') from (select cat, jsonb_agg(jsonb_build_object('p', player_id, 'v', val, 'y', yrs, 'd', den, 'n', case when kind = 'line' then coalesce(num, 0) end) order by rk) l from cr where rk <= 5 group by cat) x)
  ) into out;
  return out;
end $f$;
