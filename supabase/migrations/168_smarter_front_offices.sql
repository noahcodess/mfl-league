-- Bot coaches build a team like real front offices. They know who their building blocks are and keep them (a rebuilding team too), don't pay for a spot a young player is about to take, don't
-- chase two stars for one job, get out of bad contracts, look at next season's books before a long deal, and know a quarterback matters more than a guard.
create or replace function public.position_weight(p_position text) returns numeric language sql immutable set search_path to '' as $$
  select case p_position when 'K' then 0.45 when 'QB' then 1.2 when 'WR' then 1.05 when 'OT' then 1.05 when 'DE' then 1.05 when 'CB' then 1.05 when 'TE' then 0.96 when 'OG' then 0.95 when 'C' then 0.95 when 'SS' then 0.97 else 1 end $$;

-- A building block: young and already a star, or young and going to be one. Any team keeps him; it's who a rebuild is built on.
create or replace function public.is_core(p_player text) returns boolean language sql stable security definer set search_path to '' as $$
  select coalesce((select p.position <> 'K' and ((p.age <= 25 and p.stars >= 4.5) or (p.age <= 24 and p.stars >= 4) or (p.age <= 23 and p.stars >= 3 and coalesce(k.potential, p.stars) >= 4.5))
    from public.players p left join public.player_potential k on k.player_id = p.id where p.id = p_player), false) $$;
-- Somebody young who'll be as good as this within a year or two is already here.
create or replace function public.has_heir(p_team text, p_pos text, p_stars numeric, p_but text default null) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.players p left join public.player_potential k on k.player_id = p.id where p.team_id = p_team and p.status = 'active' and p.position = p_pos and p.id is distinct from p_but and p.age <= 23 and p.stars >= p_stars - 1 and coalesce(k.potential, p.stars) >= p_stars) $$;
-- What a team already owes next season, against the cap: 0 (nothing) to 1 (full).
create or replace function public.next_year_books(p_team text) returns numeric language sql stable security definer set search_path to '' as $$
  select (coalesce((select sum(per_year) from public.contracts where team_id = p_team and status = 'active' and last_season > public.setting_int('current_season')), 0) + coalesce((select sum(amount) from public.dead_cap where team_id = p_team and season = public.setting_int('current_season') + 1), 0))
    / nullif(public.setting_int('cap_limit'), 0)::numeric $$;

-- Getting out from under a bad deal before free agency: a veteran paid far more than he's worth, somebody behind him who can play, and real money saved. Two a team at most.
create or replace function public.bot_cut_bad_deals() returns int language plpgsql security definer set search_path to '' as $$
declare tm record; x record; n int := 0; cs int := public.setting_int('current_season');
begin
  for tm in select id, name from public.teams where public.is_full_bot(id) loop
    for x in select p.id, p.name, p.stars, c.per_year from public.players p join public.contracts c on c.player_id = p.id and c.status = 'active' and c.last_season >= cs
        where p.team_id = tm.id and p.status = 'active' and p.age >= 25 and p.position <> 'K' and c.per_year >= 80000 and not public.is_core(p.id) and c.per_year > public.market_value(p) * public.market_heat(p.position) * 1.75
          and (select count(*) from public.players y where y.team_id = tm.id and y.status = 'active' and y.position = p.position and y.stars >= p.stars - 1) > (select starters from public.roster_template where position = p.position)
        order by c.per_year - public.market_value(p) desc limit 2 loop
      perform public.drop_player(x.id); perform public.log_event('free_agent', x.id, tm.id, format('%s cut %s to get out of his contract', tm.name, x.name)); n := n + 1;
    end loop;
  end loop; return n;
end $$;

do $do$
declare r record; d text; f text;
begin
  foreach f in array array['is_core(text)', 'has_heir(text, text, numeric, text)', 'next_year_books(text)', 'bot_cut_bad_deals()'] loop execute format('revoke all on function public.%s from public, anon, authenticated', f); end loop;
  for r in select * from (values
    -- what he'll pay: a rebuilding team pays up for the young star it's building on, and nobody overpays when next year's money is already spent
    ('bot_worth', $a$when 'rebuilding' then case when p.age <= 24 and p.stars >= 3 then 1.3$a$, $b$when 'rebuilding' then case when public.is_core(p.id) then 1.5 when p.age <= 24 and p.stars >= 3 then 1.3$b$),
    ('bot_worth', $a$* least(1.1, public.bot_fit(p_team, p.position))$a$, $b$* least(1.1, public.bot_fit(p_team, p.position)) * (case when p.position = 'QB' and p.stars >= 4 then 1.08 else 1 end)
    * (case when public.is_core(p.id) then 1 when public.has_heir(p_team, p.position, p.stars, p.id) then 0.82 else 1 end) * (1 - 0.25 * greatest(0, least(0.4, public.next_year_books(p_team) - 0.6)))
    * (1 + (coalesce((public.bot_brain(p_team) #>> '{values,stars}')::numeric, 55) - 55) * case when p.stars >= 4 then 0.0012 else 0 end - (coalesce((public.bot_brain(p_team) #>> '{values,cap}')::numeric, 55) - 55) * 0.0008)$b$),
    ('bot_resign_all', $a$or r.stars >= 4.5$a$, $b$or r.stars >= 4.5 or public.is_core(r.id)$b$),
    ('bot_resign_all', $a$order by p.stars * 2$a$, $b$order by case when public.is_core(p.id) then 2.5 else 0 end + p.stars * 2 * public.position_weight(p.position)$b$),
    -- trades: a rebuilding team doesn't sell the man it's rebuilding around
    ('bot_player_value', '-- never sell below', $b$if p_mode <> 'win_now' and public.is_core(p.id) then v := v * case p_mode when 'rebuild' then 1.45 else 1.2 end; end if;
    -- never sell below$b$),
    ('bot_eval_trade', 'wants_out boolean := false;', 'wants_out boolean := false; core_out boolean := false;'),
    ('bot_eval_trade', $a$star_out := star_out or it.stars >= 4.5; end if;$a$, $b$star_out := star_out or it.stars >= 4.5; core_out := core_out or public.is_core(it.player_id); end if;$b$),
    ('bot_eval_trade', $a$if old_in and ok then$a$, $b$if md = 'rebuild' and core_out then reasons := array_append(reasons, 'He''s who we''re building this team around. It takes a lot to get him.'::text); end if;
  if old_in and ok then$b$),
    ('bot_refresh_blocks', $a$and case tm.plan$a$, $b$and not public.is_core(p.id)
      and case tm.plan$b$),
    -- big names: one star for one job, no big money for a spot a kid is about to take
    ('bot_star_bids', $a$continue when n >= slots and weakest > pl.stars - 0.5;$a$, $b$continue when n >= slots and weakest > pl.stars - 0.5;
      continue when (select count(*) from public.fa_offers o join public.players x on x.id = o.player_id where o.team_id = tm.id and o.status = 'open' and x.position = pl.position and x.stars >= 3.5) >= greatest(1, (select count(*) from generate_series(1, slots) g(i)
        where coalesce((select q.stars from (select x.stars, row_number() over (order by x.stars desc) rn from public.players x where x.team_id = tm.id and x.position = pl.position and x.status = 'active') q where q.rn = g.i), 0) <= pl.stars - 0.5));
      continue when pl.stars < 4.5 and public.has_heir(tm.id, pl.position, pl.stars) and random() < 0.8;$b$),
    ('bot_star_bids', $a$continue when st = 'rebuilding' and pl.age > 24 and not (pl.stars >= 4.5 and pl.age = 25);$a$, $b$continue when st = 'rebuilding' and pl.age > 24 and not (pl.stars >= 4 and pl.age = 25);$b$),
    ('advance_offseason_core', $a$perform public.log_event('bots_resigned'$a$, $b$perform public.bot_cut_bad_deals(); perform public.log_event('bots_resigned'$b$)
  ) v(fn, was, now) loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = r.fn;
    if (length(d) - length(replace(d, r.was, ''))) / length(r.was) <> 1 then raise exception '168: % changed, look at it first (%)', r.fn, left(r.was, 60); end if;
    execute replace(d, r.was, r.now);
  end loop;
end $do$;
