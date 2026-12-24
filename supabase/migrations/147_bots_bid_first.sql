-- Bots never get the last word in free agency. They open every round with their bids (stars and role players both), answer and raise each
-- other while the round is going, and stop an hour before it ends. When the round ends nobody bids: each player picks from what's there.

-- Are the other teams done bidding this round? The last hour before a round runs on its countdown, or the last third of a short round.
create or replace function public.bids_quiet() returns boolean language sql stable security definer set search_path to '' as $$
  select coalesce((select now() >= r.starts_at + public.market_delay() - least(interval '1 hour', (r.starts_at - coalesce(
      (select max(x.starts_at) from public.league_schedule x where x.season = r.season and x.starts_at < r.starts_at and (x.kind = 'fa_open' or x.kind like 'fa_round_%')), r.starts_at - interval '3 hours')) / 3)
    from public.league_schedule r where r.season = public.setting_int('current_season') and r.kind = 'fa_round_' || (public.setting_int('fa_round') + 1) and r.auto and r.auto_ran_at is null), false) $$;

-- Test mode also bids for coaches who sat the round out. Those bids go in at the end, and never on a player a coach has bid on.
create or replace function public.filling_in() returns boolean language sql stable set search_path to '' as $$ select coalesce(current_setting('mfl.fill_in', true), '') = 'on' $$;
create or replace function public.spoken_for(p_player text) returns boolean language sql stable security definer set search_path to '' as $$
  select public.filling_in() and exists (select 1 from public.fa_offers where player_id = p_player and status = 'open' and by_coach) $$;

-- The two bot bidders keep their code. What changes is who bids (teams without a coach, or the fill-ins) and on whom.
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.bot_star_bids(boolean)'::regprocedure);
  n := replace(d, '(p_opening boolean DEFAULT false)', '()');
  n := replace(n, 'and not (p_opening and public.has_coach(t.id))', 'and public.has_coach(t.id) = public.filling_in()');
  n := replace(n, 'p.position <> ''K''', 'p.position <> ''K'' and not public.spoken_for(p.id)');
  if n like '%p_opening%' or n not like '%filling_in%' or n not like '%spoken_for%' then raise exception 'bot_star_bids patch failed'; end if;
  drop function public.bot_star_bids(boolean); execute n;
  d := pg_get_functiondef('public.bot_fa_offers()'::regprocedure);
  n := replace(d, 'and not public.coach_is_bidding(t.id) order', 'and not public.coach_is_bidding(t.id) and public.has_coach(t.id) = public.filling_in() order');
  n := replace(n, 'and p.position = rt.position', 'and p.position = rt.position and not public.spoken_for(p.id)');
  if n not like '%filling_in%' or n not like '%spoken_for%' then raise exception 'bot_fa_offers patch failed'; end if;
  execute n;
end $$;

create or replace function public.open_round_bids() returns int language plpgsql security definer set search_path to '' as $$
begin return public.bot_star_bids() + public.bot_fa_offers(); end $$;

-- Bot teams that are behind on a player can raise once a round: right after a coach bids on him, or on their own while the round is going.
create or replace function public.bot_raise(p_player text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare rnd int := public.setting_int('fa_round') + 1; desp numeric := public.fa_desperation(rnd); o record; pl public.players; pot numeric; best numeric; price int; b record; need numeric; ups jsonb := '[]';
begin
  if public.bids_quiet() then return ups; end if;   -- too late in the round: the coaches get the last word
  select * into pl from public.players where id = p_player; select coalesce((select potential from public.player_potential where player_id = pl.id), pl.stars) into pot;
  for o in select * from public.fa_offers x where x.player_id = pl.id and x.status = 'open' and x.by_coach is not true and coalesce(x.raised_round, 0) < rnd and public.is_bot_team(x.team_id) order by random() loop
    select max(x.per_year::numeric / nullif(public.required_price(pl, x.team_id, x.years, x.role) * desp, 0)) into best from public.fa_offers x where x.player_id = pl.id and x.status = 'open';
    need := public.required_price(pl, o.team_id, o.years, o.role) * desp;
    continue when need is null or o.per_year / need >= best or random() > 0.6;
    price := ceil(need * (greatest(best, 0.97) + 0.02 + random()::numeric * 0.05) / 5000) * 5000; b := public.bot_room(o.team_id);
    continue when price > public.bot_worth(pl, o.team_id, pot) * (1.1 + public.bot_flush(b.room, b.spots - 3)) or price - o.per_year > b.room or price * o.years > 1000000;
    update public.fa_offers set per_year = price, raised_round = rnd where id = o.id; ups := ups || to_jsonb(o.team_id);
  end loop;
  return ups;
end $$;

-- Runs every minute: now and then a team that's behind on somebody comes back with more.
create or replace function public.bots_keep_bidding() returns void language plpgsql security definer set search_path to '' as $$
declare pid text;
begin
  if not public.fa_open() or public.setting_int('fa_round') >= public.setting_int('fa_rounds') or random() > 0.15 then return; end if;
  select player_id into pid from public.fa_offers where status = 'open' group by 1 having count(*) >= 2 order by random() limit 1;
  if pid is not null then perform public.bot_raise(pid); end if;
end $$;

do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.run_fa_round_core()'::regprocedure);
  n := replace(d, '  perform public.bot_raise(null);   -- one last push from teams that are behind
  bids := public.bot_star_bids() + public.bot_fa_offers();', '  if public.test_mode() then   -- fills in for coaches who sat out, never against another coach
    perform set_config(''mfl.fill_in'', ''on'', true); perform public.open_round_bids(); perform set_config(''mfl.fill_in'', ''off'', true);
  end if;
  select count(*) into bids from public.fa_offers where status = ''open'' and by_coach is not true;   -- nobody bids now: the players decide');
  n := replace(n, 'perform public.bot_star_bids(true); end if;', 'perform public.open_round_bids(); end if;');
  if n like '%bot_raise%' or n like '%bot_star_bids%' or n not like '%fill_in%' or n not like '%open_round_bids(); end if%' then raise exception 'run_fa_round_core patch failed'; end if;
  execute n;
  d := pg_get_functiondef('public.open_bidding()'::regprocedure); n := replace(d, 'public.bot_star_bids(true)', 'public.open_round_bids()');
  if n = d then raise exception 'open_bidding patch failed'; end if; execute n;
  d := pg_get_functiondef('public.auto_tick()'::regprocedure); n := replace(d, '  return ran;', '  begin perform public.bots_keep_bidding(); exception when others then null; end;
  return ran;');
  if n = d then raise exception 'auto_tick patch failed'; end if; execute n;
  d := pg_get_functiondef('public.fa_market()'::regprocedure); n := replace(d, '''round'', rnd, ''rounds''', '''last_call'', public.fa_open() and public.bids_quiet(), ''round'', rnd, ''rounds''');
  if n = d then raise exception 'fa_market patch failed'; end if; execute n;
end $$;

revoke execute on function public.bids_quiet(), public.filling_in(), public.spoken_for(text), public.bot_star_bids(), public.open_round_bids(), public.bot_raise(text), public.bots_keep_bidding() from public, anon, authenticated;

-- free agency is already open: the role players' bids go up now too, since nobody bids at the end anymore
do $$ begin if public.fa_open() and public.setting_int('fa_round') < public.setting_int('fa_rounds') then perform public.bot_fa_offers(); end if; end $$;
