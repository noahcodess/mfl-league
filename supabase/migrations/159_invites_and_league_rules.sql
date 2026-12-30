-- 1. Coach passcodes last until 11:59 PM (Eastern) one week after the day they're given, no matter what time that was, and come with the username already picked (coach + his name),
--    which the commissioner can change. 2. More league rules the commissioner can change (set_league_rules), and the places that read them. 3. A game keeps the rules it kicked off with.
alter table public.profiles drop constraint profiles_username_check;
alter table public.profiles add constraint profiles_username_check check (username ~ '^[a-z0-9_]{3,30}$');
alter table public.coach_invites add column if not exists username text;

create or replace function public.invite_expires() returns timestamptz language sql stable set search_path to '' as $$
  select (((now() at time zone 'America/New_York')::date + 8)::timestamp at time zone 'America/New_York') - interval '1 second' $$;
alter table public.coach_invites alter column expires_at set default public.invite_expires();

-- "Jonah" -> coachjonah, or coachjonah2 if somebody has that already. p_skip: an invite that doesn't count (the one being changed).
create or replace function public.free_username(p_want text, p_skip bigint default null) returns text language plpgsql stable security definer set search_path to '' as $$
declare base text := left(regexp_replace(lower(coalesce(p_want, '')), '[^a-z0-9_]', '', 'g'), 26); u text; n int := 1;
begin
  if length(base) < 3 then base := 'coach' || base; end if; u := base;
  while exists (select 1 from public.profiles where username = u)
     or exists (select 1 from public.coach_invites where username = u and used_at is null and cancelled_at is null and expires_at > now() and id is distinct from p_skip) loop n := n + 1; u := base || n; end loop;
  return u;
end $$;
revoke all on function public.free_username(text, bigint) from public, anon, authenticated;
revoke all on function public.invite_expires() from public, anon;

create or replace function public.create_coach_invite(p_name text, p_team text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare nm text := regexp_replace(trim(coalesce(p_name, '')), '^coach\s+', '', 'i'); abc text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  raw bytea := extensions.gen_random_bytes(12); code text := ''; i int; iid bigint; exp timestamptz; un text;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if nm !~ '^[A-Za-z0-9][A-Za-z0-9 .''-]{1,19}$' then raise exception 'Name must be 2 to 20 letters or numbers (first name, Discord name or nickname)'; end if;
  if not exists (select 1 from public.teams where id = p_team) then raise exception 'Pick a team'; end if;
  if exists (select 1 from public.profiles where team_id = p_team and role = 'coach') then raise exception 'That team already has a coach'; end if;
  if exists (select 1 from public.coach_invites where team_id = p_team and used_at is null and cancelled_at is null and expires_at > now()) then
    raise exception 'That team already has a passcode waiting. Cancel it first to make a new one.'; end if;
  for i in 0..11 loop
    code := code || substr(abc, 1 + get_byte(raw, i) % length(abc), 1);
    if i in (3, 7) then code := code || '-'; end if;
  end loop;
  un := public.free_username('coach' || nm);
  insert into public.coach_invites (coach_name, team_id, code_hash, username, expires_at) values (nm, p_team, extensions.crypt(code, extensions.gen_salt('bf', 8)), un, public.invite_expires())
    returning id, expires_at into iid, exp;
  return jsonb_build_object('id', iid, 'code', code, 'coach_name', nm, 'team_id', p_team, 'username', un, 'expires_at', exp);
end $$;

create or replace function public.list_coach_invites() returns jsonb language sql stable security definer set search_path to '' as $$
  select case when public.is_commissioner() or public.is_site_owner() then coalesce((
    select jsonb_agg(jsonb_build_object('id', id, 'coach_name', coach_name, 'team_id', team_id, 'username', username, 'created_at', created_at, 'expires_at', expires_at) order by created_at desc)
    from public.coach_invites where used_at is null and cancelled_at is null and expires_at > now()), '[]') else '[]' end $$;

-- The commissioner picks a different username for a coach who hasn't used his passcode yet. (Once he has, the admin-accounts function changes it.)
create or replace function public.rename_coach_invite(p_id bigint, p_username text) returns text language plpgsql security definer set search_path to '' as $$
declare u text := lower(trim(coalesce(p_username, '')));
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if u !~ '^[a-z0-9_]{3,30}$' then raise exception 'Use 3 to 30 lowercase letters, numbers or _'; end if;
  if public.free_username(u, p_id) <> u then raise exception 'Somebody already has that username'; end if;
  update public.coach_invites set username = u where id = p_id and used_at is null and cancelled_at is null and expires_at > now();
  if not found then raise exception 'That passcode isn''t waiting anymore'; end if;
  return u;
end $$;
revoke all on function public.rename_coach_invite(bigint, text) from public, anon; grant execute on function public.rename_coach_invite(bigint, text) to authenticated;

create or replace function public.invite_lookup(p_code text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')); r record; u text;
begin
  if (select count(*) from public.join_attempts where at > now() - interval '15 minutes') >= 60 then
    raise exception 'Too many tries. Wait 15 minutes and try again.'; end if;
  if length(c) = 12 then
    c := substr(c, 1, 4) || '-' || substr(c, 5, 4) || '-' || substr(c, 9, 4);
    for r in select i.id, i.coach_name, i.team_id, i.code_hash, i.username, t.name team_name from public.coach_invites i join public.teams t on t.id = i.team_id
             where i.used_at is null and i.cancelled_at is null and i.expires_at > now() loop
      if extensions.crypt(c, r.code_hash) = r.code_hash then
        u := public.free_username(coalesce(r.username, 'coach' || r.coach_name), r.id);
        if u is distinct from r.username then update public.coach_invites set username = u where id = r.id; end if;
        return jsonb_build_object('id', r.id, 'coach_name', r.coach_name, 'team_id', r.team_id, 'team_name', r.team_name, 'username', u);
      end if;
    end loop;
  end if;
  insert into public.join_attempts default values;
  delete from public.join_attempts where at < now() - interval '1 day';
  return jsonb_build_object('error', 'That passcode didn''t work. Check it for a typo. It works once and lasts a week, so you may need a new one from the commissioner.');   -- returned, not raised: raising would throw the count of tries away too
end $$;

-- The rules the commissioner can change: lowest, highest, normal.
create or replace function public.league_rule_ranges() returns table (k text, lo numeric, hi numeric, normal numeric) language sql immutable set search_path to '' as $$
  values ('cap_limit', 2000000, 12000000, 4000000), ('max_roster', 40, 60, 45), ('trade_last_week', 3, 12, 8), ('trade_max_items', 1, 10, 5), ('untouchable_max', 0, 10, 2),
    ('trade_block_alert_stars', 2, 5, 3.5), ('bot_trade_edge', 0.9, 1.5, 1.08), ('bot_reply_max_seconds', 60, 3600, 360), ('fa_offers_r1', 1, 30, 3), ('fa_offers_r2', 1, 30, 10),
    ('regression_from_season', 1, 99, 8), ('retire_chance_26', 0, 1, 0), ('retire_chance_27', 0, 1, 0.2), ('trade_request_angry_pct', 0, 100, 90), ('trade_request_unhappy_pct', 0, 100, 15), ('drip_cooldown', 0, 12, 2),
    ('quarter_minutes', 4, 8, 6), ('ot_start', 15, 50, 30), ('injury_rate', 0, 3, 1), ('special_teams_injuries', 0, 1, 0), ('penalty_rate', 0, 2, 1), ('crowd_rate', 0, 1.5, 1) $$;
revoke all on function public.league_rule_ranges() from public, anon;

create or replace function public.set_league_rules(p_rules jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare x record; r record; v numeric;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if jsonb_typeof(p_rules) is distinct from 'object' then raise exception 'Nothing to save'; end if;
  for x in select key, value from jsonb_each_text(p_rules) loop
    select * into r from public.league_rule_ranges() z where z.k = x.key;
    if r.k is null then raise exception 'That setting can''t be changed here'; end if;
    if x.value is null or x.value !~ '^\d+(\.\d+)?$' then raise exception 'Every rule needs a number'; end if;
    v := x.value::numeric;
    if v < r.lo or v > r.hi then raise exception 'Pick a number from % to %', trim_scale(r.lo), trim_scale(r.hi); end if;
    if x.key not in ('trade_block_alert_stars', 'bot_trade_edge', 'retire_chance_26', 'retire_chance_27', 'injury_rate', 'penalty_rate', 'crowd_rate') and v <> trunc(v) then raise exception 'Use a whole number'; end if;
    insert into public.league_settings (key, value) values (x.key, to_jsonb(trim_scale(v))) on conflict (key) do update set value = excluded.value;
    if x.key = 'bot_reply_max_seconds' then insert into public.league_settings (key, value) values ('bot_reply_min_seconds', to_jsonb(round(v / 4)::int)) on conflict (key) do update set value = excluded.value; end if;
  end loop;
  return p_rules;
end $$;
revoke all on function public.set_league_rules(jsonb) from public, anon; grant execute on function public.set_league_rules(jsonb) to authenticated;

create or replace function public.fa_offer_limit(p_team text) returns integer language sql stable security definer set search_path to '' as $$
  select case public.setting_int('fa_round') + 1 when 1 then public.setting_int('fa_offers_r1', 3) when 2 then public.setting_int('fa_offers_r2', 10)
    else greatest(0, public.setting_int('max_roster') - public.team_roster_count(p_team)) end $$;

-- Trading closes at the date on the schedule, or once the last trading week is over if there isn't one. Never open after Week 12.
create or replace function public.trade_deadline_passed() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.league_schedule where season = public.setting_int('current_season') and kind = 'trade_deadline' and starts_at <= now())
    or ((select value #>> '{}' from public.league_settings where key = 'phase') = 'regular_season' and coalesce(public.setting_int('current_week'), 0) >
        case when exists (select 1 from public.league_schedule where season = public.setting_int('current_season') and kind = 'trade_deadline') then 12 else public.setting_int('trade_last_week', 8) end) $$;
create or replace function public.trades_open() returns boolean language sql stable security definer set search_path to '' as $$
  select case (select value #>> '{}' from public.league_settings where key = 'trade_window')
    when 'open' then true when 'closed' then false
    else ((select value #>> '{}' from public.league_settings where key = 'phase') = 'offseason' and public.setting_int('offseason_step') >= 3)
      or ((select value #>> '{}' from public.league_settings where key = 'phase') = 'regular_season' and not public.trade_deadline_passed()) end $$;

-- A game plays by the rules it kicked off with, even if they change before it's over.
alter table public.game_state add column if not exists rules jsonb;
create or replace function public.game_rules() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_object_agg(r.k, coalesce((select (value #>> '{}')::numeric from public.league_settings where key = r.k), r.normal)) from public.league_rule_ranges() r
  where r.k in ('quarter_minutes', 'ot_start', 'injury_rate', 'special_teams_injuries', 'penalty_rate', 'crowd_rate') $$;
revoke all on function public.game_rules() from public, anon;
create or replace function public.game_start(p_game bigint) returns jsonb language plpgsql security definer set search_path to '' as $$
declare g public.games; st public.game_state; recv text; dir text; sd bigint; rl jsonb := public.game_rules(); q int := (rl->>'quarter_minutes')::int * 60;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  select * into g from public.games where id = p_game;
  if g.id is null then raise exception 'No such game'; end if;
  select * into st from public.game_state where game_id = p_game;
  if st.game_id is not null and st.status <> 'pregame' and st.seed is not null then
    return jsonb_build_object('receiving', st.receiving, 'home_dir', st.home_dir, 'seed', st.seed, 'rules', st.rules, 'inputs', st.inputs, 'already', true, 'final', g.status = 'final');
  end if;
  perform public.bot_set_depth(g.home_team);
  perform public.bot_set_depth(g.away_team);
  recv := case when random() < 0.5 then g.home_team else g.away_team end;
  dir := case when random() < 0.5 then 'left' else 'right' end;
  sd := floor(random() * 2147483647)::bigint;
  insert into public.game_state (game_id, status, receiving, possession, home_dir, down, togo, ball_on, seed, rules, quarter_seconds, clock_left)
  values (p_game, 'live', recv, recv, dir, 1, 10, 25, sd, rl, q, q)
  on conflict (game_id) do update set status = 'live', receiving = recv, possession = recv, home_dir = dir, down = 1, togo = 10, ball_on = 25, seed = sd, rules = rl, quarter_seconds = q, clock_left = q, updated_at = now();
  return jsonb_build_object('receiving', recv, 'home_dir', dir, 'seed', sd, 'rules', rl);
end $$;

insert into public.league_settings (key, value) values ('trade_last_week', '8'), ('fa_offers_r1', '3'), ('fa_offers_r2', '10'), ('quarter_minutes', '6'), ('ot_start', '30'), ('injury_rate', '1'), ('penalty_rate', '1'), ('crowd_rate', '1')
on conflict (key) do nothing;
update public.sandbox_backup b set rows = b.rows || (select coalesce(jsonb_agg(to_jsonb(s)), '[]') from public.league_settings s
    where s.key in ('trade_last_week', 'fa_offers_r1', 'fa_offers_r2', 'quarter_minutes', 'ot_start', 'injury_rate', 'penalty_rate', 'crowd_rate')
      and not exists (select 1 from jsonb_array_elements(b.rows) x where x->>'key' = s.key)) where b.name = 'league_settings';
