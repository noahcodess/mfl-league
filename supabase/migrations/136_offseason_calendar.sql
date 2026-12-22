-- The offseason calendar: re-signing opens and closes, then trades and free agency open together (3 rounds). Dates that run by
-- themselves never spoil the farewell show, and if one step starts late the next one waits, so coaches always get the full window.

create or replace function public.schedule_order(p_kind text) returns integer language sql immutable set search_path to '' as $$
  select array_position(array['birthday', 'resign', 'resign_close', 'fa_open', 'fa_round_1', 'fa_round_2', 'fa_round_3', 'draft', 'camp', 'season_start', 'trade_deadline', 'craft_bowl'], p_kind) $$;
create or replace function public.auto_kinds() returns text[] language sql immutable set search_path to '' as $$
  select '{resign,fa_open,fa_round_1,fa_round_2,fa_round_3,camp}'::text[] $$;
delete from public.league_schedule where kind in ('trades_open', 'fa_round_4');
update public.league_settings set value = '3' where key = 'fa_rounds';

-- When something on the calendar really happened this season (its latest log entry).
create or replace function public.step_ran_at(p_kind text) returns timestamptz language sql stable security definer set search_path to '' as $$
  select created_at from public.league_events where kind = p_kind and season = public.setting_int('current_season') order by id desc limit 1 $$;

-- When re-signing closes (null: no date, so it closes when free agency opens). Opened late = closes that much later.
create or replace function public.resign_closes_at() returns timestamptz language sql stable security definer set search_path to '' as $$
  select case when c.at is null then null when public.setting_int('offseason_step') <> 2 or o.ran is null then c.at
    when s.at is null then greatest(c.at, o.ran + interval '30 minutes') else greatest(c.at, c.at + (o.ran - s.at)) end
  from (select (select starts_at from public.league_schedule where season = public.setting_int('current_season') and kind = 'resign_close') at) c,
    (select (select starts_at from public.league_schedule where season = public.setting_int('current_season') and kind = 'resign') at) s, (select public.step_ran_at('resign_open') ran) o $$;

create or replace function public.resign_is_open() returns boolean language sql stable security definer set search_path to '' as $$
  select (select value #>> '{}' from public.league_settings where key = 'phase') = 'offseason' and public.setting_int('offseason_step') = 2 and now() < coalesce(public.resign_closes_at(), 'infinity') $$;

-- How late free agency really opened compared to its date.
create or replace function public.market_delay() returns interval language sql stable security definer set search_path to '' as $$
  select greatest(interval '0', coalesce(public.step_ran_at('fa_open') - (select starts_at from public.league_schedule where season = public.setting_int('current_season') and kind = 'fa_open'), interval '0')) $$;

-- For the Live tab and team hubs. waiting: deals the commissioner still has to approve (only he gets the number).
create or replace function public.resign_window() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('open', public.resign_is_open(), 'opened', public.step_ran_at('resign_open'), 'closes', public.resign_closes_at(),
    'market', (select starts_at from public.league_schedule where season = public.setting_int('current_season') and kind = 'fa_open'),
    'signed', (select count(*) from public.contracts where source = 'resign' and first_season = public.setting_int('current_season')),
    'waiting', case when public.is_commissioner() then (select count(*) from public.negotiations where status = 'agreed' and kind = 'resign') end) $$;

-- Small changes to functions that already exist: [function, what's there now, what it becomes]. Stops if anything isn't exactly as expected.
do $do$
declare r record; d text;
begin
  for r in select * from (values
    (0, 'trades_open()', $q$      not exists (select 1 from public.league_schedule where season = public.setting_int('current_season') and kind = 'trades_open' and starts_at > now())
      and (
$q$, $q$      (
$q$),
    (1, 'set_schedule_for(integer,text,text,timestamp with time zone)', $q$(season, kind, label, starts_at, updated_by) values (p_season, p_kind, p_label, p_at, auth.uid())$q$, $q$(season, kind, label, starts_at, updated_by, auto) values (p_season, p_kind, p_label, p_at, auth.uid(), p_kind in ('resign', 'fa_open'))$q$),
    (2, 'set_schedule_for(integer,text,text,timestamp with time zone)', $q$updated_at = now(), updated_by = auth.uid();$q$, $q$updated_at = now(), updated_by = auth.uid(), auto_error = null;$q$),
    (3, 'auto_tick()', $q$        if ph = 'offseason' and step = 3 and rnd = target - 1 then perform$q$, $q$        if ph = 'offseason' and step = 3 and rnd = target - 1 and now() < r.starts_at + public.market_delay() then continue;   -- free agency opened late: every round keeps its distance
        elsif ph = 'offseason' and step = 3 and rnd = target - 1 then perform$q$),
    (4, 'auto_tick()', $q$        if ph = 'offseason' and step = target then perform$q$, $q$        if r.kind = 'resign' and public.farewell_pending() is not null then continue; end if;   -- never spoil the farewell show
        if r.kind = 'fa_open' and step = 2 and now() < coalesce(public.resign_closes_at(), now()) then continue; end if;   -- coaches get the whole window
        if ph = 'offseason' and step = target then perform$q$),
    (5, 'fa_quote(text)', $q$'market', public.market_value(p)$q$, $q$'market', public.fair_price(p)$q$),
    (6, 'advance_offseason_core()', $q$      n := n + 1;
    end loop;
  elsif step = 2 then$q$, $q$      n := n + 1;
    end loop;
    perform public.refresh_market_heat();
    perform public.set_resign_angles();   -- what each of them wants this time
    perform public.log_event('resign_open', null, null, 'The re-signing window is open');
  elsif step = 2 then$q$),
    (7, 'advance_offseason_core()', $q$    extra := public.bot_fill_rosters();
$q$, $q$    perform public.bot_trim_rosters();   -- rookies can push a bot over the roster limit or the cap
    extra := public.bot_fill_rosters();
$q$),
    (8, 'run_fa_round_core()', $q$  bids := public.bot_star_bids()$q$, $q$  perform set_config('mfl.bulk', 'on', true);   -- work out the team ratings once, at the end
  bids := public.bot_star_bids()$q$),
    (9, 'run_fa_round_core()', $q$  return jsonb_build_object('round', rnd$q$, $q$  perform set_config('mfl.bulk', 'off', true);
  perform public.refresh_team_ratings();
  return jsonb_build_object('round', rnd$q$)) v(i, f, a, b) order by i loop
    d := pg_get_functiondef(('public.' || r.f)::regprocedure);
    if (length(d) - length(replace(d, r.a, ''))) / length(r.a) <> 1 then raise exception 'marker % not found once in %', r.i, r.f; end if;
    execute replace(d, r.a, r.b);
  end loop;
end $do$;

create or replace function public.fa_desperation(p_round integer) returns numeric language sql immutable set search_path to '' as $$
  select greatest(0.7, 1 - 0.09 * (greatest(p_round, 1) - 1)) $$;

revoke execute on function public.step_ran_at(text), public.resign_closes_at(), public.resign_is_open(), public.market_delay(), public.advance_offseason_core(), public.run_fa_round_core(), public.fa_desperation(int) from public, anon, authenticated;
revoke execute on function public.resign_window() from public;
grant execute on function public.resign_window() to anon, authenticated;
