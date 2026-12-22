-- A coach picks his returner (punts and kickoffs; nobody picked = the best one on the roster does it). Nobody gets hurt on special teams
-- unless the commissioner turns that on. Uniforms and end zones are his to change now, so coaches can't send requests for them anymore.
create table if not exists public.team_specialists (team_id text primary key references public.teams(id) on update cascade on delete cascade, returner text, updated_at timestamptz not null default now());
alter table public.team_specialists enable row level security;
create policy "everyone can see who returns kicks" on public.team_specialists for select using (true);
grant select on public.team_specialists to anon, authenticated;

create or replace function public.set_returner(p_player text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare me text := public.my_coach_team(); p public.players;
begin
  if me is null then raise exception 'Only a team''s coach can pick a returner'; end if;
  if p_player is not null then
    select * into p from public.players where id = p_player;
    if p.id is null or p.team_id is distinct from me or p.status <> 'active' then raise exception 'He isn''t on your team'; end if;
    if p.position not in ('WR', 'RB', 'CB', 'SS', 'TE', 'LB') then raise exception 'Linemen, quarterbacks and kickers don''t return kicks'; end if;
  end if;
  insert into public.team_specialists (team_id, returner) values (me, p_player) on conflict (team_id) do update set returner = excluded.returner, updated_at = now();
  return jsonb_build_object('returner', p_player);
end $$;
revoke execute on function public.set_returner(text) from public, anon;
grant execute on function public.set_returner(text) to authenticated;
revoke execute on function public.request_jersey_change(integer, text, jsonb), public.request_endzone_change(text, text, text, text) from public, anon, authenticated;

insert into public.league_settings (key, value) values ('special_teams_injuries', '0') on conflict (key) do nothing;
do $do$
declare d text := pg_get_functiondef('public.set_league_number(text,integer)'::regprocedure); a text := $q$('regression_from_season', 1, 99),$q$;
begin
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'marker not found'; end if;
  execute replace(d, a, a || $q$ ('special_teams_injuries', 0, 1),$q$);
end $do$;
