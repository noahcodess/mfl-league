-- Signing talks run on two meters now: how interested he is in the TEAM and how interested he is in the OFFER. Every offer he turns down costs patience, which
-- comes straight off the team meter (zero = he walks) and makes him want more. Nobody picks "starter or backup" anymore: a depth chart can change all
-- offseason, so what counts is how much he really played last season, and how much he cares about that.

-- How much of last season he started, 0 to 1 (this season once it's 4 games old). Games he missed hurt don't count against him. No games on the site yet: his spot on the depth chart.
create or replace function public.playing_share(p public.players) returns numeric language plpgsql stable security definer set search_path to '' as $$
declare cs int := public.setting_int('current_season'); s int; tg int; st int; hurt int; fallback numeric := case when p.depth = 'backup' then 0 else 1 end;
begin
  if p.position = 'K' then return fallback; end if;   -- kickers have no snaps to count
  for s in select x from unnest(case when (select value #>> '{}' from public.league_settings where key = 'phase') = 'offseason' then array[cs - 1] else array[cs, cs - 1] end) x loop
    select count(*) into tg from public.games g where g.season = s and g.status = 'final' and p.team_id in (g.home_team, g.away_team) and exists (select 1 from public.player_game_stats q where q.game_id = g.id);
    continue when tg < 4;
    select count(*) filter (where coalesce((stats ->> 'snaps')::numeric, 0) > 0) into st from public.player_game_stats where player_id = p.id and season = s;
    select coalesce(sum(least(weeks, 14)), 0) into hurt from public.player_injuries where player_id = p.id and season = s;
    return round(least(1, st::numeric / greatest(tg - least(hurt, tg - 1), 1)), 2);
  end loop;
  return fallback;
end $$;

-- 0 (gone) to 100 (never leaving), and the reasons: [{ v, text }], biggest first.
create or replace function public.stay_calc(p public.players) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare t public.player_traits; s int := public.setting_int('current_season'); m numeric; rk int; wp numeric; titles int; pay int; v numeric; sc numeric := 46; w jsonb := '[]'; fav text; first_deal boolean; md text;
  last public.team_seasons; co public.coaches; share numeric := public.playing_share(p); care numeric; since int; mate text; q numeric; young int; seen boolean := exists (select 1 from public.player_game_stats where season = public.setting_int('current_season') - 1); h int := abs(hashtext(p.id || public.setting_int('current_season')));
begin
  select * into t from public.player_traits where player_id = p.id;
  select * into co from public.coaches where team_id = p.team_id;
  select * into last from public.team_seasons where team_id = p.team_id and season = s - 1;
  care := coalesce(t.playing_time, 0.33); md := co.plan; rk := public.team_strength_rank(p.team_id);

  -- how he feels
  select score into m from public.player_morale where player_id = p.id;
  m := greatest(-2.5, least(2.5, coalesce(m, case p.mood when 'excited' then 2.4 when 'happy' then 1.3 when 'unhappy' then -1.3 when 'angry' then -2.3 else 0.2 end)));
  if p.mood = 'angry' then m := least(m, -2); elsif p.mood = 'unhappy' then m := least(m, -0.9); end if;
  v := (m - 0.4) * 8; sc := sc + v;
  if v >= 6 then w := w || jsonb_build_object('v', v, 'text', (array['Happy here', 'Loves it here', 'In a great mood'])[1 + h % 3]); elsif v <= -6 then w := w || jsonb_build_object('v', v, 'text', case when p.mood = 'angry' then 'Angry with this team' else (array['Not happy here', 'Things have gone sour'])[1 + h % 2] end); end if;
  if exists (select 1 from public.trade_requests where player_id = p.id and status = 'open') then sc := sc - 10; w := w || jsonb_build_object('v', -10, 'text', 'Asked for a trade'); end if;

  -- where the team is headed
  v := (8.5 - rk) / 7.5 * 9 * case when t.archetype = 'ring_chaser' then 1.7 when t.archetype = 'mercenary' then 0.4 when p.age >= 25 then 1.25 else 0.8 end;
  if v < 0 and p.age <= 23 and md = 'rebuild' then v := v * 0.4; end if;
  sc := sc + v * case when v < 0 then 0.55 else 0.85 end;   -- losing hurts, but a bad team has to be able to climb back
  if v >= 5 then w := w || jsonb_build_object('v', v, 'text', case when p.age >= 26 then 'Wants one more ring, and you can win it' when t.archetype = 'ring_chaser' then 'Thinks he can win a ring here' else (array['Team is built to win', 'Likes where this team is going'])[1 + h % 2] end);
  elsif v <= -5 then w := w || jsonb_build_object('v', v, 'text', case when p.age >= 26 then 'Running out of time to win' when t.archetype = 'ring_chaser' then 'Can''t see a ring here' else (array['Doesn''t see this team winning soon', 'Not sold on this roster'])[1 + h % 2] end); end if;
  if md = 'rebuild' and p.age <= 23 then sc := sc + 4; w := w || jsonb_build_object('v', 4, 'text', 'Believes in the rebuild'); elsif md = 'rebuild' and p.age >= 25 then sc := sc - 4; w := w || jsonb_build_object('v', -4, 'text', 'Too old to wait on a rebuild'); end if;

  -- the last few seasons
  select sum((wins::numeric / nullif(wins + losses, 0) + case playoff when 'champion' then 0.35 when 'craft_bowl_loss' then 0.22 when 'conference' then 0.12 when 'divisional' then 0.05 else 0 end) * k) / nullif(sum(k), 0) into wp
    from (select x.*, case s - season when 1 then 1.0 when 2 then 0.6 else 0.35 end k from public.team_seasons x where team_id = p.team_id and season between s - 3 and s - 1) q1;
  v := (coalesce(wp, 0.5) - 0.5) * 26; sc := sc + v * case when v < 0 then 0.55 else 0.85 end;
  if v >= 4 then w := w || jsonb_build_object('v', v, 'text', case last.playoff when 'champion' then 'Just won it all here' when 'craft_bowl_loss' then 'One game short last season, wants another shot' when 'conference' then 'Came close last season' else 'Has won a lot here' end);
  elsif v <= -4 then w := w || jsonb_build_object('v', v, 'text', case when last.wins <= 3 then format('%s-%s last season still hurts', last.wins, last.losses) when last.playoff = 'missed' then 'Missed the playoffs again' else 'Tired of losing' end); end if;
  select count(distinct season) into titles from (select season from public.team_seasons where team_id = p.team_id and playoff = 'champion' union select season from public.craft_bowls where champion = p.team_id) q2;
  v := least(titles, 3) * coalesce(t.legacy, 0.33) * 6; sc := sc + v;
  if v >= 3.5 then w := w || jsonb_build_object('v', v, 'text', 'Proud of the titles here'); end if;

  -- him and this team
  v := (coalesce(t.loyalty, 0.5) - 0.5) * 34; sc := sc + v;
  if v >= 6 then w := w || jsonb_build_object('v', v, 'text', 'Loyal to this team'); elsif v <= -6 then w := w || jsonb_build_object('v', v, 'text', 'Not attached to any team'); end if;
  if t.favorite_team = p.team_id then sc := sc + 16; w := w || jsonb_build_object('v', 16, 'text', 'Grew up a fan of this team');
  elsif t.archetype = 'hometown' and t.favorite_team is not null then select nickname into fav from public.teams where id = t.favorite_team; sc := sc - 7; w := w || jsonb_build_object('v', -7, 'text', format('Always wanted to play for the %s', fav)); end if;
  select min(first_season) into since from public.contracts where player_id = p.id and team_id = p.team_id;
  if exists (select 1 from public.player_moves where player_id = p.id and to_team = p.team_id and kind = 'trade' and season >= s - 1) then sc := sc - 3; w := w || jsonb_build_object('v', -3, 'text', 'Just got traded here, still settling in');
  elsif p.drafted_by = p.team_id and s - coalesce(p.draft_season, s) >= 2 then sc := sc + 4; w := w || jsonb_build_object('v', 4, 'text', 'You drafted him');
  elsif s - since >= 3 then sc := sc + 4; w := w || jsonb_build_object('v', 4, 'text', format('%s seasons with this team', s - since)); end if;

  -- the coach and the guys around him
  v := (coalesce((co.ratings ->> 'motivation')::numeric, 66) - 66) * 0.3; v := greatest(-5, least(5, v)); sc := sc + v;
  if v >= 3 then w := w || jsonb_build_object('v', v, 'text', format('Loves playing for Coach %s', co.name)); elsif v <= -3 then w := w || jsonb_build_object('v', v, 'text', format('Doesn''t click with Coach %s', co.name)); end if;
  if p.position in ('WR', 'TE', 'RB') then
    select stars, split_part(name, ' ', 2) into q, mate from public.players where team_id = p.team_id and position = 'QB' and status = 'active' order by (depth = 'starter') desc, stars desc limit 1;
    if q >= 4 then sc := sc + 4; w := w || jsonb_build_object('v', 4, 'text', format('Wants to keep playing with %s', mate)); elsif q <= 2.5 then sc := sc - 5; w := w || jsonb_build_object('v', -5, 'text', 'Wants a better quarterback'); end if;
  elsif p.position = 'QB' then
    select max(stars), (array_agg(split_part(name, ' ', 2) order by stars desc))[1] into q, mate from public.players where team_id = p.team_id and position in ('WR', 'TE') and status = 'active';
    if q >= 4.5 then sc := sc + 4; w := w || jsonb_build_object('v', 4, 'text', format('Loves throwing to %s', mate)); elsif q <= 3 then sc := sc - 4; w := w || jsonb_build_object('v', -4, 'text', 'Wants better receivers'); end if;
    select avg(stars) into q from public.players where team_id = p.team_id and position in ('OT', 'OG', 'C') and depth = 'starter' and status = 'active';
    if q <= 2.6 then sc := sc - 4; w := w || jsonb_build_object('v', -4, 'text', 'Tired of getting hit'); end if;
  end if;
  select count(*) into young from public.players where team_id = p.team_id and status = 'active' and stars >= 3.5 and age <= 23 and id <> p.id;
  if young >= 5 and p.age <= 25 then sc := sc + 3; w := w || jsonb_build_object('v', 3, 'text', 'Likes the young talent here'); end if;

  -- playing time: what really happened last season, not what you promise for the next one
  if share < 0.6 and p.stars >= 2.5 then
    v := -(1 - share) * (3 + 55 * care) * (case when p.stars >= 3.5 then 1 when p.stars >= 3 then 0.75 else 0.4 end) * (case when t.archetype = 'starter_only' then 1.4 when coalesce(t.legacy, 0.33) > care and rk <= 5 then 0.55 else 1 end); sc := sc + v;   -- a guy who just wants to win can live with it on a good team
    if v <= -3 then w := w || jsonb_build_object('v', v, 'text', case when not seen then 'Stuck on the bench' when share < 0.2 then (array['Sat on the bench all last season', 'Barely played last season'])[1 + h % 2] else 'Wanted to play more last season' end); end if;
  elsif share >= 0.6 then v := 9 * care; sc := sc + v; if v >= 3.5 then w := w || jsonb_build_object('v', v, 'text', case when not seen then 'Likes being a starter' when share >= 0.95 then 'Started every game he could last season' else 'Gets the playing time he wants' end); end if; end if;

  -- money
  select per_year, source = 'draft' into pay, first_deal from public.contracts where player_id = p.id order by last_season desc, id desc limit 1;
  if p.stars >= 3.5 and pay is not null then
    v := -16 * coalesce(t.money, 0.33) * greatest(0, least(1, (public.fair_price(p) - pay)::numeric / greatest(pay, 40000))) - case when first_deal then 5 else 0 end; sc := sc + v;
    if v <= -5 then w := w || jsonb_build_object('v', v, 'text', case when first_deal then 'First big payday, wants to see his value' else 'Feels underpaid' end); end if;
    if pay >= public.fair_price(p) * 1.15 then sc := sc + 4; w := w || jsonb_build_object('v', 4, 'text', 'You''ve always paid him well'); end if;
  end if;
  if t.archetype = 'mercenary' then sc := sc - 8; w := w || jsonb_build_object('v', -8, 'text', 'Money comes first'); end if;

  sc := sc + h % 1000 / 999.0 * 16 - 8;   -- people aren't math
  sc := case when sc > 70 then 70 + (sc - 70) * 0.55 when sc < 30 then 30 - (30 - sc) * 0.6 else sc end;   -- nobody is ever a sure thing
  return jsonb_build_object('score', round(greatest(2, least(98, sc)))::int,
    'why', coalesce((select jsonb_agg(jsonb_build_object('text', x ->> 'text', 'good', (x ->> 'v')::numeric > 0) order by abs((x ->> 'v')::numeric) desc) from (select x from jsonb_array_elements(w) x order by abs((x ->> 'v')::numeric) desc limit 5) y), '[]'));
end $$;

-- What each of them wants this time (never the same thing twice in a row, and it has to fit how he feels).
create or replace function public.set_resign_angles() returns integer language plpgsql security definer set search_path to '' as $$
declare s int := public.setting_int('current_season'); n int;
begin
  delete from public.resign_angles where season >= s;
  insert into public.resign_angles (player_id, season, angle, stay, why)
  with e as materialized (select p.id, p.stars, p.age, p.team_id, t.archetype, t.loyalty, t.money, t.playing_time care, public.stay_calc(p) c, public.playing_share(p) share, public.market_heat(p.position) heat, ts.playoff,
      coalesce((co.ratings ->> 'motivation')::numeric, 66) coach, (select count(*) from public.players x join public.contracts c on c.player_id = x.id and c.status = 'active' where x.team_id = p.team_id and x.status = 'active' and x.stars >= 4) core
    from public.players p left join public.player_traits t on t.player_id = p.id left join public.team_seasons ts on ts.team_id = p.team_id and ts.season = s - 1 left join public.coaches co on co.team_id = p.team_id
    where p.status = 'active' and p.team_id is not null and not exists (select 1 from public.contracts c where c.player_id = p.id and c.status = 'active')),
  f as (select e.*, (c ->> 'score')::int sc from e)
  select id, s, a, sc, c -> 'why' from (
    select f.*, k.a, row_number() over (partition by f.id order by (k.a <> 'market' and exists (select 1 from public.resign_angles o where o.player_id = f.id and o.angle = k.a)),
        -ln((abs(hashtext(f.id || s || k.a)) % 9999 + 1) / 10000.0) / k.w) rn
    from f cross join lateral (values
      ('market', case when f.sc < 42 then 9 else 0 end),
      ('payday', case when f.stars >= 3.5 and f.age <= 25 then 4 * coalesce(f.money, 0.33) else 0 end),
      ('bet_on_self', case when f.age <= 24 and coalesce(f.archetype, '') <> 'prove_it' then 1.5 else 0 end),
      ('security', case when f.age between 23 and 25 then 1.5 else 0 end),
      ('starter_promise', case when f.share < 0.5 and f.stars >= 2.5 then 8 * coalesce(f.care, 0.33) else 0 end),
      ('spotlight', case when f.stars >= 4.5 then 1.2 else 0 end),
      ('rival_call', case when f.sc >= 72 then 0 when f.stars >= 3 then 1.3 else 0.4 end),
      ('thin_market', case when f.heat >= 1.06 and f.stars >= 3 then 1.6 else 0 end),
      ('run_it_back', case when f.sc >= 60 and f.playoff is not null and f.playoff <> 'missed' then 2 else 0 end),
      ('last_dance', case when f.age >= 26 and f.sc >= 50 then 3 else 0 end),
      ('core', case when f.sc >= 55 and f.core >= 3 then 1.6 else 0 end),
      ('coach', case when f.sc >= 55 and f.coach >= 74 then 1.6 else 0 end),
      ('family', case when f.sc >= 62 and coalesce(f.loyalty, 0.5) >= 0.45 then 2 else 0 end),
      ('respect', 1.2),
      ('quiet', case when f.stars <= 3 then 1.5 else 0.5 end)) k(a, w)
    where k.w > 0) x where rn = 1;
  get diagnostics n = row_count; return n;
end $$;

-- Changing your offer to a free agent over and over gets old: the first change is free, then he wants 2% more each time (10% at most).
create or replace function public.fa_pester(p_player text, p_team text) returns numeric language sql stable security definer set search_path to '' as $$
  select least(0.1, 0.02 * greatest(0, count(*) - 1)) from public.fa_offers where player_id = p_player and team_id = p_team and status = 'withdrawn' and season = public.setting_int('current_season') $$;

-- What he'd sign for with this team. p_role is no longer used (kept so every caller still works).
create or replace function public.required_price(p public.players, p_team text, p_years integer, p_role text) returns integer language plpgsql stable security definer set search_path to '' as $$
declare t public.player_traits; team_stars numeric; pt numeric := 0.75; lg numeric; non_money numeric; flex numeric; discount numeric; share numeric := 1;
  mult numeric := 1; term numeric; grudge numeric; a text := public.resign_angle(p); pref int := public.preferred_years(p); staying boolean := p.status = 'active' and p.team_id = p_team;
begin
  grudge := public.fa_grudge(p, p_team);
  if grudge = 0 then return 1000000; end if;
  select * into t from public.player_traits where player_id = p.id;
  select overall_stars into team_stars from public.teams where id = p_team;
  if staying then share := public.playing_share(p); pt := greatest(share, case when p.stars < 2.5 then 0.8 when p.stars < 3.5 then 0.5 else 0 end); end if;   -- how much he played, not what you promise
  lg := least(1, coalesce(team_stars, 3) / 5.0 * 0.4 + public.team_culture(p_team) * 0.6);   -- a good roster, and winning for years
  non_money := (t.playing_time * pt + t.legacy * lg) / nullif(t.playing_time + t.legacy, 0);
  flex := case when p.stars >= 4.5 then 0.5 when p.stars <= 2.5 then 1.3 else 1 end;
  discount := case when t.archetype = 'mercenary' then -0.05 else (1 - t.money) * (coalesce(non_money, 0.5) - 0.5) * 0.4 * flex end
            + (case when staying then t.loyalty * 0.08 else 0 end);
  if t.archetype = 'ring_chaser' then
    mult := case when team_stars >= 4 then 0.85 when team_stars >= 3.5 then 0.93 when team_stars < 3 then 1.15 else 1 end;
  elsif t.archetype = 'hometown' and t.favorite_team = p_team then mult := 0.85;
  elsif t.archetype = 'starter_only' and share < 0.5 and p.stars >= 2.5 then mult := 1.15;
  end if;
  if coalesce(t.archetype, '') <> 'mercenary' then mult := mult * (1 - 0.9 * (lg - 0.55)); end if;   -- everybody likes winning
  term := case when a = 'bet_on_self' then 0.08 * (p_years - 1) when a = 'last_dance' then 0.05 * (p_years - 1) when a = 'security' then 0.09 * greatest(0, pref - p_years)
               when t.archetype = 'prove_it' then 0.12 * (p_years - 1) else abs(p_years - pref) * 0.04 end;
  if staying then
    mult := mult * (case a when 'payday' then 1.1 when 'market' then 1.04 when 'spotlight' then 1.08 when 'rival_call' then 1.06 when 'thin_market' then 1.05 when 'bet_on_self' then 0.97 when 'security' then 0.92
      when 'run_it_back' then 0.92 when 'family' then 0.92 when 'last_dance' then 0.95 when 'core' then 0.97 when 'coach' then 0.97 when 'starter_promise' then 1.08 else 1 end)
      * (1 + public.winner_raise(p, p_team)) * greatest(0.92, least(1.4, 1 + (56 - public.stay_score(p)) * 0.0085));   -- how much he wants to stay
  else mult := mult * (1 + public.fa_pester(p.id, p_team)); end if;
  return least(1000000, public.round5k(public.ask_price(p) * mult * grudge * public.recruit_pull(p_team) * (1 + public.crowd_raise(p, p_team)) * (1 - discount + term)));
end $$;

-- Offers he can turn down before he walks.
create or replace function public.resign_patience(p public.players) returns integer language sql stable security definer set search_path to '' as $$
  select greatest(2, coalesce((select patience from public.player_traits where player_id = p.id), 3) + case public.resign_angle(p) when 'family' then 1 when 'coach' then 1 when 'rival_call' then -1 when 'market' then -1 when 'thin_market' then -1 else 0 end)::int $$;

-- The team meter in talks: how much he wants to stay, minus the patience you've burned.
create or replace function public.team_interest(p public.players) returns integer language plpgsql stable security definer set search_path to '' as $$
declare n public.negotiations; st int := public.stay_score(p);
begin
  select * into n from public.negotiations where player_id = p.id and kind = 'resign' and season = public.setting_int('current_season') and status in ('open', 'walked') order by id desc limit 1;
  if n.id is null then return st; elsif n.status = 'walked' then return 0; end if;
  return round(st * greatest(0, n.patience)::numeric / greatest(n.patience, public.resign_patience(p)))::int;
end $$;

-- What moves his price with this team, in percent, biggest first: [{ text, pct }].
create or replace function public.price_reasons(p public.players, p_team text, p_bump numeric default 0) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare t public.player_traits; staying boolean := p.team_id = p_team and p.status = 'active'; r jsonb := '[]'; v numeric; lg numeric; names jsonb := '{"QB":"quarterbacks","RB":"running backs","WR":"receivers","TE":"tight ends","C":"centers","OG":"guards","OT":"tackles","DE":"ends","DT":"defensive tackles","DL":"linemen","LB":"linebackers","CB":"corners","SS":"safeties","K":"kickers"}';
begin
  select * into t from public.player_traits where player_id = p.id;
  if staying then
    v := public.winner_raise(p, p_team); if v >= 0.02 then r := r || jsonb_build_object('text', 'Winning made everyone here pricier', 'v', v); end if;
    v := greatest(0.92, least(1.4, 1 + (56 - public.stay_score(p)) * 0.0085)) - 1; if v >= 0.03 then r := r || jsonb_build_object('text', 'He isn''t sure about staying', 'v', v); elsif v <= -0.03 then r := r || jsonb_build_object('text', 'He wants to be here', 'v', v); end if;
  end if;
  v := public.crowd_raise(p, p_team); if v >= 0.02 then r := r || jsonb_build_object('text', 'You already pay a lot of stars', 'v', v); end if;
  v := public.market_heat(p.position) - 1; if v >= 0.03 then r := r || jsonb_build_object('text', format('Good %s are hard to find right now', names ->> p.position), 'v', v); elsif v <= -0.03 then r := r || jsonb_build_object('text', format('Plenty of %s out there', names ->> p.position), 'v', v); end if;
  if coalesce(t.archetype, '') <> 'mercenary' then
    lg := least(1, coalesce((select overall_stars from public.teams where id = p_team), 3) / 5.0 * 0.4 + public.team_culture(p_team) * 0.6); v := -0.9 * (lg - 0.55);
    if v >= 0.03 then r := r || jsonb_build_object('text', 'Joining a losing team costs extra', 'v', v); elsif v <= -0.03 then r := r || jsonb_build_object('text', 'Players take less to win', 'v', v); end if;
  end if;
  v := public.recruit_pull(p_team) - 1; if v <= -0.02 then r := r || jsonb_build_object('text', 'Your coach is a good recruiter', 'v', v); elsif v >= 0.02 then r := r || jsonb_build_object('text', 'Your coach isn''t much of a recruiter', 'v', v); end if;
  v := coalesce(t.greed, 1) - 1; if v >= 0.08 then r := r || jsonb_build_object('text', 'He drives a hard bargain', 'v', v); elsif v <= -0.06 then r := r || jsonb_build_object('text', 'He isn''t greedy', 'v', v); end if;
  v := case p.mood when 'angry' then 0.12 when 'unhappy' then 0.08 else 0 end; if v > 0 and staying then r := r || jsonb_build_object('text', 'He''s in a bad mood', 'v', v); end if;
  if p_bump >= 0.02 then r := r || jsonb_build_object('text', case when staying then 'The offers he already turned down' else 'You keep changing your offer' end, 'v', p_bump); end if;
  if not staying and public.fa_grudge(p, p_team) > 1 then r := r || jsonb_build_object('text', 'He hasn''t forgotten how he left you', 'v', public.fa_grudge(p, p_team) - 1); end if;
  if not staying and public.setting_int('fa_round') >= 1 then r := r || jsonb_build_object('text', 'Still waiting for a deal', 'v', public.fa_desperation(public.setting_int('fa_round') + 1) - 1); end if;
  return coalesce((select jsonb_agg(jsonb_build_object('text', x ->> 'text', 'pct', round((x ->> 'v')::numeric * 100)) order by abs((x ->> 'v')::numeric) desc) from (select x from jsonb_array_elements(r) x order by abs((x ->> 'v')::numeric) desc limit 4) y), '[]');
end $$;

-- A free agent's team meter comes straight from his price: the less he'd take from you, the more he likes you. And why.
create or replace function public.join_interest(p public.players, p_team text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare t public.player_traits; g numeric := public.fa_grudge(p, p_team); m numeric; tm public.teams; cu numeric := public.team_culture(p_team); w jsonb := '[]'; co public.coaches; last text; pull numeric := public.recruit_pull(p_team);
begin
  if g = 0 then return jsonb_build_object('value', 0, 'why', jsonb_build_array(jsonb_build_object('text', 'Hasn''t forgiven you for letting him go', 'good', false))); end if;
  select * into t from public.player_traits where player_id = p.id; select * into tm from public.teams where id = p_team; select * into co from public.coaches where team_id = p_team;
  select playoff into last from public.team_seasons where team_id = p_team and season = public.setting_int('current_season') - 1;
  m := public.required_price(p, p_team, public.preferred_years(p), 'starter')::numeric / greatest(public.ask_price(p), 1);
  if g > 1 then w := w || jsonb_build_object('text', case p.left_how when 'let_go' then 'You let him go without an offer' when 'talks_failed' then 'Your last talks fell apart' else 'Walked out on you once already' end, 'good', false); end if;
  if t.favorite_team = p_team then w := w || jsonb_build_object('text', 'Grew up a fan of this team', 'good', true); elsif t.archetype = 'hometown' and t.favorite_team is not null then w := w || jsonb_build_object('text', format('Always wanted to play for the %s', (select nickname from public.teams where id = t.favorite_team)), 'good', false); end if;
  if t.archetype = 'ring_chaser' and tm.overall_stars >= 3.5 then w := w || jsonb_build_object('text', 'Thinks he can win a ring here', 'good', true); elsif t.archetype = 'ring_chaser' and tm.overall_stars < 3 then w := w || jsonb_build_object('text', 'Can''t see a ring here', 'good', false); end if;
  if t.archetype = 'mercenary' then w := w || jsonb_build_object('text', 'Money comes first, the team barely matters', 'good', false);
  else
    if last = 'champion' then w := w || jsonb_build_object('text', 'You just won it all', 'good', true); elsif cu >= 0.6 then w := w || jsonb_build_object('text', 'You''ve been winning for years', 'good', true); elsif cu <= 0.4 then w := w || jsonb_build_object('text', 'You''ve been losing for years', 'good', false); end if;
    if tm.overall_rank <= 4 then w := w || jsonb_build_object('text', 'Loves this roster', 'good', true); elsif tm.overall_rank >= 13 then w := w || jsonb_build_object('text', 'Not sold on this roster', 'good', false); end if;
  end if;
  if pull <= 0.97 then w := w || jsonb_build_object('text', format('Coach %s made a good pitch', co.name), 'good', true); elsif pull >= 1.03 then w := w || jsonb_build_object('text', format('Wasn''t impressed by Coach %s', co.name), 'good', false); end if;
  if public.fa_pester(p.id, p_team) > 0 then w := w || jsonb_build_object('text', 'Tired of your offer changing', 'good', false); end if;
  if public.setting_int('fa_round') >= 1 then w := w || jsonb_build_object('text', 'Getting nervous without a deal', 'good', true); end if;
  if jsonb_array_length(w) = 0 then w := w || jsonb_build_object('text', 'Open to anyone right now', 'good', true); end if;
  return jsonb_build_object('value', greatest(3, least(98, round(58 - (m - 1) * 130)))::int, 'why', (select jsonb_agg(x) from (select x from jsonb_array_elements(w) x limit 5) y));
end $$;

-- What a player is worth to this bot team per year. It fights hardest for a true star.
create or replace function public.bot_worth(p public.players, p_team text, p_pot numeric) returns numeric language sql stable security definer set search_path to '' as $$
  select public.market_value(p) * public.market_heat(p.position) * (1 + 0.15 * greatest(0, case when p.age <= 24 then p_pot - p.stars else 0 end))
    * (case public.bot_style(p_team) when 'contender' then case when p.stars >= 5 then 1.4 when p.stars >= 4 then 1.45 else 1.15 end
        when 'rebuilding' then case when p.age <= 24 and p.stars >= 3 then 1.3 when p.age >= 26 then 0.75 else 1.05 end
        else case when p.stars >= 5 then 1.3 when p.stars >= 4 then 1.3 else 1.12 end end)
    * (case when p.stars < 3.5 then 1 when p.age <= 23 then 1.15 when p.age >= 26 then 0.88 else 1 end)   -- pay for the years still ahead of him
    * least(1.1, public.bot_fit(p_team, p.position)) $$;
