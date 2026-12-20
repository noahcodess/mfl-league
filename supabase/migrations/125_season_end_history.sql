-- The end of a season. After the Craft Bowl the commissioner ends the season: its results become official and are saved
-- (season_history), the champion goes in the Craft Bowl list, and the league moves to the offseason's first step,
-- History updates (offseason_step -1). Running that step starts the next season with Birthday & Farewell next.
-- Team history (trophy case) = Sergio's totals through Season 7 (team_history_base) + every official season since.

create table if not exists public.team_history_base (
  team_id text primary key references public.teams(id) on update cascade,
  cups int not null default 0, conf_titles int not null default 0, titles int not null default 0,
  playoffs int not null default 0, bowls int not null default 0, wins int not null default 0, losses int not null default 0,
  thru_season int not null default 7
);
alter table public.team_history_base enable row level security;
drop policy if exists team_history_base_read on public.team_history_base;
create policy team_history_base_read on public.team_history_base for select to anon, authenticated using (true);

-- From the MFL History posts (pages 1-3, last updated 8/23/26): regular season winners (Commissioner's Cup), conference
-- winners, champions, playoff and Craft Bowl appearances, total records (Cup Classic games included).
insert into public.team_history_base (team_id, cups, conf_titles, titles, playoffs, bowls, wins, losses) values
  ('snm', 1, 3, 2, 7, 3, 71, 19), ('void', 3, 4, 2, 7, 4, 67, 15), ('edc', 2, 2, 1, 5, 1, 53, 32), ('lsc', 1, 2, 1, 6, 2, 53, 31),
  ('crf', 0, 1, 0, 6, 1, 52, 31), ('ddc', 0, 1, 1, 4, 1, 47, 35), ('ocm', 0, 0, 0, 1, 0, 26, 31), ('ocn', 0, 0, 0, 1, 0, 17, 40),
  ('dst', 0, 0, 0, 0, 0, 2, 22), ('drf', 0, 0, 0, 0, 0, 8, 41), ('wrf', 0, 0, 0, 1, 0, 17, 59), ('wsl', 0, 0, 0, 2, 0, 34, 51),
  ('tga', 0, 1, 0, 3, 1, 37, 35), ('pln', 0, 0, 0, 1, 0, 23, 43), ('flf', 0, 0, 0, 5, 0, 34, 44), ('ntw', 0, 0, 0, 6, 1, 45, 36)
on conflict (team_id) do nothing;

-- One row per finished season (TEST mode seasons kept apart and wiped when TEST mode turns on or off)
create table if not exists public.season_history (
  season int not null, in_test boolean not null default false, data jsonb not null, saved_at timestamptz not null default now(),
  primary key (season, in_test)
);
alter table public.season_history enable row level security;
drop policy if exists season_history_read on public.season_history;
create policy season_history_read on public.season_history for select to anon, authenticated using (in_test = public.in_sandbox());

create or replace function public.reset_test_history() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  delete from public.season_history where in_test;
  return null;
end $$;
drop trigger if exists test_history_reset on public.league_settings;
create trigger test_history_reset after update of value on public.league_settings
  for each row when (new.key = 'sandbox' and old.value is distinct from new.value) execute function public.reset_test_history();

-- After the Craft Bowl: make the season official and open the offseason with History updates
create or replace function public.end_season() returns jsonb
language plpgsql security definer set search_path to '' as $$
declare s int := public.setting_int('current_season'); wk int := coalesce(public.setting_int('current_week'), 1);
  cb public.games; champ text; ru text; seeds jsonb; cup text; conf jsonb; po jsonb; d jsonb;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if (select value #>> '{}' from public.league_settings where key = 'phase') <> 'regular_season' or wk < 16 then
    raise exception 'The season ends after the Craft Bowl'; end if;
  select * into cb from public.games where season = s and kind = 'craft_bowl' order by id desc limit 1;
  if cb.id is null or cb.status <> 'final' then raise exception 'Play the Craft Bowl first'; end if;
  champ := case when cb.home_score > cb.away_score then cb.home_team else cb.away_team end;
  ru := case when champ = cb.home_team then cb.away_team else cb.home_team end;
  perform public.refresh_team_records(s);
  seeds := (select value -> 'seeds' from public.league_settings where key = 'playoff_seeds' and (value ->> 'season')::int = s);
  -- Commissioner's Cup: the best record in the whole league (wins, then point differential, then points scored)
  cup := (select team_id from public.team_seasons where season = s order by wins desc, losses, points_for - points_against desc, points_for desc, team_id limit 1);
  conf := coalesce((select jsonb_object_agg(k, v -> 0) from jsonb_each(seeds) e(k, v)),
    (select jsonb_object_agg(conference, team_id) from (select distinct on (t.conference) t.conference, ts.team_id from public.team_seasons ts join public.teams t on t.id = ts.team_id
      where ts.season = s order by t.conference, ts.wins desc, ts.losses, ts.points_for - ts.points_against desc, ts.team_id) x));
  po := coalesce((select jsonb_agg(x) from jsonb_each(seeds) e, jsonb_array_elements(e.value) x),
    (select jsonb_agg(distinct t) from public.games g, unnest(array[g.home_team, g.away_team]) t where g.season = s and g.kind = 'quarterfinal'));
  with side as (
    select home_team t, home_score pf, away_score pa from public.games where season = s and status = 'final' and kind in ('regular', 'quarterfinal', 'semifinal', 'craft_bowl')
    union all select away_team, away_score, home_score from public.games where season = s and status = 'final' and kind in ('regular', 'quarterfinal', 'semifinal', 'craft_bowl')
  ), tot as (select t, count(*) filter (where pf > pa) w, count(*) filter (where pf < pa) l from side group by t)
  select jsonb_build_object('season', s, 'champion', champ, 'runner_up', ru, 'score', format('%s-%s', greatest(cb.home_score, cb.away_score), least(cb.home_score, cb.away_score)),
    'cup', cup, 'conf', conf, 'playoffs', po, 'bowl', jsonb_build_array(champ, ru),
    'teams', (select jsonb_agg(jsonb_build_object('t', t.id, 'w', coalesce(ts.wins, 0), 'l', coalesce(ts.losses, 0), 'cw', coalesce(ts.conf_wins, 0), 'cl', coalesce(ts.conf_losses, 0),
        'pf', coalesce(ts.points_for, 0), 'pa', coalesce(ts.points_against, 0), 'tw', coalesce(tot.w, 0), 'tl', coalesce(tot.l, 0), 'po', coalesce(ts.playoff, 'missed'), 'coach', co.name) order by t.id)
      from public.teams t left join public.team_seasons ts on ts.team_id = t.id and ts.season = s left join tot on tot.t = t.id left join public.coaches co on co.team_id = t.id))
  into d;
  insert into public.season_history (season, in_test, data) values (s, public.in_sandbox(), d)
  on conflict (season, in_test) do update set data = excluded.data, saved_at = now();
  insert into public.craft_bowls (season, champion, runner_up, champion_coach, score, note)
  select s, champ, ru, (select name from public.coaches where team_id = champ), d ->> 'score', 'Saved when the season ended'
  where not exists (select 1 from public.craft_bowls where season = s);
  update public.league_settings set value = '"offseason"' where key = 'phase';
  update public.league_settings set value = '-1' where key = 'offseason_step';
  update public.league_settings set value = to_jsonb(coalesce(public.setting_int('league_clock'), 0) + 1) where key = 'league_clock';
  perform public.log_event('season_end', null, champ, format('Season %s is official: %s won the Craft Bowl', s, (select name from public.teams where id = champ)), d - 'teams');
  perform public.notify(null, false, true, 'season', format('Season %s is in the books', s),
    format('%s won the Craft Bowl. The season is official: see what changed in League History.', (select name from public.teams where id = champ)), jsonb_build_object('season', s));
  return d;
end $$;
revoke execute on function public.end_season() from public, anon;
grant execute on function public.end_season() to authenticated;

-- The offseason's first step (History updates) moves the league to the next season; every other step is as before
create or replace function public.advance_offseason() returns jsonb
language plpgsql security definer set search_path to '' as $$
declare s int := public.setting_int('current_season');
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if (select value #>> '{}' from public.league_settings where key = 'phase') = 'offseason' and public.setting_int('offseason_step') = -1 then
    update public.league_settings set value = to_jsonb(s + 1) where key = 'current_season';
    update public.league_settings set value = '0' where key = 'offseason_step';
    update public.league_settings set value = to_jsonb(coalesce(public.setting_int('league_clock'), 0) + 1) where key = 'league_clock';
    perform public.log_event('season_start', null, null, format('Season %s begins: Birthday & Farewell is next', s + 1));
    return jsonb_build_object('step', 'History updates', 'affected', 0, 'season', s + 1);
  end if;
  return public.advance_offseason_core();
end $$;

-- Team history: the trophy case and all-time records (base + official seasons), each team's latest gains, and coach records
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
    'seasons', (select coalesce(jsonb_agg(data - 'teams' order by season desc), '[]') from sh)
  )
$$;
grant execute on function public.team_history() to anon, authenticated;
