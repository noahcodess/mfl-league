-- What a player thinks, in plain words. The roster and the record used to be two separate thoughts that could argue with each other ("Loves this
-- roster" next to "You've been losing for years"): winning is one thought now, from the same mix his price is built on. Free agents only
-- say things that really move their interest, strongest first, including one that was never shown (too many stars already). Only the
-- words change: every score and every price is exactly what it was.
CREATE OR REPLACE FUNCTION public.stay_calc(p players)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t public.player_traits; s int := public.setting_int('current_season'); m numeric; rk int; wp numeric; titles int; pay int; v numeric; sc numeric := 46; w jsonb := '[]'; fav text; first_deal boolean; md text;
  last public.team_seasons; co public.coaches; share numeric := public.playing_share(p); care numeric; since int; mate text; q numeric; young int; now_v numeric := 0; win_v numeric := 0; seen boolean := exists (select 1 from public.player_game_stats where season = public.setting_int('current_season') - 1); h int := abs(hashtext(p.id || public.setting_int('current_season')));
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
  if v >= 6 then w := w || jsonb_build_object('v', v, 'text', 'Happy with his season'); elsif v <= -6 then w := w || jsonb_build_object('v', v, 'text', case when p.mood = 'angry' then 'Angry with the team' else 'Unhappy lately' end); end if;
  if exists (select 1 from public.trade_requests where player_id = p.id and status = 'open') then sc := sc - 10; w := w || jsonb_build_object('v', -10, 'text', 'Asked for a trade'); end if;

  -- where the team is headed
  v := (8.5 - rk) / 7.5 * 9 * case when t.archetype = 'ring_chaser' then 1.7 when t.archetype = 'mercenary' then 0.4 when p.age >= 25 then 1.25 else 0.8 end;
  if v < 0 and p.age <= 23 and md = 'rebuild' then v := v * 0.4; end if;
  sc := sc + v * case when v < 0 then 0.55 else 0.85 end;   -- losing hurts, but a bad team has to be able to climb back
  now_v := v;   -- said together with the last few seasons, below
  if md = 'rebuild' and p.age <= 23 then sc := sc + 4; w := w || jsonb_build_object('v', 4, 'text', 'Likes being part of a rebuild'); elsif md = 'rebuild' and p.age >= 25 then sc := sc - 4; w := w || jsonb_build_object('v', -4, 'text', 'Doesn''t want to wait out a rebuild'); end if;

  -- the last few seasons
  select sum((wins::numeric / nullif(wins + losses, 0) + case playoff when 'champion' then 0.35 when 'craft_bowl_loss' then 0.22 when 'conference' then 0.12 when 'divisional' then 0.05 else 0 end) * k) / nullif(sum(k), 0) into wp
    from (select x.*, case s - season when 1 then 1.0 when 2 then 0.6 else 0.35 end k from public.team_seasons x where team_id = p.team_id and season between s - 3 and s - 1) q1;
  v := (coalesce(wp, 0.5) - 0.5) * 26; sc := sc + v * case when v < 0 then 0.55 else 0.85 end;
  win_v := now_v + v;
  if win_v >= 5 then w := w || jsonb_build_object('v', win_v, 'text', case when last.playoff = 'champion' then 'You just won the title' when last.playoff = 'craft_bowl_loss' then 'You were one win from a title' when t.archetype = 'ring_chaser' or p.age >= 26 then 'Wants a ring, and you can win one' when v >= now_v then 'You win a lot' else 'You have a good team' end);
  elsif win_v <= -5 then w := w || jsonb_build_object('v', win_v, 'text', case when t.archetype = 'ring_chaser' or p.age >= 26 then 'Wants a ring, and you aren''t close' when v <= now_v and last.wins <= 4 then format('You went %s-%s last season', last.wins, last.losses) when v <= now_v then 'Tired of losing' else 'Thinks the team needs more talent' end); end if;
  select count(distinct season) into titles from (select season from public.team_seasons where team_id = p.team_id and playoff = 'champion' union select season from public.craft_bowls where champion = p.team_id) q2;
  v := least(titles, 3) * coalesce(t.legacy, 0.33) * 6; sc := sc + v;
  if v >= 3.5 and last.playoff is distinct from 'champion' then w := w || jsonb_build_object('v', v, 'text', 'You''ve won titles here'); end if;

  -- him and this team
  v := (coalesce(t.loyalty, 0.5) - 0.5) * 34; sc := sc + v;
  if v >= 6 then w := w || jsonb_build_object('v', v, 'text', 'Loyal guy'); elsif v <= -6 then w := w || jsonb_build_object('v', v, 'text', 'Isn''t very loyal'); end if;
  if t.favorite_team = p.team_id then sc := sc + 16; w := w || jsonb_build_object('v', 16, 'text', 'Grew up a fan of this team');
  elsif t.archetype = 'hometown' and t.favorite_team is not null then select nickname into fav from public.teams where id = t.favorite_team; sc := sc - 7; w := w || jsonb_build_object('v', -7, 'text', format('Would rather play for the %s', fav)); end if;
  select min(first_season) into since from public.contracts where player_id = p.id and team_id = p.team_id;
  if exists (select 1 from public.player_moves where player_id = p.id and to_team = p.team_id and kind = 'trade' and season >= s - 1) then sc := sc - 3; w := w || jsonb_build_object('v', -3, 'text', 'Just got traded here');
  elsif p.drafted_by = p.team_id and s - coalesce(p.draft_season, s) >= 2 then sc := sc + 4; w := w || jsonb_build_object('v', 4, 'text', 'You drafted him');
  elsif s - since >= 3 then sc := sc + 4; w := w || jsonb_build_object('v', 4, 'text', format('%s seasons with this team', s - since)); end if;

  -- the coach and the guys around him
  v := (coalesce((co.ratings ->> 'motivation')::numeric, 66) - 66) * 0.3; v := greatest(-5, least(5, v)); sc := sc + v;
  if v >= 3 then w := w || jsonb_build_object('v', v, 'text', format('Likes Coach %s', co.name)); elsif v <= -3 then w := w || jsonb_build_object('v', v, 'text', format('Not a fan of Coach %s', co.name)); end if;
  if p.position in ('WR', 'TE', 'RB') then
    select stars, split_part(name, ' ', 2) into q, mate from public.players where team_id = p.team_id and position = 'QB' and status = 'active' order by (depth = 'starter') desc, stars desc limit 1;
    if q >= 4 then sc := sc + 4; w := w || jsonb_build_object('v', 4, 'text', format('Wants to keep playing with %s', mate)); elsif q <= 2.5 then sc := sc - 5; w := w || jsonb_build_object('v', -5, 'text', 'Wants a better quarterback'); end if;
  elsif p.position = 'QB' then
    select max(stars), (array_agg(split_part(name, ' ', 2) order by stars desc))[1] into q, mate from public.players where team_id = p.team_id and position in ('WR', 'TE') and status = 'active';
    if q >= 4.5 then sc := sc + 4; w := w || jsonb_build_object('v', 4, 'text', format('Loves throwing to %s', mate)); elsif q <= 3 then sc := sc - 4; w := w || jsonb_build_object('v', -4, 'text', 'Wants better receivers'); end if;
    select avg(stars) into q from public.players where team_id = p.team_id and position in ('OT', 'OG', 'C') and depth = 'starter' and status = 'active';
    if q <= 2.6 then sc := sc - 4; w := w || jsonb_build_object('v', -4, 'text', 'Wants better blocking'); end if;
  end if;
  select count(*) into young from public.players where team_id = p.team_id and status = 'active' and stars >= 3.5 and age <= 23 and id <> p.id;
  if young >= 5 and p.age <= 25 then sc := sc + 3; w := w || jsonb_build_object('v', 3, 'text', 'Likes your young players'); end if;

  -- playing time: what really happened last season, not what you promise for the next one
  if share < 0.6 and p.stars >= 2.5 then
    v := -(1 - share) * (3 + 55 * care) * (case when p.stars >= 3.5 then 1 when p.stars >= 3 then 0.75 else 0.4 end) * (case when t.archetype = 'starter_only' then 1.4 when coalesce(t.legacy, 0.33) > care and rk <= 5 then 0.55 else 1 end); sc := sc + v;   -- a guy who just wants to win can live with it on a good team
    if v <= -3 then w := w || jsonb_build_object('v', v, 'text', case when not seen then 'Wants to play more' when share < 0.2 then 'Barely played last season' else 'Wants to play more' end); end if;
  elsif share >= 0.6 then v := 9 * care; sc := sc + v; if v >= 3.5 then w := w || jsonb_build_object('v', v, 'text', 'Plays a lot here'); end if; end if;

  -- money
  select per_year, source = 'draft' into pay, first_deal from public.contracts where player_id = p.id order by last_season desc, id desc limit 1;
  if p.stars >= 3.5 and pay is not null then
    v := -16 * coalesce(t.money, 0.33) * greatest(0, least(1, (public.fair_price(p) - pay)::numeric / greatest(pay, 40000))) - case when first_deal then 5 else 0 end; sc := sc + v;
    if v <= -5 then w := w || jsonb_build_object('v', v, 'text', case when first_deal then 'Wants his first big contract' else 'Feels underpaid' end); end if;
    if pay >= public.fair_price(p) * 1.15 then sc := sc + 4; w := w || jsonb_build_object('v', 4, 'text', 'You pay him well'); end if;
  end if;
  if t.archetype = 'mercenary' then sc := sc - 8; w := w || jsonb_build_object('v', -8, 'text', 'Cares most about money'); end if;

  sc := sc + h % 1000 / 999.0 * 16 - 8;   -- people aren't math
  sc := case when sc > 70 then 70 + (sc - 70) * 0.55 when sc < 30 then 30 - (30 - sc) * 0.6 else sc end;   -- nobody is ever a sure thing
  return jsonb_build_object('score', round(greatest(2, least(98, sc)))::int,
    'why', coalesce((select jsonb_agg(jsonb_build_object('text', x ->> 'text', 'good', (x ->> 'v')::numeric > 0) order by abs((x ->> 'v')::numeric) desc) from (select x from jsonb_array_elements(w) x order by abs((x ->> 'v')::numeric) desc limit 5) y), '[]'));
end $function$;

CREATE OR REPLACE FUNCTION public.join_interest(p players, p_team text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t public.player_traits; g numeric := public.fa_grudge(p, p_team); m numeric; tm public.teams; cu numeric := public.team_culture(p_team); w jsonb := '[]'; co public.coaches; last text; lg numeric; pull numeric := public.recruit_pull(p_team);
begin
  if g = 0 then return jsonb_build_object('value', 0, 'why', jsonb_build_array(jsonb_build_object('text', 'Hasn''t forgiven you for letting him go', 'good', false))); end if;
  select * into t from public.player_traits where player_id = p.id; select * into tm from public.teams where id = p_team; select * into co from public.coaches where team_id = p_team;
  select playoff into last from public.team_seasons where team_id = p_team and season = public.setting_int('current_season') - 1;
  m := public.required_price(p, p_team, public.preferred_years(p), 'starter')::numeric / greatest(public.ask_price(p), 1);
  if g > 1 then w := w || jsonb_build_object('v', g - 1, 'text', case p.left_how when 'let_go' then 'You let him go' when 'talks_failed' then 'Your last talks went badly' else 'Already left you once' end, 'good', false); end if;
  if t.archetype = 'hometown' and t.favorite_team = p_team then w := w || jsonb_build_object('v', 0.15, 'text', 'Grew up a fan of this team', 'good', true); elsif t.archetype = 'hometown' and t.favorite_team is not null then w := w || jsonb_build_object('v', 0.04, 'text', format('Would rather play for the %s', (select nickname from public.teams where id = t.favorite_team)), 'good', false); end if;
  if t.archetype = 'mercenary' then w := w || jsonb_build_object('v', 0.05, 'text', 'Cares most about money', 'good', false);
  else   -- winning is one thought: the same mix of roster and record his price is built on
    lg := least(1, coalesce(tm.overall_stars, 3) / 5.0 * 0.4 + cu * 0.6);
    if lg >= 0.6 then w := w || jsonb_build_object('v', lg - 0.55 + 0.05, 'text', case when last = 'champion' then 'You just won the title' when t.archetype = 'ring_chaser' then 'Wants a ring, and you can win one' when cu >= 0.55 then 'You win a lot' else 'You have a good team' end, 'good', true);
    elsif lg <= 0.5 then w := w || jsonb_build_object('v', 0.55 - lg + 0.05, 'text', case when t.archetype = 'ring_chaser' then 'Wants a ring, and you aren''t close' when cu <= 0.45 then 'You''ve been losing' else 'Thinks the team needs more talent' end, 'good', false); end if;
  end if;
  if pull <= 0.97 then w := w || jsonb_build_object('v', 1 - pull, 'text', format('Likes Coach %s', co.name), 'good', true); elsif pull >= 1.03 then w := w || jsonb_build_object('v', pull - 1, 'text', format('Not a fan of Coach %s', co.name), 'good', false); end if;
  if public.crowd_raise(p, p_team) >= 0.05 then w := w || jsonb_build_object('v', public.crowd_raise(p, p_team), 'text', 'You already have a lot of stars', 'good', false); end if;
  if public.fa_pester(p.id, p_team) > 0 then w := w || jsonb_build_object('v', public.fa_pester(p.id, p_team), 'text', 'Tired of your bid changing', 'good', false); end if;
  if jsonb_array_length(w) = 0 then w := w || jsonb_build_object('text', 'Would listen to an offer', 'good', true); end if;
  return jsonb_build_object('value', greatest(3, least(98, round(58 - (m - 1) * 130)))::int, 'why', (select jsonb_agg(x - 'v' order by coalesce((x ->> 'v')::numeric, 0) desc) from (select x from jsonb_array_elements(w) x order by coalesce((x ->> 'v')::numeric, 0) desc limit 5) y));
end $function$;

CREATE OR REPLACE FUNCTION public.price_reasons(p players, p_team text, p_bump numeric DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t public.player_traits; staying boolean := p.team_id = p_team and p.status = 'active'; r jsonb := '[]'; v numeric; lg numeric; names jsonb := '{"QB":"quarterbacks","RB":"running backs","WR":"receivers","TE":"tight ends","C":"centers","OG":"guards","OT":"tackles","DE":"ends","DT":"defensive tackles","DL":"linemen","LB":"linebackers","CB":"corners","SS":"safeties","K":"kickers"}';
begin
  select * into t from public.player_traits where player_id = p.id;
  if staying then
    v := public.winner_raise(p, p_team); if v >= 0.02 then r := r || jsonb_build_object('text', 'Your players cost more after winning', 'v', v); end if;
    v := greatest(0.92, least(1.4, 1 + (56 - public.stay_score(p)) * 0.0085)) - 1; if v >= 0.03 then r := r || jsonb_build_object('text', 'He isn''t sure about staying', 'v', v); elsif v <= -0.03 then r := r || jsonb_build_object('text', 'He wants to stay', 'v', v); end if;
  end if;
  v := public.crowd_raise(p, p_team); if v >= 0.02 then r := r || jsonb_build_object('text', 'You already have a lot of stars', 'v', v); end if;
  v := public.market_heat(p.position) - 1; if v >= 0.03 then r := r || jsonb_build_object('text', format('Good %s are hard to find', names ->> p.position), 'v', v); elsif v <= -0.03 then r := r || jsonb_build_object('text', format('There are plenty of %s', names ->> p.position), 'v', v); end if;
  if coalesce(t.archetype, '') <> 'mercenary' then
    lg := least(1, coalesce((select overall_stars from public.teams where id = p_team), 3) / 5.0 * 0.4 + public.team_culture(p_team) * 0.6); v := -0.9 * (lg - 0.55);
    if v >= 0.03 then r := r || jsonb_build_object('text', 'You''ve been losing', 'v', v); elsif v <= -0.03 then r := r || jsonb_build_object('text', 'Players take less to win with you', 'v', v); end if;
  end if;
  v := public.recruit_pull(p_team) - 1; if v <= -0.02 then r := r || jsonb_build_object('text', 'Your coach recruits well', 'v', v); elsif v >= 0.02 then r := r || jsonb_build_object('text', 'Your coach doesn''t recruit well', 'v', v); end if;
  v := coalesce(t.greed, 1) - 1; if v >= 0.08 then r := r || jsonb_build_object('text', 'He bargains hard', 'v', v); elsif v <= -0.06 then r := r || jsonb_build_object('text', 'He isn''t greedy', 'v', v); end if;
  v := case p.mood when 'angry' then 0.12 when 'unhappy' then 0.08 else 0 end; if v > 0 and staying then r := r || jsonb_build_object('text', 'He''s in a bad mood', 'v', v); end if;
  if p_bump >= 0.02 then r := r || jsonb_build_object('text', case when staying then 'You''ve missed on some offers' else 'You keep changing your offer' end, 'v', p_bump); end if;
  if not staying and public.fa_grudge(p, p_team) > 1 then r := r || jsonb_build_object('text', 'He remembers how he left you', 'v', public.fa_grudge(p, p_team) - 1); end if;
  if not staying and public.setting_int('fa_round') >= 1 then r := r || jsonb_build_object('text', 'He still has no deal', 'v', public.fa_desperation(public.setting_int('fa_round') + 1) - 1); end if;
  return coalesce((select jsonb_agg(jsonb_build_object('text', x ->> 'text', 'pct', round((x ->> 'v')::numeric * 100)) order by abs((x ->> 'v')::numeric) desc) from (select x from jsonb_array_elements(r) x order by abs((x ->> 'v')::numeric) desc limit 4) y), '[]');
end $function$;
