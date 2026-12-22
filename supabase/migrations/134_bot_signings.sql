-- The computer GMs, smarter about money: they save room for their rookies and a full roster, only keep players worth the price,
-- spend big when they have cap space (bad teams usually do), and never go over the roster limit or the cap.

-- What this season's draft picks a team owns will cost (0 once they're used).
create or replace function public.rookie_reserve(p_team text) returns integer language sql stable security definer set search_path to '' as $$
  select coalesce(sum((public.rookie_deal(k.round, coalesce(o.slot, 8)) ->> 'per_year')::int), 0)::int from public.picks k
    left join public.teams t on upper(t.code) = upper(k.original_code) left join public.draft_order o on o.season = k.season and o.team_id = t.id
  where k.owner_id = p_team and k.season = public.setting_int('current_season') and (select value #>> '{}' from public.league_settings where key = 'phase') = 'offseason'
    and not exists (select 1 from public.draft_room d where d.season = k.season and d.status = 'done') $$;

create or replace function public.pick_count(p_team text) returns integer language sql stable security definer set search_path to '' as $$
  select case when public.rookie_reserve(p_team) = 0 then 0 else (select count(*)::int from public.picks where owner_id = p_team and season = public.setting_int('current_season')) end $$;

-- What a player is worth to this bot team per year, given its plan and its hole at his position.
create or replace function public.bot_worth(p public.players, p_team text, p_pot numeric) returns numeric language sql stable security definer set search_path to '' as $$
  select public.market_value(p) * public.market_heat(p.position) * (1 + 0.15 * greatest(0, case when p.age <= 24 then p_pot - p.stars else 0 end))
    * (case public.bot_style(p_team) when 'contender' then case when p.stars >= 4 then 1.6 else 1.2 end
        when 'rebuilding' then case when p.age <= 24 and p.stars >= 3 then 1.3 when p.age >= 26 then 0.75 else 1 end
        else case when p.stars >= 4 then 1.4 else 1.15 end end)
    * least(1.1, public.bot_fit(p_team, p.position)) $$;

create or replace function public.bot_resign_all() returns integer language plpgsql security definer set search_path to '' as $$
declare
  tm record; r record; cs int := public.setting_int('current_season'); cap int := public.setting_int('cap_limit'); full_n int := (select sum(starters + backups) from public.roster_template);
  room int; yrs int; price int; signed int := 0; pl public.players; rl text; have int; st text;
begin
  for tm in select * from public.teams t where public.is_bot_team(t.id) loop
    st := public.bot_style(tm.id);
    room := cap - public.team_cap_committed(tm.id) - public.rookie_reserve(tm.id);
    have := (select count(*) from public.contracts c where c.team_id = tm.id and c.status = 'active');
    for r in
      select p.id, p.stars, p.age, p.depth, p.name, coalesce(pp.potential, p.stars) as pot from public.players p left join public.player_potential pp on pp.player_id = p.id
      where p.team_id = tm.id and p.status = 'active'
        and not exists (select 1 from public.contracts c where c.player_id = p.id and c.status = 'active')
        and not exists (select 1 from public.negotiations g where g.player_id = p.id and g.status = 'walked')
      order by p.stars * 2 + greatest(0, coalesce(pp.potential, p.stars) - p.stars) + (case when p.depth = 'starter' then 1 else 0 end) + random() * 0.8 desc
    loop
      select * into pl from public.players where id = r.id;
      if public.wants_to_test_market(pl) then
        perform public.log_event('talks_ended', pl.id, tm.id, format('%s won''t re-sign. He wants to test free agency.', pl.name));
        continue;
      end if;
      continue when not (case st when 'contender' then r.stars >= 3 or r.depth = 'starter'
        when 'rebuilding' then (r.age <= 24 and (r.pot > r.stars or r.stars >= 3)) or (r.stars >= 4 and r.age <= 25) or r.stars >= 4.5
        else r.stars >= 3.5 or (r.age <= 23 and r.pot > r.stars) or (r.depth = 'starter' and r.stars >= 2.5) end);
      yrs := public.preferred_years(pl); rl := coalesce(pl.depth, 'backup');
      price := public.round5k(public.required_price(pl, tm.id, yrs, rl) * (1 + random()::numeric * 0.05));   -- bots don't haggle perfectly either
      if price * yrs > 1000000 then yrs := greatest(1, 1000000 / price); end if;
      if price * yrs > 1000000 then continue; end if;
      if price > public.bot_worth(pl, tm.id, r.pot) then
        if r.stars >= 4 then perform public.log_event('talks_ended', pl.id, tm.id, format('%s and %s couldn''t agree on a price. He''s headed for free agency.', pl.name, tm.name)); end if;
        continue;
      end if;
      continue when price > room - 38000 * greatest(0, full_n - have - 1 - 3);   -- keep enough to fill out the roster
      insert into public.contracts (player_id, team_id, first_season, last_season, per_year, total, source, role)
      values (r.id, tm.id, cs, cs + yrs - 1, price, price * yrs, 'resign', rl);
      perform public.log_event('resigned', r.id, tm.id, format('%s re-signed: %s yr, %s a year', r.name, yrs, public.fmt_k(price)), jsonb_build_object('years', yrs, 'per_year', price, 'bot', true));
      room := room - price; have := have + 1; signed := signed + 1;
    end loop;
  end loop;
  return signed;
end $$;

-- How far over his price a bot can go: up to 22% more when it has far more cap space than it needs for the spots it has left.
create or replace function public.bot_flush(p_room integer, p_spots integer) returns numeric language sql immutable set search_path to '' as $$
  select least(0.22, greatest(0, (p_room::numeric / (greatest(p_spots, 1) * 60000 + 150000) - 1) * 0.12)) $$;

create or replace function public.bot_room(p_team text, out room integer, out spots integer, out sent integer) language sql stable security definer set search_path to '' as $$
  select public.setting_int('cap_limit') - public.team_cap_committed(p_team) - public.rookie_reserve(p_team) - coalesce(sum(o.per_year), 0)::int,
    public.setting_int('max_roster') - public.team_roster_count(p_team) - public.pick_count(p_team) - count(o.id)::int, count(o.id)::int
  from (select 1) z left join public.fa_offers o on o.team_id = p_team and o.status = 'open' $$;

-- Good free agents (3.5 stars and up): any bot he'd make better can bid. Rebuilding teams want them young.
create or replace function public.bot_star_bids() returns integer language plpgsql security definer set search_path to '' as $$
declare
  tm record; s record; pl public.players; b record; weakest numeric; n int; slots int; yrs int; price int; made int := 0; lim int; st text; f numeric;
begin
  for s in select p.id, coalesce(pp.potential, p.stars) pot from public.players p left join public.player_potential pp on pp.player_id = p.id where p.status = 'free_agent' and p.stars >= 3.5 and p.position <> 'K'
           and not exists (select 1 from public.negotiations g where g.player_id = p.id and g.status = 'agreed') order by p.stars desc, random() loop
    select * into pl from public.players where id = s.id;
    select rt.starters into slots from public.roster_template rt where rt.position = pl.position;
    for tm in select t.id from public.teams t where public.is_bot_team(t.id) order by random() loop
      st := public.bot_style(tm.id);
      continue when st = 'rebuilding' and pl.age > 24 and not (pl.stars >= 4.5 and pl.age = 25);
      select count(*), min(q.stars) into n, weakest from (select x.stars from public.players x where x.team_id = tm.id and x.position = pl.position and x.status = 'active' order by x.stars desc limit slots) q;
      continue when n >= slots and weakest > pl.stars - 0.5;
      continue when random() > case when n < slots then 0.75 when st = 'contender' then 0.6 else 0.5 end;
      b := public.bot_room(tm.id); lim := public.fa_offer_limit(tm.id);
      continue when b.sent >= lim or b.spots <= 0;
      continue when exists (select 1 from public.fa_offers o where o.player_id = pl.id and o.team_id = tm.id and o.status = 'open');
      yrs := public.preferred_years(pl); f := public.bot_flush(b.room, b.spots - 3);
      price := public.round5k(public.required_price(pl, tm.id, yrs, 'starter') * (0.97 + random()::numeric * 0.13 + f * (0.5 + random()::numeric * 0.5)));
      continue when price > public.bot_worth(pl, tm.id, s.pot) * (1.08 + f);   -- too rich for him
      if price * yrs > 1000000 then yrs := greatest(1, 1000000 / price); end if;
      continue when price > b.room - 38000 * greatest(0, b.spots - 4) or price * yrs > 1000000;
      insert into public.fa_offers (player_id, team_id, season, round, years, per_year, role)
      values (pl.id, tm.id, public.setting_int('current_season'), public.setting_int('fa_round') + 1, yrs, price, 'starter');
      made := made + 1;
    end loop;
  end loop;
  return made;
end $$;

-- Everyone else: fill the thinnest positions first with the best fit for the team's plan.
create or replace function public.bot_fa_offers() returns integer language plpgsql security definer set search_path to '' as $$
declare
  tm record; rt record; fid text; pl public.players; rnd int := public.setting_int('fa_round') + 1; b record;
  room int; spots int; need int; role text; yrs int; price int; made int := 0; team_made int; lim int; st text;
begin
  for tm in select t.id from public.teams t where public.is_bot_team(t.id) order by random() loop
    b := public.bot_room(tm.id); room := b.room; spots := b.spots; team_made := b.sent; lim := public.fa_offer_limit(tm.id); st := public.bot_style(tm.id);
    for rt in select r.*, (select count(*) from public.players x where x.team_id = tm.id and x.position = r.position and x.status = 'active')
                 + (select count(*) from public.fa_offers o join public.players x on x.id = o.player_id where o.team_id = tm.id and o.status = 'open' and x.position = r.position) as have
              from public.roster_template r order by (r.starters - (select count(*) from public.players x where x.team_id = tm.id
                 and x.position = r.position and x.status = 'active')) desc, random() loop
      need := rt.starters + rt.backups - rt.have;
      continue when need <= 0;
      role := case when rt.have < rt.starters then 'starter' else 'backup' end;
      exit when spots <= 0 or team_made >= lim or room < 30000;
      fid := null;
      select p.id into fid from public.players p left join public.player_potential pp on pp.player_id = p.id
        where p.status = 'free_agent' and p.position = rt.position
          and not exists (select 1 from public.fa_offers o where o.player_id = p.id and o.team_id = tm.id and o.status = 'open')
          and not exists (select 1 from public.negotiations g where g.player_id = p.id and g.status = 'agreed')
        order by case st
          when 'contender' then p.stars * 2
          when 'rebuilding' then p.stars + coalesce(pp.potential, p.stars) * 1.2 - p.age * 0.1
          else p.stars * 1.6 + (coalesce(pp.potential, p.stars) - p.stars) * 0.6 end
          + (case when role = 'backup' then -abs(p.stars - 2.5) * 0.5 else 0 end) + random() * 0.6 desc
        limit 1;
      continue when fid is null;
      select * into pl from public.players where id = fid;
      yrs := public.preferred_years(pl);
      price := greatest(10000, public.round5k(public.required_price(pl, tm.id, yrs, role) * (0.9 + random()::numeric * 0.17 + public.bot_flush(room, spots - 3) * 0.6)));
      if price * yrs > 1000000 then yrs := greatest(1, 1000000 / price); end if;
      continue when price > room - 38000 * greatest(spots - 4, 0) or price * yrs > 1000000;
      insert into public.fa_offers (player_id, team_id, season, round, years, per_year, role) values (pl.id, tm.id, public.setting_int('current_season'), rnd, yrs, price, role);
      room := room - price; spots := spots - 1; team_made := team_made + 1; made := made + 1;
    end loop;
  end loop;
  return made;
end $$;

-- After the draft: a bot team over the roster limit or the cap lets go of the players it needs least (never this year's rookies).
create or replace function public.bot_trim_rosters() returns integer language plpgsql security definer set search_path to '' as $$
declare tm record; x record; cut int := 0; cs int := public.setting_int('current_season'); cap int := public.setting_int('cap_limit'); mx int := public.setting_int('max_roster'); over_cap boolean;
begin
  for tm in select t.id, t.name from public.teams t where public.is_bot_team(t.id) loop
    loop
      over_cap := public.team_cap_committed(tm.id) > cap;
      exit when not over_cap and public.team_roster_count(tm.id) <= mx;
      select p.id, p.name, p.position into x from public.players p join public.contracts c on c.player_id = p.id and c.status = 'active'
        join public.roster_template rt on rt.position = p.position left join public.player_potential pp on pp.player_id = p.id
        where p.team_id = tm.id and p.status = 'active' and p.rookie_season is distinct from cs
          and (select count(*) from public.players y where y.team_id = tm.id and y.position = p.position and y.status = 'active') > rt.starters
        order by case when over_cap then p.stars - c.per_year / 40000.0 else p.stars end + 0.5 * greatest(0, coalesce(pp.potential, p.stars) - p.stars) + case when p.depth = 'starter' then 5 else 0 end, p.age desc limit 1;
      exit when x.id is null;
      update public.contracts set status = 'released' where player_id = x.id and status = 'active';
      update public.players set status = 'free_agent', previous_team_id = tm.id, left_season = cs, left_how = 'let_go', team_id = null, number = null, depth = null, slot = null where id = x.id;
      perform public.place_depth(tm.id, x.position);
      perform public.log_event('free_agent', x.id, tm.id, format('%s cut %s to make room', tm.name, x.name));
      cut := cut + 1;
    end loop;
  end loop;
  return cut;
end $$;

revoke execute on function public.rookie_reserve(text), public.pick_count(text), public.bot_worth(public.players, text, numeric), public.bot_resign_all(), public.bot_flush(int, int), public.bot_room(text), public.bot_star_bids(), public.bot_fa_offers(), public.bot_trim_rosters()
  from public, anon, authenticated;
