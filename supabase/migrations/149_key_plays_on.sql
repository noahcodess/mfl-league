-- Key plays work in test mode too: a coach who's been on the site during the game (or the 10 minutes before it) calls them, the same as in a real season.
create or replace function public.coach_can_call(c public.key_play_coaches, p_seen timestamptz) returns boolean language sql immutable set search_path to '' as $$
  select c.switch = 'on' or (c.switch = 'auto' and not c.opted_out and c.misses < 2 and coalesce(p_seen >= c.since - interval '10 minutes', false)) $$;
revoke execute on function public.coach_can_call(public.key_play_coaches, timestamptz) from public, anon, authenticated;

create or replace function public.key_play_state(p_game bigint, p_n int default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare g public.games;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  select * into g from public.games where id = p_game;
  if g.id is null then raise exception 'No such game'; end if;
  insert into public.key_play_coaches as c (game_id, team_id) values (p_game, g.home_team), (p_game, g.away_team)
  on conflict (game_id, team_id) do update set beat_at = now(), since = case when c.beat_at < now() - interval '2 hours' then now() else c.since end;
  return jsonb_build_object(
    'pick', (select k.pick from public.key_plays k where k.game_id = p_game and k.n = p_n),
    'teams', (select jsonb_object_agg(c.team_id, jsonb_build_object('human', p.user_id is not null, 'seen', u.last_seen, 'switch', c.switch, 'off', c.opted_out, 'misses', c.misses,
        'ask', p.user_id is not null and public.coach_can_call(c, u.last_seen)))
      from public.key_play_coaches c
        left join lateral (select pr.user_id from public.profiles pr where pr.role = 'coach' and pr.team_id = c.team_id limit 1) p on true
        left join public.user_presence u on u.user_id = p.user_id where c.game_id = p_game));
end $$;
