-- Two hand edits from Noah, made as if they were always like this, so they're also changed in TEST mode's saved copy of the
-- real league and in every undo point.
-- Bojan Kovacic (snm-01): one point of speed (out of 10) moves to throw power. Anthony Hall (snm-02): two points of speed move to
-- catching and catch in traffic, one each, and he's a possession receiver instead of a deep threat. Stars and potential stay the same.
create function pg_temp.swap(pid text, r jsonb) returns jsonb language sql as $$
  select case pid
    when 'snm-01' then r || jsonb_build_object('speed', (r->>'speed')::int - 10, 'throw_power', least(99, (r->>'throw_power')::int + 10))
    when 'snm-02' then r || jsonb_build_object('speed', (r->>'speed')::int - 19, 'catching', 99, 'catch_traffic', 98)
    else r end $$;
create function pg_temp.swap_row(e jsonb) returns jsonb language sql as $$
  select case when e->>'player_id' not in ('snm-01', 'snm-02') then e else e::jsonb
    || (case when e ? 'ratings' then jsonb_build_object('ratings', pg_temp.swap(e->>'player_id', e->'ratings')) else '{}'::jsonb end)
    || (case when jsonb_typeof(e->'ceilings') = 'object' then jsonb_build_object('ceilings', pg_temp.swap(e->>'player_id', e->'ceilings')) else '{}'::jsonb end)
    || (case when e ? 'style' and e->>'player_id' = 'snm-02' then '{"style": "possession"}'::jsonb else '{}'::jsonb end) end $$;
create function pg_temp.swap_list(l jsonb) returns jsonb language sql as $$
  select coalesce(jsonb_agg(pg_temp.swap_row(e) order by n), '[]'::jsonb) from jsonb_array_elements(l) with ordinality x(e, n) $$;

update public.player_potential set ceilings = pg_temp.swap(player_id, ceilings) where player_id in ('snm-01', 'snm-02') and ceilings is not null;
update public.player_attributes set ratings = pg_temp.swap(player_id, ratings), style = case player_id when 'snm-02' then 'possession' else style end where player_id in ('snm-01', 'snm-02');
update public.league_snapshots set attributes = pg_temp.swap_list(attributes) where jsonb_typeof(attributes) = 'array' and attributes <> '[]';
update public.sandbox_backup set rows = pg_temp.swap_list(rows) where name in ('player_attributes', 'player_potential') and jsonb_typeof(rows) = 'array';
update public.sandbox_backup set rows = (select jsonb_agg(case when jsonb_typeof(s->'attributes') = 'array' then s || jsonb_build_object('attributes', pg_temp.swap_list(s->'attributes')) else s end order by n)
  from jsonb_array_elements(rows) with ordinality x(s, n)) where name = 'league_snapshots' and jsonb_typeof(rows) = 'array' and rows <> '[]';
