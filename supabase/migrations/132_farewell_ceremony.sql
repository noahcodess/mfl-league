-- 132: Birthday & Farewell becomes a real ceremony. Only the commissioner sees the show; everyone else counts down to it, then
-- finds out who retired when his show reaches its last slide. Until then the server keeps it quiet for everybody but him:
-- retirement log entries are hidden, farewell_stats answers nothing, and the league loads as it was right before the birthday
-- (farewell_state's 'before', from the snapshot). Nothing stays hidden forever: it all opens an hour after the birthday ran, or
-- as soon as the offseason moves on. The countdown never runs it by itself any more: the commissioner starts it.
create table if not exists public.farewell_show (season int primary key, finished_at timestamptz not null default now());
alter table public.farewell_show enable row level security;   -- no policies: only the functions below touch it

-- When this season's birthday ran, if the ceremony hasn't finished yet and it's still a secret (null: nothing to hide).
create or replace function public.farewell_pending() returns timestamptz language sql stable security definer set search_path to '' as $$
  select b.created_at from (select created_at from public.league_events where kind = 'birthday' and season = public.setting_int('current_season') order by id desc limit 1) b
  where (select value #>> '{}' from public.league_settings where key = 'phase') = 'offseason' and public.setting_int('offseason_step') = 1
    and b.created_at > now() - interval '1 hour'
    and not exists (select 1 from public.farewell_show f where f.season = public.setting_int('current_season') and f.finished_at >= b.created_at)
$$;
-- Can whoever is asking see who retired?
create or replace function public.farewell_shown() returns boolean language sql stable security definer set search_path to '' as $$
  select public.farewell_pending() is null or public.is_commissioner()
$$;

drop policy if exists "anyone reads league events" on public.league_events;
create policy "anyone reads league events" on public.league_events for select to anon, authenticated
  using (kind <> 'retired' or (select public.farewell_shown()));

-- What everyone's site reads (and checks every few seconds around the ceremony): the date, whether it ran, and whether it's been
-- revealed. p_full, for anyone who shouldn't know yet: the players as they were right before it.
create or replace function public.farewell_state(p_full boolean default false) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare cs int := public.setting_int('current_season'); pend timestamptz := public.farewell_pending(); boss boolean := public.is_commissioner(); s public.league_snapshots; bef jsonb;
  ran timestamptz := (select created_at from public.league_events where kind = 'birthday' and season = cs order by id desc limit 1);
begin
  if p_full and pend is not null and not boss then
    select * into s from public.league_snapshots where label like 'Before Birthday%' order by id desc limit 1;
    if s.id is not null then
      bef := jsonb_build_object(
        'players', (select jsonb_agg(x) from jsonb_array_elements(s.players) x where x ->> 'status' in ('active', 'free_agent')),
        'gone', (select coalesce(jsonb_agg(to_jsonb(p)), '[]') from public.players p where p.status = 'retired' and p.id in (select x ->> 'id' from jsonb_array_elements(s.players) x where x ->> 'status' in ('active', 'free_agent'))),
        'contracts', (select coalesce(jsonb_agg(c), '[]') from jsonb_array_elements(s.contracts) c where c ->> 'status' = 'active'));
    end if;
  end if;
  return jsonb_build_object('season', cs, 'step', public.setting_int('offseason_step'), 'boss', boss,
    'at', (select starts_at from public.league_schedule where season = cs and kind = 'birthday'), 'ran_at', ran,
    'finished', exists (select 1 from public.farewell_show f where f.season = cs and f.finished_at >= ran), 'secret', pend is not null, 'before', bef);
end $$;

-- The commissioner's show reached its last slide: everyone gets to see who retired.
create or replace function public.farewell_finish() returns jsonb language plpgsql security definer set search_path to '' as $$
declare cs int := public.setting_int('current_season');
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.league_events where kind = 'birthday' and season = cs) then raise exception 'Birthday & Farewell hasn''t happened yet'; end if;
  insert into public.farewell_show (season, finished_at) values (cs, now()) on conflict (season) do update set finished_at = excluded.finished_at;
  return jsonb_build_object('ok', true);
end $$;

-- farewell_stats (131) gives nothing away early
do $do$
declare d text := pg_get_functiondef('public.farewell_stats(integer)'::regprocedure); n text;
begin
  n := replace(d, 'where kind = ''retired'' and season = p_season and player_id is not null', 'where kind = ''retired'' and season = p_season and player_id is not null and public.farewell_shown()');
  if n = d and d not like '%farewell_shown%' then raise exception 'farewell_stats: marker not found'; end if;
  execute n;
end $do$;

-- The commissioner starts the ceremony himself, so its date can't run it any more
create or replace function public.auto_kinds() returns text[] language sql immutable set search_path to '' as $$
  select '{resign,fa_open,fa_round_1,fa_round_2,fa_round_3,fa_round_4,camp}'::text[]
$$;
update public.league_schedule set auto = false where kind = 'birthday' and auto;

revoke all on function public.farewell_pending() from public, anon, authenticated;
revoke all on function public.farewell_shown() from public;
grant execute on function public.farewell_shown() to anon, authenticated;
revoke all on function public.farewell_state(boolean) from public;
grant execute on function public.farewell_state(boolean) to anon, authenticated;
revoke all on function public.farewell_finish() from public, anon;
grant execute on function public.farewell_finish() to authenticated;
