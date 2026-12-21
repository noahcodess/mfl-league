-- 131: the stats behind the farewell show's five tributes. For a birthday (p_season = the season about to start): every
-- player's regular-season totals from the season that just ended (the yardstick for each position), plus every earlier
-- season of the players who retired. Totals only: awardMath on the site turns them into "who had the best career".
create or replace function public.farewell_stats(p_season int)
returns jsonb language sql stable security definer set search_path to '' as $$
  with cls as (
    select distinct player_id from public.league_events where kind = 'retired' and season = p_season and player_id is not null
  ), ln as (
    select s.player_id, s.season, s.game_id, s.stats from public.player_game_stats s join public.games g on g.id = s.game_id and g.kind = 'regular'
    where s.season < p_season and (s.season = p_season - 1 or s.player_id in (select player_id from cls))
  ), tot as (
    select player_id, season, k, case when k like '%long%' then max(v) else sum(v) end v from (
      select l.player_id, l.season, e.key k, (e.value #>> '{}')::numeric v from ln l, jsonb_each(l.stats) e where jsonb_typeof(e.value) = 'number') x
    group by 1, 2, 3
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', a.player_id, 'season', a.season, 'pos', p.position, 'games', gp.n, 's', a.s)), '[]'::jsonb)
  from (select player_id, season, jsonb_object_agg(k, v) s from tot group by 1, 2) a
  join (select player_id, season, count(distinct game_id) n from ln group by 1, 2) gp using (player_id, season)
  join public.players p on p.id = a.player_id
$$;
revoke execute on function public.farewell_stats(int) from public;
grant execute on function public.farewell_stats(int) to anon, authenticated;
