-- Guardrails: the league can't skip a ceremony or move on while something is still open. next_step_block() is the one place that knows what has to happen first: the Commissioner's Desk
-- reads it to lock the button and say why, and the functions that move the league refuse for the same reason. Undo only ever goes back inside this offseason.

-- Did this season's Birthday & Farewell show reach its last slide (since the birthday last ran)?
create or replace function public.farewell_done() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.farewell_show f where f.season = public.setting_int('current_season') and f.finished_at >= public.step_ran_at('birthday')) $$;
revoke all on function public.farewell_done() from public, anon;

-- A game that kicked off and isn't over: { id, label }, or null.
create or replace function public.game_on_now() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('id', g.id, 'label', format('%s at %s', a.nickname, h.nickname)) from public.game_state s join public.games g on g.id = s.game_id join public.teams a on a.id = g.away_team join public.teams h on h.id = g.home_team
  where g.season = public.setting_int('current_season') and g.status <> 'final' and s.seed is not null and s.status in ('live', 'halftime') order by s.updated_at desc nulls last limit 1 $$;
revoke all on function public.game_on_now() from public, anon;

-- What has to happen before the league's next step: null when nothing does, or { key, why, game }.
create or replace function public.next_step_block() returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare s int := public.setting_int('current_season'); ph text := (select value #>> '{}' from public.league_settings where key = 'phase'); st int := public.setting_int('offseason_step');
  wk int := coalesce(public.setting_int('current_week'), 1); rnd int := public.setting_int('fa_round'); rnds int := public.setting_int('fa_rounds'); g jsonb; n int;
begin
  if ph = 'regular_season' then
    g := public.game_on_now();
    if g is not null then return jsonb_build_object('key', 'game', 'why', format('%s is still being played. Finish it first.', g ->> 'label'), 'game', g -> 'id'); end if;
    if wk = 13 and not exists (select 1 from public.award_ceremony where season = s and in_test = public.in_sandbox() and finished_at is not null) then
      return jsonb_build_object('key', 'awards', 'why', 'Hold the award ceremony first. The playoffs open when the show ends.'); end if;
    return null;
  end if;
  if st = 1 and not public.farewell_done() then return jsonb_build_object('key', 'farewell', 'why', 'Finish the Birthday & Farewell show first. Coaches find out who retired when it ends.'); end if;
  if st in (2, 3) then
    n := (select count(*) from public.negotiations where status = 'agreed');
    if n > 0 then return jsonb_build_object('key', 'deals', 'why', format('Approve or deny the %s waiting on you first.', case when n = 1 then 'deal' else n || ' deals' end)); end if;
  end if;
  if st = 3 then
    if rnd < rnds then return jsonb_build_object('key', 'rounds', 'why', format('Finish free agency first (%s of %s rounds done).', rnd, rnds)); end if;
    if not exists (select 1 from public.draft_room where season = s and status = 'done') and exists (select 1 from public.draft_slots(s)) then return jsonb_build_object('key', 'draft', 'why', 'Hold the draft first.'); end if;
  end if;
  if st = 4 then
    if (select count(*) from public.games where season = s and kind = 'regular' and week between 1 and 12) < 96 then return jsonb_build_object('key', 'schedule', 'why', format('Make the Season %s schedule first.', s)); end if;
    g := public.game_on_now();
    if g is not null then return jsonb_build_object('key', 'game', 'why', format('%s is still being played. Finish it first.', g ->> 'label'), 'game', g -> 'id'); end if;
  end if;
  return null;
end $$;
revoke all on function public.next_step_block() from public, anon;
grant execute on function public.next_step_block() to authenticated;

-- The snapshot Undo goes back to: the newest one, only if it's from this same offseason and no real game has been played since.
create or replace function public.undo_target() returns bigint language sql stable security definer set search_path to '' as $$
  select x.id from (select id, settings from public.league_snapshots order by id desc limit 1) x
  where (x.settings ->> 'current_season')::int = public.setting_int('current_season') and (x.settings ->> 'phase') = 'offseason' and coalesce((x.settings ->> 'offseason_step')::int, 0) >= 0
    and public.setting_int('offseason_step') >= 0
    and not exists (select 1 from public.games g left join public.game_state s on s.game_id = g.id where g.season = public.setting_int('current_season') and g.kind <> 'preseason' and (g.status = 'final' or s.status in ('live', 'halftime')))
$$;
revoke all on function public.undo_target() from public, anon;

-- p_from: the step the Desk was looking at, so a second click (or a second window) can't move the league twice.
drop function if exists public.advance_offseason();
CREATE OR REPLACE FUNCTION public.advance_offseason(p_from int default null)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s int := public.setting_int('current_season');
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  perform 1 from public.league_settings where key = 'offseason_step' for update;
  if p_from is not null and (p_from <> public.setting_int('offseason_step') or (select value #>> '{}' from public.league_settings where key = 'phase') <> 'offseason') then raise exception 'The league already moved on in another window. Check where it is, then go again.'; end if;
  if (select value #>> '{}' from public.league_settings where key = 'phase') = 'offseason' and public.setting_int('offseason_step') = -1 then
    update public.league_settings set value = to_jsonb(s + 1) where key = 'current_season';
    update public.league_settings set value = '0' where key = 'offseason_step';
    update public.league_settings set value = to_jsonb(coalesce(public.setting_int('league_clock'), 0) + 1) where key = 'league_clock';
    perform public.log_event('season_start', null, null, format('Season %s begins: Birthday & Farewell is next', s + 1));
    return jsonb_build_object('step', 'History updates', 'affected', 0, 'season', s + 1);
  end if;
  return public.advance_offseason_core();
end $function$;
revoke all on function public.advance_offseason(int) from public, anon;
grant execute on function public.advance_offseason(int) to authenticated, service_role;


-- The rest are one-line checks inside functions that already exist. Each is put in by swapping one exact piece of its text, and it stops if that piece isn't there exactly once.
do $do$
declare r record; d text;
begin
  for r in select * from (values
    ($n$last_snapshot_label()$n$, $a$order by id desc limit 1$a$, $b$where id = public.undo_target()$b$),
    ($n$undo_last_step()$n$, $a$select * into s from public.league_snapshots order by id desc limit 1;$a$, $b$select * into s from public.league_snapshots where id = public.undo_target();$b$),
    ($n$advance_offseason_core()$n$, $a$if step in (2, 3) and exists (select 1 from public.negotiations where status = 'agreed') then
    raise exception 'Approve or deny the deals waiting in your inbox first';
  end if;$a$, $b$if public.next_step_block() is not null then raise exception '%', public.next_step_block() ->> 'why'; end if;$b$),
    ($n$auto_tick()$n$, $a$if r.kind = 'resign' and public.farewell_pending() is not null$a$, $b$if r.kind = 'resign' and step = 1 and public.farewell_pending() is not null$b$),
    ($n$advance_playoffs(jsonb)$n$, $a$  if v_wk >= 16 then$a$, $b$  if public.next_step_block() is not null then raise exception '%', public.next_step_block() ->> 'why'; end if;
  if v_wk >= 16 then$b$),
    ($n$lock_award_finalists(int)$n$, $a$  select count(*), count(*) filter$a$, $b$  if exists (select 1 from public.award_ceremony where season = p_season and in_test = public.in_sandbox() and locked_at is not null) then return jsonb_build_object('ok', true); end if;
  if not exists (select 1 from public.games where season = p_season and kind = 'regular') or exists (select 1 from public.games where season = p_season and kind = 'regular' and status <> 'final') then
    raise exception 'Play every Week 12 game first, so the finalists come from the whole season'; end if;
  select count(*), count(*) filter$b$),
    ($n$award_show_step(int, text)$n$, $a$elsif p_step = 'start' then update$a$, $b$elsif p_step = 'start' and c.started_at is null and (p_season <> public.setting_int('current_season') or coalesce(public.setting_int('current_week'), 1) <> 13 or (select value #>> '{}' from public.league_settings where key = 'phase') <> 'regular_season') then raise exception 'The show comes after Week 12. Go to the award ceremony on the Commissioner''s Desk first.';
  elsif p_step = 'finish' and c.started_at is null then raise exception 'Start the show first';
  elsif p_step = 'start' then update$b$),
    ($n$game_start(bigint)$n$, $a$  perform public.bot_set_depth(g.home_team);$a$, $b$  if g.status = 'final' then raise exception 'That game is final.'; end if;
  if g.season <> public.setting_int('current_season') then raise exception 'That game isn''t this season.'; end if;
  if g.kind = 'preseason' then
    if (select value #>> '{}' from public.league_settings where key = 'phase') <> 'offseason' then raise exception 'The preseason is over.'; end if;
  elsif (select value #>> '{}' from public.league_settings where key = 'phase') <> 'regular_season' then raise exception 'The season hasn''t started yet. Start it from the Commissioner''s Desk first.';
  elsif g.kind = 'regular' and exists (select 1 from public.games x where x.season = g.season and x.kind = 'regular' and x.week < g.week and x.status <> 'final') then raise exception 'Finish the earlier weeks first.'; end if;
  perform public.bot_set_depth(g.home_team);$b$),
    ($n$save_season_schedule(int, jsonb)$n$, $a$  drop table if exists _g;$a$, $b$  if exists (select 1 from public.game_state s join public.games g on g.id = s.game_id where g.season = p_season and g.kind = 'regular' and s.status in ('live', 'halftime')) then raise exception 'A game is being played right now. Finish it first.'; end if;
  drop table if exists _g;$b$),
    ($n$swap_schedule_weeks(int, int, int)$n$, $a$  update public.games set week$a$, $b$  if exists (select 1 from public.game_state s join public.games g on g.id = s.game_id where g.season = p_season and g.kind = 'regular' and s.status in ('live', 'halftime')) then raise exception 'A game is being played right now. Finish it first.'; end if;
  update public.games set week$b$),
    ($n$sandbox_enter()$n$, $a$raise exception 'TEST mode is already on'; end if;$a$, $b$raise exception 'TEST mode is already on'; end if;
  if public.game_on_now() is not null then raise exception '% is still being played. Finish it before TEST mode.', public.game_on_now() ->> 'label'; end if;
  if exists (select 1 from public.draft_room where season = public.setting_int('current_season') and status in ('live', 'paused')) then raise exception 'The draft is on right now. Finish it before TEST mode.'; end if;
  if exists (select 1 from public.award_ceremony where season = public.setting_int('current_season') and not in_test and started_at is not null and finished_at is null) then raise exception 'The award show is on right now. Finish it before TEST mode.'; end if;
  if public.farewell_pending() is not null then raise exception 'Birthday & Farewell is on right now. Finish it before TEST mode.'; end if;$b$)
  ) v(fn, was, now) loop
    d := pg_get_functiondef(('public.' || r.fn)::regprocedure);
    if (length(d) - length(replace(d, r.was, ''))) / length(r.was) <> 1 then raise exception 'Guardrails: % changed, look at it first', r.fn; end if;
    execute replace(d, r.was, r.now);
  end loop;
end $do$;
