-- The Broadcast Booth in a different browser (or on a different computer) from the game. The broadcast drops off what's on screen and picks up the booth's button presses, the booth
-- does the opposite. One row, because one game is on the air at a time. Only the commissioner's login can read or write any of it, and none of it is kept: it's gone when the game closes.
create unlogged table if not exists public.booth_link (
  id int primary key default 1 check (id = 1), game text, state jsonb, extra jsonb, extra_n bigint not null default 0, air_at timestamptz, desk_at timestamptz, cmds jsonb not null default '[]', cmd_n bigint not null default 0);
alter table public.booth_link enable row level security;   -- no policies: only the two functions below touch it
revoke all on public.booth_link from public, anon, authenticated;

-- The broadcast's side. p_state null: the game was closed. p_seen: the last button press it carried out (null when it has just come on: whatever was pressed before doesn't count).
create or replace function public.booth_air(p_game text, p_state jsonb, p_extra jsonb default null, p_seen bigint default null)
returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare r public.booth_link; fresh jsonb;
begin
  if public.is_commissioner() is not true then raise exception 'not allowed'; end if;
  if pg_column_size(p_state) > 60000 or pg_column_size(p_extra) > 200000 then raise exception 'Too big'; end if;
  insert into public.booth_link (id) values (1) on conflict (id) do nothing;
  select * into r from public.booth_link where id = 1 for update;
  if p_state is null then
    if r.game = p_game then update public.booth_link set game = null, state = null, extra = null, air_at = null, cmds = '[]' where id = 1; end if;
    return jsonb_build_object('n', r.cmd_n, 'cmds', '[]'::jsonb);
  end if;
  select coalesce(jsonb_agg(c order by (c->>'n')::bigint), '[]'::jsonb) into fresh from jsonb_array_elements(r.cmds) c
    where p_seen is not null and (c->>'n')::bigint > p_seen and c->>'game' = p_game and (c->>'at')::timestamptz > now() - interval '15 seconds';
  update public.booth_link set game = p_game, state = p_state, air_at = now(), cmds = '[]', extra = case when p_extra is not null then p_extra when r.game = p_game then r.extra end,
    extra_n = r.extra_n + (p_extra is not null)::int where id = 1;
  return jsonb_build_object('n', r.cmd_n, 'cmds', fresh, 'desk', extract(epoch from now() - r.desk_at), 'extra', p_extra is not null or (r.game = p_game and r.extra is not null));
end $$;

-- The booth's side. p_game null: whatever game is on. p_cmds: what he just pressed. p_extra_n: the player list and box score it already has.
create or replace function public.booth_desk(p_game text default null, p_cmds jsonb default '[]', p_extra_n bigint default -1)
returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare r public.booth_link; k int := coalesce(jsonb_array_length(p_cmds), 0);
begin
  if public.is_commissioner() is not true then raise exception 'not allowed'; end if;
  if k > 20 or pg_column_size(p_cmds) > 8000 then raise exception 'Too many'; end if;
  insert into public.booth_link (id) values (1) on conflict (id) do nothing;
  select * into r from public.booth_link where id = 1 for update;
  update public.booth_link set desk_at = now(), cmd_n = r.cmd_n + k, cmds = case when k = 0 or r.game is null or (p_game is not null and p_game <> r.game) then r.cmds else r.cmds ||
    (select jsonb_agg(jsonb_build_object('n', r.cmd_n + i, 'game', r.game, 'at', now(), 'c', c) order by i) from jsonb_array_elements(p_cmds) with ordinality x(c, i)) end where id = 1;
  if r.game is null or r.air_at < now() - interval '45 seconds' or (p_game is not null and p_game <> r.game) then return jsonb_build_object('state', null); end if;
  return jsonb_build_object('state', r.state, 'age', extract(epoch from now() - r.air_at), 'extra_n', r.extra_n) || case when r.extra_n <> p_extra_n and r.extra is not null then jsonb_build_object('extra', r.extra) else '{}'::jsonb end;
end $$;

revoke execute on function public.booth_air(text, jsonb, jsonb, bigint), public.booth_desk(text, jsonb, bigint) from public, anon;
grant execute on function public.booth_air(text, jsonb, jsonb, bigint), public.booth_desk(text, jsonb, bigint) to authenticated;
