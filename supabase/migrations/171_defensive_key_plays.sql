-- Defensive key plays. The broadcast can now hand in the defense's call ('def'), and like the offense's it only counts if that coach really made it. A defensive coach who lets his 25 seconds
-- run out gets a miss (two in a row and the bot takes over), but no flag. Both coaches can have a call on the same snap, so the grades are kept per team.
create or replace function public.game_add_input(p_game bigint, p_input jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare st public.game_state; k text := p_input->>'kind'; kp public.key_plays; defense boolean;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if k is null or k not in ('timeout', 'call', 'delay', 'def') then raise exception 'Unknown input'; end if;
  if k <> 'timeout' and p_input->>'by' is distinct from 'coach' then raise exception 'Only a coach can call a key play'; end if;
  select * into st from public.game_state where game_id = p_game for update;
  if st.game_id is null or st.status <> 'live' then raise exception 'The game is not live'; end if;
  if k <> 'timeout' then
    select * into kp from public.key_plays where game_id = p_game and n = (p_input->>'n')::int;
    defense := coalesce((kp.moment->>'defense')::boolean, false);
    if kp.game_id is null or defense <> (k = 'def') or (k in ('call', 'def') and kp.pick is distinct from p_input->>'play') or (k = 'delay' and (kp.pick is not null or kp.ends_at > now() + interval '1 second')) then raise exception 'No coach made that call'; end if;
    if k = 'delay' then update public.key_play_coaches set misses = misses + 1 where game_id = p_game and team_id = kp.team_id; end if;
  end if;
  update public.game_state set inputs = inputs || jsonb_build_array(p_input), updated_at = now() where game_id = p_game;
  return jsonb_build_object('ok', true);
end $f$;

create or replace function public.key_play_close(p_game bigint) returns void language plpgsql security definer set search_path to '' as $f$
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  update public.key_play_coaches c set misses = c.misses + 1 from public.key_plays k
    where k.game_id = p_game and c.game_id = p_game and c.team_id = k.team_id and k.pick is null and k.ends_at <= now() + interval '1 second' and coalesce((k.moment->>'defense')::boolean, false);
  delete from public.key_plays where game_id = p_game;
end $f$;

alter table public.key_play_log drop constraint key_play_log_pkey, add primary key (game_id, n, team_id);

-- The broadcast's check-in says defensive key plays are ready, so the site only hands them out once all of this is in.
do $do$
declare d text := pg_get_functiondef('public.key_play_state(bigint, int)'::regprocedure); was text := 'return jsonb_build_object(
    ''pick'',';
begin
  if (length(d) - length(replace(d, was, ''))) / length(was) <> 1 then raise exception '171: key_play_state changed, look at it first'; end if;
  execute replace(d, was, 'return jsonb_build_object(''defense'', true,
    ''pick'',');
end $do$;
