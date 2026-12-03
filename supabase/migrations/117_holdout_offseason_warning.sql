-- 117: the 2-week trade request countdown runs whenever trading is open, offseason steps included (free agency, camp),
-- and the coach gets a warning when there's 1 week left.

-- 1) The weekly count, now with the 1-week-left warning
create or replace function public.trade_request_holdouts(p_count boolean)
 returns integer language plpgsql security definer set search_path to '' as $$
declare r record; n int := 0;
begin
  if p_count then
    for r in with up as (
               update public.trade_requests tr set tradeable_weeks = coalesce(tr.tradeable_weeks, 0) + 1
               from public.players p where p.id = tr.player_id and tr.status = 'open' and not coalesce(tr.holdout, false) and p.team_id = tr.team_id and p.status = 'active'
               returning tr.id, tr.player_id, tr.team_id, tr.tradeable_weeks)
             select up.*, p.name, p.position from up join public.players p on p.id = up.player_id where up.tradeable_weeks = 1 loop
      perform public.notify(r.team_id, false, false, 'trade_request', format('⏳ 1 week left to trade %s', r.name),
        format('%s %s still wants out. If he isn''t traded by the next week, he holds out: he won''t play, even if someone gets hurt, and won''t re-sign.', r.position, r.name),
        jsonb_build_object('player', r.player_id, 'request', r.id));
    end loop;
  end if;
  for r in select tr.id, tr.player_id, tr.team_id, p.name, p.position, p.stars, t.name tn from public.trade_requests tr
           join public.players p on p.id = tr.player_id left join public.teams t on t.id = tr.team_id
           where tr.status = 'open' and not coalesce(tr.holdout, false) and coalesce(tr.tradeable_weeks, 0) >= 2 and p.team_id = tr.team_id and p.status = 'active' loop
    update public.trade_requests set holdout = true, holdout_at = now() where id = r.id;
    perform public.log_event('holdout', r.player_id, r.team_id, format('%s wasn''t traded within 2 weeks. He''s holding out and won''t play for the %s.', r.name, r.tn),
      jsonb_build_object('request', r.id));
    perform public.notify(r.team_id, false, false, 'trade_request', format('🛑 %s is holding out', r.name),
      format('%s %s wasn''t traded within 2 weeks, so he refuses to play. He sits below your backups, won''t play even if someone gets hurt, and won''t re-sign. You can still trade him.', r.position, r.name),
      jsonb_build_object('player', r.player_id, 'request', r.id));
    perform public.notify(null, false, true, 'trade_request', format('🛑 %s %s (%s★) is holding out', r.position, r.name, r.stars),
      format('Nobody traded him within 2 weeks of his request, so he won''t play for the %s.', r.tn), jsonb_build_object('player', r.player_id, 'team', r.team_id, 'request', r.id));
    n := n + 1;
  end loop;
  return n;
end $$;

-- 2) Offseason steps count when trading was open during the step that's ending (checked before anything moves)
do $do$
declare d text; was text;
begin
  d := pg_get_functiondef('public.advance_offseason_core()'::regprocedure); was := d;
  d := replace(d, $m$n int := 0; extra int; r record;$m$, $m$n int := 0; extra int; r record; trades_were_open boolean := public.trades_open();$m$);
  d := replace(d, $m$  perform public.refresh_morale(step in (2, 4));$m$,
    $m$  perform public.trade_request_holdouts(trades_were_open);   -- the 2-week trade request countdown
  perform public.refresh_morale(step in (2, 4));$m$);
  if (length(d) - length(was)) < 100 or position('trades_were_open boolean' in d) = 0 or position('trade_request_holdouts(trades_were_open)' in d) = 0 then
    raise exception 'advance_offseason_core: markers not found'; end if;
  execute d;
end $do$;
