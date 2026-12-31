-- The inbox, part 3: free agency, deals, re-signing, Birthday & Farewell, the draft, injuries, kickoff times, the calendar and awards.
alter table public.fa_offers add column if not exists led boolean, add column if not exists told boolean;   -- led: this bid was on top. told: its coach already heard how it ended
update public.fa_offers set told = true where status <> 'open' and told is null;

-- Somebody passed a coach's bid: his agent writes once each time the lead is lost, never for a bid that wasn't leading. p_skip: the coach who just bid (his screen already shows it).
create or replace function public.mail_outbid(p_player text, p_skip text default null) returns void language plpgsql security definer set search_path to '' as $$
declare p public.players; o record; top record;
begin
  select * into p from public.players where id = p_player;
  for o in select x.*, row_number() over (order by x.per_year::numeric / nullif(public.required_price(p, x.team_id, x.years, x.role), 0) desc, x.per_year desc) r from public.fa_offers x where x.player_id = p_player and x.status = 'open' order by r loop
    if o.r = 1 then top := o; end if;
    continue when o.by_coach is not true;
    if o.r = 1 then update public.fa_offers set led = true where id = o.id and led is not true;
    elsif o.led then
      update public.fa_offers set led = false where id = o.id;
      if o.team_id is distinct from p_skip then perform public.mail(o.team_id, 'fa', 'agent:' || p.id, format('%s has a better offer', p.name), format('The %s just came in at %s. He likes theirs more than your %s. Can you do better?', public.nick(top.team_id), public.fa_deal_text(top.years, top.per_year), public.fa_deal_text(o.years, o.per_year)),
        jsonb_build_object('player', p.id, 'team', top.team_id), 'bid-' || p.id); end if;
    end if;
  end loop;
end $$;

-- A round ended: one message with how all his bids came out.
create or replace function public.mail_round(p_round int) returns void language plpgsql security definer set search_path to '' as $$
declare t record; got text[]; lost text[]; wait text[]; one text;
begin
  for t in select distinct team_id from public.fa_offers where by_coach and (told is not true or status = 'open') and public.has_coach(team_id) loop
    select array_agg(format('%s (%s)', p.name, public.fa_deal_text(o.years, o.per_year)) order by p.stars desc) filter (where o.status = 'won'), max(p.name) filter (where o.status = 'won'),
      array_agg(format('%s went to the %s', p.name, coalesce((select public.nick(w.team_id) from public.fa_offers w where w.player_id = p.id and w.status = 'won' order by w.id desc limit 1), 'market')) order by p.stars desc) filter (where o.status = 'lost'),
      array_agg(p.name order by p.stars desc) filter (where o.status = 'open') into got, one, lost, wait
      from public.fa_offers o join public.players p on p.id = o.player_id where o.team_id = t.team_id and o.by_coach and o.told is not true;
    continue when got is null and lost is null and wait is null;
    perform public.mail(t.team_id, 'fa', 'staff:assistant', case when array_length(got, 1) = 1 then format('We got %s', one) when got is not null then format('We got %s guys in round %s', array_length(got, 1), p_round) else format('Nobody signed with us in round %s', p_round) end,
      concat_ws(E'\n', 'Said yes: ' || array_to_string(got, ', ') || '. The commissioner still has to sign off.', 'Missed: ' || array_to_string(lost, ', ') || '.', 'Still thinking about it: ' || array_to_string(wait, ', ') || '.'), jsonb_build_object('round', p_round), 'round');
    update public.fa_offers set told = true where team_id = t.team_id and by_coach and status <> 'open';
    delete from public.inbox where team_id = t.team_id and data ->> 'key' like 'bid-%';   -- those are settled
  end loop;
end $$;

-- Deals waiting on the commissioner: one message that stays up to date, and goes away when there's nothing left.
create or replace function public.mail_deals() returns void language plpgsql security definer set search_path to '' as $$
declare l text[];
begin
  select array_agg(format('%s and the %s (%s)', p.name, public.nick(n.team_id), public.fa_deal_text((n.offer ->> 'years')::int, (n.offer ->> 'per_year')::int)) order by n.id) into l from public.negotiations n join public.players p on p.id = n.player_id where n.status = 'agreed';
  if l is null then delete from public.inbox where to_commish and data ->> 'key' = 'deals'; return; end if;
  perform public.mail('commish', 'deal', 'league', case when array_length(l, 1) = 1 then 'A deal needs your okay' else format('%s deals need your okay', array_length(l, 1)) end, array_to_string(l, E'\n'), '{}', 'deals');
end $$;
create or replace function public.trg_mail_deal() returns trigger language plpgsql security definer set search_path to '' as $$
declare nm text;
begin
  if new.status is not distinct from old.status then return null; end if;
  if 'agreed' in (new.status, old.status) then perform public.mail_deals(); end if;
  if old.status = 'agreed' and new.status in ('approved', 'denied') then
    select name into nm from public.players where id = new.player_id;
    if new.status = 'approved' then perform public.mail(new.team_id, 'deal', 'player:' || new.player_id, case when new.kind = 'free_agency' then 'Signed. See you at practice' else 'I''m back' end, format('It''s official: %s. Let''s get to work.', public.fa_deal_text((new.offer ->> 'years')::int, (new.offer ->> 'per_year')::int)), jsonb_build_object('player', new.player_id));
    else perform public.mail(new.team_id, 'deal', 'commish', format('I said no to %s''s deal', nm), coalesce(nullif(trim(new.review_note), '') || ' ', '') || case when new.kind = 'free_agency' then 'He''s back on the market.' else 'He still needs a contract, so you can make him another offer.' end, jsonb_build_object('player', new.player_id)); end if;
  end if;
  return null;
end $$;
drop trigger if exists mail_deal on public.negotiations; create trigger mail_deal after update of status on public.negotiations for each row execute function public.trg_mail_deal();

-- The league moved to a new part of the year.
create or replace function public.trg_mail_step() returns trigger language plpgsql security definer set search_path to '' as $$
declare st int; t record; l text[]; s int := public.setting_int('current_season'); closes timestamptz;
begin
  if new.value is not distinct from old.value then return null; end if;
  if new.key = 'phase' then if new.value #>> '{}' = 'regular_season' then perform public.mail_week(1); end if; return null; end if;
  st := (new.value #>> '{}')::int; if st <= (old.value #>> '{}')::int then return null; end if;   -- going back a step isn't news
  if st = 2 then
    closes := public.resign_closes_at();
    for t in select id from public.teams where public.has_coach(id) loop
      select array_agg(format('%s %s (%s★)', p.position, p.name, p.stars) order by p.stars desc, p.name) into l from public.players p where p.team_id = t.id and p.status = 'active' and not exists (select 1 from public.contracts c where c.player_id = p.id and c.status = 'active');
      perform public.mail(t.id, 'resign', 'staff:assistant', case when l is null then 'Nobody needs a new deal this year' when array_length(l, 1) = 1 then 'One of our guys needs a new deal' else format('%s of our guys need new deals', array_length(l, 1)) end,
        case when l is null then 'Everybody''s under contract. We can sit this part out.' else format('%s. Anybody we don''t sign hits free agency.%s', public.list_of(l, 6), coalesce(' The window closes ' || public.et(closes) || '.', '')) end, '{}', 'resign');
    end loop;
  elsif st = 3 then
    select array_agg(format('%s %s (%s★)', x.position, x.name, x.stars)) into l from (select * from public.players where status = 'free_agent' order by stars desc, name limit 4) x;
    perform public.mail('all', 'fa', 'league', 'Free agency is open', format('The biggest names out there: %s. They pick when each round ends.', public.list_of(l, 4)), jsonb_build_object('season', s), 'fa-open');
  end if;
  return null;
end $$;
drop trigger if exists mail_step on public.league_settings; create trigger mail_step after update on public.league_settings for each row when (new.key in ('offseason_step', 'phase')) execute function public.trg_mail_step();

create or replace function public.mail_birthday(p_season int) returns void language plpgsql security definer set search_path to '' as $$
declare t record; gone text[]; up text[]; down text[];
begin
  for t in select id from public.teams where public.has_coach(id) loop
    select array_agg(p.name order by p.stars desc) into gone from public.league_events e join public.players p on p.id = e.player_id where e.season = p_season and e.kind = 'retired' and e.team_id = t.id;
    select array_agg(format('%s (%s★ now)', p.name, p.stars) order by p.stars desc) filter (where e.kind = 'developed'), array_agg(format('%s (%s★ now)', p.name, p.stars) order by p.stars desc) filter (where e.kind = 'regressed') into up, down
      from public.league_events e join public.players p on p.id = e.player_id where e.season = p_season and e.kind in ('developed', 'regressed') and p.team_id = t.id;
    perform public.mail(t.id, 'birthday', 'staff:assistant', case when gone is null then 'Nobody retired on us' when array_length(gone, 1) = 1 then format('%s is retiring', gone[1]) else format('%s of our guys are retiring', array_length(gone, 1)) end,
      coalesce(nullif(concat_ws(E'\n', 'Retiring: ' || public.list_of(gone, 9) || '.', 'Got better: ' || public.list_of(up, 9) || '.', 'Slowed down: ' || public.list_of(down, 9) || '.'), ''), 'Everybody came back about the same.'), jsonb_build_object('season', p_season), 'birthday');
  end loop;
end $$;

create or replace function public.mail_draft(p_season int) returns void language plpgsql security definer set search_path to '' as $$
declare t record; l text[];
begin
  for t in select id from public.teams where public.has_coach(id) loop
    select array_agg(format('No. %s: %s %s (%s★%s)', d.pick_no, p.position, p.name, p.stars, coalesce(', graded ' || d.grade, '')) order by d.pick_no) into l from public.draft_selections d join public.players p on p.id = d.player_id where d.season = p_season and d.team_id = t.id and d.status = 'approved';
    continue when l is null;
    perform public.mail(t.id, 'draft', 'staff:scout', format('Our Season %s draft class', p_season), array_to_string(l, E'\n') || E'\n\nThey''re on the roster now. Undrafted guys are free agents.', jsonb_build_object('season', p_season), 'picks');
  end loop;
end $$;

create or replace function public.mail_hurt(p_game bigint) returns void language plpgsql security definer set search_path to '' as $$
declare t record;
begin
  for t in select i.team_id, count(*) n, max(p.name) nm, max(i.weeks) w, string_agg(format('%s %s: %s, %s.', p.position, p.name, lower(i.label), case when i.weeks >= 99 then 'done for the season' else format('out %s week%s', i.weeks, case when i.weeks = 1 then '' else 's' end) end), E'\n' order by i.weeks desc) body
      from public.player_injuries i join public.players p on p.id = i.player_id where i.game_id = p_game and i.weeks > 0 group by i.team_id loop
    perform public.mail(t.team_id, 'injury', 'staff:trainer', case when t.n = 1 then case when t.w >= 99 then format('%s is done for the season', t.nm) else format('%s is going to miss some time', t.nm) end else format('%s guys got hurt', t.n) end, t.body, jsonb_build_object('game', p_game), 'hurt-' || p_game);
  end loop;
end $$;

create or replace function public.mail_kickoff(p_game bigint) returns void language plpgsql security definer set search_path to '' as $$
declare g public.games; x record;
begin
  select * into g from public.games where id = p_game; if g.starts_at is null then return; end if;
  for x in select * from (values (g.home_team, g.away_team, true), (g.away_team, g.home_team, false)) v(me, foe, home) loop
    perform public.mail(x.me, 'kickoff', 'league', format('%s the %s: %s', case when x.home then 'You host' else 'You''re at' end, public.nick(x.foe), public.et(g.starts_at)), 'Be on the site around then if you want to call the big plays.', jsonb_build_object('game', g.id, 'team', x.foe), 'kick-' || p_game);
  end loop;
end $$;

-- Dates the commissioner sets within 20 minutes of each other go out as one message.
create or replace function public.mail_calendar(p_label text, p_at timestamptz) returns void language plpgsql security definer set search_path to '' as $$
declare was jsonb; items jsonb; n int;
begin
  select data -> 'items' into was from public.inbox where to_all and data ->> 'key' = 'calendar' and created_at > now() - interval '20 minutes' order by id desc limit 1;
  items := (coalesce(was, '{}') - p_label) || case when p_at is null then '{}'::jsonb else jsonb_build_object(p_label, p_at) end; n := (select count(*) from jsonb_object_keys(items));
  if n = 0 then delete from public.inbox where to_all and data ->> 'key' = 'calendar' and created_at > now() - interval '20 minutes'; return; end if;
  perform public.mail('all', 'calendar', 'league', case when n = 1 then format('%s is set', (select k from jsonb_object_keys(items) k)) else format('%s new dates on the calendar', n) end,
    (select string_agg(format('%s: %s', e.key, public.et((e.value #>> '{}')::timestamptz)), E'\n' order by (e.value #>> '{}')::timestamptz) from jsonb_each(items) e), jsonb_build_object('items', items), 'calendar');
end $$;

create or replace function public.mail_awards(p_season int, p_won boolean) returns void language plpgsql security definer set search_path to '' as $$
declare t record; names jsonb := '{"mvp":"MVP","opoy":"Offensive Player of the Year","dpoy":"Defensive Player of the Year","oroy":"Offensive Rookie of the Year","droy":"Defensive Rookie of the Year","cpoy":"Comeback Player of the Year","coy":"Coach of the Year","goty":"Game of the Year"}';
begin
  for t in select x ->> 'team' team, count(*) n, array_agg(format('%s for %s', x ->> 'name', names ->> a.award) order by a.award = 'mvp' desc, a.award) l, max(x ->> 'name') nm, max(names ->> a.award) aw
      from public.season_awards a cross join lateral jsonb_array_elements(a.entries) with ordinality e(x, k) where a.season = p_season and a.in_test = public.in_sandbox() and a.award <> 'goty' and names ? a.award and (not p_won or k = 1) and x ->> 'team' is not null group by 1 loop
    perform public.mail(t.team, 'award', 'league', case when p_won then case when t.n = 1 then format('%s won %s', t.nm, t.aw) else format('Your team won %s awards', t.n) end when t.n = 1 then format('%s is up for %s', t.nm, t.aw) else format('Your team has %s award finalists', t.n) end,
      array_to_string(t.l, E'\n') || case when p_won then '' else E'\n\nThe winners come out at the award ceremony.' end, jsonb_build_object('season', p_season), 'awards-' || p_season, case when p_won then now() + interval '2 minutes' else now() end);
  end loop;
end $$;

do $do$
declare r record; d text; f text;
begin
  foreach f in array array['mail_outbid(text, text)', 'mail_round(int)', 'mail_deals()', 'mail_birthday(int)', 'mail_draft(int)', 'mail_hurt(bigint)', 'mail_kickoff(bigint)', 'mail_calendar(text, timestamptz)', 'mail_awards(int, boolean)'] loop execute format('revoke all on function public.%s from public, anon, authenticated', f); end loop;
  for r in select * from (values
    ('make_fa_offer', 'ups := public.bot_raise(p.id);', 'ups := public.bot_raise(p.id); perform public.mail_outbid(p.id, my_team);'),
    ('bots_keep_bidding', 'perform public.bot_raise(pid, false);', 'perform public.bot_raise(pid, false); perform public.mail_outbid(pid);'),
    ('run_fa_round_core', 'update public.league_settings set value = to_jsonb(rnd) where key = ''fa_round'';', 'perform public.mail_round(rnd); if agreed > 0 then perform public.mail_deals(); end if; update public.league_settings set value = to_jsonb(rnd) where key = ''fa_round'';'),
    ('farewell_finish', 'insert into public.farewell_show', 'if not public.farewell_done() then perform public.mail_birthday(cs); end if; insert into public.farewell_show'),
    ('draft_done_picks', 'perform public.ensure_future_picks();', 'perform public.ensure_future_picks(); perform public.mail_draft(new.season);'),
    ('game_record_injuries', 'get diagnostics n = row_count;', 'get diagnostics n = row_count; perform public.mail_hurt(p_game);'),
    ('set_game_time', 'raise exception ''That game was already played''; end if;', 'raise exception ''That game was already played''; end if; perform public.mail_kickoff(p_game);'),
    ('set_schedule_for', 'delete from public.league_schedule where season = p_season and kind = p_kind;', 'delete from public.league_schedule where season = p_season and kind = p_kind; perform public.mail_calendar(p_label, null);'),
    ('set_schedule_for', 'nice := to_char(', 'perform public.mail_calendar(p_label, p_at); nice := to_char('),
    ('lock_award_finalists', 'perform public.log_event(''awards''', 'perform public.mail_awards(p_season, false); perform public.log_event(''awards'''),
    ('award_show_step', 'elsif p_step = ''finish'' then update', 'elsif p_step = ''finish'' then if c.finished_at is null then perform public.mail_awards(p_season, true); end if; update'),
    ('undo_last_step', 'delete from public.league_snapshots where id = s.id;', 'delete from public.inbox where created_at >= s.created_at and kind in (''resign'', ''fa'', ''deal'', ''draft'', ''birthday'', ''week''); delete from public.league_snapshots where id = s.id;')
  ) v(fn, was, now) loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = r.fn;
    if (length(d) - length(replace(d, r.was, ''))) / length(r.was) <> 1 then raise exception '164: % changed, look at it first (%)', r.fn, r.was; end if;
    execute replace(d, r.was, r.now);
  end loop;
end $do$;
