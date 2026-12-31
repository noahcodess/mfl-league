-- Coaches, rebuilt. No coach belongs to a team anymore: there's a small pool of coaches looking for a job (about 10, never under 7 or over 15), bot teams fire and hire from it, and when a
-- real coach takes over, the bot coach goes to the pool. A real coach can hire one of them as his assistant. Five new ratings that all do something, a hidden potential you have to scout,
-- and coaches grow toward it. Every person has an id (c-... a bot, p-... a real person), so he keeps his face, his ratings and his history wherever he goes.
alter table public.coaches add column if not exists coach_id text, add column if not exists stints jsonb default '[]', add column if not exists hot int default 0;   -- hot: seasons in a row that went worse than they should have
create table if not exists public.coach_pool (coach_id text primary key, name text not null, looks jsonb, ratings jsonb not null, brain jsonb, stints jsonb default '[]', since int, last_team text, created_at timestamptz default now());
create table if not exists public.coach_assistants (team_id text primary key references public.teams (id) on update cascade, coach_id text not null, name text not null, looks jsonb, ratings jsonb not null, brain jsonb, stints jsonb default '[]', since int);
create table if not exists public.coach_ceiling (coach_id text primary key, potential numeric not null);   -- server only: nobody reads it without a scout
create table if not exists public.coach_scouts (team_id text not null references public.teams (id) on update cascade, coach_id text not null, season int not null, primary key (team_id, coach_id));
alter table public.coach_pool enable row level security; alter table public.coach_assistants enable row level security; alter table public.coach_ceiling enable row level security; alter table public.coach_scouts enable row level security;
drop policy if exists coach_assistants_read on public.coach_assistants; create policy coach_assistants_read on public.coach_assistants for select using (true);

create or replace function public.coach_star(r jsonb) returns numeric language sql immutable set search_path to '' as $$
  select greatest(0.5, least(5, round(((coalesce((select avg(coalesce((r ->> k)::numeric, 50)) from unnest(array['offense', 'defense', 'game_day', 'development', 'recruiting']) k), 50) - 28) / 13) * 2) / 2))::numeric(2, 1) $$;
-- One rating of a team's coach. A real coach's assistant covers half the gap where he's better.
create or replace function public.coach_rating(p_team text, p_key text) returns numeric language sql stable security definer set search_path to '' as $$
  select c + 0.5 * greatest(0, coalesce(a, c) - c) from (select coalesce((select (ratings ->> p_key)::numeric from public.coaches where team_id = p_team), 62) c, (select (ratings ->> p_key)::numeric from public.coach_assistants where team_id = p_team) a) x $$;

-- A new face in the pool.
create or replace function public.coach_new() returns text language plpgsql security definer set search_path to '' as $$
declare i text := 'c-' || substr(md5(random()::text || clock_timestamp()::text), 1, 8); nm text; st numeric; r jsonb := '{}'; k text; tries int := 0;
begin
  loop nm := public.random_name('USA'); tries := tries + 1;
    exit when tries > 40 or not exists (select 1 from public.coaches where name = nm union all select 1 from public.coach_pool where name = nm union all select 1 from public.coach_assistants where name = nm); end loop;
  st := (array[1.5, 2, 2, 2.5, 2.5, 2.5, 3, 3, 3, 3.5, 3.5, 4])[1 + floor(random() * 12)::int];
  foreach k in array array['offense', 'defense', 'game_day', 'development', 'recruiting'] loop r := r || jsonb_build_object(k, least(95, greatest(25, round(28 + st * 13 + (random() + random() - 1) * 17)))::int); end loop;
  insert into public.coach_pool (coach_id, name, looks, ratings, brain, since) values (i, nm, '{}', r, public.make_bot_brain(null, (array['gunslinger', 'architect', 'old_school', 'moneyball', 'steady', 'former_player', 'dealmaker', 'talent_scout'])[1 + floor(random() * 8)::int]), public.setting_int('current_season'));
  insert into public.coach_ceiling values (i, least(5, greatest(public.coach_star(r), public.coach_star(r) + (array[0, 0, 0.5, 0.5, 1, 1, 1.5, 2])[1 + floor(random() * 8)::int])));
  return i;
end $$;
-- Never under 7 or over 15. A new season settles it around 10.
create or replace function public.coach_pool_fix(p_low int default 7, p_to int default 8, p_high int default 15) returns void language plpgsql security definer set search_path to '' as $$
begin
  if (select count(*) from public.coach_pool) < p_low then while (select count(*) from public.coach_pool) < p_to loop perform public.coach_new(); end loop; end if;
  while (select count(*) from public.coach_pool) > p_high loop   -- the ones nobody has called in the longest hang it up
    delete from public.coach_pool where coach_id = (select coach_id from public.coach_pool order by since, public.coach_star(ratings), random() limit 1); end loop;
end $$;

create or replace function public.stint_end(p jsonb, p_season int) returns jsonb language sql immutable set search_path to '' as $$
  select case when jsonb_array_length(coalesce(p, '[]')) = 0 or (p -> -1 ->> 'to') is not null then coalesce(p, '[]') else jsonb_set(p, array[(jsonb_array_length(p) - 1)::text, 'to'], to_jsonb(p_season)) end $$;
-- A bot coach (or an assistant) is out of a job. A real person never goes in the pool.
create or replace function public.coach_to_pool(p_team text, p_assistant boolean default false) returns void language plpgsql security definer set search_path to '' as $$
declare c record; cs int := public.setting_int('current_season');
begin
  if p_assistant then select coach_id, name, looks, ratings, brain, stints into c from public.coach_assistants where team_id = p_team; delete from public.coach_assistants where team_id = p_team;
  else select coach_id, name, looks, ratings, coalesce(brain -> 'own', brain) brain, stints into c from public.coaches where team_id = p_team; end if;
  if c.coach_id is null or c.coach_id like 'p-%' then return; end if;
  insert into public.coach_pool (coach_id, name, looks, ratings, brain, stints, since, last_team) values (c.coach_id, c.name, coalesce(c.looks, '{}') - 'shirtColor', c.ratings, c.brain, public.stint_end(c.stints, cs), cs, p_team)
    on conflict (coach_id) do nothing;
  if not p_assistant then update public.coaches set coach_id = null where team_id = p_team; end if;
end $$;
-- He takes the job. A team that's saved for a real coach keeps its quiet front office (the commissioner answers its trades), whoever is on the sideline.
create or replace function public.coach_hire(p_team text, p_coach text) returns void language plpgsql security definer set search_path to '' as $$
declare c public.coach_pool; cs int := public.setting_int('current_season'); st jsonb;
begin
  select * into c from public.coach_pool where coach_id = p_coach for update; if c.coach_id is null then raise exception 'Somebody else just hired him'; end if;
  delete from public.coach_pool where coach_id = p_coach; st := coalesce(c.stints, '[]') || jsonb_build_object('t', p_team, 'from', cs, 'to', null);
  insert into public.coaches (team_id, name, ratings) values (p_team, c.name, c.ratings) on conflict (team_id) do nothing;
  update public.coaches set coach_id = c.coach_id, name = c.name, looks = coalesce(c.looks, '{}'), ratings = c.ratings, potential = public.coach_star(c.ratings), stints = st, hot = 0, plan = null, updated_at = now(),
    scheme = '{"auto": true, "defense": "balanced", "offense": "balanced"}', brain = case when (select reserved from public.teams where id = p_team) then public.make_bot_brain(p_team) || jsonb_build_object('own', c.brain) else c.brain end where team_id = p_team;
  perform public.coach_pool_fix();
end $$;
-- The best man for the job as this team sees it: a rebuilding team wants somebody who can grow and develops young players, a contender wants game days. Never the one it just let go.
create or replace function public.coach_hire_best(p_team text) returns text language plpgsql security definer set search_path to '' as $$
declare w text := public.bot_style(p_team); i text; nm text;
begin
  perform public.coach_pool_fix();
  select p.coach_id, p.name into i, nm from public.coach_pool p left join public.coach_ceiling k using (coach_id) where p.last_team is distinct from p_team
    order by public.coach_star(p.ratings) + (coalesce(k.potential, 3) - public.coach_star(p.ratings)) * case w when 'rebuilding' then 0.6 when 'contender' then 0.15 else 0.35 end
      + ((p.ratings ->> case w when 'rebuilding' then 'development' when 'contender' then 'game_day' else 'recruiting' end)::numeric - 62) / 26 + random() * 0.9 desc limit 1;
  if i is not null then perform public.coach_hire(p_team, i); end if; return nm;
end $$;

-- Everybody who's in the league gets an id, the new ratings and a hidden potential. Safe to run twice (leaving TEST mode runs it too).
create or replace function public.coach_setup() returns void language plpgsql security definer set search_path to '' as $$
declare c record; h int; g numeric;
begin
  for c in select * from public.coaches where not ratings ? 'offense' or coach_id is null loop
    if c.coach_id is null then
      update public.coaches set coach_id = case when public.has_coach(c.team_id) then 'p-' || c.team_id else 'c-' || c.team_id end, looks = coalesce(looks, '{}') || jsonb_build_object('seed', coalesce(looks ->> 'seed', c.team_id)),
        stints = coalesce(nullif(stints, '[]'), jsonb_build_array(jsonb_build_object('t', c.team_id, 'from', 8, 'to', null))), hot = 0 where team_id = c.team_id; end if;
    if not c.ratings ? 'offense' then
      h := abs(hashtext(c.team_id || c.name)) % 19 - 9; g := coalesce((c.ratings ->> 'game_planning')::numeric, 60);
      update public.coaches set ratings = jsonb_build_object('offense', least(95, g + h)::int, 'defense', least(95, g - h)::int, 'game_day', round((g + coalesce((c.ratings ->> 'clutch')::numeric, 60)) / 2)::int,
        'development', coalesce((c.ratings ->> 'motivation')::int, 60), 'recruiting', coalesce((c.ratings ->> 'recruiting')::int, 60)) where team_id = c.team_id;
      insert into public.coach_ceiling select coach_id, greatest(c.potential, public.coach_star(ratings)) from public.coaches where team_id = c.team_id on conflict (coach_id) do nothing;
      update public.coaches set potential = case when coach_id like 'p-%' then 5 else public.coach_star(ratings) end where team_id = c.team_id;   -- a bot's real one stays with the scouts
    end if;
  end loop;
end $$;
select public.coach_setup();
do $$ begin for i in 1..10 loop exit when (select count(*) from public.coach_pool) >= 10; perform public.coach_new(); end loop; end $$;

-- Going back in time (undo, leaving TEST mode) puts the coaches back, but never puts a bot in the seat of a real coach who joined since, and never leaves a real coach somewhere he isn't anymore.
create or replace function public.coaches_put_back(p_rows jsonb) returns void language plpgsql security definer set search_path to '' as $$
declare t record;
begin
  delete from public.coaches where not (coach_id like 'p-%' and public.has_coach(team_id));
  insert into public.coaches select * from jsonb_populate_recordset(null::public.coaches, p_rows) on conflict (team_id) do update set name = excluded.name, looks = excluded.looks, ratings = excluded.ratings, potential = excluded.potential, scheme = excluded.scheme,
    brain = excluded.brain, plan = excluded.plan, stints = excluded.stints, hot = excluded.hot, coach_id = excluded.coach_id where excluded.coach_id = coaches.coach_id or (excluded.coach_id is null and excluded.name = coaches.name);
  perform public.coach_setup();
  for t in select team_id from public.coaches where coach_id like 'p-%' and not public.has_coach(team_id) loop perform public.coach_hire_best(t.team_id); end loop;
end $$;

create or replace function public.ensure_coaches() returns integer language plpgsql security definer set search_path to '' as $$
declare t record; n int := 0;
begin
  for t in select id from public.teams where not exists (select 1 from public.coaches c where c.team_id = teams.id) loop perform public.coach_hire_best(t.id); n := n + 1; end loop; return n;
end $$;

-- A real coach arrives: the bot goes to the pool and the seat is his. He leaves: his assistant goes to the pool and the team hires somebody. He changes teams: he takes himself along.
create or replace function public.coach_person(p_team text, p_name text) returns void language plpgsql security definer set search_path to '' as $$
begin
  perform public.coach_to_pool(p_team); perform public.coach_pool_fix();
  insert into public.coaches (team_id, name) values (p_team, p_name) on conflict (team_id) do nothing;
  update public.coaches set coach_id = 'p-' || substr(md5(random()::text), 1, 8), name = p_name, potential = 5, looks = jsonb_build_object('seed', md5(p_name || p_team)), hot = 0, plan = null, brain = public.make_bot_brain(p_team, 'steady'), updated_at = now(),
    ratings = '{"offense": 66, "defense": 66, "game_day": 66, "development": 66, "recruiting": 66}', stints = jsonb_build_array(jsonb_build_object('t', p_team, 'from', public.setting_int('current_season'), 'to', null)) where team_id = p_team;
end $$;
create or replace function public.restore_bot_coach(p_team text) returns void language plpgsql security definer set search_path to '' as $$
begin perform public.coach_to_pool(p_team, true); if coalesce((select coach_id from public.coaches where team_id = p_team), 'p-') like 'p-%' then perform public.coach_hire_best(p_team); end if; end $$;
drop table if exists public.bot_coaches;

create or replace function public.profile_tenure() returns trigger language plpgsql security definer set search_path to '' as $$
declare old_team text := case when tg_op in ('UPDATE', 'DELETE') and old.role = 'coach' then old.team_id end; new_team text := case when tg_op in ('INSERT', 'UPDATE') and new.role = 'coach' then new.team_id end; me public.coaches;
begin
  if old_team is not distinct from new_team then return coalesce(new, old); end if;
  if old_team is not null and not exists (select 1 from public.profiles p where p.role = 'coach' and p.team_id = old_team and p.user_id <> old.user_id) then
    if new_team is not null then
      select * into me from public.coaches where team_id = old_team and coach_id like 'p-%';
      if me.team_id is not null then
        perform public.coach_to_pool(new_team);
        update public.coaches set coach_id = me.coach_id, name = me.name, looks = me.looks, ratings = me.ratings, potential = me.potential, brain = me.brain, scheme = me.scheme, plan = null, hot = 0, updated_at = now(),
          stints = public.stint_end(me.stints, public.setting_int('current_season')) || jsonb_build_object('t', new_team, 'from', public.setting_int('current_season'), 'to', null) where team_id = new_team;
      end if;
    end if;
    perform public.start_tenure(old_team, false);
  end if;
  if new_team is not null then perform public.start_tenure(new_team, true); end if;
  return coalesce(new, old);
end $$;
create or replace function public.invite_complete(p_id bigint, p_user uuid) returns void language plpgsql security definer set search_path to '' as $$
declare inv public.coach_invites;
begin
  update public.coach_invites set used_at = now(), used_by = p_user where id = p_id and used_at is null returning * into inv;
  if inv.id is null then raise exception 'That passcode was already used'; end if;
  perform public.coach_person(inv.team_id, inv.coach_name); perform public.mail_welcome(inv.team_id, inv.coach_name, p_user);
end $$;

-- Every new season: coaches get better (their own ceiling is the limit, a good year helps), and teams that keep coming up short look for somebody else. Usually 1 to 4 a year.
create or replace function public.coach_carousel(p_season int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare c record; r jsonb; k text; top int; add_ int; rk int; wins int; losses int; worse numeric; news text[] := '{}'; fired int := 0; was text; now_ text;
begin
  for c in select x.coach_id, x.team_id, x.ratings, ts.playoff, coalesce(k2.potential, public.coach_star(x.ratings)) pot from public.coaches x left join public.coach_ceiling k2 using (coach_id) left join public.team_seasons ts on ts.team_id = x.team_id and ts.season = p_season loop
    r := c.ratings; top := least(97, round(28 + (case when c.coach_id like 'p-%' then 5 else c.pot end) * 13 + 4)); add_ := case c.playoff when 'champion' then 5 when 'craft_bowl_loss' then 4 when 'conference' then 3 when 'divisional' then 3 else 1 end;
    foreach k in array array['offense', 'defense', 'game_day', 'development', 'recruiting'] loop r := r || jsonb_build_object(k, greatest((r ->> k)::int, least(top, (r ->> k)::int + floor(random() * 4)::int + (add_ + 1) / 2))); end loop;
    update public.coaches set ratings = r, potential = case when coach_id like 'p-%' then 5 else public.coach_star(r) end where team_id = c.team_id;
  end loop;
  update public.coach_assistants a set ratings = (select jsonb_object_agg(e.key, greatest(e.value::int, least(round(28 + coalesce((select potential from public.coach_ceiling where coach_id = a.coach_id), 3) * 13 + 4)::int, e.value::int + floor(random() * 4)::int + 1))) from jsonb_each_text(a.ratings) e) where true;
  for c in select x.team_id, x.name, x.hot, x.brain, t.name team, t.reserved, x.stints from public.coaches x join public.teams t on t.id = x.team_id where x.coach_id like 'c-%' and not public.has_coach(x.team_id) order by random() loop
    select w.r, w.wins, w.losses into rk, wins, losses from (select z.team_id, z.wins, z.losses, row_number() over (order by z.wins desc, z.points_for - z.points_against desc) r from public.team_seasons z where z.season = p_season) w where w.team_id = c.team_id;
    continue when rk is null or wins + losses < 8;
    worse := (rk - public.team_strength_rank(c.team_id)) / 4.0 + case when wins <= 3 then 0.8 when wins <= 5 then 0.3 when rk <= 6 then -1.5 else 0 end - case when public.bot_style(c.team_id) = 'rebuilding' then 0.6 else 0 end;   -- a rebuilding team gives him time
    update public.coaches set hot = case when worse > 0.6 then hot + 1 when worse < 0 then 0 else hot end where team_id = c.team_id;
    continue when c.reserved or fired >= 4 or (select (stints -> -1 ->> 'from')::int from public.coaches where team_id = c.team_id) >= p_season and wins > 1;   -- everybody gets more than one season, unless it was a disaster
    if worse > 0.6 and random() < least(0.75, 0.12 + 0.2 * c.hot + 0.16 * worse) then
      was := c.name; perform public.coach_to_pool(c.team_id); now_ := public.coach_hire_best(c.team_id); fired := fired + 1;
      news := news || format('The %s let Coach %s go (%s-%s) and hired Coach %s.', public.nick(c.team_id), was, wins, losses, now_);
      perform public.log_event('coach', null, c.team_id, format('%s fired Coach %s and hired Coach %s', c.team, was, now_));
    end if;
  end loop;
  perform public.coach_pool_fix(9, 10, 12);
  if fired > 0 then perform public.mail('all', 'coach_news', 'league', case when fired = 1 then 'A coaching change' else format('%s coaching changes', fired) end, array_to_string(news, E'\n'), jsonb_build_object('season', p_season), 'carousel'); end if;
  return jsonb_build_object('fired', fired);
end $$;

-- What the site reads. A potential only comes along if it's a real coach's, your own assistant's, one you scouted, or you're the commissioner.
create or replace function public.coach_market() returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare me text := public.my_coach_team(); boss boolean := public.is_commissioner();
begin
  return jsonb_build_object('scouts', case when me is null then null else public.scouts_left(me, 'fa') end, 'mine', (select a.coach_id from public.coach_assistants a where a.team_id = me),
    'pool', (select coalesce(jsonb_agg(jsonb_build_object('coach_id', p.coach_id, 'name', p.name, 'looks', p.looks, 'ratings', p.ratings, 'stints', p.stints, 'since', p.since, 'arch', p.brain ->> 'archetype') order by public.coach_star(p.ratings) desc, p.name), '[]') from public.coach_pool p),
    'pots', (select coalesce(jsonb_object_agg(k.coach_id, k.potential), '{}') from public.coach_ceiling k where boss or exists (select 1 from public.coach_scouts s where s.team_id = me and s.coach_id = k.coach_id)
      or exists (select 1 from public.coach_assistants a where a.team_id = me and a.coach_id = k.coach_id)));
end $$;
create or replace function public.scout_coach(p_coach text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare me text := public.my_coach_team();
begin
  if me is null then raise exception 'Only a team''s coach can send scouts'; end if;
  if p_coach like 'p-%' or not exists (select 1 from public.coach_ceiling where coach_id = p_coach) then raise exception 'There''s nothing to scout on him'; end if;
  if exists (select 1 from public.coach_scouts where team_id = me and coach_id = p_coach) then raise exception 'You already scouted him'; end if;
  if public.scouts_left(me, 'fa') <= 0 then raise exception 'No free agency scouts left this season'; end if;
  insert into public.coach_scouts values (me, p_coach, public.setting_int('current_season'));
  return jsonb_build_object('left', public.scouts_left(me, 'fa'), 'potential', (select potential from public.coach_ceiling where coach_id = p_coach));
end $$;
-- p_team empty: a real coach hires his assistant. p_team: the commissioner hires a head coach for a team a bot runs.
create or replace function public.hire_coach(p_coach text, p_team text default null) returns jsonb language plpgsql security definer set search_path to '' as $$
declare me text; c public.coach_pool; cs int := public.setting_int('current_season');
begin
  if p_team is not null then
    if not public.is_commissioner() then raise exception 'not allowed'; end if; if public.has_coach(p_team) then raise exception 'That team has a real coach. He hires his own assistant.'; end if;
    if not exists (select 1 from public.coach_pool where coach_id = p_coach) then raise exception 'Somebody else just hired him'; end if;
    perform public.coach_to_pool(p_team); perform public.coach_hire(p_team, p_coach);
    perform public.log_event('coach', null, p_team, format('%s hired Coach %s', (select name from public.teams where id = p_team), (select name from public.coaches where team_id = p_team))); return jsonb_build_object('ok', true);
  end if;
  me := public.my_coach_team(); if me is null then raise exception 'Only a team''s coach can hire'; end if;
  select * into c from public.coach_pool where coach_id = p_coach for update; if c.coach_id is null then raise exception 'Somebody else just hired him'; end if;
  delete from public.coach_pool where coach_id = p_coach; perform public.coach_to_pool(me, true);
  insert into public.coach_assistants values (me, c.coach_id, c.name, coalesce(c.looks, '{}'), c.ratings, c.brain, coalesce(c.stints, '[]') || jsonb_build_object('t', me, 'from', cs, 'to', null, 'role', 'assistant'), cs);
  perform public.coach_pool_fix(); perform public.log_event('coach', null, me, format('%s hired %s as an assistant coach', (select name from public.teams where id = me), c.name)); return jsonb_build_object('ok', true);
end $$;
create or replace function public.fire_coach(p_team text default null) returns jsonb language plpgsql security definer set search_path to '' as $$
declare me text; was text;
begin
  if p_team is not null then
    if not public.is_commissioner() then raise exception 'not allowed'; end if; if public.has_coach(p_team) then raise exception 'That team has a real coach'; end if;
    select name into was from public.coaches where team_id = p_team; perform public.coach_to_pool(p_team); perform public.coach_hire_best(p_team);
    perform public.log_event('coach', null, p_team, format('%s let Coach %s go', (select name from public.teams where id = p_team), was)); return jsonb_build_object('ok', true, 'hired', (select name from public.coaches where team_id = p_team));
  end if;
  me := public.my_coach_team(); if me is null or not exists (select 1 from public.coach_assistants where team_id = me) then raise exception 'You don''t have an assistant'; end if;
  perform public.coach_to_pool(me, true); perform public.coach_pool_fix(); return jsonb_build_object('ok', true);
end $$;
create or replace function public.set_coach(p_team text, p_name text, p_looks jsonb, p_ratings jsonb, p_potential numeric) returns jsonb language plpgsql security definer set search_path to '' as $$
declare c public.coaches;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  update public.coaches set name = coalesce(nullif(trim(p_name), ''), name), looks = looks || coalesce(p_looks, '{}'), ratings = ratings || coalesce(p_ratings, '{}'), updated_at = now() where team_id = p_team returning * into c;
  if c.coach_id like 'c-%' then insert into public.coach_ceiling values (c.coach_id, greatest(coalesce(p_potential, 3), public.coach_star(c.ratings))) on conflict (coach_id) do update set potential = excluded.potential;
    update public.coaches set potential = public.coach_star(ratings) where team_id = p_team; end if;
  return (select to_jsonb(x) from public.coaches x where team_id = p_team);
end $$;

do $do$
declare f text; r record; d text;
begin
  foreach f in array array['coach_new()', 'coach_pool_fix(int, int, int)', 'coach_to_pool(text, boolean)', 'coach_hire(text, text)', 'coach_hire_best(text)', 'coach_setup()', 'coach_person(text, text)', 'coach_carousel(int)', 'restore_bot_coach(text)', 'invite_complete(bigint, uuid)', 'ensure_coaches()', 'coaches_put_back(jsonb)', 'profile_tenure()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f); end loop;
  foreach f in array array['scout_coach(text)', 'hire_coach(text, text)', 'fire_coach(text)', 'set_coach(text, text, jsonb, jsonb, numeric)'] loop execute format('revoke all on function public.%s from public, anon; grant execute on function public.%s to authenticated', f, f); end loop;
  for r in select * from (values
    ('stay_calc', $a$coalesce((co.ratings ->> 'motivation')::numeric, 66)$a$, $b$public.coach_rating(p.team_id, 'recruiting')$b$),
    ('set_resign_angles', $a$coalesce((co.ratings ->> 'motivation')::numeric, 66)$a$, $b$public.coach_rating(p.team_id, 'recruiting')$b$),
    ('recruit_pull', $a$coalesce((select (ratings ->> 'recruiting')::numeric from public.coaches where team_id = p_team), 66)$a$, $b$public.coach_rating(p_team, 'recruiting')$b$),
    ('scouts_left', $a$and kind = 'fa' and season = public.setting_int('current_season'))::int$a$, $b$and kind = 'fa' and season = public.setting_int('current_season'))::int - (select count(*) from public.coach_scouts where team_id = p_team and season = public.setting_int('current_season'))::int$b$),
    -- developing players: veterans on a team with a good teacher hold up a little better (at most 6 points of chance either way)
    ('regress_players', 'continue when random() >= chance;', 'if r.team_id is not null and chance < 1 then chance := chance - greatest(-0.06, least(0.06, (public.coach_rating(r.team_id, ''development'') - 62) * 0.002)); end if; continue when random() >= chance;'),
    ('advance_offseason_core', 'perform public.bot_refresh_modes();', 'perform public.coach_carousel(season - 1); perform public.bot_refresh_modes();'),
    ('take_snapshot', $a$'selections', (select$a$, $b$'coaches', (select jsonb_agg(to_jsonb(x)) from public.coaches x), 'pool', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.coach_pool x), 'assist', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.coach_assistants x), 'ceil', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.coach_ceiling x), 'selections', (select$b$),
    ('undo_last_step', 'delete from public.league_events where id > s.last_event_id;', $b$if s.draft ? 'pool' then
    delete from public.coach_pool where true; insert into public.coach_pool select * from jsonb_populate_recordset(null::public.coach_pool, s.draft -> 'pool');
    delete from public.coach_assistants where true; insert into public.coach_assistants select * from jsonb_populate_recordset(null::public.coach_assistants, s.draft -> 'assist');
    delete from public.coach_ceiling where true; insert into public.coach_ceiling select * from jsonb_populate_recordset(null::public.coach_ceiling, s.draft -> 'ceil');
    perform public.coaches_put_back(s.draft -> 'coaches'); perform public.coach_pool_fix();
  end if;
  delete from public.league_events where id > s.last_event_id;$b$),
    ('undo_last_step', $a$'birthday', 'week')$a$, $b$'birthday', 'week', 'coach_news')$b$),
    ('sandbox_enter', $a$('coach_tenures',$a$, $b$('coach_pool', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.coach_pool t)), ('coach_assistants', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.coach_assistants t)),
    ('coach_ceiling', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.coach_ceiling t)), ('coach_scouts', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.coach_scouts t)), ('coach_tenures',$b$),
    ('sandbox_exit', $a$if b is not null then delete from public.coaches where true; insert into public.coaches select * from jsonb_populate_recordset(null::public.coaches, b); end if;$a$, $b$if exists (select 1 from public.sandbox_backup where name = 'coach_pool') then
    delete from public.coach_pool where true; insert into public.coach_pool select * from jsonb_populate_recordset(null::public.coach_pool, (select rows from public.sandbox_backup where name = 'coach_pool'));
    delete from public.coach_assistants where true; insert into public.coach_assistants select * from jsonb_populate_recordset(null::public.coach_assistants, (select rows from public.sandbox_backup where name = 'coach_assistants'));
    delete from public.coach_ceiling where true; insert into public.coach_ceiling select * from jsonb_populate_recordset(null::public.coach_ceiling, (select rows from public.sandbox_backup where name = 'coach_ceiling'));
    delete from public.coach_scouts where true; insert into public.coach_scouts select * from jsonb_populate_recordset(null::public.coach_scouts, (select rows from public.sandbox_backup where name = 'coach_scouts'));
  end if;
  if b is not null then perform public.coaches_put_back(b); end if; perform public.coach_pool_fix();$b$)
  ) v(fn, was, now) loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = r.fn;
    if (length(d) - length(replace(d, r.was, ''))) / length(r.was) <> 1 then raise exception '166: % changed, look at it first (%)', r.fn, left(r.was, 60); end if;
    execute replace(d, r.was, r.now);
  end loop;
  select pg_get_functiondef(p.oid) into d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'game_odds'; execute replace(d, 'game_planning', 'game_day');
  -- TEST mode is on right now: the real league's save gets the new tables too, so leaving puts them back
  if public.in_sandbox() then
    delete from public.sandbox_backup where name in ('coach_pool', 'coach_assistants', 'coach_ceiling', 'coach_scouts');
    insert into public.sandbox_backup (name, rows) values ('coach_pool', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.coach_pool t)), ('coach_assistants', '[]'), ('coach_ceiling', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.coach_ceiling t)), ('coach_scouts', '[]');
  end if;
end $do$;
