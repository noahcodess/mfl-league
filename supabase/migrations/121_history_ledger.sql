-- History ledger: every game's record values, every player's season and career totals, stored as games are saved.
-- Before this the record book re-added every stat line ever played on every look and every save, which got slower
-- each week (a full season took over 20 seconds, past the 8-second limit a game save has). Now a save only updates the
-- players in that game, and the record book reads the stored totals. Same numbers, same rules as migration 120.

-- One stat line as the record book counts it: games played, and snaps (from the team's plays when the sim didn't count them)
create or replace function public.history_line_stats(p_stats jsonb, p_pos text, p_team text, p_home text, p_teams jsonb) returns jsonb
language sql immutable set search_path to '' as $$
  select p_stats || jsonb_build_object('gp', 1, 'snaps', coalesce((p_stats ->> 'snaps')::numeric,
    case when p_pos in ('QB','RB','WR','TE','OT','OG','C') then (p_teams -> (case when p_team = p_home then 'home' else 'away' end) ->> 'plays')::numeric
         when p_pos in ('DE','DL','DT','LB','CB','SS') then (p_teams -> (case when p_team = p_home then 'away' else 'home' end) ->> 'plays')::numeric
         else 0 end, 0))
$$;

-- A player's value in one game, per record category (only values that count as a game record)
create table if not exists public.history_game (
  cat text not null, game_id bigint not null, player_id text not null, team_id text not null,
  season int not null, week int not null, kind text not null, val numeric not null, den numeric,
  primary key (cat, game_id, player_id)
);
create index if not exists history_game_top on public.history_game (cat, val desc, game_id, player_id);
create index if not exists history_game_team on public.history_game (team_id, cat, val desc, game_id, player_id);
create index if not exists history_game_game on public.history_game (game_id);

-- A player's regular-season totals per category: scope '' = the whole league, a team id = only what he did for that team
create table if not exists public.history_season (
  cat text not null, player_id text not null, season int not null, scope text not null, team_id text,
  num numeric, den numeric, mx numeric, cmp numeric, pyds numeric, ptd numeric, ints numeric, keys text[] not null default '{}',
  val numeric,   -- before the season's minimum (rates) and the league sack rate (line): those are applied when the book is read
  primary key (cat, player_id, season, scope)
);
create index if not exists history_season_scope on public.history_season (scope, cat);
create index if not exists history_season_player on public.history_season (player_id, season);

-- A player's career totals per category, same scopes
create table if not exists public.history_career (
  cat text not null, player_id text not null, scope text not null,
  num numeric, den numeric, mx numeric, cmp numeric, pyds numeric, ptd numeric, ints numeric, yrs int, val numeric,
  primary key (cat, player_id, scope)
);
create index if not exists history_career_scope on public.history_career (scope, cat);

alter table public.history_game enable row level security;     -- no policies: only the record book functions read these
alter table public.history_season enable row level security;
alter table public.history_career enable row level security;

-- Game values for these games, straight from their stat lines
create or replace function public.history_game_calc(p_games bigint[]) returns setof public.history_game
language sql stable security definer set search_path to '' as $$
  with ln as materialized (
    select s.player_id, s.team_id, s.game_id, g.season, g.week, g.kind, public.history_line_stats(s.stats, p.position, s.team_id, g.home_team, r.teams) stats
    from public.player_game_stats s join public.games g on g.id = s.game_id and g.status = 'final'
    join public.players p on p.id = s.player_id left join public.game_results r on r.game_id = s.game_id
    where s.game_id = any(p_games)
  ), kv as (
    select l.player_id, l.team_id, l.game_id, l.season, l.week, l.kind, e.key k, (e.value #>> '{}')::numeric v
    from ln l, jsonb_each(l.stats) e where jsonb_typeof(e.value) = 'number'
  ), ck as (
    select c.key cat, unnest(c.num) k, 'n' r from public.history_categories c union all select c.key, unnest(c.den), 'd' from public.history_categories c where c.den is not null
  ), ga as (
    select ck.cat, kv.player_id, kv.team_id, kv.game_id, kv.season, kv.week, kv.kind,
      sum(v) filter (where r = 'n') num, sum(v) filter (where r = 'd') den, max(v) filter (where r = 'n') mx,
      sum(v) filter (where r = 'n' and kv.k = 'cmp') cmp, sum(v) filter (where r = 'n' and kv.k = 'pyds') pyds,
      sum(v) filter (where r = 'n' and kv.k = 'ptd') ptd, sum(v) filter (where r = 'n' and kv.k = 'int') ints
    from kv join ck on ck.k = kv.k group by 1, 2, 3, 4, 5, 6, 7
  )
  select x.cat, x.game_id, x.player_id, x.team_id, x.season, x.week, x.kind, x.v, x.den from (
    select ga.*, public.history_score(c.kind, ga.num, ga.den, ga.mx, ga.cmp, ga.pyds, ga.ptd, ga.ints, c.mult, c.min_g, 0) v
    from ga join public.history_categories c on c.key = ga.cat and c.game_ok and c.kind <> 'line') x
  where x.v is not null
$$;

-- Season totals for these players (p_seasons lines up with p_players; a null season = every season), leaving out one game if asked
create or replace function public.history_season_calc(p_players text[], p_seasons int[], p_exclude bigint default null) returns setof public.history_season
language sql stable security definer set search_path to '' as $$
  with pr as (select distinct x.p, x.s from unnest(p_players, p_seasons) x(p, s) where x.p is not null),
  ln as materialized (
    select s.player_id, s.team_id, s.game_id, g.season, g.week, g.kind, public.history_line_stats(s.stats, p.position, s.team_id, g.home_team, r.teams) stats
    from pr join public.player_game_stats s on s.player_id = pr.p and (pr.s is null or s.season = pr.s)
    join public.games g on g.id = s.game_id and g.status = 'final'
    join public.players p on p.id = s.player_id left join public.game_results r on r.game_id = s.game_id
    where p_exclude is null or s.game_id <> p_exclude
  ), kv as (
    select l.player_id, l.team_id, l.season, e.key k, (e.value #>> '{}')::numeric v
    from ln l, jsonb_each(l.stats) e where l.kind = 'regular' and jsonb_typeof(e.value) = 'number'
  ), sl as (
    select player_id, season, case when grouping(team_id) = 1 then '' else team_id end scope, k,
      case when k in ('rlong','plong','reclong','fglong') then max(v) else sum(v) end v
    from kv group by grouping sets ((player_id, season, k), (player_id, season, team_id, k))
  ), ck as (
    select c.key cat, unnest(c.num) k, 'n' r from public.history_categories c union all select c.key, unnest(c.den), 'd' from public.history_categories c where c.den is not null
  ), sa as (
    select ck.cat, sl.player_id, sl.season, sl.scope,
      sum(v) filter (where r = 'n') num, sum(v) filter (where r = 'd') den, max(v) filter (where r = 'n') mx,
      sum(v) filter (where r = 'n' and sl.k = 'cmp') cmp, sum(v) filter (where r = 'n' and sl.k = 'pyds') pyds,
      sum(v) filter (where r = 'n' and sl.k = 'ptd') ptd, sum(v) filter (where r = 'n' and sl.k = 'int') ints,
      array_agg(distinct sl.k order by sl.k) keys
    from sl join ck on ck.k = sl.k group by 1, 2, 3, 4
  ), lt as (select distinct on (player_id, season) player_id, season, team_id from ln order by player_id, season, week desc)
  select sa.cat, sa.player_id, sa.season, sa.scope, case when sa.scope = '' then lt.team_id else sa.scope end,
    sa.num, sa.den, sa.mx, sa.cmp, sa.pyds, sa.ptd, sa.ints, sa.keys,
    case when c.kind = 'line' then null else public.history_score(c.kind, sa.num, sa.den, sa.mx, sa.cmp, sa.pyds, sa.ptd, sa.ints, c.mult, 1, 0) end
  from sa join public.history_categories c on c.key = sa.cat left join lt on lt.player_id = sa.player_id and lt.season = sa.season
$$;

-- Career totals from season rows (seasons counted per stat, like the old book)
create or replace function public.history_career_calc(p_rows public.history_season[]) returns setof public.history_career
language sql stable security definer set search_path to '' as $$
  with r as (select * from unnest(p_rows)),
  ky as (select r.cat, r.player_id, r.scope, k, count(*) n from r, unnest(r.keys) k group by 1, 2, 3, 4),
  yr as (select cat, player_id, scope, max(n)::int yrs from ky group by 1, 2, 3),
  a as (
    select r.cat, r.player_id, r.scope, c.kind, c.mult,
      case when c.kind = 'max' then max(r.num) else sum(r.num) end num, sum(r.den) den, max(r.mx) mx,
      sum(r.cmp) cmp, sum(r.pyds) pyds, sum(r.ptd) ptd, sum(r.ints) ints
    from r join public.history_categories c on c.key = r.cat group by 1, 2, 3, 4, 5
  )
  select a.cat, a.player_id, a.scope, a.num, a.den, a.mx, a.cmp, a.pyds, a.ptd, a.ints, yr.yrs,
    case when a.kind = 'line' then null else public.history_score(a.kind, a.num, a.den, a.mx, a.cmp, a.pyds, a.ptd, a.ints, a.mult, 1, 0) end
  from a join yr on yr.cat = a.cat and yr.player_id = a.player_id and yr.scope = a.scope
$$;

revoke execute on function public.history_game_calc(bigint[]), public.history_season_calc(text[], int[], bigint),
  public.history_career_calc(public.history_season[]) from public, anon, authenticated;
