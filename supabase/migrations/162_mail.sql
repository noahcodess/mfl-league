-- The inbox, rebuilt: every message comes from somebody (a player, his agent, another coach, your assistant, the trainer, the league), reads like a person wrote it, and is only sent to people it's useful to.
-- This file: the mailbox itself, plus every message that already existed, rewritten or dropped. The new ones are in 163.
create table if not exists public.inbox_opened (user_id uuid not null references auth.users (id) on delete cascade, mail_id bigint not null, primary key (user_id, mail_id));
alter table public.inbox_opened enable row level security;
drop policy if exists inbox_opened_own on public.inbox_opened;
create policy inbox_opened_own on public.inbox_opened for select to authenticated using (user_id = (select auth.uid()));
create or replace function public.inbox_open(p_id bigint) returns void language sql security definer set search_path to '' as $$
  insert into public.inbox_opened (user_id, mail_id) select auth.uid(), p_id where auth.uid() is not null and exists (select 1 from public.inbox where id = p_id) on conflict do nothing $$;
revoke all on function public.inbox_open(bigint) from public, anon; grant execute on function public.inbox_open(bigint) to authenticated;

-- data.skip: teams a league-wide message leaves out (they get their own). A message dated in the future (award winners) isn't there yet.
drop policy if exists inbox_read on public.inbox;
create policy inbox_read on public.inbox for select using (created_at <= now() and ((to_all and not coalesce(data -> 'skip' ? public.my_team_id(), false)) or team_id = public.my_team_id() or (to_commish and public.is_commissioner())));

-- p_to: a team, 'all' or 'commish'. p_from: 'player:id', 'agent:id', 'coach:team', 'staff:assistant|trainer|equipment|scout', 'commish' or 'league'. p_key: a newer message with the same key replaces the old one.
create or replace function public.mail(p_to text, p_kind text, p_from text, p_title text, p_body text, p_data jsonb default '{}', p_key text default null, p_at timestamptz default now()) returns void language plpgsql security definer set search_path to '' as $$
begin
  if p_to not in ('all', 'commish') and not public.has_coach(p_to) then return; end if;   -- no coach there, so nobody to read it
  if p_key is not null then delete from public.inbox where data ->> 'key' = p_key and (team_id = p_to or (p_to = 'all' and to_all) or (p_to = 'commish' and to_commish)); end if;
  insert into public.inbox (team_id, to_commish, to_all, kind, title, body, data, created_at) values (case when p_to not in ('all', 'commish') then p_to end, p_to = 'commish', p_to = 'all', p_kind, p_title, p_body,
    coalesce(p_data, '{}') || jsonb_strip_nulls(jsonb_build_object('from', p_from, 'key', p_key)), p_at);
end $$;
revoke all on function public.mail(text, text, text, text, text, jsonb, text, timestamptz) from public, anon, authenticated;

-- A new offer: to the coach who has to answer, and a short note to the commissioner, who can still step in.
create or replace function public.mail_offer(p_trade bigint) returns void language plpgsql security definer set search_path to '' as $$
declare t public.trades; give text := public.trade_summary(p_trade, 'give'); get text := public.trade_summary(p_trade, 'get'); star text;
begin
  select * into t from public.trades where id = p_trade;
  select p.name into star from public.trade_items i join public.players p on p.id = i.player_id where i.trade_id = p_trade and i.side = 'get' order by p.stars desc limit 1;
  perform public.mail(t.to_team, 'trade_offer', 'coach:' || t.from_team, coalesce('What would it take to get ' || star || '?', 'Got a trade for you'),
    format('I''ll send you %s. I want %s.%s', replace(replace(give, format('the %s''s ', public.nick(t.from_team)), 'my '), format('the %s'' ', public.nick(t.from_team)), 'my '), replace(replace(get, format('the %s''s ', public.nick(t.to_team)), 'your '), format('the %s'' ', public.nick(t.to_team)), 'your '), coalesce(E'\n\n' || nullif(trim(t.note), ''), '')), jsonb_build_object('trade', t.id));
  perform public.mail('commish', 'trade_offer', 'league', format('The %s sent the %s an offer', public.nick(t.from_team), public.nick(t.to_team)),
    format('They''d give up %s for %s.%s', give, get, case when public.has_coach(t.to_team) then '' when public.is_full_bot(t.to_team) then ' The bot coach answers in a few minutes.' when public.is_bot_team(t.to_team) then ' That team has no coach, so this one is yours to answer.' else '' end), jsonb_build_object('trade', t.id));
end $$;
revoke all on function public.mail_offer(bigint) from public, anon, authenticated;

create or replace function public.fa_deal_text(p_years int, p_per int) returns text language sql immutable set search_path to '' as $$ select format('%s year%s, %s a year', p_years, case when p_years = 1 then '' else 's' end, public.fmt_k(p_per)) $$;

-- Every message that was already being sent. n: which one in that function. now: what it does instead (null; = that message is gone).
do $do$
declare r record; d text; pat text := '(perform public\.notify|insert into public\.inbox)\s*\([^;]*;';
begin
  for r in select * from (values
    ('auto_tick', 1, $m$perform public.mail('commish', 'auto_failed', 'league', format('%s didn''t start', r.label), format('It was supposed to start by itself but ran into this: %s It tries again every minute, or you can run it from the Desk.', sqlerrm), jsonb_build_object('kind', r.kind), 'auto-' || r.kind);$m$),
    ('bot_human_offers', 2, 'null;'), ('bot_human_offers', 1, 'perform public.mail_offer(tid);'),
    ('bot_refresh_blocks', 1, $m$perform public.mail('all', 'trade_block', 'league', case when n = 1 then 'One new name on the trade block' else format('%s new names on the trade block', n) end, fresh || '.', '{}', 'bot-block');$m$),
    ('bot_tick', 3, 'null;'),
    ('bot_tick', 2, $m$perform public.mail(t.from_team, 'trade_declined', 'coach:' || t.to_team, 'I''ll pass on that one', format(E'%s\n\nYou offered %s for %s.', coalesce((select string_agg(r, ' ') from jsonb_array_elements_text(ev->'reasons') r), 'It doesn''t work for us.'), public.trade_summary(t.id, 'give'), public.trade_summary(t.id, 'get')), jsonb_build_object('trade', t.id));$m$),
    ('bot_tick', 1, $m$perform public.mail(t.from_team, 'trade_accepted', 'coach:' || t.to_team, 'You''ve got a deal', format(E'%s\n\nYou get %s. We get %s.', coalesce(ev->'reasons'->>-1, 'Works for us.'), public.trade_summary(t.id, 'get'), public.trade_summary(t.id, 'give')), jsonb_build_object('trade', t.id));$m$),
    ('commish_cancel_trade_request', 1, $m$perform public.mail(tr.team_id, 'trade_request', 'player:' || tr.player_id, 'I''m staying', 'I took my trade request back. I''m off the block and ready to play.', jsonb_build_object('player', tr.player_id));$m$),
    ('commish_trade', 2, $m$perform public.mail(t.to_team, 'trade_vetoed', 'commish', format('I blocked the %s'' offer to you', public.nick(t.from_team)), format('It was %s for %s. Talk to me if you think I got it wrong.', public.trade_summary(t.id, 'give'), public.trade_summary(t.id, 'get')), jsonb_build_object('trade', t.id));$m$),
    ('commish_trade', 1, $m$perform public.mail(t.from_team, 'trade_vetoed', 'commish', format('I blocked your trade with the %s', public.nick(t.to_team)), format('It was %s for %s. Talk to me if you think I got it wrong.', public.trade_summary(t.id, 'give'), public.trade_summary(t.id, 'get')), jsonb_build_object('trade', t.id));$m$),
    ('commish_update_team', 1, $m$perform public.mail('all', 'team_edit', 'league', format('The %s are now the %s', t.name, nm), format('Look for %s on the scoreboard.', cd), jsonb_build_object('team', p_team));$m$),
    ('create_preseason_game', 1, $m$perform public.mail(x.me, 'preseason', 'staff:assistant', format('Preseason game: %s', public.nick(x.them)), coalesce('Kickoff is ' || to_char(p_at at time zone 'America/New_York', 'Dy, Mon FMDD "at" FMHH12:MI AM') || ' ET.', 'No kickoff time yet.') || ' It doesn''t count, so play whoever you want to see.', jsonb_build_object('game', gid)) from (values (p_home, p_away), (p_away, p_home)) x(me, them);$m$),
    ('data_audit', 1, $m$perform public.mail('commish', 'data_issue', 'league', case when array_length(fresh, 1) = 1 then 'Something in the league looks off' else format('%s things in the league look off', array_length(fresh, 1)) end, array_to_string(fresh, E'\n'), jsonb_build_object('issues', to_jsonb(fresh)));$m$),
    ('decide_drip_change', 1, $m$perform public.mail(r.team_id, 'drip_' || case when p_approve then 'approved' else 'denied' end, case when p_approve then 'staff:equipment' else 'commish' end, case when p_approve then format('%s has his new %s', nm, lower(r.item)) else format('No on %s''s %s', nm, lower(r.item)) end, case when p_approve then format('It''s in his locker. He can change something else in %s weeks.', coalesce(public.setting_int('drip_cooldown'), 2)) else 'Pick something else and send it over.' end, jsonb_build_object('player', r.player_id));$m$),
    ('decide_number_change', 1, $m$perform public.mail(r.team_id, 'number_' || case when p_approve then 'approved' else 'denied' end, case when p_approve then 'staff:equipment' else 'commish' end, case when p_approve then format('%s is #%s now', nm, r.to_number) else format('No on #%s for %s', r.to_number, nm) end, case when p_approve then 'The new jersey is hanging in his locker.' else 'He keeps the number he has.' end, jsonb_build_object('player', r.player_id));$m$),
    ('end_season', 1, 'perform public.mail_champion(s, champ, ru, d ->> ''score'');'),
    ('ensure_next_draft_class', 1, $m$perform public.mail('all', 'draft_class', 'staff:scout', format('The Season %s draft class is here', season + 1), format('%s prospects. Some of them are a lot better than they look, so send your scouts out early.', n), jsonb_build_object('season', season + 1));$m$),
    ('execute_trade', 1, 'perform public.mail_trade(t.id, p_by, give, get);'),
    ('history_after_game', 1, $m$if told = 0 and (two or (select y.week from public.games y where y.id = new.game_id) >= 6) then perform public.mail(coalesce(n ->> 't', who ->> 'team'), 'record', 'league', format('%s just broke a league record', who ->> 'name'), format('%s. That beats %s.', vt, prev), jsonb_build_object('player', n ->> 'p', 'team', coalesce(n ->> 't', who ->> 'team'), 'cat', c.key, 'scope', c.scope, 'game', new.game_id)); end if;$m$),
    ('history_after_game_team', 1, 'null;'),
    ('invite_complete', 1, 'perform public.mail_welcome(inv.team_id, inv.coach_name, p_user);'),
    ('open_trade_request', 2, $m$if pl.stars >= 3.5 then perform public.mail('all', 'trade_request', 'league', format('%s wants out', pl.name), format('The %s (%s★) asked the %s for a trade. He''s on their block now.', pl.position, pl.stars, public.nick(pl.team_id)), jsonb_build_object('player', pl.id, 'team', pl.team_id, 'request', rid, 'skip', jsonb_build_array(pl.team_id))); end if;$m$),
    ('open_trade_request', 1, $m$perform public.mail(pl.team_id, 'trade_request', 'player:' || pl.id, 'Coach, I want a trade', 'I need a fresh start somewhere else. I''m on your block until you move me. If I''m still here after 2 weeks of open trading, I''m not suiting up, and I won''t re-sign.', jsonb_build_object('player', pl.id, 'request', rid));$m$),
    ('propose_trade', 2, 'null;'), ('propose_trade', 1, 'perform public.mail_offer(tid);'),
    ('refresh_morale', 1, $m$perform public.mail(tm.id, 'morale', 'staff:assistant', case when array_length(dropped, 1) = 1 then 'Somebody in the locker room isn''t happy' else format('%s guys in the locker room aren''t happy', array_length(dropped, 1)) end, array_to_string(dropped, E'\n') || E'\n\nTheir player cards say what''s bothering them.', '{}', 'morale');$m$),
    ('request_drip_change', 1, $m$perform public.mail('commish', 'drip_request', 'coach:' || me, format('Can %s change his %s?', pl.name, lower(ch[1])), 'Here''s how it looks now and how he wants it.', jsonb_build_object('request', rid, 'team', me, 'player', p_player, 'item', ch[1], 'before', jsonb_build_object('drip', cur, 'number', pl.number), 'after', jsonb_build_object('drip', clean, 'number', p_number)));$m$),
    ('request_number_change', 1, $m$perform public.mail('commish', 'number_request', 'coach:' || me, format('Can %s wear #%s?', pl.name, p_number), coalesce(format('He''s #%s right now.', pl.number), 'He doesn''t have a number yet.'), jsonb_build_object('request', rid, 'team', me, 'player', p_player));$m$),
    ('respond_trade', 1, $m$perform public.mail(t.from_team, 'trade_declined', 'coach:' || t.to_team, 'No thanks', format('I''m going to pass. You offered %s for %s.', public.trade_summary(t.id, 'give'), public.trade_summary(t.id, 'get')), jsonb_build_object('trade', t.id));$m$),
    ('save_season_schedule', 1, 'perform public.mail_schedule(p_season);'),
    ('set_my_coach', 1, 'null;'), ('set_my_scheme', 1, 'null;'),
    ('set_trade_window', 1, $m$perform public.mail('all', 'trade_window', 'league', case p_mode when 'open' then 'Trading is open' when 'closed' then 'Trading is closed' else 'Trading is back on the calendar' end, case p_mode when 'open' then 'The commissioner opened it up. Start calling around.' when 'closed' then 'The commissioner shut it down for now.' else 'It opens and closes on its usual dates again.' end, jsonb_build_object('mode', p_mode), 'window');$m$),
    ('toggle_trade_block', 1, $m$perform public.mail('all', 'trade_block', 'coach:' || me, format('Anybody want %s?', pl.name), format('I''m listening on him. %s, %s★. Send me something.', pl.position, pl.stars), jsonb_build_object('player', pl.id, 'team', me, 'skip', jsonb_build_array(me)), 'block-' || pl.id);$m$),
    ('trade_request_holdouts', 3, $m$if r.stars >= 3.5 then perform public.mail('all', 'trade_request', 'league', format('%s is refusing to play', r.name), format('The %s never traded their %s (%s★), so he''s sitting out until somebody does.', public.nick(r.team_id), r.position, r.stars), jsonb_build_object('player', r.player_id, 'team', r.team_id, 'request', r.id, 'skip', jsonb_build_array(r.team_id))); end if;$m$),
    ('trade_request_holdouts', 2, $m$perform public.mail(r.team_id, 'trade_request', 'player:' || r.player_id, 'I''m not playing', 'I told you I wanted out and I''m still here. I''m sitting until you trade me, even if somebody gets hurt, and I''m not signing another deal here.', jsonb_build_object('player', r.player_id, 'request', r.id));$m$),
    ('trade_request_holdouts', 1, $m$perform public.mail(r.team_id, 'trade_request', 'player:' || r.player_id, 'One more week, Coach', 'Still waiting on that trade. If I''m here next week, I''m sitting out.', jsonb_build_object('player', r.player_id, 'request', r.id));$m$),
    ('trg_birthday_tip', 1, $m$perform public.mail('commish', 'tip', 'league', 'Share your screen for Birthday & Farewell', format('It''s set for %s ET. Get everybody in the call and share your screen before you press Start on the Live tab. Only you see the show.', to_char(new.starts_at at time zone 'America/New_York', 'Dy, Mon FMDD "at" FMHH12:MI AM')), jsonb_build_object('kind', 'birthday'), 'tip-birthday');$m$),
    ('advance_week', 1, 'perform public.mail_week(wk);'), ('advance_playoffs', 1, 'perform public.mail_playoffs(next_wk);')
  ) v(fn, n, now) loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = r.fn;
    if regexp_count(d, pat) < r.n then raise exception '162: % changed, look at it first', r.fn; end if;
    execute regexp_replace(d, pat, replace(r.now, '\', '\\'), 1, r.n);
  end loop;
end $do$;
