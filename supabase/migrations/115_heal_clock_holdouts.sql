-- 115: injuries heal on the league clock, and trade-request holdouts.
--  * Injuries: league_clock already moves 1 for every game week, award ceremony, playoff round and offseason step, so an
--    injury now heals at a clock tick (heal_at) instead of a week number. A long injury keeps counting through the
--    playoffs and the offseason (the re-signing step is a week, the draft is a week). Season-ending = back once the
--    Craft Bowl week is over.
--  * Holdouts: a player with an open trade request who isn't traded within 2 tradeable game weeks (regular season, trades
--    open, before the deadline; the offseason never counts) refuses to play: he sits below the backups, never plays (not
--    even for an injury) and won't re-sign. The trade deadline no longer cuts him; a request that hasn't hit 2 weeks by the
--    deadline waits and keeps counting next season.

-- 1) Injuries heal at a league clock tick
alter table public.player_injuries add column if not exists heal_at int;

create or replace function public.injury_heal_at()
 returns trigger language plpgsql security definer set search_path to '' as $$
declare cw int := coalesce(public.setting_int('current_week'), 0); live boolean;
begin
  if new.heal_at is not null then return new; end if;
  -- the clock when the game was played: this season's game weeks each moved the clock 1
  live := new.season = public.setting_int('current_season')
      and (select value #>> '{}' from public.league_settings where key = 'phase') = 'regular_season';
  new.heal_at := coalesce(public.setting_int('league_clock'), 0) - case when live then greatest(0, cw - coalesce(new.week, cw)) else 0 end
    + case when coalesce(new.weeks, 0) >= 99 then greatest(1, 17 - coalesce(new.week, 16)) else greatest(0, coalesce(new.weeks, 0)) + 1 end;
  return new;
end $$;

create or replace trigger injury_heal_at before insert on public.player_injuries for each row execute function public.injury_heal_at();

update public.player_injuries i set heal_at = case
    when i.season = public.setting_int('current_season') and (select value #>> '{}' from public.league_settings where key = 'phase') = 'regular_season'
    then coalesce(public.setting_int('league_clock'), 0) - greatest(0, coalesce(public.setting_int('current_week'), 0) - i.week)
       + case when i.weeks >= 99 then greatest(1, 17 - i.week) else i.weeks + 1 end
    else 0 end
where i.heal_at is null;

-- 2) Holdout columns (nullable: test mode restores old rows that don't have them)
alter table public.trade_requests add column if not exists tradeable_weeks int default 0;
alter table public.trade_requests add column if not exists holdout boolean default false;
alter table public.trade_requests add column if not exists holdout_at timestamptz;

create or replace function public.is_holdout(p_player text)
 returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.trade_requests r join public.players p on p.id = r.player_id
                 where r.player_id = p_player and r.status = 'open' and r.holdout and p.team_id = r.team_id)
$$;

-- 3) Depth charts: a holdout is never a starter and sits after every backup at his position
create or replace function public.place_depth(p_team text, p_position text)
 returns void language plpgsql security definer set search_path to '' as $$
declare n_start int; r record; i int := 0;
begin
  select starters into n_start from public.roster_template where position = p_position;
  for r in select p.id, public.is_holdout(p.id) as hold from public.players p
           left join public.contracts c on c.player_id = p.id and c.status = 'active'
           where p.team_id = p_team and p.position = p_position and p.status = 'active'
           order by public.is_holdout(p.id) asc, (c.role = 'starter') desc nulls last, p.stars desc nulls last, p.age asc nulls last loop
    i := i + 1;
    update public.players set depth = case when not r.hold and i <= coalesce(n_start, 1) then 'starter' else 'backup' end,
      slot = case when not r.hold and i <= coalesce(n_start, 1) then i else greatest(1, i - coalesce(n_start, 1)) end where id = r.id;
  end loop;
end $$;

create or replace function public.bot_set_depth(p_team text)
 returns integer language plpgsql security definer set search_path to '' as $$
declare youth int; plan text; moved int;
begin
  if not public.bot_run_team(p_team) then return 0; end if;
  select coalesce((c.brain->'values'->>'youth')::int, 50), c.plan into youth, plan from public.coaches c where c.team_id = p_team;
  youth := coalesce(youth, 50);
  with ranked as (
    select p.id, p.position, t.starters, public.is_holdout(p.id) as hold,
      row_number() over (partition by p.position order by
        public.is_holdout(p.id) asc,
        p.stars
          + least(0.5,
              case when p.age <= 24 and coalesce(pp.potential, p.stars) >= p.stars + 1
                   then greatest(0, (youth - 50) / 100.0) + case when plan = 'rebuild' then 0.15 else 0 end else 0 end)
          + case when plan = 'win_now' and p.age >= 25 then 0.05 else 0 end desc,
        p.stars desc, p.age asc, p.id) as n
    from public.players p
    join public.roster_template t on t.position = p.position
    left join public.player_potential pp on pp.player_id = p.id
    where p.team_id = p_team and p.status = 'active'
  ), want as (
    select id, case when not hold and n <= starters then 'starter' else 'backup' end as depth,
      case when not hold and n <= starters then n else greatest(1, n - starters) end as slot from ranked
  )
  update public.players p set depth = w.depth, slot = w.slot
  from want w where p.id = w.id and (p.depth is distinct from w.depth or p.slot is distinct from w.slot);
  get diagnostics moved = row_count;
  return moved;
end $$;

-- when a holdout starts or ends (traded, called off), his team's depth chart at his position is redone
create or replace function public.trg_holdout_depth()
 returns trigger language plpgsql security definer set search_path to '' as $$
declare pl public.players;
begin
  select * into pl from public.players where id = new.player_id;
  if pl.team_id is null or pl.status <> 'active' then return null; end if;
  if public.bot_run_team(pl.team_id) then perform public.bot_set_depth(pl.team_id);
  else perform public.place_depth(pl.team_id, pl.position); end if;
  return null;
end $$;

create or replace trigger holdout_depth after update on public.trade_requests for each row
  when ((coalesce(old.holdout, false) or coalesce(new.holdout, false)) and (old.status is distinct from new.status or old.holdout is distinct from new.holdout))
  execute function public.trg_holdout_depth();

-- 4) The weekly count. p_count: this game week was tradeable (regular season, trades open, before the deadline).
create or replace function public.trade_request_holdouts(p_count boolean)
 returns integer language plpgsql security definer set search_path to '' as $$
declare r record; n int := 0;
begin
  if p_count then
    update public.trade_requests tr set tradeable_weeks = coalesce(tr.tradeable_weeks, 0) + 1
    from public.players p where p.id = tr.player_id and tr.status = 'open' and not coalesce(tr.holdout, false) and p.team_id = tr.team_id and p.status = 'active';
  end if;
  for r in select tr.id, tr.player_id, tr.team_id, p.name, p.position, p.stars, t.name tn from public.trade_requests tr
           join public.players p on p.id = tr.player_id left join public.teams t on t.id = tr.team_id
           where tr.status = 'open' and not coalesce(tr.holdout, false) and coalesce(tr.tradeable_weeks, 0) >= 2 and p.team_id = tr.team_id and p.status = 'active' loop
    update public.trade_requests set holdout = true, holdout_at = now() where id = r.id;
    perform public.log_event('holdout', r.player_id, r.team_id, format('%s wasn''t traded within 2 weeks. He''s holding out and won''t play for the %s.', r.name, r.tn),
      jsonb_build_object('request', r.id));
    perform public.notify(r.team_id, false, false, 'trade_request', format('🛑 %s is holding out', r.name),
      format('%s %s wasn''t traded within 2 game weeks, so he refuses to play. He sits below your backups, won''t play even if someone gets hurt, and won''t re-sign. You can still trade him.', r.position, r.name),
      jsonb_build_object('player', r.player_id, 'request', r.id));
    perform public.notify(null, false, true, 'trade_request', format('🛑 %s %s (%s★) is holding out', r.position, r.name, r.stars),
      format('Nobody traded him within 2 weeks of his request, so he won''t play for the %s.', r.tn), jsonb_build_object('player', r.player_id, 'team', r.team_id, 'request', r.id));
    n := n + 1;
  end loop;
  return n;
end $$;

-- 5) The deadline no longer cuts anyone. It only closes requests from players who already left that team (released,
--    contract ran out). auto_tick still calls it every minute.
create or replace function public.trade_request_deadline()
 returns integer language plpgsql security definer set search_path to '' as $$
declare n int;
begin
  update public.trade_requests tr set status = 'withdrawn', closed_at = now(), note = 'He left the team'
  from public.players p where p.id = tr.player_id and tr.status = 'open' and (p.team_id is distinct from tr.team_id or p.status <> 'active');
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.advance_week()
 returns jsonb language plpgsql security definer set search_path to '' as $$
declare wk int; bots jsonb; mor jsonb; cut int; depth int; held int; tradeable boolean;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if (select value #>> '{}' from public.league_settings where key = 'phase') <> 'regular_season' then
    raise exception 'Game weeks start when the regular season begins'; end if;
  if coalesce(public.setting_int('current_week'), 1) >= 13 then raise exception 'The regular season is over: the playoffs move round by round'; end if;
  if coalesce(public.setting_int('current_week'), 1) >= 12 and not exists (select 1 from public.award_ceremony where season = public.setting_int('current_season')
      and in_test = public.in_sandbox() and locked_at is not null) then
    raise exception 'Confirm the award finalists first (Commissioner''s Desk → Awards)'; end if;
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
end $$;

-- 6) A holdout won't re-sign (bots and free agency go through wants_to_test_market; coaches get a clear answer)
create or replace function public.wants_to_test_market(p public.players)
 returns boolean language sql stable security definer set search_path to '' as $$
  select p.mood = 'angry' or public.is_holdout(p.id) or exists (select 1 from public.player_traits t where t.player_id = p.id
    and t.loyalty < 0.25 and t.money > 0.45 and p.stars >= 4)
$$;

do $do$
declare d text; was text;
begin
  d := pg_get_functiondef('public.negotiate_resign(text, integer, integer, text)'::regprocedure); was := d;
  d := replace(d, $m$then raise exception 'He isn''t on your team'; end if;$m$,
    $m$then raise exception 'He isn''t on your team'; end if;
  if public.is_holdout(p.id) then raise exception 'He''s holding out. He won''t re-sign with you.'; end if;$m$);
  if d = was then raise exception 'negotiate_resign: marker not found'; end if;
  execute d;
end $do$;
