-- TEST mode: a real coach can still run his own team. The bot on his team only does what he leaves undone. Everything he does in TEST mode is undone when it ends, like the rest.
create or replace function public.my_coach_team() returns text language sql stable security definer set search_path to '' as $$ select public.my_team_id() $$;

alter table public.fa_offers add column if not exists by_coach boolean;   -- a person made this offer, so the commissioner approves the deal

do $do$
declare r record; d text;
begin
  for r in select * from (values
    (1, 'bot_resign_all()', $q$g.player_id = p.id and g.status = 'walked')$q$, $q$g.player_id = p.id and g.status in ('walked', 'agreed'))$q$),
    (2, 'bot_star_bids()', $q$for tm in select t.id from public.teams t where public.is_bot_team(t.id) order by random() loop$q$, $q$for tm in select t.id from public.teams t where public.is_bot_team(t.id) and not public.coach_is_bidding(t.id) order by random() loop$q$),
    (3, 'bot_fa_offers()', $q$for tm in select t.id from public.teams t where public.is_bot_team(t.id) order by random() loop$q$, $q$for tm in select t.id from public.teams t where public.is_bot_team(t.id) and not public.coach_is_bidding(t.id) order by random() loop$q$),
    (4, 'run_fa_round_core()', $q$if public.is_bot_team(ofr.team_id) then$q$, $q$if public.is_bot_team(ofr.team_id) and ofr.by_coach is not true then$q$),
    (5, 'draft_set_clock(integer,integer)', $q$bot := case when public.is_bot_team(sl.team_id) then$q$, $q$bot := case when public.is_bot_team(sl.team_id) and not public.coach_is_here(sl.team_id) then$q$),
    (6, 'sandbox_enter()', $q$    ('player_drip', ($q$, $q$    ('team_specialists', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.team_specialists t)),
    ('player_drip', ($q$),
    (7, 'sandbox_exit()', $q$  delete from public.league_schedule where true;$q$, $q$  select rows into b from public.sandbox_backup where name = 'team_specialists';
  if b is not null then delete from public.team_specialists where true; insert into public.team_specialists select * from jsonb_populate_recordset(null::public.team_specialists, b); end if;
  delete from public.league_schedule where true;$q$),
    (8, 'make_fa_offer(text,integer,integer,text)', $q$  if p_role not in ('starter', 'backup') then raise exception 'Pick a role'; end if;$q$, $q$  p_role := case when p.stars >= 3 then 'starter' else 'backup' end;   -- nobody picks a role anymore; this only breaks ties on the depth chart$q$),
    (9, 'make_fa_offer(text,integer,integer,text)', $q$season, round, years, per_year, role)$q$, $q$season, round, years, per_year, role, by_coach)$q$),
    (10, 'make_fa_offer(text,integer,integer,text)', $q$p_years, p_per_year, p_role);
  return$q$, $q$p_years, p_per_year, p_role, true);
  return$q$),
    (11, 'make_fa_offer(text,integer,integer,text)', $q$p_per_year integer, p_role text)$q$, $q$p_per_year integer, p_role text DEFAULT NULL::text)$q$)) v(i, f, a, b) order by i loop
    if r.i = 1 then
      -- a person coaches this team and has offers out: his bot stays out of the bidding. And: he's on the site right now, so the draft waits for him.
      execute $f$create or replace function public.coach_is_bidding(p_team text) returns boolean language sql stable security definer set search_path to '' as $b$ select exists (select 1 from public.fa_offers where team_id = p_team and status = 'open' and by_coach) $b$ $f$;
      execute $f$create or replace function public.coach_is_here(p_team text) returns boolean language sql stable security definer set search_path to '' as $b$ select exists (select 1 from public.profiles p join public.user_presence u on u.user_id = p.user_id where p.team_id = p_team and p.role = 'coach' and u.last_seen > now() - interval '2 minutes') $b$ $f$;
    end if;
    d := pg_get_functiondef(('public.' || r.f)::regprocedure);
    if (length(d) - length(replace(d, r.a, ''))) / length(r.a) <> 1 then raise exception 'marker % not found once in %', r.i, r.f; end if;
    execute replace(d, r.a, r.b);
  end loop;
end $do$;
revoke execute on function public.coach_is_bidding(text), public.coach_is_here(text) from public, anon, authenticated;
