-- 113: the broadcast's history context also says which career record holders are still playing this season, so a career
-- record only "falls" on the broadcast once its holder is done (two active stars trading the lead every week would set it
-- off over and over).

create or replace function public.history_context(p_game bigint, p_players text[]) returns jsonb
language plpgsql volatile security definer set search_path to '' as $f$
declare g public.games; b jsonb; tot jsonb; wk int; yrs int; act jsonb;
begin
  select * into g from public.games where id = p_game;
  if g.id is null then return null; end if;
  if exists (select 1 from public.game_results where game_id = p_game) then b := public.history_build(p_game);
  else b := public.history_board() -> 'players'; end if;
  with kv as (
    select h.player_id, h.season, e.key k, (e.value #>> '{}')::numeric v
    from public.history_lines(p_game) h, jsonb_each(h.stats) e
    where h.player_id = any(p_players) and h.kind = 'regular' and jsonb_typeof(e.value) = 'number'
  ), c as (
    select player_id, jsonb_object_agg(k, v) t from (select player_id, k, case when k in ('rlong','plong','reclong','fglong') then max(v) else sum(v) end v from kv group by 1, 2) x group by 1
  ), s as (
    select player_id, jsonb_object_agg(k, v) t from (select player_id, k, case when k in ('rlong','plong','reclong','fglong') then max(v) else sum(v) end v from kv where season = g.season group by 1, 2) x group by 1
  )
  select coalesce(jsonb_object_agg(c.player_id, jsonb_build_object('c', c.t, 's', coalesce(s.t, '{}'::jsonb))), '{}') into tot from c left join s using (player_id);
  select count(*), count(distinct season) into wk, yrs from (select distinct season, week from public.games where status = 'final' and kind = 'regular' and id <> p_game) x;
  -- career record holders still playing this season: their record can't "fall" while they're racing for it
  select coalesce(jsonb_agg(distinct h.player_id), '[]') into act from public.history_lines(p_game) h
  where h.season = g.season and h.player_id in (select x.value -> 0 ->> 'p' from jsonb_each(coalesce(b -> 'career', '{}')) x);
  return jsonb_build_object('board', b, 'people', public.history_people(b), 'totals', tot, 'season', g.season, 'kind', g.kind, 'weeks', wk, 'seasons', yrs, 'active', act,
    'cats', (select jsonb_agg(to_jsonb(x) order by x.sort) from public.history_categories x));
end $f$;
grant execute on function public.history_context(bigint, text[]) to anon, authenticated;

-- the record notices follow the same rule: a career record isn't news while its old holder is still playing this season
do $p$
declare src text := pg_get_functiondef('public.history_after_game()'::regprocedure);
begin
  if position('o ->> ''p'' and y.season' in src) = 0 then
    src := replace(src, 'continue when o is null or n is null;', 'continue when o is null or n is null;
      continue when c.scope = ''career'' and exists (select 1 from public.player_game_stats x join public.games y on y.id = x.game_id
        where x.player_id = o ->> ''p'' and y.season = new.season and y.status = ''final'' and y.kind = ''regular'' and x.game_id <> new.game_id);');
    execute src;
  end if;
end $p$;
