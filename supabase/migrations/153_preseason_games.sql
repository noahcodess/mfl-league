-- Preseason games: up to 10, set by the commissioner before the season starts. They play like any game, but nothing about them counts. The score and stat sheet go in
-- their own table (preseason_results), never in game_results or player_game_stats, so records, careers, awards, history, morale and injuries can't see them.
create table if not exists public.preseason_results (
  game_id bigint primary key references public.games(id) on delete cascade, season int not null, seed bigint, receiver text, home_score int not null, away_score int not null,
  overtimes int not null default 0, teams jsonb, scoring jsonb, stats jsonb not null default '[]', method text not null, finalized_at timestamptz not null default now(), finalized_by uuid);
alter table public.preseason_results enable row level security;
drop policy if exists preseason_results_read on public.preseason_results;
create policy preseason_results_read on public.preseason_results for select using (true);
revoke insert, update, delete, truncate on public.preseason_results from anon, authenticated;

CREATE OR REPLACE FUNCTION public.create_preseason_game(p_home text, p_away text, p_at timestamp with time zone, p_window text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare gid bigint;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if (select value #>> '{}' from public.league_settings where key = 'phase') = 'regular_season' then raise exception 'The season already started. Preseason games come before Week 1'; end if;
  if (select count(*) from public.games where season = public.setting_int('current_season') and kind = 'preseason') >= 10 then raise exception 'That''s all 10 preseason games. Remove one to add another'; end if;
  if p_window is not null and p_window not in ('thu_night', 'sat_day', 'sat_night', 'sun_day', 'sun_night', 'mon_night') then raise exception 'Unknown broadcast window'; end if;
  if p_home = p_away or not exists (select 1 from public.teams where id = p_home) or not exists (select 1 from public.teams where id = p_away) then raise exception 'Pick two different teams'; end if;
  insert into public.games (season, week, home_team, away_team, kind, conference_game, starts_at, prime)
  values (public.setting_int('current_season'), 1, p_home, p_away, 'preseason',
          (select conference from public.teams where id = p_home) = (select conference from public.teams where id = p_away), p_at, p_window)
  returning id into gid;
  perform public.notify(null, false, true, 'preseason', format('Preseason: %s @ %s', (select name from public.teams where id = p_away), (select name from public.teams where id = p_home)),
    coalesce('Kickoff ' || to_char(p_at at time zone 'America/New_York', 'Dy Mon DD, HH12:MI AM "ET"'), 'Kickoff time to be set.'), jsonb_build_object('game', gid));
  return gid;
end $function$;

CREATE OR REPLACE FUNCTION public.game_finalize(p_game bigint, p_home integer, p_away integer, p_ot integer, p_seed bigint, p_receiver text, p_method text, p_teams jsonb, p_scoring jsonb, p_stats jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare g public.games; st public.game_state; moved jsonb;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  select * into g from public.games where id = p_game for update;
  if g.id is null then raise exception 'No such game'; end if;
  if g.status = 'final' then return jsonb_build_object('already', true, 'home', g.home_score, 'away', g.away_score); end if;
  select * into st from public.game_state where game_id = p_game;
  if st.seed is null or st.seed <> p_seed then raise exception 'This result does not match the game''s kickoff. Start the game again.'; end if;
  if p_home = p_away then raise exception 'A game can''t end in a tie'; end if;
  update public.games set status = 'final', home_score = p_home, away_score = p_away, played_at = now() where id = p_game;
  update public.game_state set status = 'final', home_score = p_home, away_score = p_away, clock_running = false, clock_left = 0, updated_at = now() where game_id = p_game;
  if g.kind = 'preseason' then   -- nothing counts: its box lives on its own, and records, careers and the week never hear about it
    insert into public.preseason_results (game_id, season, seed, receiver, home_score, away_score, overtimes, teams, scoring, stats, method, finalized_by)
    values (p_game, g.season, p_seed, p_receiver, p_home, p_away, coalesce(p_ot, 0), p_teams, p_scoring, coalesce(p_stats, '[]'::jsonb), p_method, auth.uid());
    update public.game_state set quarter = least(999, 4 + coalesce(p_ot, 0)) where game_id = p_game;
    return jsonb_build_object('ok', true, 'home', p_home, 'away', p_away, 'preseason', true);
  end if;
  insert into public.game_results (game_id, season, week, seed, receiver, home_score, away_score, overtimes, teams, scoring, method, finalized_by)
  values (p_game, g.season, g.week, p_seed, p_receiver, p_home, p_away, coalesce(p_ot, 0), p_teams, p_scoring, p_method, auth.uid());
  insert into public.player_game_stats (game_id, player_id, team_id, season, week, stats)
  select p_game, s->>'player_id', s->>'team_id', g.season, g.week, s->'stats'
  from jsonb_array_elements(coalesce(p_stats, '[]'::jsonb)) s
  where s->>'team_id' in (g.home_team, g.away_team) and exists (select 1 from public.players p where p.id = s->>'player_id')
  on conflict do nothing;
  perform public.refresh_team_records(g.season);
  if g.kind = 'regular' then moved := public.catch_up_week(g.season); end if;
  return jsonb_build_object('ok', true, 'home', p_home, 'away', p_away, 'week', moved);
end $function$;

CREATE OR REPLACE FUNCTION public.game_unfinalize(p_game bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare g public.games;
begin
  if not public.is_commissioner() or not public.test_mode() then raise exception 'not allowed'; end if;
  select * into g from public.games where id = p_game;
  if g.id is null then raise exception 'No such game'; end if;
  delete from public.player_game_stats where game_id = p_game;
  delete from public.game_results where game_id = p_game;
  delete from public.preseason_results where game_id = p_game;
  delete from public.game_replays where game_id = p_game;
  delete from public.game_state where game_id = p_game;
  update public.games set status = 'scheduled', home_score = null, away_score = null, played_at = null where id = p_game;
  perform public.refresh_team_records(g.season);
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.game_record_injuries(p_game bigint, p_injuries jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare g public.games; n int;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  select * into g from public.games where id = p_game;
  if g.id is null or g.status <> 'final' then raise exception 'That game isn''t final'; end if;
  if g.kind = 'preseason' then return jsonb_build_object('ok', true, 'saved', 0); end if;   -- nobody misses real games because of one that doesn't count
  delete from public.player_injuries where game_id = p_game;
  insert into public.player_injuries (player_id, team_id, game_id, season, week, type, label, part, severity, weeks, return_week)
  select x->>'id', case when x->>'side' = 'home' then g.home_team else g.away_team end, p_game, g.season, g.week,
         left(x->>'type', 40), left(x->>'label', 80), left(x->>'part', 20), left(x->>'severity', 20),
         least(99, greatest(0, (x->>'weeks')::int)),
         case when (x->>'weeks')::int >= 99 then 999 else g.week + greatest(0, (x->>'weeks')::int) + 1 end
  from jsonb_array_elements(coalesce(p_injuries, '[]'::jsonb)) x
  where exists (select 1 from public.players p where p.id = x->>'id');
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'saved', n);
end $function$;

CREATE OR REPLACE FUNCTION public.save_season_schedule(p_season integer, p_games jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare bad text; n int;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if p_season = public.setting_int('current_season') + 1 then
    if not exists (select 1 from public.games where season = public.setting_int('current_season') and kind = 'craft_bowl' and status = 'final') then
      raise exception 'Next season''s schedule can be made once the Craft Bowl is played'; end if;
  elsif p_season <> public.setting_int('current_season') then raise exception 'You can only make this season''s schedule (or next season''s after the Craft Bowl)'; end if;
  if exists (select 1 from public.games where season = p_season and kind <> 'preseason' and status <> 'scheduled') then raise exception 'Season % already has games played', p_season; end if;
  drop table if exists _g;
  create temp table _g on commit drop as
    select x.week, x.home, x.away, (th.conference = ta.conference) conf
    from jsonb_to_recordset(p_games) as x(week int, home text, away text)
    left join public.teams th on th.id = x.home left join public.teams ta on ta.id = x.away;
  select count(*) into n from _g;
  if n <> 96 then raise exception 'A season has 96 games (got %)', n; end if;
  if exists (select 1 from _g where home is null or away is null or home = away or week not between 1 and 12
             or home not in (select id from public.teams) or away not in (select id from public.teams)) then raise exception 'A game has a bad team or week'; end if;
  select string_agg(t.id, ', ') into bad from public.teams t where
    (select count(*) from _g where home = t.id or away = t.id) <> 12
    or (select count(*) from _g where home = t.id) <> 6
    or (select count(*) from _g where (home = t.id or away = t.id) and conf) <> 7;
  if bad is not null then raise exception 'These teams break the 12 games / 6 home / 7 conference rule: %', bad; end if;
  if exists (select 1 from public.teams t cross join generate_series(1, 12) w(week)
             where (select count(*) from _g where week = w.week and (home = t.id or away = t.id)) <> 1) then raise exception 'Every team must play exactly once a week'; end if;
  if exists (select 1 from _g group by least(home, away), greatest(home, away) having count(*) > 1) then raise exception 'Two teams play each other twice'; end if;
  delete from public.games where season = p_season and kind = 'regular';
  insert into public.games (season, week, home_team, away_team, conference_game) select p_season, week, home, away, conf from _g;
  perform public.log_event('schedule_out', null, null, format('The Season %s schedule is out: 12 weeks, 96 games', p_season));
  perform public.notify(null, false, true, 'schedule', format('The Season %s schedule is out', p_season), 'See your 12 games on My Team → Schedule.', jsonb_build_object('season', p_season));
  return n;
end $function$;

CREATE OR REPLACE FUNCTION public.swap_schedule_weeks(p_season integer, p_a integer, p_b integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if exists (select 1 from public.games where season = p_season and week in (p_a, p_b) and kind = 'regular' and status <> 'scheduled') then raise exception 'Played weeks can''t move'; end if;
  update public.games set week = case when week = p_a then p_b else p_a end, starts_at = null where season = p_season and week in (p_a, p_b) and kind = 'regular';
end $function$;

CREATE OR REPLACE FUNCTION public.history_teams()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with fin as (select g.*, r.teams rt from public.games g left join public.game_results r on r.game_id = g.id where g.status = 'final' and g.kind <> 'preseason'),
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
sg as (
  select 'pts' cat, game_id, season, week, kind, team, opp, pf::numeric v, pf, pa from side
  union all select 'margin', game_id, season, week, kind, team, opp, (pf - pa)::numeric, pf, pa from side where pf > pa
  union all select 'yds', game_id, season, week, kind, team, opp, (st ->> 'yds')::numeric, pf, pa from side where st ? 'yds'
  union all select 'pyds', game_id, season, week, kind, team, opp, (st ->> 'pyds')::numeric, pf, pa from side where st ? 'pyds'
  union all select 'ryds', game_id, season, week, kind, team, opp, (st ->> 'ryds')::numeric, pf, pa from side where st ? 'ryds'
),
ss as (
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
$function$;
