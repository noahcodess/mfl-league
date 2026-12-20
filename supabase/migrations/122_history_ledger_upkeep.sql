-- Keeping the history ledger (121) up to date: saving, re-doing or removing a game updates only the players in it.
-- If anything ever goes wrong while updating, the game still saves: the ledger is marked to rebuild itself on the
-- next look at the record book.

create table if not exists public.history_ledger_state (
  id int primary key default 1 check (id = 1), dirty boolean not null default false, note text, at timestamptz, rebuilt_at timestamptz
);
alter table public.history_ledger_state enable row level security;   -- no policies
insert into public.history_ledger_state (id) values (1) on conflict (id) do nothing;

-- Every stat line's sacks allowed and snaps (counted as a lineman would), for the league's line sack rate
create table if not exists public.history_ol (
  game_id bigint not null, player_id text not null, sa numeric, snaps numeric, primary key (game_id, player_id)
);
create index if not exists history_ol_player on public.history_ol (player_id);
alter table public.history_ol enable row level security;   -- no policies

create or replace function public.history_ol_calc(p_games bigint[]) returns setof public.history_ol
language sql stable security definer set search_path to '' as $$
  select s.game_id, s.player_id, case when jsonb_typeof(s.stats -> 'sa') = 'number' then (s.stats ->> 'sa')::numeric end,
    (public.history_line_stats(s.stats, 'OT', s.team_id, g.home_team, r.teams) ->> 'snaps')::numeric
  from public.player_game_stats s join public.games g on g.id = s.game_id and g.status = 'final'
  join public.players p on p.id = s.player_id left join public.game_results r on r.game_id = s.game_id
  where s.game_id = any(p_games)
$$;
revoke execute on function public.history_ol_calc(bigint[]) from public, anon, authenticated;

-- Everything, from scratch (also used when the record categories change)
create or replace function public.history_ledger_rebuild() returns jsonb
language plpgsql security definer set search_path to '' as $$
declare t0 timestamptz := clock_timestamp(); who text[];
begin
  delete from public.history_game where true;
  delete from public.history_season where true;
  delete from public.history_career where true;
  delete from public.history_ol where true;
  insert into public.history_game select * from public.history_game_calc(array(select id from public.games where status = 'final'));
  insert into public.history_ol select * from public.history_ol_calc(array(select id from public.games where status = 'final'));
  who := array(select distinct player_id from public.player_game_stats);
  insert into public.history_season select * from public.history_season_calc(who, null, null);
  insert into public.history_career select * from public.history_career_calc(array(select h from public.history_season h));
  update public.history_ledger_state set dirty = false, rebuilt_at = now() where id = 1;
  delete from public.history_cache where true;
  delete from public.history_team_cache where true;
  return jsonb_build_object('games', (select count(*) from public.history_game), 'seasons', (select count(*) from public.history_season),
    'careers', (select count(*) from public.history_career), 'seconds', round(extract(epoch from clock_timestamp() - t0)::numeric, 2));
end $$;

-- These games' values and these players' seasons (p_seasons lines up with p_players; null = every season) and careers
create or replace function public.history_ledger_touch(p_games bigint[], p_players text[], p_seasons int[]) returns void
language plpgsql security definer set search_path to '' as $$
declare who text[] := array(select distinct x from unnest(p_players) x where x is not null);
begin
  begin
    if cardinality(coalesce(p_games, '{}')) > 0 then
      delete from public.history_game where game_id = any(p_games);
      insert into public.history_game select * from public.history_game_calc(p_games);
      delete from public.history_ol where game_id = any(p_games);
      insert into public.history_ol select * from public.history_ol_calc(p_games);
    end if;
    if cardinality(who) > 0 then
      delete from public.history_season h using (select distinct x.p, x.s from unnest(p_players, p_seasons) x(p, s)) x
        where h.player_id = x.p and (x.s is null or h.season = x.s);
      insert into public.history_season select * from public.history_season_calc(p_players, p_seasons, null);
      delete from public.history_career where player_id = any(who);
      insert into public.history_career select * from public.history_career_calc(array(select h from public.history_season h where h.player_id = any(who)));
    end if;
  exception when others then
    update public.history_ledger_state set dirty = true, note = sqlerrm, at = now() where id = 1;
    raise warning 'history ledger: %', sqlerrm;
  end;
end $$;

-- If an update ever failed, rebuild before the record book is read
create or replace function public.history_ledger_heal() returns void
language plpgsql security definer set search_path to '' as $$
begin
  if exists (select 1 from public.history_ledger_state where id = 1 and dirty) then perform public.history_ledger_rebuild(); end if;
end $$;

-- Stat lines added, removed or changed
create or replace function public.history_ledger_stats() returns trigger
language plpgsql security definer set search_path to '' as $$
declare g bigint[]; p text[]; s int[];
begin
  if tg_op = 'INSERT' then
    select array_agg(distinct game_id) into g from history_new;
    select array_agg(player_id), array_agg(season) into p, s from (select distinct player_id, season from history_new) x;
  elsif tg_op = 'DELETE' then
    select array_agg(distinct game_id) into g from history_old;
    select array_agg(player_id), array_agg(season) into p, s from (select distinct player_id, season from history_old) x;
  else
    select array_agg(distinct game_id) into g from (select game_id from history_new union select game_id from history_old) x;
    select array_agg(player_id), array_agg(season) into p, s from (select player_id, season from history_new union select player_id, season from history_old) x;
  end if;
  perform public.history_ledger_touch(g, p, s);
  return null;
end $$;

drop trigger if exists player_game_stats_history_ins on public.player_game_stats;
drop trigger if exists player_game_stats_history_del on public.player_game_stats;
drop trigger if exists player_game_stats_history_upd on public.player_game_stats;
create trigger player_game_stats_history_ins after insert on public.player_game_stats
  referencing new table as history_new for each statement execute function public.history_ledger_stats();
create trigger player_game_stats_history_del after delete on public.player_game_stats
  referencing old table as history_old for each statement execute function public.history_ledger_stats();
create trigger player_game_stats_history_upd after update on public.player_game_stats
  referencing old table as history_old new table as history_new for each statement execute function public.history_ledger_stats();

-- A position change moves a player between groups (offensive line, snaps): redo his seasons
create or replace function public.history_ledger_position() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if exists (select 1 from public.player_game_stats where player_id = new.id) then
    perform public.history_ledger_touch(null, array[new.id], array[null::int]);
  end if;
  return null;
end $$;
drop trigger if exists players_history_position on public.players;
create trigger players_history_position after update of position on public.players
  for each row when (old.position is distinct from new.position) execute function public.history_ledger_position();

-- New or changed record categories: rebuild everything
create or replace function public.history_ledger_categories() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  perform public.history_ledger_rebuild();
  return null;
end $$;
drop trigger if exists history_categories_ledger on public.history_categories;
create trigger history_categories_ledger after insert or update or delete on public.history_categories
  for each statement execute function public.history_ledger_categories();

revoke execute on function public.history_ledger_rebuild(), public.history_ledger_touch(bigint[], text[], int[]),
  public.history_ledger_heal() from public, anon, authenticated;

select public.history_ledger_rebuild();
