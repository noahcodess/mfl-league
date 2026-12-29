-- 150: two things. (1) Good players bring their number with them to a new team, and a lesser teammate wearing it may hand it over.
-- (2) The Hall of Fame: every Birthday & Farewell, the best careers that just ended are inducted. Inductions are entries in the
-- permanent league log ('hall_of_fame'), so undoing a step, TEST mode and the ceremony's secrecy all cover them already.

-- ---- numbers ----
alter table public.players add column if not exists last_number int;   -- what he last wore, while he's between teams
create or replace function public.keep_last_number() returns trigger language plpgsql set search_path to '' as $$
begin new.last_number := old.number; return new; end $$;
drop trigger if exists players_last_number on public.players;
create trigger players_last_number before update of number on public.players for each row when (old.number is not null and new.number is null) execute function public.keep_last_number();

-- The number he'll wear on this team. Most good players (4 stars and up) want to keep theirs, lesser ones usually don't mind. If a
-- teammate has it, he only gives it up for a player who's 4 stars or better and clearly better than him, and only if he's in a good
-- enough mood: 3 stars and under often do, 3.5 almost never, 4 and up never. A star who can't get his takes one that looks like it.
create or replace function public.pick_number(p_player text, p_team text) returns int language plpgsql security definer set search_path to '' as $$
declare pl public.players; h public.players; want int; n int; odds numeric;
begin
  select * into pl from public.players where id = p_player;
  want := coalesce(pl.number, pl.last_number);
  if want is null or (pl.previous_team_id is distinct from p_team and random() >= case when pl.stars >= 5 then 0.97 when pl.stars >= 4.5 then 0.92 when pl.stars >= 4 then 0.8 when pl.stars >= 3.5 then 0.45 when pl.stars >= 3 then 0.2 else 0.08 end) then
    return public.assign_number(p_team, pl.position);
  end if;
  select * into h from public.players where team_id = p_team and number = want and id <> p_player;
  if h.id is null then return want; end if;
  if pl.stars >= 4 and coalesce(h.stars, 0) < 4 and pl.stars - coalesce(h.stars, 0) >= 1 then
    odds := (case when h.stars >= 3.5 then 0.1 else 0.6 + 0.1 * (pl.stars - coalesce(h.stars, 0) - 1) end) * case h.mood when 'excited' then 1.25 when 'happy' then 1.15 when 'unhappy' then 0.3 when 'angry' then 0 else 1 end;
    if random() < odds then
      n := public.assign_number(p_team, h.position);
      update public.players set number = n where id = h.id;
      perform public.log_event('number_given', p_player, p_team, format('%s gave up #%s so %s could keep it. He wears #%s now.', h.name, want, pl.name, n), jsonb_build_object('number', want, 'from', h.id, 'new', n));
      return want;
    end if;
  end if;
  if pl.stars >= 4 then   -- close to it: the digits flipped, one away, or ten away
    select x.c into n from unnest(array[case when want > 9 then (want % 10) * 10 + want / 10 else want * 11 end, want + 1, want - 1, want + 10, want - 10]) with ordinality x(c, o)
      where x.c between 0 and 99 and x.c <> want and not exists (select 1 from public.players y where y.team_id = p_team and y.number = x.c) order by x.o limit 1;
    if n is not null then return n; end if;
  end if;
  return public.assign_number(p_team, pl.position);
end $$;

create or replace function public.join_team(p_player text, p_team text) returns void language plpgsql security definer set search_path to '' as $$
declare pos text; n int;
begin
  select position into pos from public.players where id = p_player;
  n := public.pick_number(p_player, p_team);
  update public.players set team_id = p_team, status = 'active', number = n where id = p_player;
  perform public.place_depth(p_team, pos);
end $$;

-- A trade takes everyone's old jersey off first, so nobody is asked for a number by a man he's being traded for.
do $do$
declare d text := pg_get_functiondef('public.execute_trade(bigint, text)'::regprocedure); n text;
begin
  n := replace(d, '  for it in select * from public.trade_items where trade_id = t.id loop', '  update public.players set number = null where number is not null and id in (select player_id from public.trade_items where trade_id = t.id);
  for it in select * from public.trade_items where trade_id = t.id loop');
  if n = d then raise exception 'execute_trade: marker not found'; end if; execute n;
end $do$;


-- Undoing a step puts these back too.
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.take_snapshot(text)'::regprocedure); n := replace(d, '''number'', number, ', '''number'', number, ''last_number'', last_number, ');
  if n = d then raise exception 'take_snapshot: marker not found'; end if; execute n;
  d := pg_get_functiondef('public.undo_last_step()'::regprocedure); n := replace(d, '    previous_team_id = case when x ?', '    last_number = case when x ? ''last_number'' then (x->>''last_number'')::int else p.last_number end,
    previous_team_id = case when x ?');
  if n = d then raise exception 'undo_last_step: marker not found'; end if; execute n;
end $do$;

-- ---- the Hall of Fame ----
-- What one game was worth, by position: the same scoring the awards use (awardMath.js), plus kickers.
create or replace function public.hof_points(s jsonb, pos text) returns numeric language sql immutable set search_path to '' as $$
  select case when pos in ('QB', 'RB', 'WR', 'TE', 'OT', 'OG', 'C') then
      coalesce((s ->> 'pyds')::numeric, 0) * 0.045 + coalesce((s ->> 'ptd')::numeric, 0) * 4.5 - coalesce((s ->> 'int')::numeric, 0) * 4.5 - coalesce((s ->> 'sk')::numeric, 0) * 0.7 + (coalesce((s ->> 'cmp')::numeric, 0) - 0.62 * coalesce((s ->> 'att')::numeric, 0)) * 0.8
      + coalesce((s ->> 'ryds')::numeric, 0) * 0.1 + coalesce((s ->> 'rtd')::numeric, 0) * 6 + coalesce((s ->> 'brk')::numeric, 0) * 0.3 - coalesce((s ->> 'fuml')::numeric, 0) * 4 + coalesce((s ->> 'rec')::numeric, 0) * 0.4 + coalesce((s ->> 'recyds')::numeric, 0) * 0.1 + coalesce((s ->> 'rectd')::numeric, 0) * 6 - coalesce((s ->> 'drops')::numeric, 0) + (coalesce((s ->> 'rec')::numeric, 0) - 0.65 * coalesce((s ->> 'tgt')::numeric, 0)) * 0.6
      + case when pos in ('OT', 'OG', 'C') then - coalesce((s ->> 'sa')::numeric, 0) * 5 - coalesce((s ->> 'pa')::numeric, 0) else 0 end
    when pos = 'K' then coalesce((s ->> 'fgm')::numeric, 0) * 3 - (coalesce((s ->> 'fga')::numeric, 0) - coalesce((s ->> 'fgm')::numeric, 0)) * 3 + coalesce((s ->> 'in20')::numeric, 0) * 0.7
    else coalesce((s ->> 'tkl')::numeric, 0) * 0.85 + coalesce((s ->> 'tfl')::numeric, 0) * 1.5 + coalesce((s ->> 'sacks')::numeric, 0) * 5 + coalesce((s ->> 'pres')::numeric, 0) + coalesce((s ->> 'pd')::numeric, 0) * 4 + coalesce((s ->> 'dint')::numeric, 0) * 9 + coalesce((s ->> 'ff')::numeric, 0) * 4 + coalesce((s ->> 'fr')::numeric, 0) * 3 + coalesce((s ->> 'dtd')::numeric, 0) * 6 - coalesce((s ->> 'miss')::numeric, 0) * 0.7 - coalesce((s ->> 'cmpd')::numeric, 0) * 0.35 end
$$;

-- Every season these players had on the site, graded against everyone at their position that year: 0 is an ordinary starter, 1 is about
-- the best 1 in 20. Fewer games count for less. place: where he ranked at his position.
create or replace function public.hof_seasons(p_players text[]) returns table (player_id text, season int, games int, grade numeric, place int) language sql stable security definer set search_path to '' as $$
  with yrs as (select distinct s.season from public.player_game_stats s where s.player_id = any (p_players)),
  tot as (
    select s.player_id, s.season, count(*)::int games, sum(public.hof_points(s.stats, p.position)) / count(*) per,
      case when p.position in ('OT', 'OG', 'C') then 'OL' when p.position in ('DE', 'DT', 'DL') then 'DL' when p.position in ('CB', 'SS', 'FS') then 'DB' else p.position end grp
    from public.player_game_stats s join public.games g on g.id = s.game_id and g.kind = 'regular' join public.players p on p.id = s.player_id
    where s.season in (select yrs.season from yrs) group by s.player_id, s.season, p.position
  ), most as (select tot.season, max(tot.games) m from tot group by 1),
  norm as (select tot.season, tot.grp, percentile_cont(0.5) within group (order by tot.per) mid, percentile_cont(0.95) within group (order by tot.per) hi from tot join most using (season) where tot.games >= least(4, most.m) group by 1, 2),
  g as (select tot.*, (((tot.per - n.mid) / greatest(0.5, n.hi - n.mid)) * sqrt(tot.games::numeric / most.m))::numeric grade from tot join norm n using (season, grp) join most using (season)),
  r as (select g.*, rank() over (partition by g.season, g.grp order by g.grade desc)::int place from g)
  select r.player_id, r.season, r.games, round(r.grade, 3), r.place from r where r.player_id = any (p_players)
$$;


-- Everything he did, for the vote and for his page in the Hall: his score is his good seasons added up (an ordinary season is worth nothing),
-- plus his awards, his championships as a regular, and a little for years before the site if he was one of the best rated.
create or replace function public.hof_resumes(p_players text[], p_season int) returns table (player_id text, score numeric, resume jsonb) language sql stable security definer set search_path to '' as $$
  with ids as (select p.id, p.position, p.rookie_season, coalesce(p.peak_stars, p.stars, 0) peak, p.age - 1 age, p.last_number,
      (select e.team_id from public.league_events e where e.player_id = p.id and e.kind = 'retired' order by e.id desc limit 1) team_id from public.players p where p.id = any (p_players)),
  site as (select coalesce(min(g.season), p_season) s from public.games g where g.kind = 'regular' and g.status = 'final'),
  sea as (select * from public.hof_seasons(p_players)),
  ln as (select s.player_id, s.season, s.team_id, s.stats from public.player_game_stats s join public.games g on g.id = s.game_id and g.kind = 'regular' where s.player_id = any (p_players)),
  tot as (select x.player_id, jsonb_object_agg(x.k, x.v) s from (
      select l.player_id, e.key k, case when e.key in ('rlong', 'plong', 'reclong', 'fglong') then max((e.value #>> '{}')::numeric) else sum((e.value #>> '{}')::numeric) end v
      from ln l, jsonb_each(l.stats) e where jsonb_typeof(e.value) = 'number' group by 1, 2) x group by 1),
  by_team as (select l.player_id, l.season, l.team_id, count(*) n from ln l group by 1, 2, 3),
  rings as (select b.player_id, jsonb_agg(jsonb_build_object('season', b.season, 'team', b.team_id) order by b.season) r, count(*) n from by_team b
    join public.team_seasons t on t.season = b.season and t.team_id = b.team_id and t.playoff = 'champion' where b.n >= 6 group by 1),
  won as (select a.entries -> 0 ->> 'id' player_id, jsonb_agg(jsonb_build_object('season', a.season, 'award', a.award) order by a.season, a.award) w,
      sum(case a.award when 'mvp' then 1 when 'opoy' then 0.75 when 'dpoy' then 0.75 else 0.25 end) pts
    from public.season_awards a where a.in_test = public.in_sandbox() and a.season < p_season and a.award in ('mvp', 'opoy', 'dpoy', 'roy', 'oroy', 'droy', 'cpoy') and a.entries -> 0 ->> 'id' = any (p_players) group by 1),
  stops as (   -- his teams in order: where he played, every trade, and the team he retired with. Players from before the site only have the last two.
    select q.player_id, q.team_id, min(q.k) k from (
      select b.player_id, b.team_id, b.season + 0.05 k from by_team b
      union all select m.player_id, m.from_team, coalesce(m.season, 0) - 0.1 from public.player_moves m where m.player_id = any (p_players)
      union all select m.player_id, m.to_team, coalesce(m.season, 0) + 0.1 from public.player_moves m where m.player_id = any (p_players)
      union all select i.id, i.team_id, p_season + 1 from ids i) q
    where q.team_id is not null group by 1, 2),
  teams as (select s.player_id, jsonb_agg(s.team_id order by s.k) t from stops s group by 1),
  sm as (select s.player_id, sum(greatest(0, s.grade)) pts, count(*) n, sum(s.games) games, min(s.season) lo, max(s.season) hi, count(*) filter (where s.place <= 3) top3,
      (array_agg(jsonb_build_object('season', s.season, 'place', s.place) order by s.grade desc))[1] best from sea s group by 1),
  pre as (select i.id, case when i.rookie_season is null then least(5, greatest(0, i.age - (p_season - 1 - site.s) - 21)) else 0 end yrs from ids i, site)   -- years he'd already played when the site started
  select i.id, round(coalesce(sm.pts, 0) + coalesce(won.pts, 0) + 0.3 * coalesce(rings.n, 0) + pre.yrs * case when i.peak >= 5 then 0.5 when i.peak >= 4.5 then 0.3 else 0 end, 3),
    jsonb_strip_nulls(jsonb_build_object('seasons', coalesce(sm.n, 0), 'games', coalesce(sm.games, 0), 'from', sm.lo, 'to', sm.hi, 'stats', tot.s, 'best', sm.best, 'top3', coalesce(sm.top3, 0), 'before', pre.yrs,
      'awards', won.w, 'rings', rings.r, 'teams', coalesce(teams.t, '[]'::jsonb), 'number', i.last_number, 'age', i.age, 'peak', i.peak))
  from ids i join pre on pre.id = i.id left join sm on sm.player_id = i.id left join tot on tot.player_id = i.id left join rings on rings.player_id = i.id left join won on won.player_id = i.id left join teams on teams.player_id = i.id
$$;

-- The vote, right after a season's retirements. Up to 6 a year: only players who reached 4 stars and cleared the bar on what they did
-- (linemen, who have no yards or tackles to pile up, need 3.2 instead of 4). If more than 6 clear it, the rest wait for the next class.
-- The league's founders (retired without a single stat on the site) have nothing to judge: only 10 ever get in, the best rated.
create or replace function public.hof_induct(p_season int) returns int language plpgsql security definer set search_path to '' as $$
declare r record; n int := 0; room int; back int := 0;
begin
  if exists (select 1 from public.league_events where kind = 'hall_of_fame' and season = p_season) then return 0; end if;
  room := 10 - (select count(*) from public.league_events where kind = 'hall_of_fame' and (data ->> 'founder')::boolean);
  while back < 4 and (select count(*) from public.league_events where kind = 'hall_of_fame' and season = p_season - back - 1 and not (data ->> 'founder')::boolean) >= 6 loop back := back + 1; end loop;   -- full classes left people waiting
  for r in
    with ret as (select e.season, array_agg(distinct p.id) ids from public.league_events e join public.players p on p.id = e.player_id and p.status = 'retired'
        where e.kind = 'retired' and e.season between p_season - back and p_season and not exists (select 1 from public.league_events h where h.kind = 'hall_of_fame' and h.player_id = p.id) group by 1),
    v as (select x.*, ret.season, (x.resume ->> 'seasons')::int = 0 founder from ret cross join lateral public.hof_resumes(ret.ids, ret.season) x),
    rated as (select p.id, p.name, p.position, coalesce(p.stars, 0) st, (select avg(a.v::numeric) from public.player_attributes pa, jsonb_each_text(pa.ratings) a(k, v) where pa.player_id = p.id) ovr from public.players p where p.id in (select v.player_id from v)),
    pick as (select v.*, rated.name, row_number() over (partition by v.founder order by case when v.founder then rated.st else v.score end desc, rated.ovr desc nulls last, v.player_id) k from v join rated on rated.id = v.player_id
      where (v.founder and v.season = p_season and rated.st >= 4.5) or (not v.founder and v.score >= case when rated.position in ('OT', 'OG', 'C') then 3.2 else 4 end and (v.resume ->> 'peak')::numeric >= 4))
    select * from pick where k <= case when founder then room else 6 end order by founder, k loop
    perform public.log_event('hall_of_fame', r.player_id, r.resume -> 'teams' ->> -1, format('%s was inducted into the Hall of Fame', r.name), r.resume || jsonb_build_object('founder', r.founder, 'score', r.score));
    n := n + 1;
  end loop;
  return n;
end $$;

-- The vote happens inside the Birthday & Farewell step. If anything ever went wrong with it, the birthday still goes through.
do $do$
declare d text := pg_get_functiondef('public.advance_offseason_core()'::regprocedure); n text;
begin
  n := replace(d, '  elsif step = 1 then', '    begin perform public.hof_induct(season); exception when others then raise warning ''Hall of Fame: %'', sqlerrm; end;
  elsif step = 1 then');
  if n = d then raise exception 'advance_offseason_core: marker not found'; end if; execute n;
end $do$;

-- Nobody sees who's in before the ceremony, same as the retirements.
drop policy if exists "anyone reads league events" on public.league_events;
create policy "anyone reads league events" on public.league_events for select to anon, authenticated using ((kind not in ('retired', 'hall_of_fame')) or (select public.farewell_shown()));

revoke all on function public.keep_last_number(), public.pick_number(text, text), public.join_team(text, text), public.hof_points(jsonb, text), public.hof_seasons(text[]), public.hof_resumes(text[], int), public.hof_induct(int) from public, anon, authenticated;

-- If this season's birthday already happened, its class goes in now.
select public.hof_induct(public.setting_int('current_season'));
