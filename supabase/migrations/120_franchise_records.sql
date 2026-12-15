-- 120: Franchise records. Every team gets its own record book (single game, single season and career, every category),
-- counting only what a player did for that team: "most touchdowns ever by a Creeper". history_records builds a record book
-- for the whole league (p_team null, the same as before) or one franchise; each franchise's book is cached until the
-- history changes. The broadcast gets both teams' books and each player's numbers for his team, so a franchise record can
-- fall live on the play that broke it, and the team's inbox hears about it. Also: games played is no longer a
-- single-season record (everyone plays the same 12).

alter table public.history_categories add column if not exists season_ok boolean not null default true;
update public.history_categories set season_ok = false where key = 'all_gp';

create or replace function public.history_records(p_exclude bigint default null, p_team text default null) returns jsonb
language plpgsql stable security definer set search_path to '' as $f$
declare out jsonb;
begin
  with kva as materialized (
    select h.player_id, h.team_id, h.game_id, h.season, h.week, h.kind, h.ppos, e.key k, (e.value #>> '{}')::numeric v
    from public.history_lines(p_exclude) h, jsonb_each(h.stats) e where jsonb_typeof(e.value) = 'number'
  ), kv as materialized (select * from kva where p_team is null or team_id = p_team),   -- a franchise: only what was done for that team
  cats as materialized (select * from public.history_categories),
  ck as (select key cat, unnest(num) k, 'n' r from cats union all select key, unnest(den), 'd' from cats where den is not null),
  lr as (select coalesce(sum(v) filter (where k = 'sa') / nullif(sum(v) filter (where k = 'snaps'), 0), .02) r0 from kva where ppos in ('OT','OG','C')),
  sl as materialized (   -- season totals, one row per player, season and stat
    select player_id, season, k, case when k in ('rlong','plong','reclong','fglong') then max(v) else sum(v) end v from kv where kind = 'regular' group by 1, 2, 3
  ), lastteam as (select distinct on (player_id, season) player_id, season, team_id from kv order by player_id, season, week desc),
  pp as (select id, position from public.players),
  -- how many games a season has had so far (its busiest team), so rate minimums grow with the season like the NFL's
  wk as (select season, least(max(c), 12) g from (select season, team_id, count(distinct game_id) c from kva where kind = 'regular' group by 1, 2) x group by 1),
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
    from sa join cats c on c.key = sa.cat and c.season_ok cross join lr join wk on wk.season = sa.season join pp on pp.id = sa.player_id left join lastteam t on t.player_id = sa.player_id and t.season = sa.season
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
    'leaders', case when p_team is not null then '{}'::jsonb else (select coalesce(jsonb_object_agg(season, l), '{}') from (select season, jsonb_object_agg(cat, l) l from (
                 select season, cat, jsonb_agg(jsonb_build_object('p', player_id, 't', team_id, 'v', val, 'd', den, 'n', case when kind = 'line' then coalesce(num, 0) end) order by srk) l from sr where srk <= 5 group by season, cat) y group by season) x) end,
    'career', (select coalesce(jsonb_object_agg(cat, l), '{}') from (select cat, jsonb_agg(jsonb_build_object('p', player_id, 'v', val, 'y', yrs, 'd', den, 'n', case when kind = 'line' then coalesce(num, 0) end) order by rk) l from cr where rk <= 5 group by cat) x)
  ) into out;
  return out;
end $f$;



-- the league's record book, as before
create or replace function public.history_build(p_exclude bigint default null) returns jsonb
language sql stable security definer set search_path to '' as $$ select public.history_records(p_exclude, null) $$;

-- each franchise's record book, cached until the history changes (one row per team)
create table if not exists public.history_team_cache (team_id text primary key references public.teams(id) on delete cascade, stamp text not null, data jsonb not null, built_at timestamptz not null default now());
alter table public.history_team_cache enable row level security;   -- no policies: only the functions below read and write it

create or replace function public.history_team_board(p_team text) returns jsonb language plpgsql volatile security definer set search_path to '' as $f$
declare st text := public.history_stamp(); c public.history_team_cache; b jsonb;
begin
  if not exists (select 1 from public.teams where id = p_team) then return null; end if;
  select * into c from public.history_team_cache where team_id = p_team;
  if c.stamp = st then return c.data; end if;
  b := public.history_records(null, p_team);
  b := jsonb_build_object('records', b, 'people', public.history_people(b), 'team', p_team, 'stamp', st, 'built', now());
  insert into public.history_team_cache (team_id, stamp, data, built_at) values (p_team, st, b, now())
  on conflict (team_id) do update set stamp = excluded.stamp, data = excluded.data, built_at = excluded.built_at;
  return b;
end $f$;
grant execute on function public.history_team_board(text) to anon, authenticated;

-- What a broadcast needs (as in 113), plus each team's franchise book coming into the game (this game left out when it's
-- already been played), each player's numbers for the team he plays for in this game (fc career, fs this season), and
-- which franchise career holders are still playing this season.
create or replace function public.history_context(p_game bigint, p_players text[]) returns jsonb
language plpgsql volatile security definer set search_path to '' as $f$
declare g public.games; b jsonb; tot jsonb; wk int; yrs int; act jsonb; fr jsonb := '{}'; t text; played boolean; fact jsonb; tof jsonb;
begin
  select * into g from public.games where id = p_game;
  if g.id is null then return null; end if;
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
    from public.history_lines(p_game) h join mine m on m.player_id = h.player_id, jsonb_each(h.stats) e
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
  select coalesce(jsonb_agg(distinct h.player_id), '[]') into act from public.history_lines(p_game) h
  where h.season = g.season and h.player_id in (select x.value -> 0 ->> 'p' from jsonb_each(coalesce(b -> 'career', '{}')) x);
  select coalesce(jsonb_agg(distinct h.player_id), '[]') into fact from public.history_lines(p_game) h
  where h.season = g.season and h.player_id in (select x.value -> 0 ->> 'p' from jsonb_each(fr) f, jsonb_each(coalesce(f.value -> 'career', '{}')) x);
  return jsonb_build_object('board', b, 'people', public.history_people(b) || coalesce((select jsonb_object_agg(pk, pv) from jsonb_each(fr) f, jsonb_each(public.history_people(f.value)) p(pk, pv)), '{}'), 'totals', tot, 'season', g.season, 'kind', g.kind,
    'weeks', wk, 'seasons', yrs, 'active', act, 'franchise', fr, 'factive', fact, 'teamof', tof,
    'cats', (select jsonb_agg(to_jsonb(x) order by x.sort) from public.history_categories x));
end $f$;
grant execute on function public.history_context(bigint, text[]) to anon, authenticated;

-- After a game is saved: a player who just became #1 in his team's record book (beating the old mark) gets a notice in his
-- team's inbox. At most 3 per team per game, biggest first (career, season, single game); no franchise notice when the
-- same player also broke the league record (that one already went out to everyone). A career record only falls when its
-- old holder is done playing, careers count from the second season on, and a problem here never stops the game saving.
create or replace function public.history_after_game_team() returns trigger language plpgsql security definer set search_path to '' as $f$
declare tm text; gm record; before jsonb; after jsonb; lg jsonb; c record; o jsonb; n jsonb; told int; done text[]; who text; was text; tname text; label text; two boolean; vt text; ot text;
begin
  begin
    select g.home_team, g.away_team, g.season into gm from public.games g where g.id = new.game_id;
    two := (select count(distinct season) from public.games where status = 'final' and kind = 'regular') >= 2;
    lg := public.history_board() -> 'players';
    foreach tm in array array[gm.home_team, gm.away_team] loop
      before := public.history_records(new.game_id, tm); after := public.history_team_board(tm) -> 'records'; told := 0; done := '{}';
      select name into tname from public.teams where id = tm;
      for c in
        select x.*, s.scope, s.ord from public.history_categories x
        cross join (values ('career', 1), ('season', 2), ('game', 3)) s(scope, ord)
        where x.notify and not x.bad and (s.scope <> 'game' or x.game_ok) and (s.scope <> 'season' or x.season_ok) and (x.kind <> 'max' or s.scope = 'game') and (s.scope <> 'career' or two)
        order by s.ord, x.sort
      loop
        exit when told >= 3;
        continue when c.key = any(done);
        o := before -> c.scope -> c.key -> 0; n := after -> c.scope -> c.key -> 0;
        continue when o is null or n is null;
        continue when (n ->> 'p') = (o ->> 'p') and coalesce(n ->> 's', '') = coalesce(o ->> 's', '') and coalesce(n ->> 'g', '') = coalesce(o ->> 'g', '');
        continue when case when c.lower then (n ->> 'v')::numeric >= (o ->> 'v')::numeric else (n ->> 'v')::numeric <= (o ->> 'v')::numeric end;
        continue when (lg -> c.scope -> c.key -> 0 ->> 'p') = (n ->> 'p') and coalesce(lg -> c.scope -> c.key -> 0 ->> 's', '') = coalesce(n ->> 's', '')
          and coalesce(lg -> c.scope -> c.key -> 0 ->> 'g', '') = coalesce(n ->> 'g', '');   -- he holds the league record too: that notice already went out
        continue when c.scope = 'career' and (o ->> 'p') <> (n ->> 'p') and exists (select 1 from public.player_game_stats x join public.games y on y.id = x.game_id
          where x.player_id = o ->> 'p' and y.season = gm.season and y.status = 'final' and y.kind = 'regular' and x.game_id <> new.game_id);
        select name into who from public.players where id = n ->> 'p';
        select name into was from public.players where id = o ->> 'p';
        label := case when c.kind = 'max' then 'all-time' when c.scope = 'career' then 'career' when c.scope = 'season' then 'single-season' else 'single-game' end;
        vt := case when c.kind = 'line' then format('%s sacks allowed in %s snaps', n ->> 'n', n ->> 'd') else public.history_fmt((n ->> 'v')::numeric, c.fmt) end;
        ot := case when c.kind = 'line' then format('%s in %s', o ->> 'n', o ->> 'd') else public.history_fmt((o ->> 'v')::numeric, c.fmt) end;
        perform public.notify(tm, false, false, 'record', format('🏟️ %s set the %s %s %s record', who, tname, label, lower(c.label)),
          format('%s, topping %s.', vt, case when (n ->> 'p') = (o ->> 'p') then 'his own ' || ot else coalesce(was, 'the old mark') || '''s ' || ot end),
          jsonb_build_object('player', n ->> 'p', 'team', tm, 'cat', c.key, 'scope', c.scope, 'franchise', true, 'value', n -> 'v', 'prev_value', o -> 'v', 'game', new.game_id));
        told := told + 1; done := done || c.key;
      end loop;
    end loop;
  exception when others then
    raise warning 'history_after_game_team: %', sqlerrm;
  end;
  return null;
end $f$;

do $t$ begin
  if not exists (select 1 from pg_trigger where tgname = 'game_results_history_team' and tgrelid = 'public.game_results'::regclass) then
    create constraint trigger game_results_history_team after insert on public.game_results deferrable initially deferred
      for each row execute function public.history_after_game_team();
  end if;
end $t$;
