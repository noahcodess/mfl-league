-- 130: coaches call the key plays. The broadcast checks in while a game is on (key_play_state) and learns who can be asked:
-- a player coach who was on the site during the game or the 10 minutes before it. The commissioner can switch a team on or
-- off, and a coach can turn them off for his game. When one comes up the broadcast opens it with the options (key_plays),
-- the coach's site shows it anywhere he is, and he picks until the play clock hits 0. Both tables are private: only these
-- functions touch them, so nobody sees a call early.
create table if not exists public.key_plays (
  game_id bigint primary key references public.games(id) on delete cascade,
  n int not null, team_id text not null, moment jsonb not null, options jsonb not null,
  opened_at timestamptz not null default now(), ends_at timestamptz not null, pick text, picked_at timestamptz
);
create table if not exists public.key_play_coaches (
  game_id bigint not null references public.games(id) on delete cascade, team_id text not null,
  since timestamptz not null default now(), beat_at timestamptz not null default now(),   -- when this broadcast started, and its last check-in
  switch text not null default 'auto' check (switch in ('auto', 'on', 'off')), opted_out boolean not null default false, misses int not null default 0,
  primary key (game_id, team_id)
);
alter table public.key_plays enable row level security;
alter table public.key_play_coaches enable row level security;
revoke all on public.key_plays, public.key_play_coaches from anon, authenticated;

-- The broadcast's check-in: both teams' coaches (can he be asked right now, and why not), and the pick for play p_n once it's in.
create or replace function public.key_play_state(p_game bigint, p_n int default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare g public.games; testing boolean := public.test_mode();
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  select * into g from public.games where id = p_game;
  if g.id is null then raise exception 'No such game'; end if;
  insert into public.key_play_coaches as c (game_id, team_id) values (p_game, g.home_team), (p_game, g.away_team)
  on conflict (game_id, team_id) do update set beat_at = now(), since = case when c.beat_at < now() - interval '2 hours' then now() else c.since end;
  return jsonb_build_object(
    'pick', (select k.pick from public.key_plays k where k.game_id = p_game and k.n = p_n),
    'teams', (select jsonb_object_agg(x.team_id, jsonb_build_object('human', x.human, 'seen', x.last_seen, 'switch', x.switch, 'off', x.opted_out, 'misses', x.misses,
        'ask', x.human and (x.switch = 'on' or (x.switch = 'auto' and not testing and not x.opted_out and x.misses < 2 and x.last_seen >= x.since - interval '10 minutes'))))
      from (select c.*, p.user_id is not null as human, u.last_seen from public.key_play_coaches c
        left join lateral (select pr.user_id from public.profiles pr where pr.role = 'coach' and pr.team_id = c.team_id limit 1) p on true
        left join public.user_presence u on u.user_id = p.user_id where c.game_id = p_game) x));
end $$;

-- Commissioner: auto (only if the coach has been around), on (give them to him anyway) or off.
create or replace function public.key_play_switch(p_game bigint, p_team text, p_mode text)
returns void language plpgsql security definer set search_path to '' as $$
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  update public.key_play_coaches set switch = p_mode, opted_out = case when p_mode = 'on' then false else opted_out end, misses = 0 where game_id = p_game and team_id = p_team;
end $$;

-- The broadcast opens a key play for a team, and clears it when it's done.
create or replace function public.key_play_open(p_game bigint, p_n int, p_team text, p_moment jsonb, p_options jsonb, p_seconds int)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare g public.games;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  select * into g from public.games where id = p_game;
  if g.id is null or p_team not in (g.home_team, g.away_team) then raise exception 'That team is not in this game'; end if;
  if (select status from public.game_state where game_id = p_game) is distinct from 'live' then raise exception 'The game is not live'; end if;
  if jsonb_typeof(p_options) <> 'array' or jsonb_array_length(p_options) not between 2 and 12 then raise exception 'Bad options'; end if;
  insert into public.key_plays (game_id, n, team_id, moment, options, ends_at) values (p_game, p_n, p_team, p_moment, p_options, now() + make_interval(secs => least(60, greatest(5, p_seconds))))
  on conflict (game_id) do update set n = excluded.n, team_id = excluded.team_id, moment = excluded.moment, options = excluded.options,
    opened_at = now(), ends_at = excluded.ends_at, pick = null, picked_at = null;
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.key_play_close(p_game bigint)
returns void language plpgsql security definer set search_path to '' as $$
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  delete from public.key_plays where game_id = p_game;
end $$;

-- The coach's site: is his game on the air, are his key plays off, and the one waiting on him (seconds left by the server's clock).
create or replace function public.my_key_play()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare me text := public.my_team_id(); c public.key_play_coaches; k public.key_plays;
begin
  if me is null then return jsonb_build_object('live', false); end if;
  select * into c from public.key_play_coaches where team_id = me and beat_at > now() - interval '45 seconds' order by beat_at desc limit 1;
  if c.game_id is null then return jsonb_build_object('live', false); end if;
  select * into k from public.key_plays where game_id = c.game_id and team_id = me and ends_at > now() and pick is null;
  return jsonb_build_object('live', true, 'game', c.game_id, 'off', c.opted_out and c.switch <> 'on', 'misses', c.misses, 'key', case when k.game_id is null then null
    else jsonb_build_object('n', k.n, 'moment', k.moment, 'options', k.options, 'left', extract(epoch from k.ends_at - now())) end);
end $$;

-- The coach's call: one per key play, only from his options ('bot' lets the bot take this one), only while it's open.
create or replace function public.key_play_pick(p_game bigint, p_n int, p_play text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare me text := public.my_team_id(); k public.key_plays;
begin
  select * into k from public.key_plays where game_id = p_game for update;
  if me is null or k.game_id is null or k.team_id <> me or k.n <> p_n then raise exception 'That key play is over'; end if;
  if k.pick is not null then return jsonb_build_object('ok', true, 'pick', k.pick); end if;
  if k.ends_at < now() then raise exception 'The play clock ran out'; end if;
  if p_play <> 'bot' and not k.options ? p_play then raise exception 'That play is not one of the options'; end if;
  update public.key_plays set pick = p_play, picked_at = now() where game_id = p_game;
  update public.key_play_coaches set misses = 0 where game_id = p_game and team_id = me;
  return jsonb_build_object('ok', true, 'pick', p_play);
end $$;

-- The coach turns key plays off (or back on) for this game. Off also hands the open one to the bot.
create or replace function public.key_play_opt(p_game bigint, p_off boolean)
returns void language plpgsql security definer set search_path to '' as $$
declare me text := public.my_team_id();
begin
  update public.key_play_coaches set opted_out = p_off, misses = 0, switch = case when p_off and switch = 'on' then 'auto' else switch end where game_id = p_game and team_id = me;
  if not found then raise exception 'Your game is not on right now'; end if;
  if p_off then update public.key_plays set pick = 'bot', picked_at = now() where game_id = p_game and team_id = me and pick is null; end if;
end $$;

-- Live inputs: a coach's call and a coach's delay of game are allowed in real games, but only if they really happened.
-- Calls the commissioner makes himself and set-up situations ('sit') are test tools.
create or replace function public.game_add_input(p_game bigint, p_input jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare st public.game_state; k text := p_input->>'kind'; coach boolean := p_input->>'kind' in ('call', 'delay') and p_input->>'by' = 'coach'; kp public.key_plays;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if k is null or k not in ('timeout', 'call', 'delay', 'sit', 'ot', 'win', 'score', 'timeouts', 'onside', 'injury') then raise exception 'Unknown input'; end if;
  if k <> 'timeout' and not coalesce(coach, false) and not public.test_mode() then raise exception 'Test tools only work in test mode.'; end if;
  select * into st from public.game_state where game_id = p_game for update;
  if st.game_id is null or st.status <> 'live' then raise exception 'The game is not live'; end if;
  if coalesce(coach, false) then
    select * into kp from public.key_plays where game_id = p_game and n = (p_input->>'n')::int;
    if kp.game_id is null or (k = 'call' and kp.pick is distinct from p_input->>'play') or (k = 'delay' and (kp.pick is not null or kp.ends_at > now() + interval '1 second')) then raise exception 'No coach made that call'; end if;
    if k = 'delay' then update public.key_play_coaches set misses = misses + 1 where game_id = p_game and team_id = kp.team_id; end if;
  end if;
  update public.game_state set inputs = inputs || jsonb_build_array(p_input), updated_at = now() where game_id = p_game;
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public.key_play_state(bigint, int), public.key_play_switch(bigint, text, text), public.key_play_open(bigint, int, text, jsonb, jsonb, int),
  public.key_play_close(bigint), public.my_key_play(), public.key_play_pick(bigint, int, text), public.key_play_opt(bigint, boolean) from public, anon;
grant execute on function public.key_play_state(bigint, int), public.key_play_switch(bigint, text, text), public.key_play_open(bigint, int, text, jsonb, jsonb, int),
  public.key_play_close(bigint), public.my_key_play(), public.key_play_pick(bigint, int, text), public.key_play_opt(bigint, boolean) to authenticated;
