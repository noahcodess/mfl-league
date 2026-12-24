-- Waiting until the last second of a free agency round gets a coach nothing. Bot teams answer a late bid exactly like an early one, and a bid in
-- the last 10 minutes keeps that player open for 10 more, so everybody can answer. In the last hour a bid can only go up.
alter table public.fa_offers add column if not exists bid_at timestamptz, add column if not exists fights boolean, add column if not exists answered_round int;
-- fights: will this bot team come back if it's passed? Decided when it bids, never shown. answered_round: it already answered a coach this round.
update public.fa_offers set bid_at = created_at where bid_at is null;

create or replace function public.stamp_bid() returns trigger language plpgsql set search_path to '' as $$
begin
  if tg_op = 'INSERT' then new.bid_at := now(); if new.by_coach is not true then new.fights := random() < 0.8; end if;
  elsif new.per_year is distinct from old.per_year then new.bid_at := now(); end if;
  return new;
end $$;
drop trigger if exists stamp_bid on public.fa_offers;
create trigger stamp_bid before insert or update on public.fa_offers for each row execute function public.stamp_bid();

create or replace function public.overtime_len() returns interval language sql immutable set search_path to '' as $$ select interval '10 minutes' $$;
-- When this round ends on its countdown. Null when the commissioner ends it by hand.
create or replace function public.round_ends_at() returns timestamptz language sql stable security definer set search_path to '' as $$
  select r.starts_at + public.market_delay() from public.league_schedule r where public.fa_open() and r.season = public.setting_int('current_season')
    and r.kind = 'fa_round_' || (public.setting_int('fa_round') + 1) and r.auto and r.auto_ran_at is null $$;
-- When bidding on one player closes: the end of the round, or 10 minutes after the last bid on him if that's later.
create or replace function public.bidding_closes(p_player text) returns timestamptz language sql stable security definer set search_path to '' as $$
  select greatest(public.round_ends_at(), (select max(bid_at) from public.fa_offers where player_id = p_player and status = 'open') + public.overtime_len()) where public.round_ends_at() is not null $$;
create or replace function public.in_overtime() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.fa_offers where status = 'open' and bid_at > now() - public.overtime_len()) $$;
-- The least a team has to bid to take the lead in the last minutes: 3% better than the best offer he has. Null: no such rule right now.
create or replace function public.price_to_lead(p public.players, p_team text, p_years int) returns int language sql stable security definer set search_path to '' as $$
  select (ceil(public.required_price(p, p_team, p_years, null) * d * max(o.per_year::numeric / nullif(public.required_price(p, o.team_id, o.years, o.role) * d, 0)) * 1.03 / 5000) * 5000)::int
  from public.fa_offers o, (select public.fa_desperation(public.setting_int('fa_round') + 1) d) z
  where o.player_id = p.id and o.status = 'open' and now() >= public.round_ends_at() - public.overtime_len() group by d $$;

create or replace function public.late_bid_check(p public.players, p_team text, p_years int, p_per_year int, mine public.fa_offers) returns void language plpgsql stable security definer set search_path to '' as $$
declare lead int;
begin
  if public.round_ends_at() is null then return; end if;
  if now() >= public.bidding_closes(p.id) then raise exception 'Bidding on him is closed. He''s about to pick.'; end if;
  if public.bids_quiet() and mine.id is not null and p_per_year::numeric / nullif(public.required_price(p, p_team, p_years, null), 0) < mine.per_year::numeric / nullif(public.required_price(p, p_team, mine.years, null), 0) then
    raise exception 'It''s too late in the round to lower your bid. You can only raise it.'; end if;
  lead := public.price_to_lead(p, p_team, p_years);
  if p_per_year < lead then raise exception 'The clock is almost out, so a bid has to take the lead. That takes at least % a year.', public.fmt_k(lead); end if;
end $$;

create or replace function public.withdraw_fa_offer(p_player text) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not public.fa_open() then raise exception 'Free agency isn''t open right now'; end if;
  if public.bids_quiet() then raise exception 'It''s too late in the round to pull a bid.'; end if;
  update public.fa_offers set status = 'withdrawn' where player_id = p_player and team_id = public.my_coach_team() and status = 'open';
end $$;

create or replace function public.open_round_bids() returns int language plpgsql security definer set search_path to '' as $$
begin
  update public.fa_offers set fights = random() < 0.8 where status = 'open' and by_coach is not true;   -- a new round, a new mind
  return public.bot_star_bids() + public.bot_fa_offers();
end $$;

create or replace function public.bots_keep_bidding() returns void language plpgsql security definer set search_path to '' as $$
declare pid text;
begin
  if not public.fa_open() or public.setting_int('fa_round') >= public.setting_int('fa_rounds') or public.bids_quiet() or random() > 0.15 then return; end if;
  select player_id into pid from public.fa_offers where status = 'open' group by 1 having count(*) >= 2 order by random() limit 1;
  if pid is not null then perform public.bot_raise(pid, false); end if;
end $$;

-- A bot team that's behind gets two moves a round on a player: one raise of its own while the round is going, and one answer to a coach. They're
-- counted apart, so a coach who waits doesn't find them already spent. It only goes up to what the player is worth to it.
drop function public.bot_raise(text);
create function public.bot_raise(p_player text, p_answer boolean default true) returns jsonb language plpgsql security definer set search_path to '' as $$
declare rnd int := public.setting_int('fa_round') + 1; desp numeric := public.fa_desperation(rnd); o record; pl public.players; pot numeric; best numeric; price int; b record; need numeric; ups jsonb := '[]';
begin
  select * into pl from public.players where id = p_player; select coalesce((select potential from public.player_potential where player_id = pl.id), pl.stars) into pot;
  for o in select * from public.fa_offers x where x.player_id = pl.id and x.status = 'open' and x.by_coach is not true and x.fights is not false and public.is_bot_team(x.team_id)
           and coalesce(case when p_answer then x.answered_round else x.raised_round end, 0) < rnd order by random() loop
    select max(x.per_year::numeric / nullif(public.required_price(pl, x.team_id, x.years, x.role) * desp, 0)) into best from public.fa_offers x where x.player_id = pl.id and x.status = 'open';
    need := public.required_price(pl, o.team_id, o.years, o.role) * desp;
    continue when need is null or o.per_year / need >= best;
    price := ceil(need * (greatest(best, 0.97) + 0.02 + random()::numeric * 0.05) / 5000) * 5000; b := public.bot_room(o.team_id);
    continue when price > public.bot_worth(pl, o.team_id, pot) * (1.1 + public.bot_flush(b.room, b.spots - 3)) or price - o.per_year > b.room or price * o.years > 1000000;
    update public.fa_offers set per_year = price, raised_round = case when p_answer then raised_round else rnd end, answered_round = case when p_answer then rnd else answered_round end where id = o.id; ups := ups || to_jsonb(o.team_id);
  end loop;
  return ups;
end $$;

do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.make_fa_offer(text,integer,integer,text)'::regprocedure);
  n := replace(d, '  if o.id is not null and o.years = p_years', '  perform public.late_bid_check(p, my_team, p_years, p_per_year, o);
  if o.id is not null and o.years = p_years');
  if n = d then raise exception 'make_fa_offer patch failed'; end if; execute n;
  d := pg_get_functiondef('public.auto_tick()'::regprocedure);
  n := replace(d, 'elsif ph = ''offseason'' and step = 3 and rnd = target - 1 then perform public.run_fa_round_core();', 'elsif ph = ''offseason'' and step = 3 and rnd = target - 1 and public.in_overtime() then continue;   -- somebody just bid: everybody gets 10 minutes to answer
        elsif ph = ''offseason'' and step = 3 and rnd = target - 1 then perform public.run_fa_round_core();');
  if n = d then raise exception 'auto_tick patch failed'; end if; execute n;
  d := pg_get_functiondef('public.fa_market()'::regprocedure);
  n := replace(d, '''round'', rnd, ''rounds''', '''ends_at'', public.round_ends_at(), ''fresh'', (select count(distinct player_id) from public.fa_offers where status = ''open'' and by_coach and bid_at > now() - public.overtime_len()),
    ''overtime'', coalesce((select jsonb_object_agg(player_id, shut) from (select player_id, max(bid_at) + public.overtime_len() shut from public.fa_offers where status = ''open'' group by 1) x where shut > public.round_ends_at() and shut > now()), ''{}''), ''round'', rnd, ''rounds''');
  if n = d then raise exception 'fa_market patch failed'; end if; execute n;
  d := pg_get_functiondef('public.fa_quote(text)'::regprocedure);
  n := replace(d, '''team'', j -> ''value''', '''late'', public.bids_quiet(), ''closed'', coalesce(now() >= public.bidding_closes(p.id), false), ''lead'', case when my_team is not null then (select jsonb_agg(public.price_to_lead(p, my_team, y) order by y) from generate_series(1, 3) y) end,
    ''team'', j -> ''value''');
  if n = d then raise exception 'fa_quote patch failed'; end if; execute n;
end $$;

revoke execute on function public.stamp_bid(), public.overtime_len(), public.round_ends_at(), public.bidding_closes(text), public.in_overtime(), public.price_to_lead(public.players, text, int),
  public.late_bid_check(public.players, text, int, int, public.fa_offers), public.open_round_bids(), public.bots_keep_bidding(), public.bot_raise(text, boolean) from public, anon, authenticated;
