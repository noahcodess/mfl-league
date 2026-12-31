-- The inbox, part 2: the messages coaches should have been getting all along. Your week, playoffs, champions, schedule, trades, free agency (outbid, signed, missed), deals approved or not, re-signing, retirements and growth, injuries, kickoff times, the calendar, awards, the draft, and a welcome.
create or replace function public.et(p_at timestamptz) returns text language sql stable set search_path to '' as $$ select to_char(p_at at time zone 'America/New_York', 'Dy, Mon FMDD "at" FMHH12:MI AM') || ' ET' $$;
create or replace function public.nth(n int) returns text language sql immutable set search_path to '' as $$ select n || case when n % 100 between 11 and 13 then 'th' else coalesce((array['st', 'nd', 'rd'])[nullif(n % 10, 0)], 'th') end $$;
-- "A", "A and B", "A, B and C", "A, B, C and 4 more"
create or replace function public.list_of(p text[], p_max int default 6) returns text language sql immutable set search_path to '' as $$
  select case when n = 0 then '' when n = 1 then p[1] when n > p_max then array_to_string(p[1:p_max - 1], ', ') || format(' and %s more', n - p_max + 1) else array_to_string(p[1:n - 1], ', ') || ' and ' || p[n] end from (select coalesce(array_length(p, 1), 0) n) x $$;

-- A team's record, its last game, and who's hurt, in plain sentences.
create or replace function public.week_words(p_team text, p_season int, p_week int) returns text language plpgsql stable security definer set search_path to '' as $$
declare g public.games; us int; them int; foe text; w int; l int; hurt text[]; out text := '';
begin
  select * into g from public.games where season = p_season and week = p_week - 1 and status = 'final' and kind <> 'preseason' and p_team in (home_team, away_team) order by id desc limit 1;
  select wins, losses into w, l from public.team_seasons where team_id = p_team and season = p_season;
  if g.id is not null then
    us := case when g.home_team = p_team then g.home_score else g.away_score end; them := case when g.home_team = p_team then g.away_score else g.home_score end; foe := public.nick(case when g.home_team = p_team then g.away_team else g.home_team end);
    out := format('We %s the %s %s-%s%s. ', case when us > them then 'beat' else 'lost to' end, foe, greatest(us, them), least(us, them), case when g.kind = 'regular' then format(', so we''re %s-%s', coalesce(w, 0), coalesce(l, 0)) else '' end);
  end if;
  select array_agg(format('%s (%s%s)', p.name, lower(i.label), case when i.return_week >= 99 then ', done for the season' when i.return_week > p_week + 1 then ', back in Week ' || i.return_week else ', back next week' end) order by p.stars desc) into hurt
    from public.player_injuries i join public.players p on p.id = i.player_id where i.season = p_season and p.team_id = p_team and i.return_week > p_week and i.weeks > 0;
  return out || case when hurt is null then '' else format('Out this week: %s. ', public.list_of(hurt, 5)) end;
end $$;

create or replace function public.mail_week(p_week int) returns void language plpgsql security definer set search_path to '' as $$
declare s int := public.setting_int('current_season'); g record; me text; foe text; home boolean; w int; l int;
begin
  if p_week > 12 then return; end if;   -- after Week 12 it's set_playoff_field
  for g in select x.*, t.id me from public.games x join public.teams t on t.id in (x.home_team, x.away_team) where x.season = s and x.week = p_week and x.kind = 'regular' and public.has_coach(t.id) loop
    me := g.me; home := g.home_team = me; foe := case when home then g.away_team else g.home_team end; w := null; l := null; select wins, losses into w, l from public.team_seasons where team_id = foe and season = s;
    perform public.mail(me, 'week', 'staff:assistant', format('Week %s: %s', p_week, case when home then format('the %s come to us', public.nick(foe)) else format('we''re at the %s', public.nick(foe)) end),
      trim(public.week_words(me, s, p_week) || case when p_week > 1 then format('The %s are %s-%s. ', public.nick(foe), coalesce(w, 0), coalesce(l, 0)) else '' end || case when g.starts_at is null then 'No kickoff time yet.' else 'Kickoff is ' || public.et(g.starts_at) || '.' end),
      jsonb_build_object('week', p_week, 'game', g.id, 'team', foe), 'week');
  end loop;
end $$;

-- After Week 12 the site sends the playoff field (its tiebreakers live there). That decides the first 8 picks of the next draft, and everybody hears where they stand.
create or replace function public.set_playoff_field(p_seeds jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare s int := public.setting_int('current_season'); tm record; seed int;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if public.setting_int('current_week') <> 13 or (select value #>> '{}' from public.league_settings where key = 'phase') <> 'regular_season' then raise exception 'The playoff field is set after Week 12'; end if;
  if (select count(*) from jsonb_each(p_seeds) e, jsonb_array_elements_text(e.value) x join public.teams t on t.id = x) <> 8 then raise exception 'The playoff field needs 8 teams'; end if;
  if exists (select 1 from public.league_settings where key = 'playoff_field' and (value ->> 'season')::int = s) then return jsonb_build_object('ok', true); end if;
  insert into public.league_settings (key, value) values ('playoff_field', jsonb_build_object('season', s, 'seeds', p_seeds)) on conflict (key) do update set value = excluded.value;
  for tm in select t.id, t.conference from public.teams t where public.has_coach(t.id) loop
    seed := (select x.n from jsonb_array_elements_text(p_seeds -> tm.conference) with ordinality x(t, n) where x.t = tm.id);
    if seed is not null then perform public.mail(tm.id, 'week', 'staff:assistant', 'We''re in the playoffs', format('%sThat makes us the %s seed in the %s. The award ceremony comes first, then the Quarterfinals.', public.week_words(tm.id, s, 13), public.nth(seed), tm.conference), jsonb_build_object('week', 13), 'week');
    else perform public.mail(tm.id, 'week', 'staff:assistant', 'That''s it for our season', format('%sThat''s not enough for the playoffs.%s', public.week_words(tm.id, s, 13), public.pick_words(tm.id, s + 1)), jsonb_build_object('week', 13), 'week'); end if;
  end loop;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.set_playoff_field(jsonb) from public, anon; grant execute on function public.set_playoff_field(jsonb) to authenticated;

-- " Our picks in the next draft: No. 3, No. 19 and No. 35." Only the ones that are decided.
create or replace function public.pick_words(p_team text, p_season int) returns text language sql stable security definer set search_path to '' as $$
  select coalesce(format(E'\n\nPicks we know so far for the Season %s draft: ', p_season) || public.list_of(array_agg(format('No. %s%s', (k.round - 1) * 16 + o.slot, case when o.team_id <> p_team then format(' (from the %s)', public.nick(o.team_id)) else '' end) order by k.round, o.slot), 9) || '.', '')
  from public.picks k join public.teams t on upper(t.code) = upper(k.original_code) join lateral public.draft_order_known(p_season) o on o.team_id = t.id where k.owner_id = p_team and k.season = p_season having count(*) > 0 $$;

create or replace function public.mail_playoffs(p_week int) returns void language plpgsql security definer set search_path to '' as $$
declare s int := public.setting_int('current_season'); g record; foe text; rnd text := case p_week when 14 then 'Quarterfinals' when 15 then 'Semifinals' else 'Craft Bowl' end;
begin
  for g in select x.*, t.id me from public.games x join public.teams t on t.id in (x.home_team, x.away_team) where x.season = s and x.week = p_week and x.kind <> 'preseason' and public.has_coach(t.id) loop
    foe := case when g.home_team = g.me then g.away_team else g.home_team end;
    perform public.mail(g.me, 'week', 'staff:assistant', case when p_week = 16 then format('We''re playing the %s for the Craft Bowl', public.nick(foe)) else format('%s: the %s, %s', rnd, public.nick(foe), case when g.home_team = g.me then 'at home' else 'on the road' end) end,
      trim(public.week_words(g.me, s, p_week) || case when p_week = 16 then 'One more win.' else 'Lose and we''re done, so set your lineup.' end), jsonb_build_object('week', p_week, 'game', g.id, 'team', foe), 'week');
  end loop;
  for g in select t.id me from public.games x join public.teams t on t.id in (x.home_team, x.away_team) where x.season = s and x.week = p_week - 1 and x.kind in ('quarterfinal', 'semifinal') and public.has_coach(t.id)
      and not exists (select 1 from public.games y where y.season = s and y.week = p_week and t.id in (y.home_team, y.away_team)) loop
    perform public.mail(g.me, 'week', 'staff:assistant', 'Our season is over', trim(public.week_words(g.me, s, p_week)) || ' Good run, though. Our draft pick gets its number after the Craft Bowl.', jsonb_build_object('week', p_week), 'week');
  end loop;
end $$;

create or replace function public.mail_champion(p_season int, p_champ text, p_loser text, p_score text) returns void language plpgsql security definer set search_path to '' as $$
declare t record; w text;
begin
  perform public.mail('all', 'season', 'league', format('The %s won the Craft Bowl', public.nick(p_champ)), format('They beat the %s %s, and Season %s is in the history books.', public.nick(p_loser), p_score, p_season), jsonb_build_object('season', p_season, 'team', p_champ, 'skip', jsonb_build_array(p_champ)));
  perform public.mail(p_champ, 'season', 'staff:assistant', 'We won the Craft Bowl', format('%s over the %s. Enjoy this one, Coach. Season %s is ours forever.', p_score, public.nick(p_loser), p_season), jsonb_build_object('season', p_season, 'team', p_champ));
  for t in select id from public.teams where public.has_coach(id) loop
    w := ltrim(public.pick_words(t.id, p_season + 1), E'\n'); if w <> '' then perform public.mail(t.id, 'draft', 'staff:scout', format('The Season %s draft order is set', p_season + 1), replace(w, 'Picks we know so far for', 'What we have in'), jsonb_build_object('season', p_season + 1), 'picks'); end if;
  end loop;
end $$;

create or replace function public.mail_schedule(p_season int) returns void language plpgsql security definer set search_path to '' as $$
declare g record;
begin
  for g in select x.*, t.id me from public.games x join public.teams t on t.id in (x.home_team, x.away_team) where x.season = p_season and x.week = 1 and x.kind = 'regular' and public.has_coach(t.id) loop
    perform public.mail(g.me, 'schedule', 'staff:assistant', format('The Season %s schedule is out', p_season), format('We open %s the %s, and finish %s. All 12 games are on My Team.', case when g.home_team = g.me then 'at home against' else 'at' end, public.nick(case when g.home_team = g.me then g.away_team else g.home_team end),
      (select case when y.home_team = g.me then 'at home against the ' || public.nick(y.away_team) else 'at the ' || public.nick(y.home_team) end from public.games y where y.season = p_season and y.week = 12 and y.kind = 'regular' and g.me in (y.home_team, y.away_team) limit 1)), jsonb_build_object('season', p_season), 'schedule-' || p_season);
  end loop;
end $$;

create or replace function public.mail_trade(p_trade bigint, p_by text, p_give text, p_get text) returns void language plpgsql security definer set search_path to '' as $$
declare t public.trades; a text; b text;
begin
  select * into t from public.trades where id = p_trade; a := public.nick(t.from_team); b := public.nick(t.to_team);
  if p_by = 'coach' then perform public.mail(t.from_team, 'trade_accepted', 'coach:' || t.to_team, 'You''ve got a deal', format('You get %s. We get %s. Pleasure doing business.', p_get, p_give), jsonb_build_object('trade', t.id));
  elsif p_by = 'commissioner' then
    perform public.mail(t.from_team, 'trade_accepted', 'commish', format('Your trade with the %s went through', b), format('You get %s. They get %s.', p_get, p_give), jsonb_build_object('trade', t.id));
    perform public.mail(t.to_team, 'trade_accepted', 'commish', format('Your trade with the %s went through', a), format('You get %s. They get %s.', p_give, p_get), jsonb_build_object('trade', t.id));
  end if;
  perform public.mail('all', 'trade_done', 'league', format('The %s and %s made a trade', a, b), format(E'%s get: %s\n%s get: %s', b, p_give, a, p_get), jsonb_build_object('trade', t.id, 'team', t.from_team, 'other', t.to_team, 'skip', jsonb_build_array(t.from_team, t.to_team)));
end $$;

create or replace function public.mail_welcome(p_team text, p_name text, p_user uuid) returns void language plpgsql security definer set search_path to '' as $$
begin
  insert into public.inbox_reads (user_id, last_read_id) select p_user, coalesce(max(id), 0) from public.inbox having p_user is not null on conflict (user_id) do nothing;   -- old news isn't new to him
  perform public.mail('all', 'coach_joined', 'league', format('Coach %s is taking over the %s', p_name, public.nick(p_team)), 'He''s in. Go easy on him. Or don''t.', jsonb_build_object('team', p_team, 'skip', jsonb_build_array(p_team)));
  insert into public.inbox (team_id, to_commish, to_all, kind, title, body, data) values (p_team, false, false, 'welcome', format('Welcome, Coach %s', p_name),
    E'I''m your assistant. I''ll tell you who we play, who''s hurt and who''s unhappy.\n\nStart with My Team. That''s your roster, your contracts and your draft picks. Other coaches will write you here when they want one of your guys, so check in once in a while.', jsonb_build_object('from', 'staff:assistant', 'team', p_team));
end $$;
do $$ declare f text; begin foreach f in array array['et(timestamptz)', 'week_words(text, int, int)', 'mail_week(int)', 'pick_words(text, int)', 'mail_playoffs(int)', 'mail_champion(int, text, text, text)', 'mail_schedule(int)', 'mail_trade(bigint, text, text, text)', 'mail_welcome(text, text, uuid)'] loop
  execute format('revoke all on function public.%s from public, anon, authenticated', f); end loop; end $$;
