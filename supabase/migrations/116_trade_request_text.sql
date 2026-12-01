-- 116: a trade request's inbox notice explains the new rule (2 tradeable game weeks, then he holds out) instead of the old deadline cut.
create or replace function public.open_trade_request(p_player text, p_mood text, p_by text)
 returns bigint language plpgsql security definer set search_path to '' as $$
declare pl public.players; tn text; rid bigint; cs int := public.setting_int('current_season');
begin
  select * into pl from public.players where id = p_player;
  if pl.team_id is null or pl.status <> 'active' then raise exception 'He isn''t on a team'; end if;
  if exists (select 1 from public.trade_requests where player_id = p_player and status = 'open') then raise exception '% already asked for a trade', pl.name; end if;
  select name into tn from public.teams where id = pl.team_id;
  insert into public.trade_requests (player_id, team_id, season, mood, made_by) values (pl.id, pl.team_id, cs, p_mood, p_by) returning id into rid;
  delete from public.untouchables where player_id = pl.id;
  insert into public.trade_block (team_id, player_id) values (pl.team_id, pl.id) on conflict (player_id) do update set team_id = excluded.team_id;
  perform public.log_event('trade_request', pl.id, pl.team_id, format('%s %s (%s★) asked the %s for a trade', pl.position, pl.name, pl.stars, tn), jsonb_build_object('request', rid, 'mood', p_mood));
  perform public.notify(pl.team_id, false, false, 'trade_request', format('📣 %s wants out', pl.name),
    format('%s %s asked for a trade. He''s locked on your trade block. Trade him within 2 game weeks (weeks when trades are open; the offseason doesn''t count) or he holds out: he won''t play, even if someone gets hurt, and won''t re-sign.', pl.position, pl.name),
    jsonb_build_object('player', pl.id, 'request', rid));
  perform public.notify(null, false, true, 'trade_request', format('📣 %s %s (%s★) requested a trade', pl.position, pl.name, pl.stars),
    format('He wants out of the %s. He''s on their trade block now.', tn), jsonb_build_object('player', pl.id, 'team', pl.team_id, 'request', rid));
  return rid;
end $$;
