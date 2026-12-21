-- Two fixes. (1) Moving to the next week skipped a week: saving the last game of a week already moves the league on
-- (catch_up_week), and then "Go to next week" moved it again, so Week 5 was skipped with its games unplayed. Now the
-- league can only move past a week whose games are all played. (2) Coach of the Year: how fair each coach's trades were,
-- judged by the same values the bot GMs use, with each side valued for the team that got it.

create or replace function public.advance_week() returns jsonb
language plpgsql security definer set search_path to '' as $function$
declare wk int; bots jsonb; mor jsonb; cut int; depth int; held int; tradeable boolean;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if (select value #>> '{}' from public.league_settings where key = 'phase') <> 'regular_season' then
    raise exception 'Game weeks start when the regular season begins'; end if;
  if coalesce(public.setting_int('current_week'), 1) >= 13 then raise exception 'The regular season is over: the playoffs move round by round'; end if;
  if coalesce(public.setting_int('current_week'), 1) >= 12 and not exists (select 1 from public.award_ceremony where season = public.setting_int('current_season')
      and in_test = public.in_sandbox() and locked_at is not null) then
    raise exception 'Confirm the award finalists first (Commissioner''s Desk → Awards)'; end if;
  if exists (select 1 from public.games where season = public.setting_int('current_season') and kind = 'regular'
             and week = coalesce(public.setting_int('current_week'), 1) and status <> 'final') then
    raise exception 'Week % still has games to play. Play them first.', coalesce(public.setting_int('current_week'), 1); end if;
  bots := public.bot_weekly();
  tradeable := public.trades_open() and not public.trade_deadline_passed();   -- the week that's ending: could he be traded?
  wk := coalesce(public.setting_int('current_week'), 1) + 1;
  update public.league_settings set value = to_jsonb(wk) where key = 'current_week';
  update public.league_settings set value = to_jsonb(coalesce(public.setting_int('league_clock'), 0) + 1) where key = 'league_clock';
  cut := public.trade_request_deadline();
  held := public.trade_request_holdouts(tradeable);
  mor := public.refresh_morale(true);
  depth := public.bot_set_depth_all();
  perform public.log_event('week', null, null, format('Week %s is here', wk), jsonb_build_object('week', wk, 'bots', bots, 'depth_moves', depth));
  perform public.notify(null, false, true, 'week', format('Week %s is here', wk), 'Check your matchup and your inbox.', jsonb_build_object('week', wk));
  perform public.data_audit();
  return jsonb_build_object('week', wk, 'bots', bots, 'morale', mor, 'cut', cut, 'holdouts', held, 'depth', depth);
end $function$;

-- Every team's trades this season: for each, what it got and what it gave (each item valued for the team that got it,
-- like a neutral GM), so Coach of the Year can tell fair deals from lopsided ones. Only totals per team come back.
create or replace function public.coach_trade_fairness(p_season int) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare out jsonb;
begin
  with t as (select * from public.trades where season = p_season and status = 'accepted'),
  v as (   -- give = the proposing team sends it (to_team gets it); get = to_team sends it
    select t.id, case when i.side = 'give' then t.to_team else t.from_team end team,
      case when i.player_id is not null then public.bot_player_value(i.player_id, case when i.side = 'give' then t.to_team else t.from_team end, 'balanced', public.bot_brain(null), false)
           else public.bot_pick_value(i.pick_id, case when i.side = 'give' then t.to_team else t.from_team end, 'balanced', public.bot_brain(null)) end val
    from t join public.trade_items i on i.trade_id = t.id
  ), w as (select id, team, sum(val * (array[1, 0.8, 0.65, 0.5, 0.4])[least(rk, 5)::int]) got from (select *, row_number() over (partition by id, team order by val desc) rk from v) x group by 1, 2),
  sides as (   -- each team in each trade: what it got and what it gave
    select t.id, s.team, coalesce((select got from w where w.id = t.id and w.team = s.team), 0) got,
      coalesce((select got from w where w.id = t.id and w.team <> s.team), 0) gave
    from t cross join lateral (values (t.from_team), (t.to_team)) s(team)
  )
  select coalesce(jsonb_object_agg(team, jsonb_build_object('trades', n, 'ratio', ratio, 'lost', lost)), '{}') into out from (
    select team, count(*) n, round(avg(least(3, greatest(0.2, got / nullif(gave, 0)))), 3) ratio,
      count(*) filter (where got < gave * 0.8) lost
    from sides group by team) x;
  return out;
end $$;
grant execute on function public.coach_trade_fairness(int) to anon, authenticated;
