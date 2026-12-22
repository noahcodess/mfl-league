-- Whether a player wants to stay is worked out from him, not a dice roll: his morale, where the team is headed, its last few seasons,
-- its titles, his job, his loyalty, the team he grew up on, and money. You can always make him an offer (only a holdout won't talk);
-- the less he wants to stay, the more it takes. Worked out once when the window opens, so it doesn't move around on you.

alter table public.resign_angles add column if not exists stay int, add column if not exists why jsonb;
alter table public.resign_angles drop constraint if exists resign_angles_player_id_fkey;   -- leaving TEST mode swaps the players table out and back, which would wipe this

-- 0 (gone) to 100 (never leaving), and the reasons: [{ v, text }], biggest first.
create or replace function public.stay_calc(p public.players) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare t public.player_traits; s int := public.setting_int('current_season'); m numeric; rk int; wp numeric; titles int; pay int; v numeric; sc numeric := 52; w jsonb := '[]'; fav text; first_deal boolean; md text;
begin
  select * into t from public.player_traits where player_id = p.id;
  select score into m from public.player_morale where player_id = p.id;
  m := greatest(-2.5, least(2.5, coalesce(m, case p.mood when 'excited' then 2.4 when 'happy' then 1.3 when 'unhappy' then -1.3 when 'angry' then -2.3 else 0.2 end)));
  if p.mood = 'angry' then m := least(m, -2); elsif p.mood = 'unhappy' then m := least(m, -0.9); end if;
  v := (m - 0.4) * 8; sc := sc + v;
  if v >= 6 then w := w || jsonb_build_object('v', v, 'text', 'Happy here'); elsif v <= -6 then w := w || jsonb_build_object('v', v, 'text', case when p.mood = 'angry' then 'Angry with this team' else 'Not happy here' end); end if;

  rk := public.team_strength_rank(p.team_id); md := (select plan from public.coaches where team_id = p.team_id);   -- where the team is headed
  v := (8.5 - rk) / 7.5 * 9 * case when t.archetype = 'ring_chaser' then 1.7 when t.archetype = 'mercenary' then 0.4 when p.age >= 25 then 1.25 else 0.8 end;
  if v < 0 and p.age <= 23 and md = 'rebuild' then v := v * 0.4; end if;
  sc := sc + v;
  if v >= 5 then w := w || jsonb_build_object('v', v, 'text', 'Team is built to win'); elsif v <= -5 then w := w || jsonb_build_object('v', v, 'text', 'Doesn''t see this team winning soon'); end if;

  select sum((wins::numeric / nullif(wins + losses, 0) + case playoff when 'champion' then 0.35 when 'craft_bowl_loss' then 0.22 when 'conference' then 0.12 when 'divisional' then 0.05 else 0 end) * k) / nullif(sum(k), 0) into wp
    from (select x.*, case s - season when 1 then 1.0 when 2 then 0.6 else 0.35 end k from public.team_seasons x where team_id = p.team_id and season between s - 3 and s - 1) q;
  v := (coalesce(wp, 0.5) - 0.5) * 26; sc := sc + v;
  if v >= 5 then w := w || jsonb_build_object('v', v, 'text', 'Has won a lot here'); elsif v <= -4 then w := w || jsonb_build_object('v', v, 'text', 'Tired of losing'); end if;

  select count(distinct season) into titles from (select season from public.team_seasons where team_id = p.team_id and playoff = 'champion' union select season from public.craft_bowls where champion = p.team_id) q;
  v := least(titles, 3) * coalesce(t.legacy, 0.33) * 6; sc := sc + v;
  if v >= 3.5 then w := w || jsonb_build_object('v', v, 'text', 'Proud of the titles here'); end if;

  v := (coalesce(t.loyalty, 0.5) - 0.5) * 34; sc := sc + v;
  if v >= 6 then w := w || jsonb_build_object('v', v, 'text', 'Loyal to this team'); elsif v <= -6 then w := w || jsonb_build_object('v', v, 'text', 'Not attached to any team'); end if;

  if t.favorite_team = p.team_id then sc := sc + 16; w := w || jsonb_build_object('v', 16, 'text', 'Grew up a fan of this team');
  elsif t.archetype = 'hometown' and t.favorite_team is not null then select nickname into fav from public.teams where id = t.favorite_team; sc := sc - 7; w := w || jsonb_build_object('v', -7, 'text', format('Always wanted to play for the %s', fav)); end if;

  if p.depth = 'backup' and p.stars >= 3 then v := -9 - 14 * coalesce(t.playing_time, 0.33); sc := sc + v; w := w || jsonb_build_object('v', v, 'text', 'Stuck on the bench');
  elsif p.depth = 'starter' then v := 9 * coalesce(t.playing_time, 0.33); sc := sc + v; if v >= 3.5 then w := w || jsonb_build_object('v', v, 'text', 'Has the starting job he wants'); end if; end if;

  select per_year, source = 'draft' into pay, first_deal from public.contracts where player_id = p.id order by last_season desc, id desc limit 1;
  if p.stars >= 3.5 and pay is not null then
    v := -16 * coalesce(t.money, 0.33) * greatest(0, least(1, (public.fair_price(p) - pay)::numeric / greatest(pay, 40000))) - case when first_deal then 5 else 0 end; sc := sc + v;
    if v <= -5 then w := w || jsonb_build_object('v', v, 'text', case when first_deal then 'First big payday, wants to see his value' else 'Feels underpaid' end); end if;
  end if;
  if t.archetype = 'mercenary' then sc := sc - 8; w := w || jsonb_build_object('v', -8, 'text', 'Money comes first'); end if;
  sc := sc + (abs(hashtext(p.id || 'stay' || s)) % 1000) / 999.0 * 16 - 8;   -- people aren't math
  sc := case when sc > 70 then 70 + (sc - 70) * 0.55 when sc < 30 then 30 - (30 - sc) * 0.6 else sc end;   -- nobody is ever a sure thing
  return jsonb_build_object('score', round(greatest(2, least(98, sc)))::int,
    'why', coalesce((select jsonb_agg(jsonb_build_object('text', x ->> 'text', 'good', (x ->> 'v')::numeric > 0) order by abs((x ->> 'v')::numeric) desc) from (select x from jsonb_array_elements(w) x order by abs((x ->> 'v')::numeric) desc limit 4) y), '[]'));
end $$;

create or replace function public.stay_score(p public.players) returns integer language sql stable security definer set search_path to '' as $$
  select coalesce((select stay from public.resign_angles where player_id = p.id and season = public.setting_int('current_season')), (public.stay_calc(p) ->> 'score')::int) $$;

-- "Testing the market": he'd rather see what's out there. He'll still listen, it just takes more.
create or replace function public.wants_to_test_market(p public.players) returns boolean language sql stable security definer set search_path to '' as $$
  select public.is_holdout(p.id) or public.stay_score(p) < 42 $$;

create or replace function public.set_resign_angles() returns integer language plpgsql security definer set search_path to '' as $$
declare s int := public.setting_int('current_season'); n int;
begin
  delete from public.resign_angles where season >= s;
  insert into public.resign_angles (player_id, season, angle, stay, why)
  with e as materialized (select p.id, p.stars, p.age, p.team_id, t.archetype, t.loyalty, t.money, public.stay_calc(p) c, ts.playoff from public.players p left join public.player_traits t on t.player_id = p.id
      left join public.team_seasons ts on ts.team_id = p.team_id and ts.season = s - 1
    where p.status = 'active' and p.team_id is not null and not exists (select 1 from public.contracts c where c.player_id = p.id and c.status = 'active')),
  f as (select e.*, (c ->> 'score')::int sc from e)
  select id, s, a, sc, c -> 'why' from (
    select f.*, k.a, row_number() over (partition by f.id order by (k.a <> 'market' and exists (select 1 from public.resign_angles o where o.player_id = f.id and o.angle = k.a)),
        -ln((abs(hashtext(f.id || s || k.a)) % 9999 + 1) / 10000.0) / k.w) rn
    from f cross join lateral (values   -- what he wants has to fit how he feels
      ('market', case when f.sc < 42 then 9 else 0 end),
      ('payday', case when f.stars >= 3.5 and f.age <= 25 then 4 * coalesce(f.money, 0.33) else 0 end),
      ('bet_on_self', case when f.age <= 24 and coalesce(f.archetype, '') <> 'prove_it' then 1.5 else 0 end),
      ('security', case when f.age between 23 and 25 then 1.5 else 0 end),
      ('starter_promise', case when f.stars >= 2.5 then 1.3 else 0.3 end),
      ('spotlight', case when f.stars >= 4.5 then 1.2 else 0 end),
      ('rival_call', case when f.sc >= 72 then 0 when f.stars >= 3 then 1.5 else 0.4 end),
      ('run_it_back', case when f.sc >= 60 and f.playoff is not null and f.playoff <> 'missed' then 2.5 else 0 end),
      ('family', case when f.sc >= 62 and coalesce(f.loyalty, 0.5) >= 0.45 then 2.5 else 0 end),
      ('respect', 1.2),
      ('quiet', case when f.stars <= 3 then 1.5 else 0.5 end)) k(a, w)
    where k.w > 0) x where rn = 1;
  get diagnostics n = row_count; return n;
end $$;

-- What a player is worth to this bot team per year. It fights hardest for a true star.
create or replace function public.bot_worth(p public.players, p_team text, p_pot numeric) returns numeric language sql stable security definer set search_path to '' as $$
  select public.market_value(p) * public.market_heat(p.position) * (1 + 0.15 * greatest(0, case when p.age <= 24 then p_pot - p.stars else 0 end))
    * (case public.bot_style(p_team) when 'contender' then case when p.stars >= 5 then 1.5 when p.stars >= 4 then 1.45 else 1.15 end
        when 'rebuilding' then case when p.age <= 24 and p.stars >= 3 then 1.3 when p.age >= 26 then 0.75 else 1.05 end
        else case when p.stars >= 5 then 1.38 when p.stars >= 4 then 1.3 else 1.12 end end)
    * (case when p.stars < 3.5 then 1 when p.age <= 23 then 1.15 when p.age >= 26 then 0.88 else 1 end)   -- pay for the years still ahead of him
    * least(1.1, public.bot_fit(p_team, p.position)) $$;

-- Winning costs money, but only once it goes on for years. 0 to 0.15.
create or replace function public.winner_raise(p public.players, p_team text) returns numeric language plpgsql stable security definer set search_path to '' as $$
declare t public.player_traits; sc numeric;
begin
  select coalesce(sum((case playoff when 'champion' then 1 when 'craft_bowl_loss' then 0.75 when 'conference' then 0.5 when 'divisional' then 0.25 else 0 end)
      * (case public.setting_int('current_season') - season when 1 then 0.25 when 2 then 0.4 else 0.5 end)), 0) into sc
    from public.team_seasons where team_id = p_team and season between public.setting_int('current_season') - 4 and public.setting_int('current_season') - 1;
  if sc = 0 then return 0; end if;
  select * into t from public.player_traits where player_id = p.id;
  return least(0.15, 0.06 * sc * (0.6 + coalesce(t.money, 0.33) * 1.2) * (1.25 - 0.5 * coalesce(t.loyalty, 0.5))
    * (case when t.archetype = 'ring_chaser' then 0.3 else 1 end) * (case when p.stars >= 3.5 then 1 when p.stars >= 3 then 0.7 else 0.4 end));
end $$;

-- What kind of place a team is: its record over the last 4 seasons, the newest counting most. 0 to 1.
create or replace function public.team_culture(p_team text) returns numeric language sql stable security definer set search_path to '' as $$
  select coalesce(sum(w * wins) / nullif(sum(w * (wins + losses)), 0), 0.5)::numeric
  from (select wins::numeric, losses, 5 - (public.setting_int('current_season') - season) w from public.team_seasons where team_id = p_team and season between public.setting_int('current_season') - 4 and public.setting_int('current_season') - 1) q $$;

-- What a coach sees before he makes an offer. asks: his opening number for every deal ({ starter: [1, 2, 3 years], backup: [...] }), so the interest bar can move with the offer.
create or replace function public.resign_quote(p_player text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare p public.players; b numeric := coalesce((select max(bump) from public.negotiations where player_id = p_player and kind = 'resign' and status = 'open' and season = public.setting_int('current_season')), 0); r numeric; ask int; yr int; rl text;
begin
  select * into p from public.players where id = p_player;
  if p.id is null or not (coalesce(p.team_id = public.my_team_id(), false) or public.is_commissioner() or public.is_site_owner()) then raise exception 'not allowed'; end if;
  yr := public.preferred_years(p); rl := coalesce(p.depth, 'backup'); ask := public.resign_opener(p, p.team_id);
  r := ask::numeric / nullif(public.required_price(p, p.team_id, yr, rl), 0) * (1 + b);
  return jsonb_build_object('ask', least(1000000, public.round5k(ask * (1 + b))), 'years', yr, 'max_years', public.max_years(p), 'market', public.fair_price(p),
    'cap_room', public.setting_int('cap_limit') - public.team_cap_committed(p.team_id), 'rookies', public.rookie_reserve(p.team_id), 'angle', public.resign_angle(p),
    'winner', round(public.winner_raise(p, p.team_id) * 100), 'crowd', round(public.crowd_raise(p, p.team_id) * 100),
    'asks', (select jsonb_object_agg(x, (select jsonb_agg(least(1000000 / y / 5000 * 5000, public.round5k(public.required_price(p, p.team_id, y, x) * r)) order by y) from generate_series(1, 3) y)) from unnest(array['starter', 'backup']) x),
    'stay', public.stay_score(p), 'why', coalesce((select why from public.resign_angles where player_id = p.id and season = public.setting_int('current_season')), public.stay_calc(p) -> 'why'));
end $$;

create or replace function public.resign_board() returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'ask', public.resign_opener(p, p.team_id), 'years', public.preferred_years(p), 'angle', public.resign_angle(p), 'stay', public.stay_score(p), 'holdout', public.is_holdout(p.id))), '[]')
  from public.players p where p.team_id = public.my_team_id() and p.status = 'active' and public.setting_int('offseason_step') = 2
    and not exists (select 1 from public.contracts c where c.player_id = p.id and c.status = 'active') $$;

do $do$
declare r record; d text;
begin
  for r in select * from (values
    (0, 'required_price(public.players,text,integer,text)', $q$when 'spotlight' then 1.08$q$, $q$when 'market' then 1.04 when 'spotlight' then 1.08$q$),
    (1, 'required_price(public.players,text,integer,text)', $q$      * (1 + public.winner_raise(p, p_team));$q$, $q$      * (1 + public.winner_raise(p, p_team)) * greatest(0.92, least(1.4, 1 + (56 - public.stay_score(p)) * 0.0085));   -- how much he wants to stay$q$),
    (8, 'required_price(public.players,text,integer,text)', $q$select wins::numeric / nullif(wins + losses, 0) into wp from public.team_seasons where team_id = p_team and season = public.setting_int('current_season') - 1;$q$, $q$wp := public.team_culture(p_team);$q$),
    (9, 'required_price(public.players,text,integer,text)', $q$/ 5.0 * 0.6 + coalesce(wp, 0.5) * 0.4);   -- a good roster and a good record$q$, $q$/ 5.0 * 0.4 + coalesce(wp, 0.5) * 0.6);   -- a good roster, and winning for years$q$),
    (10, 'required_price(public.players,text,integer,text)', $q$(1 - 0.8 * (lg - 0.55))$q$, $q$(1 - 1.2 * (lg - 0.55))$q$),
    (2, 'negotiate_resign(text,integer,integer,text)', $q$    if public.wants_to_test_market(p) then$q$, $q$    if public.is_holdout(p.id) then$q$),
    (3, 'negotiate_resign(text,integer,integer,text)', $q$when 'family' then 1 when 'rival_call' then -1$q$, $q$when 'family' then 1 when 'rival_call' then -1 when 'market' then -1$q$),
    (4, 'bot_resign_all()', $q$      if public.wants_to_test_market(pl) then$q$, $q$      if public.is_holdout(pl.id) then$q$),
    (5, 'talk_line(public.players,text,text,integer,integer,integer)', $q$when 'respect' then array['Straight up.$q$, $q$when 'market' then array['Alright. You just saved me a lot of phone calls.', 'I was ready to leave. You changed my mind.'] when 'respect' then array['Straight up.$q$),
    (6, 'talk_line(public.players,text,text,integer,integer,integer)', $q$when 'rival_call' then array['They called back with more. I''m gone.']$q$, $q$when 'market' then array['I''m going to go see what''s out there.'] when 'rival_call' then array['They called back with more. I''m gone.']$q$),
    (7, 'talk_line(public.players,text,text,integer,integer,integer)', $q$when 'rival_call' then array[format('Their number$q$, $q$when 'market' then array[format('Give me a reason not to leave. %s a year for %s.', k, y)] when 'rival_call' then array[format('Their number$q$)) v(i, f, a, b) order by i loop
    d := pg_get_functiondef(('public.' || r.f)::regprocedure);
    if (length(d) - length(replace(d, r.a, ''))) / length(r.a) <> 1 then raise exception 'marker % not found once in %', r.i, r.f; end if;
    execute replace(d, r.a, r.b);
  end loop;
  if (select value #>> '{}' from public.league_settings where key = 'phase') = 'offseason' and public.setting_int('offseason_step') = 2 then perform public.set_resign_angles(); end if;   -- the window is open right now: use the new answers
end $do$;

revoke execute on function public.team_culture(text), public.stay_calc(public.players), public.stay_score(public.players), public.wants_to_test_market(public.players), public.set_resign_angles(), public.bot_worth(public.players, text, numeric), public.winner_raise(public.players, text),
  public.resign_quote(text), public.resign_board() from public, anon, authenticated;
grant execute on function public.resign_quote(text), public.resign_board() to authenticated;
