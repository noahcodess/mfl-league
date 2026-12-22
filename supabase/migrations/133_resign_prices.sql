-- What a player costs to keep: each expiring player has one situation (angle) per offseason, winners pay more to stay together,
-- crowded teams pay more for one more star, and positions the league is short on cost more that year.

create table if not exists public.resign_angles (
  player_id text not null references public.players(id) on delete cascade,
  season int not null, angle text not null, primary key (player_id, season));
alter table public.resign_angles enable row level security;   -- nobody reads it directly: a coach gets his own players' through resign_board
alter table public.negotiations add column if not exists bump numeric;   -- how much his price went up because of lowballs

-- This year's market, by position: up to 10% more where the league is short on good ones, 8% less where there are plenty, all times
-- the league's salary level, which drifts up while teams have lots of unspent money and back down when they're squeezed.
create or replace function public.refresh_market_heat() returns jsonb language plpgsql security definer set search_path to '' as $$
declare out jsonb; s int := public.setting_int('current_season'); lvl numeric; paid numeric;
begin
  select coalesce((value ->> 'level')::numeric, 1) into lvl from public.league_settings where key = 'market_heat' and (value ->> 'season')::int < s;
  if lvl is null and exists (select 1 from public.league_settings where key = 'market_heat') then   -- already worked out this year (a step was undone): same answer
    select (value ->> 'before')::numeric into lvl from public.league_settings where key = 'market_heat';
  end if;
  lvl := coalesce(lvl, 1);
  select sum(per_year)::numeric / 16 into paid from public.contracts where status in ('active', 'expired') and s - 1 between first_season and last_season;
  if paid is null then paid := 3600000; end if;
  with r as (select t.position pos, (select count(*) from public.players p where p.position = t.position and p.stars >= 3.5 and p.status in ('active', 'free_agent'))::numeric / (16 * t.starters) has from public.roster_template t),
  a as (select avg(has) av from r where pos <> 'K')
  select jsonb_object_agg(pos, round(case when pos = 'K' then 1 else greatest(0.92, least(1.1, 1 + (a.av - has) * 0.3)) end, 2)) into out from r, a;
  paid := round(greatest(0.9, least(1.2, lvl * power(0.85 * public.setting_int('cap_limit') / greatest(paid, 1000000), 0.6))), 3);
  select jsonb_object_agg(k, round(v::numeric * paid, 3)) || jsonb_build_object('season', s, 'level', paid, 'before', lvl) into out from jsonb_each_text(out) e(k, v);
  insert into public.league_settings (key, value) values ('market_heat', out) on conflict (key) do update set value = excluded.value;
  return out;
end $$;

create or replace function public.market_heat(p_pos text) returns numeric language sql stable security definer set search_path to '' as $$
  select coalesce((select (value ->> p_pos)::numeric from public.league_settings where key = 'market_heat'), 1) $$;

-- What he'd fairly make this year.
create or replace function public.fair_price(p public.players) returns integer language sql stable security definer set search_path to '' as $$
  select public.round5k(public.market_value(p) * public.market_heat(p.position)) $$;

create or replace function public.ask_price(p public.players) returns integer language plpgsql stable security definer set search_path to '' as $$
declare pot numeric; t public.player_traits; growth numeric := 1;
begin
  if p.status = 'free_agent' and p.fa_ask is not null then return p.fa_ask; end if;
  select potential into pot from public.player_potential where player_id = p.id;
  select * into t from public.player_traits where player_id = p.id;
  if p.age <= 24 and pot > p.stars then growth := 1 + 0.15 * (pot - p.stars); end if;
  return least(1000000, public.round5k(public.market_value(p) * public.market_heat(p.position) * growth * coalesce(t.greed, 1)
    * (case p.mood when 'angry' then 1.12 when 'unhappy' then 1.08 when 'happy' then 0.95 when 'excited' then 0.92 else 1 end)));
end $$;

-- Every player whose deal just ended gets his situation. Never one he already had, as long as another one fits him.
create or replace function public.set_resign_angles() returns integer language plpgsql security definer set search_path to '' as $$
declare s int := public.setting_int('current_season'); n int;
begin
  delete from public.resign_angles where season >= s;
  insert into public.resign_angles (player_id, season, angle)
  select id, s, a from (
    select p.id, k.a, row_number() over (partition by p.id order by exists (select 1 from public.resign_angles o where o.player_id = p.id and o.angle = k.a),
        -ln((abs(hashtext(p.id || s || k.a)) % 9999 + 1) / 10000.0) / k.w) rn
    from public.players p left join public.player_traits t on t.player_id = p.id
      left join public.team_seasons ts on ts.team_id = p.team_id and ts.season = s - 1
    cross join lateral (values
      ('payday', case when p.stars >= 3.5 and p.age <= 25 then 2 else 0 end),
      ('bet_on_self', case when p.age <= 24 and coalesce(t.archetype, '') <> 'prove_it' then 1.5 else 0 end),
      ('security', case when p.age between 23 and 25 then 1.5 else 0 end),
      ('starter_promise', case when p.stars >= 2.5 then 1.3 else 0.3 end),
      ('spotlight', case when p.stars >= 4.5 then 1.5 else 0 end),
      ('rival_call', case when p.stars >= 3 then 1.5 else 0.4 end),
      ('run_it_back', case when ts.playoff is not null and ts.playoff <> 'missed' then 1.2 else 0 end),
      ('family', case when coalesce(t.loyalty, 0.5) >= 0.5 then 1.5 else 0 end),
      ('respect', 1.2),
      ('quiet', case when p.stars <= 3 then 1.5 else 0.5 end)) k(a, w)
    where p.status = 'active' and p.team_id is not null and k.w > 0
      and not exists (select 1 from public.contracts c where c.player_id = p.id and c.status = 'active')) x where rn = 1;
  get diagnostics n = row_count; return n;
end $$;

create or replace function public.resign_angle(p public.players) returns text language sql stable security definer set search_path to '' as $$
  select angle from public.resign_angles where player_id = p.id and season = public.setting_int('current_season') and p.status = 'active' $$;

-- Winning costs money: one good year barely does, but it piles up for teams that keep winning (the last 4 seasons). 0 to 0.3 on top of his price.
create or replace function public.winner_raise(p public.players, p_team text) returns numeric language plpgsql stable security definer set search_path to '' as $$
declare t public.player_traits; sc numeric;
begin
  select coalesce(sum((case playoff when 'champion' then 1 when 'craft_bowl_loss' then 0.75 when 'conference' then 0.5 when 'divisional' then 0.25 else 0 end)
      * (case public.setting_int('current_season') - season when 1 then 0.5 when 2 then 0.7 when 3 then 0.8 else 0.8 end)), 0) into sc
    from public.team_seasons where team_id = p_team and season between public.setting_int('current_season') - 4 and public.setting_int('current_season') - 1;
  if sc = 0 then return 0; end if;
  select * into t from public.player_traits where player_id = p.id;
  return least(0.3, 0.10 * sc * (0.6 + coalesce(t.money, 0.33) * 1.2) * (1.25 - 0.5 * coalesce(t.loyalty, 0.5))
    * (case when t.archetype = 'ring_chaser' then 0.3 else 1 end) * (case when p.stars >= 3.5 then 1 when p.stars >= 3 then 0.7 else 0.4 end));
end $$;

-- Only one ball: the more stars a team already has signed, the more the next star wants. 0 to 0.3.
create or replace function public.crowd_raise(p public.players, p_team text) returns numeric language sql stable security definer set search_path to '' as $$
  select case when p.stars >= 4.5 then least(0.3, 0.04 * greatest(0, n - 4)) when p.stars = 4 then least(0.12, 0.02 * greatest(0, n - 5)) else 0 end
  from (select count(*)::int n from public.players x join public.contracts c on c.player_id = x.id and c.status = 'active'
        where x.team_id = p_team and x.status = 'active' and x.stars >= 4.5 and x.id <> p.id) q $$;

create or replace function public.preferred_years(p public.players) returns integer language sql stable security definer set search_path to '' as $$
  select least(public.max_years(p), case
    when p.status = 'free_agent' and p.fa_ask_years is not null then p.fa_ask_years
    when public.resign_angle(p) = 'bet_on_self' then 1
    when public.resign_angle(p) in ('security', 'payday') then 3
    when (select archetype from public.player_traits where player_id = p.id) = 'prove_it' then 1
    when p.age <= 23 and coalesce((select potential from public.player_potential where player_id = p.id), p.stars) > p.stars then 2
    when p.age <= 25 then 3 else 1 end) $$;

-- The least he'd take from this team for this deal: his price, his personality, the team, and (re-signing) his situation.
create or replace function public.required_price(p public.players, p_team text, p_years integer, p_role text) returns integer language plpgsql stable security definer set search_path to '' as $$
declare t public.player_traits; team_stars numeric; wp numeric; pt numeric; lg numeric; non_money numeric; flex numeric; discount numeric;
  mult numeric := 1; term numeric; grudge numeric; a text := public.resign_angle(p); pref int := public.preferred_years(p); staying boolean := p.status = 'active' and p.team_id = p_team;
begin
  grudge := public.fa_grudge(p, p_team);
  if grudge = 0 then return 1000000; end if;
  select * into t from public.player_traits where player_id = p.id;
  select overall_stars into team_stars from public.teams where id = p_team;
  select wins::numeric / nullif(wins + losses, 0) into wp from public.team_seasons where team_id = p_team and season = public.setting_int('current_season') - 1;
  pt := case when p_role = 'starter' then 1 when p.stars >= 4 then 0.2 when p.stars >= 3 then 0.5 else 0.8 end;
  lg := least(1, coalesce(team_stars, 3) / 5.0 * 0.6 + coalesce(wp, 0.5) * 0.4);   -- a good roster and a good record
  non_money := (t.playing_time * pt + t.legacy * lg) / nullif(t.playing_time + t.legacy, 0);
  flex := case when p.stars >= 4.5 then 0.5 when p.stars <= 2.5 then 1.3 else 1 end;
  discount := case when t.archetype = 'mercenary' then -0.05 else (1 - t.money) * (coalesce(non_money, 0.5) - 0.5) * 0.4 * flex end
            + (case when staying then t.loyalty * 0.08 else 0 end);
  if t.archetype = 'ring_chaser' then
    mult := case when team_stars >= 4 then 0.85 when team_stars >= 3.5 then 0.93 when team_stars < 3 then 1.15 else 1 end;
  elsif t.archetype = 'hometown' and t.favorite_team = p_team then mult := 0.85;
  elsif t.archetype = 'starter_only' and p_role = 'backup' then mult := 1.35;
  end if;
  if coalesce(t.archetype, '') <> 'mercenary' then mult := mult * (1 - 0.8 * (lg - 0.55)); end if;   -- everybody likes winning
  term := case when a = 'bet_on_self' then 0.08 * (p_years - 1) when a = 'security' then 0.09 * greatest(0, pref - p_years)
               when t.archetype = 'prove_it' then 0.12 * (p_years - 1) else abs(p_years - pref) * 0.04 end;
  if staying then
    mult := mult * (case a when 'payday' then 1.1 when 'spotlight' then 1.08 when 'rival_call' then 1.06 when 'bet_on_self' then 0.97 when 'security' then 0.92
      when 'run_it_back' then 0.92 when 'family' then 0.92 when 'starter_promise' then case when p_role = 'starter' then 0.95 else 1.25 end else 1 end)
      * (1 + public.winner_raise(p, p_team));
  end if;
  return least(1000000, public.round5k(public.ask_price(p) * mult * grudge * (1 + public.crowd_raise(p, p_team)) * (1 - discount + term)));
end $$;

-- Won't talk at all: angry, holding out, money-first stars with no loyalty, and some stars on a team with too many of them.
create or replace function public.wants_to_test_market(p public.players) returns boolean language sql stable security definer set search_path to '' as $$
  select p.mood = 'angry' or public.is_holdout(p.id) or exists (select 1 from public.player_traits t where t.player_id = p.id and p.stars >= 4
    and ((t.loyalty < 0.25 and t.money > 0.45)
      or (t.loyalty < 0.45 and coalesce(t.archetype, '') <> 'ring_chaser' and abs(hashtext(p.id || 'spot' || public.setting_int('current_season'))) % 100 < 20
          and (select count(*) from public.players x where x.team_id = p.team_id and x.status = 'active' and x.stars >= 4.5) >= 8))) $$;

revoke execute on function public.refresh_market_heat(), public.market_heat(text), public.fair_price(public.players), public.ask_price(public.players), public.set_resign_angles(), public.resign_angle(public.players), public.winner_raise(public.players, text),
  public.crowd_raise(public.players, text), public.preferred_years(public.players), public.required_price(public.players, text, int, text), public.wants_to_test_market(public.players) from public, anon, authenticated;
