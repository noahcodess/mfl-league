-- Trade offers are between the two teams. The commissioner only hears about one he has to answer himself (a team with no coach yet). Whoever sent it gets a private "Offer sent" that says
-- how long the answer usually takes, and it goes away once there is one. And a new coach's welcome comes from his team now, not from a made-up assistant.
create or replace function public.mail_offer(p_trade bigint) returns void language plpgsql security definer set search_path to '' as $$
declare t public.trades; give text := public.trade_summary(p_trade, 'give'); get text := public.trade_summary(p_trade, 'get'); star text; foe text; lo int; hi int;
begin
  select * into t from public.trades where id = p_trade; foe := public.nick(t.to_team);
  select p.name into star from public.trade_items i join public.players p on p.id = i.player_id where i.trade_id = p_trade and i.side = 'get' order by p.stars desc limit 1;
  perform public.mail(t.to_team, 'trade_offer', 'coach:' || t.from_team, coalesce('What would it take to get ' || star || '?', 'Got a trade for you'),
    format('I''ll send you %s. I want %s.%s', replace(replace(give, format('the %s''s ', public.nick(t.from_team)), 'my '), format('the %s'' ', public.nick(t.from_team)), 'my '), replace(replace(get, format('the %s''s ', foe), 'your '), format('the %s'' ', foe), 'your '), coalesce(E'\n\n' || nullif(trim(t.note), ''), '')), jsonb_build_object('trade', t.id));
  lo := greatest(1, ceil(public.setting_int('bot_reply_min_seconds') / 60.0)::int); hi := greatest(lo, ceil(public.setting_int('bot_reply_max_seconds') / 60.0)::int);
  perform public.mail(t.from_team, 'trade_sent', 'league', 'Offer sent', format('The %s have it. %s Other teams can''t see it.', foe, case when public.has_coach(t.to_team) then 'You''ll hear back here when their coach answers.' when public.is_full_bot(t.to_team) then format('Their coach usually answers in %s minute%s.', case when lo = hi then lo::text else lo || ' to ' || hi end, case when hi = 1 then '' else 's' end)
    when public.is_bot_team(t.to_team) then 'They don''t have a coach yet, so the commissioner will answer it.' else 'You''ll hear back here.' end), jsonb_build_object('trade', t.id), 'sent-' || t.id);
  if public.is_bot_team(t.to_team) and not public.is_full_bot(t.to_team) and not public.has_coach(t.to_team) then
    perform public.mail('commish', 'trade_offer', 'league', format('The %s are waiting on you', public.nick(t.from_team)), format('They sent the %s an offer: %s for %s. That team has no coach yet, so you answer this one.', foe, give, get), jsonb_build_object('trade', t.id, 'answer', true), 'answer-' || t.id);
  end if;
end $$;
revoke all on function public.mail_offer(bigint) from public, anon, authenticated;

create or replace function public.trg_offer_done() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if old.status = 'pending' and new.status <> 'pending' then delete from public.inbox where data ->> 'key' in ('sent-' || new.id, 'answer-' || new.id); end if; return null;
end $$;
revoke all on function public.trg_offer_done() from public, anon, authenticated;
drop trigger if exists offer_done on public.trades; create trigger offer_done after update of status on public.trades for each row execute function public.trg_offer_done();

create or replace function public.mail_welcome(p_team text, p_name text, p_user uuid) returns void language plpgsql security definer set search_path to '' as $$
begin
  insert into public.inbox_reads (user_id, last_read_id) select p_user, coalesce(max(id), 0) from public.inbox having p_user is not null on conflict (user_id) do nothing;   -- old news isn't new to him
  perform public.mail('all', 'coach_joined', 'league', format('Coach %s is taking over the %s', p_name, public.nick(p_team)), 'He''s in. Go easy on him. Or don''t.', jsonb_build_object('team', p_team, 'skip', jsonb_build_array(p_team)));
  insert into public.inbox (team_id, to_commish, to_all, kind, title, body, data) values (p_team, false, false, 'welcome', format('Welcome, Coach %s', p_name),
    format(E'You run the %s now. We''ll write you here about who''s next, who''s hurt and who''s unhappy.\n\nStart with My Team. That''s your roster, your contracts and your draft picks. Other coaches will write you too when they want one of your guys, so check in once in a while.', public.nick(p_team)), jsonb_build_object('from', 'staff:assistant', 'team', p_team));
end $$;
revoke all on function public.mail_welcome(text, text, uuid) from public, anon, authenticated;
