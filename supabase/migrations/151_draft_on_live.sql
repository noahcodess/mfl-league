-- 151: (1) The commissioner puts the draft on the Live tab and it stays there for everybody until he takes it off or the league moves on.
-- Opening it doesn't start anything. (2) Jersey numbers: lesser players care about theirs too, and the ones with high potential
-- (and rookies) are much harder to talk into giving it up.

-- What the switch remembers: the moment it was opened in. Once the league moves to another step it stops counting by itself, and a switch
-- thrown in TEST mode never counts in the real league.
create or replace function public.draft_moment() returns text language sql stable security definer set search_path to '' as $$
  select format('%s/%s/%s/%s/%s', public.setting_int('current_season'), (select value #>> '{}' from public.league_settings where key = 'phase'), public.setting_int('offseason_step'), public.setting_int('current_week'), public.in_sandbox())
$$;

-- What the Live tab asks: is the draft on it right now, and how far along is it. On it when: he opened it, it's being drafted, it's the draft
-- step and it's finished, or free agency is over and draft night is minutes away.
create or replace function public.draft_live() returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare s int := public.setting_int('current_season'); r public.draft_room; opened boolean; here boolean; at timestamptz;
begin
  select * into r from public.draft_room d where d.season = s;
  opened := coalesce((select value #>> '{}' from public.league_settings where key = 'draft_open') = public.draft_moment(), false);
  here := (select value #>> '{}' from public.league_settings where key = 'phase') = 'offseason' and public.setting_int('offseason_step') = 3;
  select min(starts_at) into at from public.league_schedule where season = s and kind = 'draft';
  return jsonb_build_object('status', r.status, 'pick_no', r.pick_no, 'opened', opened, 'open', opened or coalesce(r.status in ('live', 'paused'), false)
    or coalesce(r.status = 'done' and here, false)
    or coalesce(r.season is null and here and public.setting_int('fa_round') >= public.setting_int('fa_rounds') and at - make_interval(mins => coalesce(public.setting_int('draft_room_opens_minutes'), 15)) <= now(), false));
end $$;

-- Commissioner: put the draft on the Live tab, or take it off again (not while it's being drafted).
create or replace function public.draft_open(p_open boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
declare s int := public.setting_int('current_season');
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if p_open and not public.in_sandbox() then
    if (select value #>> '{}' from public.league_settings where key = 'phase') <> 'offseason' or public.setting_int('offseason_step') <> 3 then raise exception 'The draft comes after free agency'; end if;
    if public.setting_int('fa_round') < public.setting_int('fa_rounds') then raise exception 'Finish free agency first (% of % rounds done)', public.setting_int('fa_round'), public.setting_int('fa_rounds'); end if;
  end if;
  if not p_open and exists (select 1 from public.draft_room d where d.season = s and d.status in ('live', 'paused')) then raise exception 'The draft is on right now'; end if;
  insert into public.league_settings (key, value) values ('draft_open', to_jsonb(case when p_open then public.draft_moment() else '' end))
    on conflict (key) do update set value = excluded.value;
  return public.draft_live();
end $$;

-- The number he'll wear on this team. Nearly everybody would rather keep his, stars most of all. If a teammate has it, he only gives it up
-- for a player who's 4 stars or better and clearly better than him. Lesser players sometimes do, 3.5 almost never, 4 and up never. The higher his
-- potential the harder he is to move, rookies hold on to theirs, and his mood matters. A star who can't get his takes one that looks like it.
create or replace function public.pick_number(p_player text, p_team text) returns int language plpgsql security definer set search_path to '' as $$
declare pl public.players; h public.players; want int; n int; odds numeric; pot numeric;
begin
  select * into pl from public.players where id = p_player;
  want := coalesce(pl.number, pl.last_number);
  if want is null or (pl.previous_team_id is distinct from p_team and random() >= case when pl.stars >= 5 then 0.97 when pl.stars >= 4.5 then 0.93 when pl.stars >= 4 then 0.85 when pl.stars >= 3.5 then 0.7 when pl.stars >= 3 then 0.6 else 0.5 end) then
    return public.assign_number(p_team, pl.position);
  end if;
  select * into h from public.players where team_id = p_team and number = want and id <> p_player;
  if h.id is null then return want; end if;
  if pl.stars >= 4 and coalesce(h.stars, 0) < 4 and pl.stars - coalesce(h.stars, 0) >= 1 then
    select potential into pot from public.player_potential where player_id = h.id;
    odds := (case when h.stars >= 3.5 then 0.1 else 0.5 + 0.1 * (pl.stars - coalesce(h.stars, 0) - 1) end)
      * case h.mood when 'excited' then 1.25 when 'happy' then 1.15 when 'unhappy' then 0.3 when 'angry' then 0 else 1 end
      * case when greatest(pot, h.stars) >= 4.5 then 0.15 when pot >= 4 then 0.3 when pot >= 3.5 then 0.6 else 1 end
      * case when h.rookie_season = public.setting_int('current_season') then 0.6 else 1 end;
    if random() < odds then
      n := public.assign_number(p_team, h.position);
      update public.players set number = n where id = h.id;
      perform public.log_event('number_given', p_player, p_team, format('%s gave up #%s so %s could keep it. He wears #%s now.', h.name, want, pl.name, n), jsonb_build_object('number', want, 'from', h.id, 'new', n));
      return want;
    end if;
  end if;
  if pl.stars >= 4 then   -- close to it: the digits flipped, one away, or ten away
    select x.c into n from unnest(array[case when want > 9 then (want % 10) * 10 + want / 10 else want * 11 end, want + 1, want - 1, want + 10, want - 10]) with ordinality x(c, o)
      where x.c between 0 and 99 and x.c <> want and not exists (select 1 from public.players y where y.team_id = p_team and y.number = x.c) order by x.o limit 1;
    if n is not null then return n; end if;
  end if;
  return public.assign_number(p_team, pl.position);
end $$;

-- The Commissioner Window's autopilot, each switch 0 or 1: accept coaches' picks, announce picks, pick for a coach whose time ran out, and stop between rounds.
insert into public.league_settings (key, value) values ('draft_auto_accept', '0'), ('draft_auto_reveal', '0'), ('draft_auto_timeout', '0'), ('draft_pause_rounds', '0') on conflict (key) do nothing;
alter table public.draft_room add column if not exists paused_round int;   -- the last round it stopped in front of, so it only stops once

do $do$
declare d text := pg_get_functiondef('public.set_league_number(text, integer)'::regprocedure); n text;
begin
  n := replace(d, '(''draft_class_size'', 48, 120)', '(''draft_auto_accept'', 0, 1), (''draft_auto_reveal'', 0, 1), (''draft_auto_timeout'', 0, 1), (''draft_pause_rounds'', 0, 1), (''draft_class_size'', 48, 120)');
  if n = d then raise exception 'set_league_number: marker not found'; end if; execute n;
end $do$;

create or replace function public.draft_tick() returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_season int := public.setting_int('current_season'); r public.draft_room; p public.draft_selections; sl record; did boolean := false;
begin
  select * into r from public.draft_room where draft_room.season = v_season for update skip locked;
  if r.season is null or r.status <> 'live' then return jsonb_build_object('now', now(), 'acted', false); end if;
  select * into p from public.draft_selections s where s.season = r.season and s.status in ('pending', 'ready') order by s.id desc limit 1;
  if p.status = 'pending' then
    if p.created_at < now() - make_interval(secs => case when public.setting_int('draft_auto_accept', 0) = 1 then 3 else public.setting_int('draft_auto_approve_seconds') end) then perform public.draft_ready(p.id); did := true; end if;
    return jsonb_build_object('now', now(), 'acted', did);
  end if;
  if p.status = 'ready' then
    if p.decided_at < now() - make_interval(secs => case when public.setting_int('draft_auto_reveal', 0) = 1 then 4 else public.setting_int('draft_auto_announce_seconds') end) then
      perform public.draft_announce_pick(p.id, public.setting_int('draft_countdown_seconds')); did := true; end if;
    return jsonb_build_object('now', now(), 'acted', did);
  end if;
  if r.clock_ends_at is null then return jsonb_build_object('now', now(), 'acted', false); end if;
  select team_id, round, slot into sl from public.draft_slots(r.season) where pick_no = r.pick_no;
  if public.setting_int('draft_pause_rounds', 0) = 1 and sl.round > 1 and sl.slot = 1 and r.paused_round is distinct from sl.round and now() >= coalesce(r.clock_starts_at, now()) then
    update public.draft_room set status = 'paused', paused_round = sl.round, paused_left = greatest(0, ceil(extract(epoch from (r.clock_ends_at - now()))))::int where season = r.season;
    return jsonb_build_object('now', now(), 'acted', true);
  end if;
  if public.is_bot_team(sl.team_id) then
    if now() >= least(coalesce(r.bot_pick_at, r.clock_ends_at), r.clock_ends_at) then perform public.draft_auto_pick(r.season, 'bot'); did := true; end if;
    return jsonb_build_object('now', now(), 'acted', did);
  end if;
  if now() < r.clock_ends_at then return jsonb_build_object('now', now(), 'acted', false); end if;
  if public.setting_int('draft_auto_timeout', 0) = 1 and now() > r.clock_ends_at + interval '3 seconds' then perform public.draft_auto_pick(r.season, 'auto'); return jsonb_build_object('now', now(), 'acted', true); end if;
  return jsonb_build_object('now', now(), 'acted', false, 'waiting', 'commissioner');
end $$;

-- Commissioner: more time for the team on the clock (also while paused, or after it ran out).
create or replace function public.draft_add_time(p_secs int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare r public.draft_room;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if p_secs is null or p_secs < 1 or p_secs > 600 then raise exception 'Pick a time up to 10 minutes'; end if;
  select * into r from public.draft_room d where d.season = public.setting_int('current_season') for update;
  if r.season is null or r.status not in ('live', 'paused') or r.pick_state <> 'clock' then raise exception 'Nobody is on the clock'; end if;
  if r.status = 'paused' then update public.draft_room set paused_left = coalesce(paused_left, 0) + p_secs where season = r.season;
  else update public.draft_room set clock_ends_at = greatest(clock_ends_at, now()) + make_interval(secs => p_secs) where season = r.season; end if;
  return jsonb_build_object('added', p_secs);
end $$;

revoke all on function public.draft_moment(), public.pick_number(text, text) from public, anon, authenticated;
revoke all on function public.draft_open(boolean), public.draft_add_time(int), public.draft_live() from public, anon;
grant execute on function public.draft_open(boolean), public.draft_add_time(int) to authenticated;
grant execute on function public.draft_live() to anon, authenticated;
