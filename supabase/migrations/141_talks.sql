-- The talks themselves: a lot more things players say (they rotate, so he won't repeat himself), no starter/backup promise, and every offer he
-- turns down costs patience and raises his price. p_seed = season * 10 + how many offers came before this one.
create or replace function public.talk_line(p public.players, p_angle text, p_result text, p_counter integer, p_years integer, p_seed integer) returns text language plpgsql stable security definer set search_path to '' as $$
declare a text[] := '{}'; k text := public.fmt_k(p_counter); y text := case when p_years = 1 then '1 year' else p_years || ' years' end; star boolean := p.stars >= 4.5; t public.player_traits; sat boolean; co text; lead boolean; cu numeric;
begin
  select * into t from public.player_traits where player_id = p.id; select split_part(name, ' ', 1) into co from public.coaches where team_id = p.team_id;
  sat := public.playing_share(p) < 0.4 and p.stars >= 2.5 and coalesce(t.playing_time, 0) >= 0.3; cu := public.team_culture(p.team_id);
  if p_result = 'open' then   -- before the first offer
    a := case p_angle when 'market' then array['I''ll be honest, I want to see what''s out there.', 'I''m listening. But I''m listening to everybody.', 'You''re going to have to sell me on this one.'] when 'payday' then array['I outplayed my last deal. You know it and I know it.', 'Let''s talk about a real number this time.', 'I did my part. Your turn.']
      when 'bet_on_self' then array['Keep it short. I''m about to be worth a lot more.', 'One year. Let me show you.'] when 'security' then array['I just want to know where I''ll be for a while.', 'Give me years, Coach. I want to stop packing.'] when 'starter_promise' then array['I didn''t come here to watch.', 'I''m not built for the bench, Coach.', 'You know what I can do. You just never put me out there.']
      when 'spotlight' then array['People buy tickets to see me. Pay me like it.', 'I''m the face of this thing, right?'] when 'rival_call' then array['My phone''s been ringing. Just so you know.', 'Another team already called. Don''t wait on this.'] when 'thin_market' then array['Go find another one like me. I''ll wait.', 'Not many of us out there this year.']
      when 'run_it_back' then array['I''m not done winning here.', 'Same team, one more time. Let''s get it done.', 'We were good. Why break it up?'] when 'last_dance' then array['I don''t have many of these left. I want to spend it here.', 'One more run, Coach. Let''s do it right.'] when 'core' then array['I like this group. Keep us together.', 'Look at that locker room. I don''t want to leave it.']
      when 'coach' then array[format('I''d run through a wall for %s.', coalesce('Coach ' || co, 'this coach')), 'You believed in me. I don''t forget that.'] when 'family' then array['My family loves it here. Let''s make it work.', 'This is home, Coach.'] when 'respect' then array['Be straight with me and this goes fast.', 'Don''t play games with the first number.'] else array['Let''s just get this done.', 'No drama from me. What have you got?', 'I''m easy. Just be fair.'] end;
    if sat then a := array['I sat all year. You want me back? Show me.', 'You had me on the bench. Now you want to talk?'] || a; end if;
    return a[1 + (abs(hashtext(p.id || p_seed)) % array_length(a, 1))];
  elsif p_result = 'accepted' then
    a := case p_angle when 'family' then array['This is home. I''m staying.', 'Told you I wasn''t going anywhere.', 'My kids are going to be so happy.'] when 'run_it_back' then array['Let''s run it back.', 'We''ve got unfinished business.', 'Same jersey, same goal.'] when 'last_dance' then array['One last run. Let''s make it count.', 'That''s how I want to go out.'] when 'core' then array['The group stays together. That''s what I wanted.', 'Now go get the other guys signed too.'] when 'coach' then array['For you, Coach? Done.', 'You''ve always been fair to me. Deal.']
      when 'bet_on_self' then array['Deal. Watch what I do with it.', 'Good. Next time it''ll cost you.'] when 'payday' then array['That''s the number I was waiting on.', 'Now that''s respect. I''m in.', 'First thing I''m buying is my mom a house.'] when 'starter_promise' then array['Alright. But I''m coming for that spot.', 'Good. Now let me play.'] when 'rival_call' then array['I''ll call the other team and tell them no.', 'You moved first. I like that.'] when 'thin_market' then array['Smart. You weren''t finding another one.', 'Good call, Coach.']
      when 'security' then array['My family can breathe now. Thank you.', 'That''s peace of mind. Deal.'] when 'spotlight' then array['Build it around me and we''ll win.', 'My team. Let''s go.'] when 'market' then array['Alright. You just saved me a lot of phone calls.', 'I was ready to leave. You changed my mind.'] when 'respect' then array['Straight up. That''s all I wanted.', 'You didn''t play games with me. Deal.'] else '{}' end
      || array['Deal. Let''s get to work.', 'Works for me, Coach.', 'Sounds good. Where do I sign?', 'You''ve got yourself a deal.', 'That''ll do it. See you at camp.', 'Done. I didn''t want to leave anyway.'];
    if sat then a := array['That tells me you see it now. I''m in.', 'Okay. That makes up for last year.'] || a; end if;
  elsif p_result = 'walked' then
    a := case p_angle when 'market' then array['I''m going to go see what''s out there.', 'I gave you a shot. I''m hitting the market.'] when 'rival_call' then array['They called back with more. I''m gone.'] when 'respect' then array['You had your chance to be straight with me.'] when 'family' then array['This one hurts. I really wanted to stay.', 'I never thought I''d leave. But here we are.'] when 'spotlight' then array['Somebody out there will build around me.'] when 'last_dance' then array['I''ll take my last run somewhere else, then.'] when 'thin_market' then array['Good luck replacing me.'] when 'coach' then array['I wanted to do this for you, Coach. I can''t.'] when 'core' then array['Tell the guys I said bye.'] else '{}' end
      || (case when sat then array['You benched me, then you lowballed me. I''m out.'] else '{}' end)
      || (case when star then array['We''re done here. Plenty of teams will pay me.', 'I know what I''m worth. See you in free agency.', 'You''ll see me twice a year. Remember this.'] else array['I think it''s time for a fresh start.', 'We''re going in circles. I''m going to test the market.', 'That''s enough. Lose my number.', 'No hard feelings. I''m moving on.'] end);
  elsif p_result = 'countered' then
    a := case p_angle when 'payday' then array[format('I earned this one. %s a year for %s.', k, y), format('Close. But I said a raise. %s for %s.', k, y)] when 'bet_on_self' then array[format('Keep it short. %s a year for %s.', k, y)] when 'security' then array[format('I want to stop worrying about next year. %s for %s.', k, y)] when 'starter_promise' then array[format('If I''m going to sit, it costs you. %s a year for %s.', k, y)] when 'spotlight' then array[format('Pay me like the face of the team. %s for %s.', k, y)]
      when 'market' then array[format('Give me a reason not to leave. %s a year for %s.', k, y)] when 'rival_call' then array[format('Their number is higher. %s for %s and I hang up on them.', k, y)] when 'thin_market' then array[format('You know what others would pay. %s for %s.', k, y)] when 'run_it_back' then array[format('I want to win here again. %s for %s and I''m back.', k, y)] when 'last_dance' then array[format('Make my last run worth it. %s for %s.', k, y)] when 'core' then array[format('Keep the group together. %s for %s.', k, y)] when 'coach' then array[format('I''m trying to help you, Coach. %s for %s.', k, y)] when 'family' then array[format('Help me stay. %s a year for %s.', k, y)] else '{}' end
      || (case when sat then array[format('I''m still not over last season. %s for %s.', k, y)] else '{}' end)
      || array[format('We''re close. %s a year for %s.', k, y), format('Meet me at %s for %s.', k, y), format('Little more, Coach. %s for %s.', k, y), format('I can see it from here. %s a year for %s.', k, y), format('My agent says %s for %s. I say that''s fair.', k, y), format('Round it up to %s, %s, and I''ll sign today.', k, y), format('I like where this is going. %s for %s?', k, y)];
  else
    a := case p_angle when 'respect' then array['That''s disrespectful. Try again, for real this time.', 'I asked you to be straight with me.'] when 'rival_call' then array['The other team started higher than that.', 'I''d make more just picking up the other phone.'] when 'family' then array['I want to stay, but not for that.', 'You''re making it hard to call this home.'] when 'payday' then array['That''s not a raise. That''s an insult with a bow on it.'] when 'last_dance' then array['I''m old, not cheap.'] when 'thin_market' then array['Go ahead, look around. I''ll be here when you come back.'] when 'market' then array['That doesn''t make me want to stay.'] when 'spotlight' then array['That''s backup money. Do I look like a backup?'] when 'core' then array['You want the group together, or you want a discount?'] when 'coach' then array['Coach. Come on. You''re better than that.'] when 'starter_promise' then array['You sat me all year and that''s the offer?'] else '{}' end
      || (case when sat then array['So I sat, and now I''m supposed to be cheap too?'] else '{}' end) || (case when cu <= 0.35 then array['We lose every week and you want a discount?'] when cu >= 0.65 then array['We win because of guys like me. Pay us.'] else '{}' end)
      || (case when star then array['That''s not a number for a player like me.', 'You''re kidding, right?', 'Look at my film, then call me back.', 'Did you leave out a zero?', 'My agent just laughed out loud.'] else array['That''s a long way off.', 'Come back with a real offer.', 'I can''t take that home to my family.', 'I know I''m not a superstar, but come on.', 'Is that per game or per year?', 'I''ll pretend I didn''t hear that.'] end);
  end if;
  return a[1 + (abs(hashtext(p.id || coalesce(p_angle, '') || (p_seed / 10))) + p_seed % 10) % array_length(a, 1)];
end $$;

create or replace function public.negotiate_resign(p_player text, p_years integer, p_per_year integer, p_role text default null) returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  p public.players; n public.negotiations; my_team text := public.my_coach_team(); cs int := public.setting_int('current_season'); rl text; mx int;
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
  if p_per_year is null or p_per_year < 10000 then raise exception 'The minimum salary is $10K a year'; end if;
  if p_per_year::bigint * p_years > 1000000 then raise exception 'Contracts max out at $1M total'; end if;
  if public.team_cap_committed(my_team) + p_per_year > public.setting_int('cap_limit') then raise exception 'Not enough cap room for that offer'; end if;
  ang := public.resign_angle(p); rl := coalesce(p.depth, 'backup'); mx := public.resign_patience(p);

  select * into n from public.negotiations where player_id = p.id and kind = 'resign' and season = cs and status in ('open', 'agreed', 'walked');
  if n.status = 'walked' then raise exception 'He''s done negotiating. He''ll hit free agency.'; end if;
  if n.status = 'agreed' then raise exception 'You already have a deal. It''s waiting for the commissioner.'; end if;
  if n.id is null then
    insert into public.negotiations (player_id, team_id, season, patience, ask_per_year, ask_years)
    values (p.id, my_team, cs, mx, public.resign_opener(p, my_team), public.preferred_years(p)) returning * into n;
  end if;

  first := jsonb_array_length(coalesce(n.history, '[]')) = 0;
  need := least(1000000 / p_years / 5000 * 5000, public.round5k(public.required_price(p, my_team, p_years, rl) * (1 + coalesce(n.bump, 0))));   -- never more than a deal can be
  ratio := p_per_year::numeric / need; low := case when ang = 'respect' then 0.8 else 0.7 end;
  if ratio >= 1 or (n.counter is not null and (n.counter ->> 'years')::int = p_years and p_per_year >= (n.counter ->> 'per_year')::int)   -- he keeps his word on his own number
    or (first and ang in ('respect', 'rival_call') and ratio >= 0.95) then
    result := 'accepted';   -- a strong first offer closes these two early
  else
    n.patience := n.patience - case when ratio < low then 2 else 1 end;
    n.bump := least(0.25, coalesce(n.bump, 0) + case when ratio >= low then 0.03 when ang = 'respect' then 0.09 else 0.06 end);   -- every miss makes the next offer harder
    if n.patience <= 0 then result := 'walked';
    elsif ratio >= 0.85 then
      result := 'countered'; hag := 1 + least(0.09, 0.03 * n.patience);   -- the fewer chances left, the closer to his real number
      cy := public.preferred_years(p);
      r1 := public.required_price(p, my_team, cy, rl); r2 := public.required_price(p, my_team, p_years, rl);
      if r2 <= r1 then cy := p_years; r1 := r2; end if;
      cp := least(1000000 / cy / 5000 * 5000, public.round5k(r1 * (1 + n.bump) * hag));
      if n.counter is not null and (n.counter ->> 'years')::int = cy then cp := least(cp, (n.counter ->> 'per_year')::int); end if;   -- his own number never goes up
    else result := 'rejected'; end if;
  end if;
  line := public.talk_line(p, ang, result, cp, cy, cs * 10 + least(9, jsonb_array_length(coalesce(n.history, '[]'))));
  if result in ('countered', 'rejected') and n.patience = 1 then
    line := line || ' ' || (array['One more like that and I''m gone.', 'I''m about done talking.', 'Last chance, Coach.', 'Don''t make me say no again.'])[1 + abs(hashtext(p.id || cs)) % 4]; end if;

  update public.negotiations set patience = greatest(n.patience, 0), bump = n.bump,
    status = case result when 'accepted' then 'agreed' when 'walked' then 'walked' else 'open' end,
    offer = jsonb_build_object('years', p_years, 'per_year', p_per_year, 'role', rl),
    counter = case when result = 'countered' then jsonb_build_object('years', cy, 'per_year', cp) end,
    history = coalesce(history, '[]') || jsonb_build_array(jsonb_build_object('years', p_years, 'per_year', p_per_year, 'result', result, 'line', line, 'at', now())), updated_at = now()
  where id = n.id;
  if result = 'accepted' then
    perform public.log_event('deal_agreed', p.id, my_team, format('%s agreed to re-sign: %s yr, %s a year (waiting for approval)', p.name, p_years, public.fmt_k(p_per_year)));
  elsif result = 'walked' then
    perform public.log_event('talks_ended', p.id, my_team, format('%s broke off talks and will test free agency', p.name));
  end if;
  return jsonb_build_object('result', result, 'line', line, 'patience', greatest(n.patience, 0), 'patience_max', mx, 'team', case when result = 'accepted' then public.stay_score(p) else public.team_interest(p) end,
    'counter', case when result = 'countered' then jsonb_build_object('years', cy, 'per_year', cp) end);
end $$;

-- What a coach sees in talks. asks: his number for 1, 2 and 3 years right now, so the offer meter can move with the money.
create or replace function public.resign_quote(p_player text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare p public.players; n public.negotiations; b numeric; r numeric; ask int; yr int; mx int; cs int := public.setting_int('current_season'); ra public.resign_angles;
begin
  select * into p from public.players where id = p_player;
  if p.id is null or not (coalesce(p.team_id = public.my_team_id(), false) or public.is_commissioner() or public.is_site_owner()) then raise exception 'not allowed'; end if;
  select * into n from public.negotiations where player_id = p.id and kind = 'resign' and season = cs and status in ('open', 'agreed', 'walked') order by id desc limit 1;
  select * into ra from public.resign_angles where player_id = p.id and season = cs;
  b := coalesce(n.bump, 0); yr := public.preferred_years(p); ask := public.resign_opener(p, p.team_id); mx := public.resign_patience(p);
  r := ask::numeric / nullif(public.required_price(p, p.team_id, yr, null), 0) * (1 + b);
  return jsonb_build_object('ask', least(1000000, public.round5k(ask * (1 + b))), 'years', yr, 'max_years', public.max_years(p), 'market', public.fair_price(p),
    'cap_room', public.setting_int('cap_limit') - public.team_cap_committed(p.team_id), 'rookies', public.rookie_reserve(p.team_id), 'angle', ra.angle,
    'asks', (select jsonb_agg(least(1000000 / y / 5000 * 5000, public.round5k(public.required_price(p, p.team_id, y, null) * r)) order by y) from generate_series(1, 3) y),
    'team', public.team_interest(p), 'patience', coalesce(n.patience, mx), 'patience_max', greatest(mx, coalesce(n.patience, 0)),
    'why', coalesce(ra.why, public.stay_calc(p) -> 'why'), 'prices', public.price_reasons(p, p.team_id, b), 'open_line', public.talk_line(p, ra.angle, 'open', null, null, cs * 10));
end $$;

create or replace function public.resign_board() returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'ask', public.resign_opener(p, p.team_id), 'years', public.preferred_years(p), 'angle', public.resign_angle(p), 'stay', public.team_interest(p), 'holdout', public.is_holdout(p.id))), '[]')
  from public.players p where p.team_id = public.my_team_id() and p.status = 'active' and public.setting_int('offseason_step') = 2
    and not exists (select 1 from public.contracts c where c.player_id = p.id and c.status = 'active') $$;

create or replace function public.fa_quote(p_player text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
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
    'type', (select archetype from public.player_traits where player_id = p.id), 'favorite_team', (select favorite_team from public.player_traits where player_id = p.id),
    'grudge', case when my_team is not null then public.fa_grudge(p, my_team) end,
    'grudge_line', case when my_team is not null and public.fa_grudge(p, my_team) = 0 then public.fa_grudge_line(p, my_team) end,
    'interest', (select count(*) from public.fa_offers where player_id = p.id and status = 'open'),
    'mine', case when o.id is not null then jsonb_build_object('years', o.years, 'per_year', o.per_year) end);
end $$;

-- Who starts: the best players do. A promise in a contract doesn't jump anyone ahead anymore (it only breaks ties).
create or replace function public.place_depth(p_team text, p_position text) returns void language plpgsql security definer set search_path to '' as $$
declare n_start int; r record; i int := 0;
begin
  select starters into n_start from public.roster_template where position = p_position;
  for r in select p.id, public.is_holdout(p.id) as hold from public.players p
           left join public.contracts c on c.player_id = p.id and c.status = 'active'
           where p.team_id = p_team and p.position = p_position and p.status = 'active'
           order by public.is_holdout(p.id) asc, p.stars desc nulls last, (c.role = 'starter') desc nulls last, p.age asc nulls last loop
    i := i + 1;
    update public.players set depth = case when not r.hold and i <= coalesce(n_start, 1) then 'starter' else 'backup' end,
      slot = case when not r.hold and i <= coalesce(n_start, 1) then i else greatest(1, i - coalesce(n_start, 1)) end where id = r.id;
  end loop;
end $$;

-- The bench: a good player who cares about playing time gets angrier the longer he sits. One who mostly wants to win can live with it on a winner.
do $do$
declare d text := pg_get_functiondef('public.mood_calc(text,jsonb)'::regprocedure); a text; b text;
begin
  a := $q$    term := case when t.archetype = 'starter_only' and p.stars >= 2.5 then -1.3
                 when t.archetype = 'diva' and p.stars >= 3.5 then -1.0
                 when t.archetype = 'prove_it' then -0.7
                 when p.stars >= 3.5 then -1.5 * coalesce(t.playing_time, 0.3) else 0 end;$q$;
  b := $q$    term := case when t.archetype = 'starter_only' and p.stars >= 2.5 then -1.0 when t.archetype = 'diva' and p.stars >= 3.5 then -0.7 when t.archetype = 'prove_it' then -0.6 else 0 end
      - case when p.stars >= 3.5 then 4.2 when p.stars >= 3 then 1.4 else 0 end * coalesce(t.playing_time, 0.3) * (0.45 + 0.55 * (1 - public.playing_share(p)));   -- the longer he sits, the worse it gets
    if q >= 0.35 and coalesce(t.legacy, 0.33) > coalesce(t.playing_time, 0.33) then term := term * 0.5; end if;   -- he just wants to win$q$;
  if (length(d) - length(replace(d, a, ''))) <> length(a) then raise exception 'mood marker not found'; end if;
  d := replace(d, a, b); a := $q$else 'Wants more snaps' end$q$;
  if (length(d) - length(replace(d, a, ''))) <> length(a) then raise exception 'mood text marker not found'; end if;
  execute replace(d, a, $q$else case when p.stars >= 3 and term <= -1.4 then 'Furious about sitting on the bench' else 'Wants more snaps' end end$q$);
end $do$;

revoke execute on function public.playing_share(public.players), public.fa_pester(text, text), public.resign_patience(public.players), public.team_interest(public.players), public.price_reasons(public.players, text, numeric), public.join_interest(public.players, text),
  public.talk_line(public.players, text, text, integer, integer, integer), public.required_price(public.players, text, integer, text), public.stay_calc(public.players), public.set_resign_angles(), public.place_depth(text, text) from public, anon, authenticated;
do $do$ begin
  if (select value #>> '{}' from public.league_settings where key = 'phase') = 'offseason' and public.setting_int('offseason_step') = 2 then perform public.set_resign_angles(); end if;   -- the window is open right now: use the new answers
end $do$;
