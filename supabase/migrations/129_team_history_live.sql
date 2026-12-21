-- Team history, live: all-time wins, playoff trips, Craft Bowl trips and titles, conference titles and the Commissioner's
-- Cup now move as the season being played moves (after every saved game), instead of waiting for the season to end. What
-- waits for History week, on purpose: coach records, seasons coached and the list of official seasons. The +1 marks
-- ("new") only ever come from the last official season.

create or replace function public.team_history() returns jsonb
language sql stable security definer set search_path to '' as $$
  with sh as (select season, data from public.season_history where in_test = public.in_sandbox()),
  latest as (select max(season) s from sh),
  -- the season being played: the current one, until it's official
  cur as (select public.setting_int('current_season') s where public.setting_int('current_season') > coalesce((select s from latest), 0)
    and public.setting_int('current_season') > (select max(thru_season) from public.team_history_base)),
  g as (select x.* from public.games x join cur on cur.s = x.season where x.kind in ('regular', 'quarterfinal', 'semifinal', 'craft_bowl')),
  seeds as (select value -> 'seeds' j from public.league_settings, cur where key = 'playoff_seeds' and (value ->> 'season')::int = cur.s),
  live as (
    select t.id t,
      (select count(*) from g where g.status = 'final' and ((g.home_team = t.id and g.home_score > g.away_score) or (g.away_team = t.id and g.away_score > g.home_score)))::int w,
      (select count(*) from g where g.status = 'final' and ((g.home_team = t.id and g.home_score < g.away_score) or (g.away_team = t.id and g.away_score < g.home_score)))::int l,
      (exists (select 1 from g where g.kind = 'quarterfinal' and t.id in (g.home_team, g.away_team)))::int po,
      (exists (select 1 from g where g.kind = 'craft_bowl' and t.id in (g.home_team, g.away_team)))::int bowl,
      (exists (select 1 from g where g.kind = 'craft_bowl' and g.status = 'final' and t.id = case when g.home_score > g.away_score then g.home_team else g.away_team end))::int title,
      (exists (select 1 from seeds, jsonb_each(seeds.j) e where e.value ->> 0 = t.id))::int conf,
      -- the Cup is decided once the playoffs are set (every regular season game is final by then)
      (exists (select 1 from seeds) and t.id = (select ts.team_id from public.team_seasons ts join cur on cur.s = ts.season
        order by ts.wins desc, ts.losses, ts.points_for - ts.points_against desc, ts.points_for desc, ts.team_id limit 1))::int cup
    from public.teams t where exists (select 1 from cur)
  ),
  per as (
    select x ->> 't' t, h.season, (x ->> 'tw')::int w, (x ->> 'tl')::int l, (h.data ->> 'cup' = x ->> 't')::int cup,
      (exists (select 1 from jsonb_each_text(h.data -> 'conf') c where c.value = x ->> 't'))::int conf,
      (h.data ->> 'champion' = x ->> 't')::int title, (h.data -> 'playoffs' ? (x ->> 't'))::int po, (h.data -> 'bowl' ? (x ->> 't'))::int bowl, x ->> 'coach' coach
    from sh h, jsonb_array_elements(h.data -> 'teams') x
  ),
  every as (select t, w, l, cup, conf, title, po, bowl from per union all select t, w, l, cup, conf, title, po, bowl from live)
  select jsonb_build_object(
    'latest', (select s from latest),
    'live', (select s from cur),
    'base_thru', (select max(thru_season) from public.team_history_base),
    'teams', (select coalesce(jsonb_agg(jsonb_build_object('t', t.id,
        'cups', coalesce(b.cups, 0) + coalesce(a.cup, 0), 'conf', coalesce(b.conf_titles, 0) + coalesce(a.conf, 0), 'titles', coalesce(b.titles, 0) + coalesce(a.title, 0),
        'playoffs', coalesce(b.playoffs, 0) + coalesce(a.po, 0), 'bowls', coalesce(b.bowls, 0) + coalesce(a.bowl, 0),
        'w', coalesce(b.wins, 0) + coalesce(a.w, 0), 'l', coalesce(b.losses, 0) + coalesce(a.l, 0),
        'new', (select jsonb_build_object('cups', p.cup, 'conf', p.conf, 'titles', p.title, 'playoffs', p.po, 'bowls', p.bowl, 'w', p.w, 'l', p.l)
                from per p, latest where p.t = t.id and p.season = latest.s))), '[]')
      from public.teams t left join public.team_history_base b on b.team_id = t.id
      left join (select t, sum(cup) cup, sum(conf) conf, sum(title) title, sum(po) po, sum(bowl) bowl, sum(w) w, sum(l) l from every group by t) a on a.t = t.id),
    'coaches', (select coalesce(jsonb_agg(jsonb_build_object('coach', coach, 'w', w, 'l', l, 'seasons', n, 'titles', titles, 'cups', cups, 'playoffs', po, 'teams', teams) order by w desc, l), '[]')
      from (select coach, sum(w) w, sum(l) l, count(*) n, sum(title) titles, sum(cup) cups, sum(po) po, jsonb_agg(distinct t) teams from per where coach is not null group by coach) c),
    'seasons', (select coalesce(jsonb_agg(data - 'teams' order by season desc), '[]') from sh),
    'latest_teams', (select data -> 'teams' from sh where season = (select s from latest))   -- the season that just ended, team by team
  )
$$;
grant execute on function public.team_history() to anon, authenticated;
