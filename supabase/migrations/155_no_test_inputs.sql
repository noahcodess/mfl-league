-- The Broadcast Booth's test tools are gone (forcing overtime or a win, setting the score or timeouts, onside kicks, injuries, set-up key plays), so the server
-- doesn't take them anymore, not even in test mode. What's left is what really happens in a game: a timeout, a coach's call on a key play, and his delay of game.
create or replace function public.game_add_input(p_game bigint, p_input jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare st public.game_state; k text := p_input->>'kind'; kp public.key_plays;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if k is null or k not in ('timeout', 'call', 'delay') then raise exception 'Unknown input'; end if;
  if k <> 'timeout' and p_input->>'by' is distinct from 'coach' then raise exception 'Only a coach can call a key play'; end if;
  select * into st from public.game_state where game_id = p_game for update;
  if st.game_id is null or st.status <> 'live' then raise exception 'The game is not live'; end if;
  if k <> 'timeout' then
    select * into kp from public.key_plays where game_id = p_game and n = (p_input->>'n')::int;
    if kp.game_id is null or (k = 'call' and kp.pick is distinct from p_input->>'play') or (k = 'delay' and (kp.pick is not null or kp.ends_at > now() + interval '1 second')) then raise exception 'No coach made that call'; end if;
    if k = 'delay' then update public.key_play_coaches set misses = misses + 1 where game_id = p_game and team_id = kp.team_id; end if;
  end if;
  update public.game_state set inputs = inputs || jsonb_build_array(p_input), updated_at = now() where game_id = p_game;
  return jsonb_build_object('ok', true);
end $$;
