-- Team history also returns the season that just ended team by team (record, points for and against), for the Live
-- tab's History updates tiles (best offense, best defense...).

create or replace function public.team_history() returns jsonb
language sql stable security definer set search_path to '' as $$
  with sh as (select season, data from public.season_history where in_test = public.in_sandbox()),
  latest as (select max(season) s from sh),
  per as (
    select x ->> 't' t, h.season, (x ->> 'tw')::int w, (x ->> 'tl')::int l, (h.data ->> 'cup' = x ->> 't')::int cup,
      (exists (select 1 from jsonb_each_text(h.data -> 'conf') c where c.value = x ->> 't'))::int conf,
      (h.data ->> 'champion' = x ->> 't')::int title, (h.data -> 'playoffs' ? (x ->> 't'))::int po, (h.data -> 'bowl' ? (x ->> 't'))::int bowl, x ->> 'coach' coach
    from sh h, jsonb_array_elements(h.data -> 'teams') x
  )
  select jsonb_build_object(
    'latest', (select s from latest),
    'base_thru', (select max(thru_season) from public.team_history_base),
    'teams', (select coalesce(jsonb_agg(jsonb_build_object('t', t.id,
        'cups', coalesce(b.cups, 0) + coalesce(a.cup, 0), 'conf', coalesce(b.conf_titles, 0) + coalesce(a.conf, 0), 'titles', coalesce(b.titles, 0) + coalesce(a.title, 0),
        'playoffs', coalesce(b.playoffs, 0) + coalesce(a.po, 0), 'bowls', coalesce(b.bowls, 0) + coalesce(a.bowl, 0),
        'w', coalesce(b.wins, 0) + coalesce(a.w, 0), 'l', coalesce(b.losses, 0) + coalesce(a.l, 0),
        'new', (select jsonb_build_object('cups', p.cup, 'conf', p.conf, 'titles', p.title, 'playoffs', p.po, 'bowls', p.bowl, 'w', p.w, 'l', p.l)
                from per p, latest where p.t = t.id and p.season = latest.s))), '[]')
      from public.teams t left join public.team_history_base b on b.team_id = t.id
      left join (select t, sum(cup) cup, sum(conf) conf, sum(title) title, sum(po) po, sum(bowl) bowl, sum(w) w, sum(l) l from per group by t) a on a.t = t.id),
    'coaches', (select coalesce(jsonb_agg(jsonb_build_object('coach', coach, 'w', w, 'l', l, 'seasons', n, 'titles', titles, 'cups', cups, 'playoffs', po, 'teams', teams) order by w desc, l), '[]')
      from (select coach, sum(w) w, sum(l) l, count(*) n, sum(title) titles, sum(cup) cups, sum(po) po, jsonb_agg(distinct t) teams from per where coach is not null group by coach) c),
    'seasons', (select coalesce(jsonb_agg(data - 'teams' order by season desc), '[]') from sh),
    'latest_teams', (select data -> 'teams' from sh where season = (select s from latest))   -- the season that just ended, team by team
  )
$$;
grant execute on function public.team_history() to anon, authenticated;
