-- Two fixes. 1) A contract could never total more than $1M, so a 3-year bid silently stopped at $330K a year and nobody could take the lead on a star. Now the limit is $1M a YEAR, the same for coaches and bots.
-- 2) A draft pick has a real number as soon as it's decided: after Week 12 for teams that missed the playoffs, after the Craft Bowl for everybody else. Trades and the bots' trade math use it.
create or replace function public.max_salary() returns int language sql immutable set search_path to '' as 'select 1000000';
alter table public.contracts drop constraint if exists contracts_total_check, add constraint contracts_total_check check (total >= 0 and total <= 3000000);   -- the table had the old limit too

-- What it takes a year to be his favorite bid right now (null: nobody else has bid). The bid box shows it.
create or replace function public.price_to_beat(p public.players, p_team text, p_years int) returns int language sql stable security definer set search_path to '' as $$
  select (ceil(public.required_price(p, p_team, p_years, null) * max(o.per_year::numeric / nullif(public.required_price(p, o.team_id, o.years, o.role), 0)) * 1.01 / 5000) * 5000)::int from public.fa_offers o where o.player_id = p.id and o.status = 'open' and o.team_id <> p_team $$;
revoke all on function public.price_to_beat(public.players, text, int) from public, anon, authenticated;

-- The part of a season's draft order that's already decided (slot 1 to 16). Same order as set_draft_order.
create or replace function public.draft_order_known(p_season int) returns table (slot int, team_id text) language plpgsql stable security definer set search_path to '' as $$
declare cs int := public.setting_int('current_season'); ph text := (select value #>> '{}' from public.league_settings where key = 'phase'); field jsonb;
begin
  if exists (select 1 from public.draft_order o where o.season = p_season) then return query select o.slot::int, o.team_id from public.draft_order o where o.season = p_season order by 1; return; end if;
  if p_season <> cs + 1 then return; end if;
  if ph = 'offseason' and public.setting_int('offseason_step') = -1 then   -- the Craft Bowl is over: everybody
    return query select (row_number() over (order by case ts.playoff when 'missed' then 0 when 'divisional' then 1 when 'conference' then 2 when 'craft_bowl_loss' then 3 else 4 end,
      ts.wins, ts.points_for - ts.points_against, md5(ts.team_id || p_season)))::int, ts.team_id from public.team_seasons ts where ts.season = cs;
  elsif ph = 'regular_season' and public.setting_int('current_week') >= 13 then
    select x.value -> 'seeds' into field from public.league_settings x where x.key in ('playoff_seeds', 'playoff_field') and (x.value ->> 'season')::int = cs limit 1;
    if field is null then return; end if;
    return query select (row_number() over (order by ts.wins, ts.points_for - ts.points_against, md5(ts.team_id || p_season)))::int, ts.team_id from public.team_seasons ts
      where ts.season = cs and not exists (select 1 from jsonb_each(field) e where e.value ? ts.team_id);
  end if;
end $$;
revoke all on function public.draft_order_known(int) from public, anon, authenticated;

-- For the site: [{ season, team, slot }] for this draft and the next one.
create or replace function public.pick_order() returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('season', s, 'team', k.team_id, 'slot', k.slot)), '[]') from generate_series(public.setting_int('current_season'), public.setting_int('current_season') + 1) s, lateral public.draft_order_known(s) k $$;
grant execute on function public.pick_order() to anon, authenticated;

create or replace function public.nick(p_team text) returns text language sql stable security definer set search_path to '' as $$ select coalesce(nickname, name) from public.teams where id = p_team $$;

-- "QB Bojan Kovacic (4.5★)" or "the Foxes' Season 9 1st (No. 1 pick)", with the number only when it's decided.
create or replace function public.trade_item_label(p_player text, p_pick bigint) returns text language sql stable security definer set search_path to '' as $$
  select coalesce(
    (select format('%s %s (%s★)', position, name, stars) from public.players where id = p_player),
    (select format('%s Season %s %s%s', case when t.nickname is null then upper(k.original_code) else 'the ' || t.nickname || case when t.nickname like '%s' then '''' else '''s' end end, k.season, (array['1st', '2nd', '3rd'])[k.round],
       coalesce((select format(' (No. %s pick)', (k.round - 1) * 16 + o.slot) from public.draft_order_known(k.season) o where o.team_id = t.id), ''))
     from public.picks k left join public.teams t on upper(t.code) = upper(k.original_code) where k.id = p_pick), '?') $$;

do $do$
declare r record; d text;
begin
  for r in select * from (values
    ('fa_quote', $a$'team', j -> 'value',$a$, $b$'beat', case when my_team is not null then (select jsonb_agg(public.price_to_beat(p, my_team, y) order by y) from generate_series(1, 3) y) end, 'team', j -> 'value',$b$),
    ('make_fa_offer', $a$if p_per_year * p_years > 1000000 then raise exception 'Contracts max out at $1M total'$a$, $b$if p_per_year > public.max_salary() then raise exception 'Nobody can be paid more than $1M a year'$b$),
    ('negotiate_resign', $a$if p_per_year::bigint * p_years > 1000000 then raise exception 'Contracts max out at $1M total'$a$, $b$if p_per_year > public.max_salary() then raise exception 'Nobody can be paid more than $1M a year'$b$),
    ('negotiate_resign', 'least(1000000 / p_years / 5000 * 5000,', 'least(public.max_salary(),'),
    ('negotiate_resign', 'least(1000000 / cy / 5000 * 5000,', 'least(public.max_salary(),'),
    ('resign_quote', 'least(1000000 / y / 5000 * 5000,', 'least(public.max_salary(),'),
    ('bot_fa_offers', 'if price * yrs > 1000000 then yrs := greatest(1, 1000000 / price); end if;', ''), ('bot_fa_offers', 'price * yrs > 1000000', 'price > public.max_salary()'),
    ('bot_star_bids', 'if price * yrs > 1000000 then yrs := greatest(1, 1000000 / price); end if;', ''), ('bot_star_bids', 'price * yrs > 1000000', 'price > public.max_salary()'),
    ('bot_resign_all', 'if price * yrs > 1000000 then yrs := greatest(1, 1000000 / price); end if;', ''), ('bot_resign_all', 'price * yrs > 1000000', 'price > public.max_salary()'),
    ('bot_raise', 'price * o.years > 1000000', 'price > public.max_salary()'),
    ('set_draft_order', 'points_for - points_against, random()', 'points_for - points_against, md5(team_id || p_season)'),
    ('bot_pick_slot', '(select o.slot::numeric from public.draft_order o, k where o.season = k.season and o.team_id = k.orig)', '(select o.slot::numeric from k, lateral public.draft_order_known(k.season) o where o.team_id = k.orig)')
  ) v(fn, was, now) loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = r.fn;
    if (length(d) - length(replace(d, r.was, ''))) / length(r.was) <> 1 then raise exception '161: % changed, look at it first (%)', r.fn, r.was; end if;
    execute replace(d, r.was, r.now);
  end loop;
end $do$;
