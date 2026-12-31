-- Cutting a player, the same rule for coaches and bots: half of his yearly pay stays on the cap this season, and a quarter of it next season if his deal ran longer. Cheap deals ($30K or less a
-- year) cost nothing to cut. He's a free agent right away. A traded player's whole salary moves to his new team the moment the trade goes through (it always did), and nothing stays behind.
create table if not exists public.dead_cap (id bigint generated always as identity primary key, team_id text not null references public.teams (id) on update cascade, player_id text, name text not null, season int not null, amount int not null check (amount > 0), created_at timestamptz not null default now());
alter table public.dead_cap enable row level security;
drop policy if exists dead_cap_read on public.dead_cap; create policy dead_cap_read on public.dead_cap for select using (true);

create or replace function public.dead_money(p_per int, p_left int) returns int[] language sql immutable set search_path to '' as $$ select case when p_per <= 30000 then '{0,0}'::int[] else array[public.round5k(p_per * 0.5), case when p_left > 1 then public.round5k(p_per * 0.25) else 0 end]::int[] end $$;
create or replace function public.team_cap_committed(p_team text) returns integer language sql stable security definer set search_path to '' as $$
  select (coalesce((select sum(per_year) from public.contracts where team_id = p_team and status = 'active' and last_season >= public.setting_int('current_season')), 0)
        + coalesce((select sum((offer->>'per_year')::int) from public.negotiations where team_id = p_team and status = 'agreed'), 0)
        + coalesce((select sum(amount) from public.dead_cap where team_id = p_team and season = public.setting_int('current_season')), 0))::int $$;

-- He's off the team: the contract ends, the dead money is written down, and everything that was about him here (trade block, trade request, open offers) is cleaned up.
create or replace function public.drop_player(p_player text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare p public.players; c public.contracts; cs int := public.setting_int('current_season'); d int[] := '{0,0}'; i int;
begin
  select * into p from public.players where id = p_player for update; select * into c from public.contracts where player_id = p_player and status = 'active' and last_season >= cs order by id desc limit 1;
  if c.id is not null then d := public.dead_money(c.per_year, c.last_season - cs + 1); end if;
  for i in 1..2 loop if d[i] > 0 then insert into public.dead_cap (team_id, player_id, name, season, amount) values (p.team_id, p.id, p.name, cs + i - 1, d[i]); end if; end loop;
  update public.contracts set status = 'released' where player_id = p.id and status = 'active';
  delete from public.trade_block where player_id = p.id; delete from public.untouchables where player_id = p.id;
  update public.trade_requests set status = 'released', closed_at = now(), note = 'Cut' where player_id = p.id and status = 'open';
  update public.trades t set status = 'expired', decided_at = now(), decided_by = 'system' where t.status = 'pending' and exists (select 1 from public.trade_items i where i.trade_id = t.id and i.player_id = p.id);
  update public.players set status = 'free_agent', previous_team_id = p.team_id, left_season = cs, left_how = 'let_go', team_id = null, number = null, depth = null, slot = null where id = p.id;
  perform public.place_depth(p.team_id, p.position);
  return jsonb_build_object('now', d[1], 'next', d[2], 'saved', coalesce(c.per_year, 0) - d[1]);
end $$;
create or replace function public.cut_player(p_player text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare me text := public.my_coach_team(); p public.players; r jsonb; need int;
begin
  if me is null then raise exception 'Only a team''s coach can cut a player'; end if;
  select * into p from public.players where id = p_player; if p.team_id is distinct from me or p.status <> 'active' then raise exception 'He isn''t on your team'; end if;
  if exists (select 1 from public.game_state s join public.games g on g.id = s.game_id where g.season = public.setting_int('current_season') and g.status <> 'final' and s.seed is not null and s.status in ('live', 'halftime') and me in (g.home_team, g.away_team)) then raise exception 'Your game is being played right now. Cut him after it.'; end if;
  need := (select starters from public.roster_template where position = p.position);
  if (select count(*) from public.players x where x.team_id = me and x.status = 'active' and x.position = p.position) <= need and (select value #>> '{}' from public.league_settings where key = 'phase') = 'regular_season' then raise exception 'You need at least % at % during the season', need, p.position; end if;
  r := public.drop_player(p.id);
  perform public.log_event('free_agent', p.id, me, format('%s cut %s', (select name from public.teams where id = me), p.name), r); return r;
end $$;
revoke all on function public.drop_player(text) from public, anon, authenticated; revoke all on function public.cut_player(text) from public, anon; grant execute on function public.cut_player(text) to authenticated;

do $do$
declare r record; d text;
begin
  for r in select * from (values
    ('bot_trim_rosters', $a$update public.contracts set status = 'released' where player_id = x.id and status = 'active';$a$, $b$perform public.drop_player(x.id);$b$),
    ('bot_trim_rosters', $a$update public.players set status = 'free_agent', previous_team_id = tm.id, left_season = cs, left_how = 'let_go', team_id = null, number = null, depth = null, slot = null where id = x.id;$a$, ''),
    ('bot_trim_rosters', 'perform public.place_depth(tm.id, x.position);', ''),
    ('take_snapshot', $a$'coaches', (select jsonb_agg$a$, $b$'dead', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.dead_cap x), 'coaches', (select jsonb_agg$b$),
    ('undo_last_step', $a$if s.draft ? 'pool' then$a$, $b$if s.draft ? 'dead' then delete from public.dead_cap where true; insert into public.dead_cap overriding system value select * from jsonb_populate_recordset(null::public.dead_cap, s.draft -> 'dead'); end if;
  if s.draft ? 'pool' then$b$),
    ('sandbox_enter', $a$('coach_pool',$a$, $b$('dead_cap', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.dead_cap t)), ('coach_pool',$b$),
    ('sandbox_exit', $a$if exists (select 1 from public.sandbox_backup where name = 'coach_pool') then$a$, $b$delete from public.dead_cap where true; insert into public.dead_cap overriding system value select * from jsonb_populate_recordset(null::public.dead_cap, coalesce((select rows from public.sandbox_backup where name = 'dead_cap'), '[]'));
  if exists (select 1 from public.sandbox_backup where name = 'coach_pool') then$b$)
  ) v(fn, was, now) loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = r.fn;
    if (length(d) - length(replace(d, r.was, ''))) / length(r.was) <> 1 then raise exception '167: % changed, look at it first (%)', r.fn, left(r.was, 60); end if;
    execute replace(d, r.was, r.now);
  end loop;
end $do$;
