-- 110: League History, part 2: team history (all-time and conference records, playoff trips, Craft Bowl titles, team
-- single-game and season records), one cached board the History page reads (rebuilt only when a game is saved or taken
-- back), and record-break notices: when a game makes someone the new holder of a single-game, single-season or career
-- record, the league's inbox and news feed say so. Test games come and go with test mode, and the cache follows them.

create table if not exists public.history_cache (id int primary key default 1 check (id = 1), stamp text not null, data jsonb not null, built_at timestamptz not null default now());
alter table public.history_cache enable row level security;   -- no policies: only the functions below read and write it

-- what the saved history is made of: the final games with results, Craft Bowl champions and the categories
create or replace function public.history_stamp(p_exclude bigint default null) returns text language sql stable security definer set search_path to '' as $$
  select count(*)::text || ':' || coalesce(sum(r.game_id), 0)::text || ':' || (select count(*) from public.craft_bowls)::text || ':' || (select count(*) from public.history_categories)::text
  from public.game_results r join public.games g on g.id = r.game_id and g.status = 'final' where p_exclude is null or r.game_id <> p_exclude
$$;

-- Teams: every season's record (site seasons from the games, older seasons from the imported records), how far they went,
-- Craft Bowl titles (the site's results plus the commissioner's list of past champions) and the team records.
create or replace function public.history_teams() returns jsonb language sql stable security definer set search_path to '' as $$
with fin as (select g.*, r.teams rt from public.games g left join public.game_results r on r.game_id = g.id where g.status = 'final'),
side as (
  select id game_id, season, week, kind, conference_game conf, home_team team, away_team opp, home_score pf, away_score pa, rt -> 'home' st from fin
  union all
  select id, season, week, kind, conference_game, away_team, home_team, away_score, home_score, rt -> 'away' from fin
),
site as (select distinct season from public.games where kind = 'regular'),
ps as (
  select season, team, case when bool_or(kind = 'craft_bowl' and pf > pa) then 'champion' when bool_or(kind = 'craft_bowl') then 'craft_bowl_loss'
    when bool_or(kind = 'semifinal') then 'conference' when bool_or(kind = 'quarterfinal') then 'divisional' end res
  from side where kind in ('quarterfinal', 'semifinal', 'craft_bowl') group by 1, 2
),
seas as (
  select s.season, s.team, count(*) filter (where s.pf > s.pa) w, count(*) filter (where s.pf < s.pa) l,
    count(*) filter (where s.conf and s.pf > s.pa) cw, count(*) filter (where s.conf and s.pf < s.pa) cl, sum(s.pf) pf, sum(s.pa) pa,
    sum((s.st ->> 'yds')::numeric) yds, sum((s.st ->> 'plays')::numeric) plays, sum((s.st ->> 'sacked')::numeric) sacked, max(ps.res) res
  from side s left join ps on ps.season = s.season and ps.team = s.team where s.kind = 'regular' group by s.season, s.team
  union all
  select t.season, t.team_id, t.wins, t.losses, t.conf_wins, t.conf_losses, t.points_for, t.points_against, null, null, null, nullif(t.playoff, 'missed')
  from public.team_seasons t where t.season not in (select season from site)
),
cb as (
  select season, team, res from seas where res in ('champion', 'craft_bowl_loss')
  union all
  select c.season, c.champion, 'champion' from public.craft_bowls c where c.champion is not null and not exists (select 1 from seas x where x.season = c.season and x.res = 'champion')
  union all
  select c.season, c.runner_up, 'craft_bowl_loss' from public.craft_bowls c where c.runner_up is not null and not exists (select 1 from seas x where x.season = c.season and x.res = 'craft_bowl_loss')
),
lr as (select coalesce(sum(sacked) / nullif(sum(plays), 0), .05) r0 from seas),
fr as (
  select t.id team, coalesce(sum(s.w), 0) w, coalesce(sum(s.l), 0) l, coalesce(sum(s.cw), 0) cw, coalesce(sum(s.cl), 0) cl, count(s.season) yrs,
    count(*) filter (where s.res is not null) po,
    (select count(*) from cb where cb.team = t.id and cb.res = 'champion') titles,
    (select count(*) from cb where cb.team = t.id) bowls,
    (select coalesce(jsonb_agg(season order by season), '[]') from cb where cb.team = t.id and cb.res = 'champion') title_years,
    (select jsonb_build_object('s', x.season, 'w', x.w, 'l', x.l) from seas x where x.team = t.id order by x.w desc, x.l, x.season limit 1) best
  from public.teams t left join seas s on s.team = t.id group by t.id
),
sg as (   -- team single games
  select 'pts' cat, game_id, season, week, kind, team, opp, pf::numeric v, pf, pa from side
  union all select 'margin', game_id, season, week, kind, team, opp, (pf - pa)::numeric, pf, pa from side where pf > pa
  union all select 'yds', game_id, season, week, kind, team, opp, (st ->> 'yds')::numeric, pf, pa from side where st ? 'yds'
  union all select 'pyds', game_id, season, week, kind, team, opp, (st ->> 'pyds')::numeric, pf, pa from side where st ? 'pyds'
  union all select 'ryds', game_id, season, week, kind, team, opp, (st ->> 'ryds')::numeric, pf, pa from side where st ? 'ryds'
),
ss as (   -- team seasons; the fewest-allowed list only counts finished seasons
  select 'wins' cat, season, team, w::numeric v, w, l, false lower from seas
  union all select 'pf', season, team, pf, w, l, false from seas where pf is not null
  union all select 'pa', season, team, pa, w, l, true from seas where pa is not null and w + l >= 10
  union all select 'diff', season, team, pf - pa, w, l, false from seas where pf is not null and w + l >= 1
  union all select 'yds', season, team, yds, w, l, false from seas where yds is not null
  union all select 'sackrate', season, team, round((sacked + 150 * lr.r0) / (plays + 150) * 100, 4), w, l, true from seas cross join lr where plays >= 200
)
select jsonb_build_object(
  'franchise', (select coalesce(jsonb_agg(jsonb_build_object('t', team, 'w', w, 'l', l, 'cw', cw, 'cl', cl, 'yrs', yrs, 'po', po, 'titles', titles, 'bowls', bowls, 'ty', title_years, 'best', best)
     order by titles desc, w desc, l), '[]') from fr),
  'champions', (select coalesce(jsonb_agg(jsonb_build_object('s', season, 't', team, 'r', res) order by season desc, res), '[]') from cb),
  'game', (select coalesce(jsonb_object_agg(cat, l), '{}') from (select cat, jsonb_agg(jsonb_build_object('t', team, 'o', opp, 'g', game_id, 's', season, 'w', week, 'k', kind, 'v', v, 'pf', pf, 'pa', pa) order by rk) l
     from (select *, row_number() over (partition by cat order by v desc, game_id) rk from sg where v is not null) x where rk <= 5 group by cat) y),
  'season', (select coalesce(jsonb_object_agg(cat, l), '{}') from (select cat, jsonb_agg(jsonb_build_object('t', team, 's', season, 'v', v, 'w', w, 'l', l) order by rk) l
     from (select *, row_number() over (partition by cat order by case when lower then v end, case when not lower then v end desc, season, team) rk from ss where v is not null) x where rk <= 5 group by cat) y)
)
$$;

-- everyone named on the board, so retired players still show their name and headshot
create or replace function public.history_people(p_board jsonb) returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_object_agg(p.id, jsonb_build_object('name', p.name, 'pos', p.position, 'num', p.number, 'team', p.team_id, 'nat', p.nationality, 'looks', p.looks, 'status', p.status)), '{}')
  from public.players p where p.id in (select distinct e ->> 'p' from jsonb_path_query(p_board, 'lax $.*.*[*]') e where e ? 'p'
                                       union select distinct e ->> 'p' from jsonb_path_query(p_board, 'lax $.leaders.*.*[*]') e where e ? 'p')
$$;

-- the whole board in one piece: players, teams, the people on it and the categories. Rebuilt only when the history changed.
create or replace function public.history_board() returns jsonb language plpgsql volatile security definer set search_path to '' as $f$
declare st text := public.history_stamp(); c public.history_cache; b jsonb;
begin
  select * into c from public.history_cache where id = 1;
  if c.stamp = st then return c.data; end if;
  b := public.history_build(null);
  b := jsonb_build_object('players', b, 'teams', public.history_teams(), 'people', public.history_people(b), 'stamp', st, 'built', now(),
    'cats', (select jsonb_agg(to_jsonb(x) order by x.sort) from public.history_categories x));
  insert into public.history_cache (id, stamp, data, built_at) values (1, st, b, now())
  on conflict (id) do update set stamp = excluded.stamp, data = excluded.data, built_at = excluded.built_at;
  return b;
end $f$;
grant execute on function public.history_board() to anon, authenticated;

-- a number the way the History page shows it
create or replace function public.history_fmt(v numeric, fmt text) returns text language sql immutable set search_path to '' as $$
  select case fmt when 'pct' then to_char(v, 'FM990.0') || '%' when 'dec1' then to_char(v, 'FM9990.0') when 'yds' then v::int || ' yards'
    when 'line' then to_char(v, 'FM90.00') || '% adj.' else to_char(v, 'FM999,999,990') end
$$;

-- After a game is saved (at the end of its save, so its stats are in): compare the record holders from before the game
-- with the ones after it. A new holder who beat the old mark (strictly) gets a notice, best first: career records, then
-- seasons (careers once there are two seasons), then single games, one per category (its biggest one) and at most 4 per game. A longest play is one record, so
-- it only counts as a single-game record. The news feed gets only the biggest one per game; the inbox gets them all. The first mark in a category is not news. A problem here never stops
-- the game from saving.
create or replace function public.history_after_game() returns trigger language plpgsql security definer set search_path to '' as $f$
declare before jsonb; after jsonb; c record; sc text; o jsonb; n jsonb; who jsonb; was jsonb; told int := 0; tname text; label text; prev text; vt text; ot text; done text[] := '{}'; two boolean;
begin
  begin
    select data -> 'players' into before from public.history_cache where id = 1 and stamp = public.history_stamp(new.game_id);
    if before is null then before := public.history_build(new.game_id); end if;
    after := public.history_board() -> 'players';
    two := (select count(*) from jsonb_object_keys(coalesce(after -> 'leaders', '{}'))) >= 2;   -- in the first season a career is just that season
    for c in
      select x.*, s.scope, s.ord from public.history_categories x
      cross join (values ('career', 1), ('season', 2), ('game', 3)) s(scope, ord)
      where x.notify and (s.scope <> 'game' or x.game_ok) and (x.kind <> 'max' or s.scope = 'game') and (s.scope <> 'career' or two) order by s.ord, x.sort
    loop
      exit when told >= 4;
      continue when c.key = any(done);
      o := before -> c.scope -> c.key -> 0; n := after -> c.scope -> c.key -> 0;
      continue when o is null or n is null;
      continue when (n ->> 'p') = (o ->> 'p') and coalesce(n ->> 's', '') = coalesce(o ->> 's', '') and coalesce(n ->> 'g', '') = coalesce(o ->> 'g', '');
      continue when case when c.lower then (n ->> 'v')::numeric >= (o ->> 'v')::numeric else (n ->> 'v')::numeric <= (o ->> 'v')::numeric end;
      select jsonb_build_object('name', name, 'team', team_id) into who from public.players where id = n ->> 'p';
      select jsonb_build_object('name', name) into was from public.players where id = o ->> 'p';
      tname := coalesce((select code from public.teams where id = coalesce(n ->> 't', who ->> 'team')), '');
      label := case when c.kind = 'max' then 'all-time' when c.scope = 'career' then 'career' when c.scope = 'season' then 'single-season' else 'single-game' end;
      -- the line formula reads as sacks and snaps; everything else as its number
      vt := case when c.kind = 'line' then format('%s sacks allowed in %s snaps', n ->> 'n', n ->> 'd')
                 when c.kind = 'sum' then public.history_fmt((n ->> 'v')::numeric, c.fmt) || ' ' || lower(c.label)
                 else public.history_fmt((n ->> 'v')::numeric, c.fmt) end
        || case c.scope when 'game' then case n ->> 'k' when 'quarterfinal' then ' in the Quarterfinals' when 'semifinal' then ' in the Semifinals'
          when 'craft_bowl' then ' in the Craft Bowl' else format(' in Week %s', n ->> 'w') end when 'season' then format(' in Season %s', n ->> 's') else ' in his career' end;
      ot := case when c.kind = 'line' then format('%s in %s', o ->> 'n', o ->> 'd') else public.history_fmt((o ->> 'v')::numeric, c.fmt) end;
      prev := case when (n ->> 'p') = (o ->> 'p') then 'his own ' else coalesce(was ->> 'name', 'the old') || '''s ' end
        || ot || case when c.scope <> 'career' and o ? 's' then ' (Season ' || (o ->> 's') || ')' else '' end;
      insert into public.inbox (to_all, kind, title, body, data) values (true, 'record',
        format('%s (%s) broke the MFL %s %s record', who ->> 'name', tname, label, lower(c.label)),
        format('%s, topping %s.', vt, prev),
        jsonb_build_object('player', n ->> 'p', 'team', coalesce(n ->> 't', who ->> 'team'), 'cat', c.key, 'scope', c.scope, 'value', n -> 'v',
          'prev_value', o -> 'v', 'prev_player', o ->> 'p', 'season', coalesce(n -> 's', to_jsonb(new.season)), 'game', new.game_id));
      if told = 0 then perform public.log_event('record', n ->> 'p', coalesce(n ->> 't', who ->> 'team'),
        format('%s broke the MFL %s %s record: %s', who ->> 'name', label, lower(c.label), vt),
        jsonb_build_object('cat', c.key, 'scope', c.scope, 'value', n -> 'v')); end if;   -- the news feed gets the biggest one
      told := told + 1; done := done || c.key;
    end loop;
  exception when others then
    raise warning 'history_after_game: %', sqlerrm;
  end;
  return null;
end $f$;

create constraint trigger game_results_history after insert on public.game_results deferrable initially deferred
  for each row execute function public.history_after_game();
