-- Re-signing talks: he opens above what he'd really take and comes down as his patience runs out, lowballs raise his price,
-- and what he says fits his situation this year (resign_angles), so no two talks go the same way.

-- Where he starts: 3% to 23% over what he'd really take. Greedy players open higher, and every player changes it up each year, so there's no trick that always works.
create or replace function public.resign_opener(p public.players, p_team text) returns integer language sql stable security definer set search_path to '' as $$
  select least(1000000, public.round5k(public.required_price(p, p_team, public.preferred_years(p), coalesce(p.depth, 'backup'))
    * (1.03 + 0.08 * greatest(0, least(1, (coalesce((select greed from public.player_traits where player_id = p.id), 1) - 0.9) / 0.45))
       + 0.12 * (abs(hashtext(p.id || 'open' || public.setting_int('current_season'))) % 100) / 100.0))) $$;

create or replace function public.talk_line(p public.players, p_angle text, p_result text, p_counter integer, p_years integer, p_seed integer) returns text language plpgsql immutable set search_path to '' as $$
declare a text[]; k text := public.fmt_k(p_counter); y text := case when p_years = 1 then '1 year' else p_years || ' years' end; star boolean := p.stars >= 4.5;
begin
  if p_result = 'accepted' then
    a := case p_angle when 'family' then array['This is home. I''m staying.', 'Told you I wasn''t going anywhere.'] when 'run_it_back' then array['Let''s run it back.', 'We''ve got unfinished business.']
      when 'bet_on_self' then array['Deal. Watch what I do with it.', 'Good. Next time it''ll cost you.'] when 'payday' then array['That''s the number I was waiting on.', 'Now that''s respect. I''m in.']
      when 'starter_promise' then array['You gave me your word on that job. I''m in.', 'Good. Put me out there.'] when 'rival_call' then array['I''ll call the other team and tell them no.', 'You moved first. I like that.']
      when 'security' then array['My family can breathe now. Thank you.', 'That''s peace of mind. Deal.'] when 'spotlight' then array['Build it around me and we''ll win.', 'My team. Let''s go.']
      when 'respect' then array['Straight up. That''s all I wanted.', 'You didn''t play games with me. Deal.'] else array['Deal. Let''s get to work.', 'Works for me, Coach.', 'Sounds good. Where do I sign?'] end;
  elsif p_result = 'walked' then
    a := case p_angle when 'rival_call' then array['They called back with more. I''m gone.'] when 'respect' then array['You had your chance to be straight with me.'] when 'family' then array['This one hurts. I really wanted to stay.'] when 'spotlight' then array['Somebody out there will build around me.'] else '{}' end
      || (case when star then array['We''re done here. Plenty of teams will pay me.', 'I know what I''m worth. See you in free agency.'] else array['I think it''s time for a fresh start.', 'We''re going in circles. I''m going to test the market.'] end);
  elsif p_result = 'countered' then
    a := case p_angle when 'payday' then array[format('I earned this one. %s a year for %s.', k, y)] when 'bet_on_self' then array[format('Keep it short. %s a year for %s.', k, y)] when 'security' then array[format('I want to stop worrying about next year. %s for %s.', k, y)]
      when 'starter_promise' then array[format('I need to know I''m playing. %s a year for %s.', k, y)] when 'spotlight' then array[format('Pay me like the face of the team. %s for %s.', k, y)] when 'rival_call' then array[format('Their number is higher. %s for %s and I hang up on them.', k, y)]
      when 'run_it_back' then array[format('I want to win here again. %s for %s and I''m back.', k, y)] when 'family' then array[format('Help me stay. %s a year for %s.', k, y)] else '{}' end
      || array[format('We''re close. %s a year for %s.', k, y), format('Meet me at %s for %s.', k, y), format('Little more, Coach. %s for %s.', k, y)];
  else
    a := case p_angle when 'respect' then array['That''s disrespectful. Try again, for real this time.'] when 'rival_call' then array['The other team started higher than that.'] when 'family' then array['I want to stay, but not for that.'] else '{}' end
      || (case when star then array['That''s not a number for a player like me.', 'You''re kidding, right?', 'Look at my film, then call me back.'] else array['That''s a long way off.', 'Come back with a real offer.', 'I can''t take that home to my family.'] end);
  end if;
  return a[1 + abs(hashtext(p.id || coalesce(p_angle, '') || p_seed)) % array_length(a, 1)];
end $$;

create or replace function public.negotiate_resign(p_player text, p_years integer, p_per_year integer, p_role text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  p public.players; t public.player_traits; n public.negotiations; my_team text := public.my_coach_team(); cs int := public.setting_int('current_season');
  need int; ratio numeric; result text; cp int; cy int; low numeric; line text; ang text; first boolean; r1 int; r2 int; hag numeric;
begin
  if my_team is null then raise exception 'Only a team''s coach can negotiate'; end if;
  if not public.resign_is_open() then raise exception 'The re-signing window is closed'; end if;
  select * into p from public.players where id = p_player for update;
  if p.id is null or p.team_id is distinct from my_team or p.status <> 'active' then raise exception 'He isn''t on your team'; end if;
  if public.is_holdout(p.id) then raise exception 'He''s holding out. He won''t re-sign with you.'; end if;
  if exists (select 1 from public.contracts where player_id = p.id and status = 'active') then raise exception 'He''s already under contract'; end if;
  if p_years is null or p_years not between 1 and 3 then raise exception 'Deals are 1 to 3 years'; end if;
  if p_years > public.max_years(p) then raise exception 'He would pass the max age before that deal ends'; end if;
  if p_role is null or p_role not in ('starter', 'backup') then raise exception 'Pick a role'; end if;
  if p_per_year is null or p_per_year < 10000 then raise exception 'The minimum salary is $10K a year'; end if;
  if p_per_year::bigint * p_years > 1000000 then raise exception 'Contracts max out at $1M total'; end if;
  if public.team_cap_committed(my_team) + p_per_year > public.setting_int('cap_limit') then raise exception 'Not enough cap room for that offer'; end if;
  select * into t from public.player_traits where player_id = p.id;
  ang := public.resign_angle(p);

  select * into n from public.negotiations where player_id = p.id and kind = 'resign' and season = cs and status in ('open', 'agreed', 'walked');
  if n.status = 'walked' then raise exception 'He''s done negotiating. He''ll hit free agency.'; end if;
  if n.status = 'agreed' then raise exception 'You already have a deal. It''s waiting for the commissioner.'; end if;
  if n.id is null then
    insert into public.negotiations (player_id, team_id, season, patience, ask_per_year, ask_years)
    values (p.id, my_team, cs, greatest(2, coalesce(t.patience, 3) + case ang when 'family' then 1 when 'rival_call' then -1 else 0 end), public.resign_opener(p, my_team), public.preferred_years(p)) returning * into n;
    if public.wants_to_test_market(p) then
      line := case when p.mood = 'angry' then 'Nah, Coach. I''m not doing this again. I want out.' else 'Appreciate it, but I want to see what''s out there. Maybe we talk again in free agency.' end;
      update public.negotiations set status = 'walked', patience = 0, offer = jsonb_build_object('years', p_years, 'per_year', p_per_year, 'role', p_role),
        history = jsonb_build_array(jsonb_build_object('years', p_years, 'per_year', p_per_year, 'role', p_role, 'result', 'walked', 'line', line, 'at', now())) where id = n.id;
      perform public.log_event('talks_ended', p.id, my_team, format('%s won''t re-sign. He wants to test free agency.', p.name));
      return jsonb_build_object('result', 'walked', 'line', line, 'patience', 0, 'counter', null);
    end if;
  end if;

  first := jsonb_array_length(coalesce(n.history, '[]')) = 0;
  need := least(1000000 / p_years / 5000 * 5000, public.round5k(public.required_price(p, my_team, p_years, p_role) * (1 + coalesce(n.bump, 0))));   -- never more than a deal can be
  ratio := p_per_year::numeric / need; low := case when ang = 'respect' then 0.8 else 0.7 end;
  if ratio >= 1 or (n.counter is not null and (n.counter ->> 'years')::int = p_years and n.counter ->> 'role' = p_role and p_per_year >= (n.counter ->> 'per_year')::int)   -- he keeps his word on his own number
    or (first and ang in ('respect', 'rival_call') and ratio >= 0.95) then
    result := 'accepted';   -- a strong first offer closes these two early
  else
    n.patience := n.patience - case when ratio < low then 2 else 1 end;
    if ratio < low then n.bump := least(0.2, coalesce(n.bump, 0) + case when ang = 'respect' then 0.07 else 0.04 end); end if;   -- insulted: now he wants more
    if n.patience <= 0 then result := 'walked';
    elsif ratio >= 0.85 then
      result := 'countered'; hag := 1 + least(0.09, 0.03 * n.patience);   -- the fewer chances left, the closer to his real number
      cy := public.preferred_years(p);
      r1 := public.required_price(p, my_team, cy, p_role); r2 := public.required_price(p, my_team, p_years, p_role);
      if r2 <= r1 then cy := p_years; r1 := r2; end if;
      cp := least(1000000 / cy / 5000 * 5000, greatest(public.round5k(r1 * (1 + coalesce(n.bump, 0))), public.round5k(r1 * (1 + coalesce(n.bump, 0)) * hag)));
      if n.counter is not null and (n.counter ->> 'years')::int = cy and n.counter ->> 'role' = p_role then cp := least(cp, (n.counter ->> 'per_year')::int); end if;
    else result := 'rejected'; end if;
  end if;
  line := public.talk_line(p, ang, result, cp, cy, cs * 10 + jsonb_array_length(coalesce(n.history, '[]')));

  update public.negotiations set patience = n.patience, bump = n.bump,
    status = case result when 'accepted' then 'agreed' when 'walked' then 'walked' else 'open' end,
    offer = jsonb_build_object('years', p_years, 'per_year', p_per_year, 'role', p_role),
    counter = case when result = 'countered' then jsonb_build_object('years', cy, 'per_year', cp, 'role', p_role) end,
    history = coalesce(history, '[]') || jsonb_build_array(jsonb_build_object('years', p_years, 'per_year', p_per_year, 'role', p_role, 'result', result, 'line', line, 'at', now())), updated_at = now()
  where id = n.id;
  if result = 'accepted' then
    perform public.log_event('deal_agreed', p.id, my_team, format('%s agreed to re-sign: %s yr, %s a year (waiting for approval)', p.name, p_years, public.fmt_k(p_per_year)));
  elsif result = 'walked' then
    perform public.log_event('talks_ended', p.id, my_team, format('%s broke off talks and will test free agency', p.name));
  end if;
  return jsonb_build_object('result', result, 'line', line, 'patience', greatest(n.patience, 0), 'counter', case when result = 'countered' then jsonb_build_object('years', cy, 'per_year', cp, 'role', p_role) end);
end $$;

-- What a coach sees before he makes an offer. winner / crowd: how much of the price (percent) comes from winning and from having other stars.
create or replace function public.resign_quote(p_player text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare p public.players; b numeric := coalesce((select max(bump) from public.negotiations where player_id = p_player and kind = 'resign' and status = 'open' and season = public.setting_int('current_season')), 0);   -- lowballs already made him pricier
begin
  select * into p from public.players where id = p_player;
  if p.id is null or not (coalesce(p.team_id = public.my_team_id(), false) or public.is_commissioner() or public.is_site_owner()) then raise exception 'not allowed'; end if;
  return jsonb_build_object('ask', least(1000000, public.round5k(public.resign_opener(p, p.team_id) * (1 + b))), 'years', public.preferred_years(p), 'max_years', public.max_years(p), 'market', public.fair_price(p),
    'cap_room', public.setting_int('cap_limit') - public.team_cap_committed(p.team_id), 'rookies', public.rookie_reserve(p.team_id), 'angle', public.resign_angle(p),
    'winner', round(public.winner_raise(p, p.team_id) * 100), 'crowd', round(public.crowd_raise(p, p.team_id) * 100));
end $$;

-- A coach's whole re-signing list with real asking prices (only while the window is open).
create or replace function public.resign_board() returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'ask', public.resign_opener(p, p.team_id), 'years', public.preferred_years(p), 'angle', public.resign_angle(p))), '[]')
  from public.players p where p.team_id = public.my_team_id() and p.status = 'active' and public.setting_int('offseason_step') = 2
    and not exists (select 1 from public.contracts c where c.player_id = p.id and c.status = 'active') $$;

-- "Talks fell apart" only counts if there was a real offer. A joke offer is the same as letting him go.
create or replace function public.fa_left_how(p_player text, p_team text) returns text language plpgsql stable security definer set search_path to '' as $$
declare p public.players;
begin
  select * into p from public.players where id = p_player;
  if public.wants_to_test_market(p) then return 'walked'; end if;
  if exists (select 1 from public.negotiations g, jsonb_array_elements(coalesce(g.history, '[]')) h where g.player_id = p.id and g.team_id = p_team and g.kind = 'resign'
      and g.season = public.setting_int('current_season') and (h ->> 'per_year')::numeric >= 0.7 * g.ask_per_year) then return 'talks_failed'; end if;
  return 'let_go';
end $$;
drop function if exists public.negotiation_line(public.players, public.player_traits, text, int, int, text);   -- replaced by talk_line

revoke execute on function public.resign_opener(public.players, text), public.talk_line(public.players, text, text, int, int, int), public.negotiate_resign(text, int, int, text), public.resign_quote(text), public.resign_board(), public.fa_left_how(text, text) from public, anon, authenticated;
grant execute on function public.negotiate_resign(text, int, int, text), public.resign_quote(text), public.resign_board() to authenticated;
