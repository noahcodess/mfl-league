-- Free agency works like bidding. The other teams' bids are up as soon as a round opens (not only when it's settled), and when a coach
-- bids, teams that fall behind can answer right away: once a round each, only up to what the player is worth to them. Raising your
-- own bid never annoys a player. Some good players wait for the next round even with a fair offer in hand: it depends on his
-- personality, his patience, how many teams want him, and mostly on how far the best offer is over his price.
alter table public.fa_offers add column if not exists raised_round int;

create or replace function public.has_coach(p_team text) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.profiles where role = 'coach' and team_id = p_team) $$;

-- How much he likes a bid, 0 to 100, from the bid against his price: 80 is where he'd sign, and it keeps climbing slower and slower after
-- that, so the board always shows who's really ahead. The site draws the same curve (src/lib/bidFeel.js).
create or replace function public.bid_feel(p_score numeric) returns int language sql immutable set search_path to '' as $$
  select greatest(0, round(case when p_score <= 1 then 80 * p_score else 80 + 20 * (1 - exp(-4 * (p_score - 1))) end))::int $$;

-- The chance he sits this round out with p_score (his best offer against his price: 1 = exactly what he wants). 25% over always gets it done.
create or replace function public.fa_wait_chance(p public.players, p_round int, p_score numeric, p_bids int) returns numeric language sql stable security definer set search_path to '' as $$
  select case when p_round >= public.setting_int('fa_rounds') or p.stars < 3.5 or p_score >= 1.25 then 0 else
    least(0.65, greatest(0.02, (case t.archetype when 'diva' then 0.38 when 'mercenary' then 0.28 when 'prove_it' then 0.08 when 'hometown' then 0.08 when 'ring_chaser' then 0.1 else 0.15 end)
      + (coalesce(t.patience, 3) - 3) * 0.05 + case when p_bids >= 4 then 0.16 when p_bids = 3 then 0.08 else 0 end)
      * greatest(0.3, 1 - greatest(0, p_score - 1) * 2.8) * case when p_round = 1 then 1 else 0.45 end) end
  from (select 1) z left join public.player_traits t on t.player_id = p.id $$;

-- Bot teams that are behind on a player get one raise a round. p_player: right after a coach bids on him. Null: the end of a round, for
-- players no coach has bid on (they already had their chance to answer a coach). Returns the teams that raised.
create or replace function public.bot_raise(p_player text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare rnd int := public.setting_int('fa_round') + 1; desp numeric := public.fa_desperation(rnd); f record; o record; pl public.players; pot numeric; best numeric; price int; b record; need numeric; ups jsonb := '[]';
begin
  for f in select x.player_id from public.fa_offers x where x.status = 'open' and (p_player is null or x.player_id = p_player) group by 1
           having count(*) >= 2 and (p_player is not null or not coalesce(bool_or(x.by_coach), false)) loop
    select * into pl from public.players where id = f.player_id; select coalesce((select potential from public.player_potential where player_id = pl.id), pl.stars) into pot;
    for o in select * from public.fa_offers x where x.player_id = pl.id and x.status = 'open' and x.by_coach is not true and coalesce(x.raised_round, 0) < rnd and public.is_bot_team(x.team_id) order by random() loop
      select max(x.per_year::numeric / nullif(public.required_price(pl, x.team_id, x.years, x.role) * desp, 0)) into best from public.fa_offers x where x.player_id = pl.id and x.status = 'open';
      need := public.required_price(pl, o.team_id, o.years, o.role) * desp;
      continue when need is null or o.per_year / need >= best or random() > 0.6;
      price := ceil(need * (greatest(best, 0.97) + 0.02 + random()::numeric * 0.05) / 5000) * 5000; b := public.bot_room(o.team_id);
      continue when price > public.bot_worth(pl, o.team_id, pot) * (1.1 + public.bot_flush(b.room, b.spots - 3)) or price - o.per_year > b.room or price * o.years > 1000000;
      update public.fa_offers set per_year = price, raised_round = rnd where id = o.id; ups := ups || to_jsonb(o.team_id);
    end loop;
  end loop;
  return ups;
end $$;

drop function if exists public.bot_star_bids();
CREATE OR REPLACE FUNCTION public.bot_star_bids(p_opening boolean DEFAULT false)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  tm record; s record; pl public.players; b record; weakest numeric; n int; slots int; yrs int; price int; made int := 0; lim int; st text; f numeric;
begin
  for s in select p.id, coalesce(pp.potential, p.stars) pot from public.players p left join public.player_potential pp on pp.player_id = p.id where p.status = 'free_agent' and p.stars >= 3.5 and p.position <> 'K'
           and not exists (select 1 from public.negotiations g where g.player_id = p.id and g.status = 'agreed') order by p.stars desc, random() loop
    select * into pl from public.players where id = s.id;
    select rt.starters into slots from public.roster_template rt where rt.position = pl.position;
    for tm in select t.id from public.teams t where public.is_bot_team(t.id) and not public.coach_is_bidding(t.id) and not (p_opening and public.has_coach(t.id)) order by random() loop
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
end $function$;

CREATE OR REPLACE FUNCTION public.make_fa_offer(p_player text, p_years integer, p_per_year integer, p_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p public.players; my_team text := public.my_coach_team(); cap int := public.setting_int('cap_limit'); o public.fa_offers; ups jsonb; rnd int := public.setting_int('fa_round') + 1;
begin
  if my_team is null then raise exception 'Only a team''s coach can make offers'; end if;
  if not public.fa_open() then raise exception 'Free agency isn''t open right now'; end if;
  select * into p from public.players where id = p_player;
  if p.id is null or p.status <> 'free_agent' then raise exception 'He isn''t a free agent'; end if;
  if exists (select 1 from public.negotiations where player_id = p.id and status = 'agreed') then raise exception 'He already agreed to a deal'; end if;
  if public.fa_grudge(p, my_team) = 0 then raise exception '%', public.fa_grudge_line(p, my_team); end if;
  if p_years not between 1 and 3 then raise exception 'Deals are 1 to 3 years'; end if;
  if p_years > public.max_years(p) then raise exception 'He would pass the max age before that deal ends'; end if;
  p_role := case when p.stars >= 3 then 'starter' else 'backup' end;   -- nobody picks a role anymore; this only breaks ties on the depth chart
  if p_per_year < 10000 then raise exception 'The minimum salary is $10K a year'; end if;
  if p_per_year * p_years > 1000000 then raise exception 'Contracts max out at $1M total'; end if;
  if public.team_cap_committed(my_team) + p_per_year > cap then raise exception 'Not enough cap room for that offer'; end if;
  if public.team_roster_count(my_team) >= public.setting_int('max_roster') then raise exception 'Your roster is full'; end if;
  if (select count(*) from public.fa_offers where team_id = my_team and status = 'open' and player_id <> p.id) >= public.fa_offer_limit(my_team) then
    raise exception 'You can only have % offers out this round', public.fa_offer_limit(my_team);
  end if;
  select * into o from public.fa_offers where player_id = p.id and team_id = my_team and status = 'open';
  if o.id is not null and o.years = p_years and p_per_year >= o.per_year then   -- a raise: nobody minds getting more money
    update public.fa_offers set per_year = p_per_year, by_coach = true, round = rnd where id = o.id;
  else
  update public.fa_offers set status = 'withdrawn' where player_id = p.id and team_id = my_team and status = 'open';
  insert into public.fa_offers (player_id, team_id, season, round, years, per_year, role, by_coach)
  values (p.id, my_team, public.setting_int('current_season'), public.setting_int('fa_round') + 1, p_years, p_per_year, p_role, true);
  end if;
  ups := public.bot_raise(p.id);   -- the other teams see it, and some of them answer right away
  return jsonb_build_object('read', public.fa_offer_read(p, my_team, p_years, p_per_year, p_role), 'raised', ups);
end $function$;

CREATE OR REPLACE FUNCTION public.run_fa_round_core()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  rnd int := public.setting_int('fa_round') + 1; rounds int := public.setting_int('fa_rounds');
  cap int := public.setting_int('cap_limit'); max_roster int := public.setting_int('max_roster');
  desp numeric := public.fa_desperation(public.setting_int('fa_round') + 1);
  f record; ofr record; pl public.players; t public.player_traits; bids int; holdouts int := 0; bot_signed int := 0;
  agreed int := 0; no_deal int := 0; won boolean; n_bids int;
begin
  if not public.fa_open() then raise exception 'Free agency isn''t open right now'; end if;
  if rnd > rounds then raise exception 'All % rounds are done. Move on to the Draft when you''re ready.', rounds; end if;
  perform public.take_snapshot(format('Before free agency round %s', rnd));
  perform set_config('mfl.bulk', 'on', true);   -- work out the team ratings once, at the end
  perform public.bot_raise(null);   -- one last push from teams that are behind
  bids := public.bot_star_bids() + public.bot_fa_offers();

  for f in select p.id from public.players p left join public.player_potential pp on pp.player_id = p.id
           where p.status = 'free_agent' and exists (select 1 from public.fa_offers o where o.player_id = p.id and o.status = 'open')
             and not exists (select 1 from public.negotiations g where g.player_id = p.id and g.status = 'agreed')
           order by p.stars desc, coalesce(pp.potential, p.stars) desc, random() loop
    select * into pl from public.players where id = f.id;
    select * into t from public.player_traits where player_id = pl.id;
    won := false; select count(*) into n_bids from public.fa_offers z where z.player_id = pl.id and z.status = 'open';
    for ofr in select x.*, x.per_year::numeric / nullif(public.required_price(pl, x.team_id, x.years, x.role) * desp, 0) as score
             from public.fa_offers x where x.player_id = pl.id and x.status = 'open' order by score desc nulls last, random() loop
      exit when coalesce(ofr.score, 0) < 1;
      if random() < public.fa_wait_chance(pl, rnd, ofr.score, n_bids) then   -- the money's there, but he thinks more is coming
        holdouts := holdouts + 1;
        perform public.log_event('fa_holdout', pl.id, null, format('%s is waiting for round %s to see what else is out there', pl.name, rnd + 1), jsonb_build_object('round', rnd));
        exit;
      end if;
      continue when public.team_cap_committed(ofr.team_id) + ofr.per_year > cap or public.team_roster_count(ofr.team_id) >= max_roster;
      update public.fa_offers set status = case when id = ofr.id then 'won' else 'lost' end, round = case when id = ofr.id then rnd else round end where player_id = pl.id and status = 'open';
      if public.is_bot_team(ofr.team_id) and ofr.by_coach is not true then
        perform public.fa_sign(pl.id, ofr.team_id, ofr.years, ofr.per_year, ofr.role, 'free_agency');
        bot_signed := bot_signed + 1;
      else
        insert into public.negotiations (player_id, team_id, season, kind, status, patience, ask_per_year, ask_years, offer, history)
        values (pl.id, ofr.team_id, public.setting_int('current_season'), 'free_agency', 'agreed', coalesce(t.patience, 3),
                public.ask_price(pl), public.preferred_years(pl), jsonb_build_object('years', ofr.years, 'per_year', ofr.per_year, 'role', ofr.role),
                jsonb_build_array(jsonb_build_object('years', ofr.years, 'per_year', ofr.per_year, 'role', ofr.role, 'result', 'accepted', 'round', rnd, 'at', now())));
        perform public.log_event('deal_agreed', pl.id, ofr.team_id, format('%s picked %s in free agency: %s yr, %s a year (waiting for approval)',
          pl.name, (select name from public.teams where id = ofr.team_id), ofr.years, public.fmt_k(ofr.per_year)));
        agreed := agreed + 1;
      end if;
      won := true;
      exit;
    end loop;
    if not won then no_deal := no_deal + 1; end if;
  end loop;

  update public.league_settings set value = to_jsonb(rnd) where key = 'fa_round';
  perform public.log_event('fa_round', null, null, format('Free agency round %s: %s signed with bot teams, %s deals waiting for approval, %s still unsigned with offers',
    rnd, bot_signed, agreed, no_deal), jsonb_build_object('round', rnd, 'bot_bids', bids, 'bot_signed', bot_signed, 'agreed', agreed, 'holdouts', holdouts, 'no_deal', no_deal));
  if rnd < rounds then perform public.bot_star_bids(true); end if;   -- the next round's bidding opens right away
  perform set_config('mfl.bulk', 'off', true);
  perform public.refresh_team_ratings();
  return jsonb_build_object('round', rnd, 'rounds', rounds, 'bot_bids', bids, 'bot_signed', bot_signed, 'agreed', agreed, 'holdouts', holdouts, 'no_deal', no_deal);
end $function$;

CREATE OR REPLACE FUNCTION public.fa_quote(p_player text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p public.players; my_team text := public.my_team_id(); o public.fa_offers; j jsonb; rnd int := public.setting_int('fa_round');
begin
  select * into p from public.players where id = p_player;
  if p.id is null or p.status <> 'free_agent' then raise exception 'He isn''t a free agent'; end if;
  select * into o from public.fa_offers where player_id = p.id and team_id = my_team and status = 'open';
  if my_team is not null then j := public.join_interest(p, my_team); end if;
  return jsonb_build_object('ask', public.ask_price(p), 'years', public.preferred_years(p), 'max_years', public.max_years(p),
    'market', public.fair_price(p), 'round', rnd, 'rounds', public.setting_int('fa_rounds'),
    'cap_room', case when my_team is not null then public.setting_int('cap_limit') - public.team_cap_committed(my_team) end,
    'offers_max', case when my_team is not null then public.fa_offer_limit(my_team) end, 'offers_out', (select count(*) from public.fa_offers where team_id = my_team and status = 'open'),
    'need', case when my_team is not null then (select jsonb_agg(public.round5k(public.required_price(p, my_team, y, null) * public.fa_desperation(rnd + 1)) order by y) from generate_series(1, 3) y) end,
    'team', j -> 'value', 'why', j -> 'why', 'prices', case when my_team is not null then public.price_reasons(p, my_team, public.fa_pester(p.id, my_team)) end,
    'wait', public.fa_wait_chance(p, rnd + 1, 1, greatest(2, (select count(*) from public.fa_offers where player_id = p.id and status = 'open')::int)),
    'type', (select archetype from public.player_traits where player_id = p.id), 'favorite_team', (select favorite_team from public.player_traits where player_id = p.id),
    'grudge', case when my_team is not null then public.fa_grudge(p, my_team) end,
    'grudge_line', case when my_team is not null and public.fa_grudge(p, my_team) = 0 then public.fa_grudge_line(p, my_team) end,
    'interest', (select count(*) from public.fa_offers where player_id = p.id and status = 'open'),
    'mine', case when o.id is not null then jsonb_build_object('years', o.years, 'per_year', o.per_year) end);
end $function$;

create or replace function public.fa_board(p_player text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare p public.players; desp numeric := public.fa_desperation(public.setting_int('fa_round') + 1);
begin
  select * into p from public.players where id = p_player;
  if p.id is null then return '[]'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('team_id', team_id, 'years', years, 'per_year', per_year, 'interest', public.bid_feel(score), 'mine', team_id = public.my_team_id()) order by score desc, per_year desc) from (
    select o.*, o.per_year::numeric / nullif(public.required_price(p, o.team_id, o.years, o.role) * desp, 0) as score from public.fa_offers o where o.player_id = p.id and o.status = 'open') x), '[]');
end $$;

-- The market: every free agent with a bid on him or who's waiting, what he'd sign for with your team, your own bids and where they stand,
-- and everyone who has signed in free agency this offseason. Bids are public, like the bidding board.
create or replace function public.fa_market() returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare rnd int := public.setting_int('fa_round'); desp numeric := public.fa_desperation(rnd + 1); my text := public.my_team_id(); yr int := public.setting_int('current_season');
begin
  return jsonb_build_object('round', rnd, 'rounds', public.setting_int('fa_rounds'), 'drop', round((1 - desp) * 100),
    'offers_max', case when my is not null then public.fa_offer_limit(my) end, 'cap_room', case when my is not null then public.setting_int('cap_limit') - public.team_cap_committed(my) end,
    'asks', (select jsonb_object_agg(p.id, public.round5k((case when my is null then public.ask_price(p) else public.required_price(p, my, public.preferred_years(p), null) end) * desp)) from public.players p where p.status = 'free_agent'),
    'bids', coalesce((select jsonb_object_agg(player_id, j) from (
      select player_id, jsonb_agg(jsonb_build_object('team', team_id, 'years', years, 'per_year', per_year, 'interest', public.bid_feel(score), 'mine', team_id = my) order by score desc, per_year desc) j
      from (select o.*, o.per_year::numeric / nullif(public.required_price(p, o.team_id, o.years, o.role) * desp, 0) score from public.fa_offers o join public.players p on p.id = o.player_id where o.status = 'open') x group by 1) y), '{}'),
    'waiting', coalesce((select jsonb_agg(distinct e.player_id) from public.league_events e join public.players p on p.id = e.player_id and p.status = 'free_agent' where e.kind = 'fa_holdout' and e.season = yr and coalesce((e.data ->> 'round')::int, 0) = rnd and rnd > 0), '[]'),
    'signed', coalesce((select jsonb_agg(jsonb_build_object('id', o.player_id, 'team', o.team_id, 'years', o.years, 'per_year', o.per_year, 'round', o.round, 'pending', p.team_id is distinct from o.team_id) order by o.round desc, p.stars desc, o.per_year desc)
      from public.fa_offers o join public.players p on p.id = o.player_id where o.status = 'won' and o.season = yr
        and (p.team_id = o.team_id or exists (select 1 from public.negotiations g where g.player_id = p.id and g.team_id = o.team_id and g.status = 'agreed'))), '[]'));
end $$;

-- The bidding opens by itself the moment free agency does.
create or replace function public.open_bidding() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.key = 'offseason_step' and new.value #>> '{}' = '3' and old.value is distinct from new.value and public.fa_open() and public.setting_int('fa_round') = 0
     and not exists (select 1 from public.fa_offers where status = 'open') then perform public.bot_star_bids(true); end if;
  return null;
end $$;
drop trigger if exists open_bidding on public.league_settings;
create trigger open_bidding after update on public.league_settings for each row execute function public.open_bidding();

revoke execute on function public.has_coach(text), public.fa_wait_chance(public.players, int, numeric, int), public.bot_raise(text), public.bid_feel(numeric), public.bot_star_bids(boolean), public.open_bidding() from public, anon, authenticated;
grant execute on function public.fa_market() to anon, authenticated;

-- free agency is already open right now: put the first bids up
do $$ begin if public.fa_open() and public.setting_int('fa_round') = 0 and not exists (select 1 from public.fa_offers where status = 'open') then perform public.bot_star_bids(true); end if; end $$;
