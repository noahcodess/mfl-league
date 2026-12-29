-- 154: Hall of Fame, tougher. One great season never gets anybody in: a career has to be great again and again, the way the real Hall of Fame
-- works (years of Pro Bowls and All-Pro teams at your own position, then MVPs and titles on top). Until the site has kept 3 seasons of stats
-- there isn't enough to judge a career on, so the first two classes lean on ratings and stay tiny. From the third one on it's all earned.
-- Smart drip is in here too: gear that fits the position (starter_drip, the same recipe as smartDrip in src/lib/smartDrip.js).

-- Every season these players had on the site, graded against everyone at his own position that year (centers and safeties used to be compared with
-- tackles and corners): 0 is an ordinary starter, 1 is about the best 1 in 20. Fewer games count for less. place: where he ranked at his position.
create or replace function public.hof_seasons(p_players text[]) returns table (player_id text, season int, games int, grade numeric, place int) language sql stable security definer set search_path to '' as $$
  with yrs as (select distinct s.season from public.player_game_stats s where s.player_id = any (p_players)),
  tot as (
    select s.player_id, s.season, count(*)::int games, sum(public.hof_points(s.stats, p.position)) / count(*) per,
      case when p.position in ('OT', 'OG') then 'OL' when p.position in ('DE', 'DT', 'DL') then 'DL' when p.position in ('SS', 'FS') then 'S' else p.position end grp
    from public.player_game_stats s join public.games g on g.id = s.game_id and g.kind = 'regular' join public.players p on p.id = s.player_id
    where s.season in (select yrs.season from yrs) group by s.player_id, s.season, p.position
  ), most as (select tot.season, max(tot.games) m from tot group by 1),
  norm as (select tot.season, tot.grp, percentile_cont(0.5) within group (order by tot.per) mid, percentile_cont(0.95) within group (order by tot.per) hi from tot join most using (season) where tot.games >= least(4, most.m) group by 1, 2),
  g as (select tot.*, (((tot.per - n.mid) / greatest(0.5, n.hi - n.mid)) * sqrt(tot.games::numeric / most.m))::numeric grade from tot join norm n using (season, grp) join most using (season)),
  r as (select g.*, rank() over (partition by g.season, g.grp order by g.grade desc)::int place from g)
  select r.player_id, r.season, r.games, round(r.grade, 3), r.place from r where r.player_id = any (p_players)
$$;

-- Everything he did. His score: his good seasons added up (an ordinary one is worth nothing, and no single season is worth more than 1.25), plus awards
-- and championships as a regular. great: seasons at a Pro Bowl level (about the best 1 in 9 at his position). kept: seasons the site had stats for by then.
-- Years before the site only help until the site has 3 seasons of its own.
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
  sm as (select s.player_id, sum(least(1.25, greatest(0, s.grade))) pts, count(*) filter (where s.grade >= case when i.position in ('OT', 'OG', 'C') then 0.5 else 0.6 end) great, count(*) n, sum(s.games) games, min(s.season) lo, max(s.season) hi, count(*) filter (where s.place <= 3) top3,
      (array_agg(jsonb_build_object('season', s.season, 'place', s.place) order by s.grade desc))[1] best from sea s join ids i on i.id = s.player_id group by 1),
  pre as (select i.id, case when i.rookie_season is null then least(5, greatest(0, i.age - (p_season - 1 - site.s) - 21)) else 0 end yrs from ids i, site)   -- years he'd already played when the site started
  select i.id, round(coalesce(sm.pts, 0) + coalesce(won.pts, 0) + 0.3 * coalesce(rings.n, 0) + pre.yrs * case when p_season - site.s >= 3 then 0 when i.peak >= 5 then 0.5 when i.peak >= 4.5 then 0.3 else 0 end, 3),
    jsonb_strip_nulls(jsonb_build_object('seasons', coalesce(sm.n, 0), 'games', coalesce(sm.games, 0), 'from', sm.lo, 'to', sm.hi, 'stats', tot.s, 'best', sm.best, 'top3', coalesce(sm.top3, 0), 'great', coalesce(sm.great, 0), 'kept', p_season - site.s, 'before', pre.yrs,
      'awards', won.w, 'rings', rings.r, 'teams', coalesce(teams.t, '[]'::jsonb), 'number', i.last_number, 'age', i.age, 'peak', i.peak))
  from ids i cross join site join pre on pre.id = i.id left join sm on sm.player_id = i.id left join tot on tot.player_id = i.id left join rings on rings.player_id = i.id left join won on won.player_id = i.id left join teams on teams.player_id = i.id
$$;

-- The vote, right after a season's retirements. The full bar (3 or more seasons of stats): at least 3 great seasons, great in at least half of his
-- seasons, reached 4 stars, and a score of 4 (linemen 3.2). Up to 6 a year, and there's no minimum. If more clear it, the rest wait for the next class.
-- With 1 season of stats: up to 2, only players who reached 4.5 stars and just had a great year, best rated first. With 2 seasons: up to 3, 4.5 stars
-- and great in both. Founders (retired without a single stat on the site): only 10 ever, the best rated.
create or replace function public.hof_induct(p_season int) returns int language plpgsql security definer set search_path to '' as $$
declare r record; n int := 0; room int; back int := 0; kept int; cap int;
begin
  if exists (select 1 from public.league_events where kind = 'hall_of_fame' and season = p_season) then return 0; end if;
  room := 10 - (select count(*) from public.league_events where kind = 'hall_of_fame' and (data ->> 'founder')::boolean);
  kept := p_season - coalesce((select min(g.season) from public.games g where g.kind = 'regular' and g.status = 'final'), p_season);
  cap := case when kept >= 3 then 6 when kept = 2 then 3 else 2 end;
  while back < 4 and (select count(*) from public.league_events where kind = 'hall_of_fame' and season = p_season - back - 1 and not (data ->> 'founder')::boolean) >= 6 loop back := back + 1; end loop;   -- full classes left people waiting
  for r in
    with ret as (select e.season, array_agg(distinct p.id) ids from public.league_events e join public.players p on p.id = e.player_id and p.status = 'retired'
        where e.kind = 'retired' and e.season between p_season - back and p_season and not exists (select 1 from public.league_events h where h.kind = 'hall_of_fame' and h.player_id = p.id) group by 1),
    v as (select x.*, ret.season, (x.resume ->> 'seasons')::int = 0 founder, (x.resume ->> 'great')::int great, (x.resume ->> 'seasons')::int seas, (x.resume ->> 'peak')::numeric peak from ret cross join lateral public.hof_resumes(ret.ids, ret.season) x),
    rated as (select p.id, p.name, p.position, coalesce(p.stars, 0) st, (select avg(a.v::numeric) from public.player_attributes pa, jsonb_each_text(pa.ratings) a(k, v) where pa.player_id = p.id) ovr from public.players p where p.id in (select v.player_id from v)),
    pick as (select v.*, rated.name, row_number() over (partition by v.founder order by case when v.founder then rated.st when kept < 3 then v.peak else v.score end desc, case when kept < 3 and not v.founder then v.score end desc nulls last, rated.ovr desc nulls last, v.player_id) k
      from v join rated on rated.id = v.player_id
      where (v.founder and v.season = p_season and rated.st >= 4.5)
        or (not v.founder and kept < 3 and v.peak >= 4.5 and v.great >= kept)
        or (not v.founder and kept >= 3 and v.peak >= 4 and v.great >= 3 and v.great * 2 >= v.seas and v.score >= case when rated.position in ('OT', 'OG', 'C') then 3.2 else 4 end))
    select * from pick where k <= case when founder then room else cap end order by founder, k loop
    perform public.log_event('hall_of_fame', r.player_id, r.resume -> 'teams' ->> -1, format('%s was inducted into the Hall of Fame', r.name), r.resume || jsonb_build_object('founder', r.founder, 'score', r.score));
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---- Smart drip ----
-- A steady number from 0 to 999 for a player and a piece of gear. Same as roll() in src/lib/smartDrip.js.
create or replace function public.drip_roll(p_id text, p_salt bigint) returns int language plpgsql immutable set search_path to '' as $$
declare h bigint := p_salt; m bigint;
begin
  for i in 1..length(p_id) loop h := (h * 31 + ascii(substr(p_id, i, 1))) % 2147483647; end loop;
  for k in 1..2 loop m := h % 46337; h := (m * m + (h / 46337) * 7919 + p_salt) % 2147483647; end loop;
  return h % 1000;
end $$;

-- What a player wears until somebody changes it: gear that fits his position. Same recipe as smartDrip in src/lib/smartDrip.js: change both or neither.
create or replace function public.starter_drip(p_id text, p_position text) returns jsonb language plpgsql immutable set search_path to '' as $$
declare pos text := case when p_position = 'FS' then 'SS' else p_position end; big boolean := p_position in ('OT', 'OG', 'C', 'DL', 'DT'); o int[]; k numeric; st int; n int; helmets text[]; main text; also text; other text; d jsonb; g text; u text; sl text; wb text; ls text; sheet boolean;
begin
  -- gloves both, one | sleeves both, one, half | wristbands both, one | leg sleeves both, one | short pants (out of 1000)
  o := case pos when 'QB' then array[10, 15, 40, 180, 30, 0, 200, 30, 30, 50] when 'RB' then array[900, 25, 170, 150, 110, 230, 130, 250, 90, 550]
    when 'WR' then array[980, 5, 190, 170, 110, 180, 140, 230, 100, 650] when 'TE' then array[900, 20, 120, 140, 90, 150, 130, 120, 40, 200]
    when 'OT' then array[930, 20, 30, 20, 30, 60, 40, 20, 10, 0] when 'OG' then array[930, 20, 30, 20, 30, 60, 40, 20, 10, 0] when 'C' then array[800, 130, 30, 20, 30, 60, 40, 20, 10, 0]
    when 'DT' then array[910, 20, 50, 60, 60, 90, 60, 20, 10, 0] when 'DL' then array[910, 20, 50, 60, 60, 90, 60, 20, 10, 0] when 'DE' then array[930, 20, 110, 110, 80, 120, 80, 60, 30, 50]
    when 'CB' then array[970, 10, 220, 170, 110, 150, 120, 260, 100, 650] when 'SS' then array[950, 15, 190, 150, 110, 150, 120, 200, 80, 500]
    when 'K' then array[15, 5, 30, 20, 10, 20, 20, 30, 20, 50] else array[930, 20, 140, 130, 90, 150, 100, 100, 40, 150] end;
  st := public.drip_roll(p_id, 101); k := case when st < 220 then 0 when st >= 800 then 1.75 else 1.15 end;
  helmets := case when pos = 'RB' then array['axiom', 'axiom', 'axiom', 'axiom', 'speedflex'] when big then array['f7', 'f7', 'speedflex', 'speedflex', 'axiom'] else array['speedflex', 'speedflex', 'speedflex', 'f7', 'axiom'] end;
  main := case when big then (array['black', 'black', 'white', 'trim'])[1 + public.drip_roll(p_id, 113) % 4] else (array['trim', 'white', 'black', 'black', 'white', 'jersey'])[1 + public.drip_roll(p_id, 113) % 6] end;
  also := case when public.drip_roll(p_id, 117) < 650 then main else (array['black', 'white'])[1 + public.drip_roll(p_id, 119) % 2] end;
  other := case when main = 'white' then (array['trim', 'black'])[1 + public.drip_roll(p_id, 121) % 2] else 'white' end;
  n := public.drip_roll(p_id, 131);
  sl := case when n < o[3] * k then 'both' when n < (o[3] + o[4] + o[5]) * k then case when pos = 'QB' or public.drip_roll(p_id, 181) >= 500 then 'right' else 'left' end else 'none' end;
  u := case when st < 220 then 'none' when public.drip_roll(p_id, 105) < 60 then 'long' when public.drip_roll(p_id, 105) < 330 then 'short' else 'none' end;
  if u = 'long' and sl <> 'none' then u := 'short'; end if;
  g := case when public.drip_roll(p_id, 143) < o[1] then 'both' when public.drip_roll(p_id, 143) < o[1] + o[2] then case when pos in ('QB', 'C') or public.drip_roll(p_id, 193) < 500 then 'left' else 'right' end else 'none' end;
  wb := case when public.drip_roll(p_id, 151) < o[6] * k then 'both' when public.drip_roll(p_id, 151) < (o[6] + o[7]) * k then case when public.drip_roll(p_id, 201) < 500 then 'left' else 'right' end else 'none' end;
  ls := case when public.drip_roll(p_id, 159) < o[8] * k then 'both' when public.drip_roll(p_id, 159) < (o[8] + o[9]) * k then case when public.drip_roll(p_id, 209) < 500 then 'left' else 'right' end else 'none' end;
  sheet := pos = 'QB' and public.drip_roll(p_id, 153) < 750;
  if sheet and wb <> 'none' then wb := 'right'; end if;
  d := jsonb_build_object('helmet', helmets[1 + public.drip_roll(p_id, 103) % 5], 'undershirt', u, 'undershirtColor', (array['black', 'white', 'jersey', 'black'])[1 + public.drip_roll(p_id, 107) % 4],
    'sleeves', sl, 'sleeveLength', case when n >= (o[3] + o[4]) * k and n < (o[3] + o[4] + o[5]) * k then 'half' else 'full' end,
    'sleeveStyle', (array['solid', 'solid', 'solid', 'solid', 'stripe', 'two_tone'])[1 + public.drip_roll(p_id, 133) % 6], 'sleeveColor', also, 'sleeveColor2', other,
    'gloves', g, 'gloveColor', main, 'wristbands', wb, 'wristColor', case when g = 'none' then also else other end, 'playsheet', sheet, 'pants', case when public.drip_roll(p_id, 155) < o[10] then 'short' else 'classic' end,
    'compression', (array['none', 'black', 'white', 'trim'])[1 + public.drip_roll(p_id, 157) % 4], 'legSleeves', ls, 'legColor', case when also = 'jersey' then 'trim' else also end);
  if p_id = 'snm-01' then d := d || '{"helmet": "speedflex", "undershirt": "none", "sleeves": "left", "sleeveLength": "full", "sleeveStyle": "solid", "sleeveColor": "black"}'; end if;
  if p_id = 'snm-03' then d := d || '{"helmet": "f7"}'; end if;
  return d;
end $$;

-- Two new things a player can wear: a half sleeve and wristbands. The server checks them, and a request for either counts as one change.
do $do$
declare d text := pg_get_functiondef('public.drip_check(jsonb, text)'::regprocedure); n text;
begin
  n := replace(d, '  if coalesce(d->>''sleeveStyle''', '  if coalesce(d->>''sleeveLength'', ''full'') not in (''full'', ''half'') then raise exception ''Bad sleeve length''; end if;
  if coalesce(d->>''wristbands'', ''none'') not in (''none'', ''left'', ''right'', ''both'') then raise exception ''Bad wristbands''; end if;
  if coalesce(d->>''sleeveStyle''');
  n := replace(n, '''gloveColor'', ''legColor'', ''compression'']', '''gloveColor'', ''wristColor'', ''legColor'', ''compression'']');
  n := replace(n, '''sleeveStyle'', coalesce(d->>''sleeveStyle'', ''solid''),', '''sleeveLength'', coalesce(d->>''sleeveLength'', ''full''), ''sleeveStyle'', coalesce(d->>''sleeveStyle'', ''solid''), ''wristbands'', coalesce(d->>''wristbands'', ''none''), ''wristColor'', d->>''wristColor'',');
  if n not like '%sleeveLength%wristColor%wristColor%' then raise exception 'drip_check has changed: patch it by hand'; end if; execute n;
  d := pg_get_functiondef('public.drip_changes(jsonb, jsonb, int, int)'::regprocedure);
  n := replace(d, 'array[''sleeves'', ''sleeveStyle''', 'array[''sleeves'', ''sleeveLength'', ''sleeveStyle''');
  n := replace(n, '(''Play sheet'', array[''playsheet''])', '(''Wristbands'', array[''wristbands'', ''wristColor'']), (''Play sheet'', array[''playsheet''])');
  if n not like '%sleeveLength%Wristbands%' then raise exception 'drip_changes has changed: patch it by hand'; end if; execute n;
end $do$;
-- (starter_drip was open to everyone before; the helper is the same: it only does math.)
