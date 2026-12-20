-- TEST mode keeps the real league's games, stats and season records safe. Before this, leaving TEST mode deleted every
-- game and put back only the schedule: the real results and stat lines (and injuries, replays, uniforms) went with them,
-- and players' drip and injury ratings were lost too. TEST team records and Craft Bowl champions also stayed behind as if
-- they were real. Now TEST mode saves all of it on the way in and puts it back exactly on the way out, and only games that
-- TEST mode made or changed are touched.

create or replace function public.sandbox_enter() returns jsonb
language plpgsql security definer set search_path to '' as $$
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if (select value #>> '{}' from public.league_settings where key = 'sandbox') = 'true' then raise exception 'TEST mode is already on'; end if;
  delete from public.sandbox_backup where true;
  insert into public.sandbox_backup (name, rows) values
    ('league_settings', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.league_settings t)),
    ('teams', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.teams t)),
    ('players', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.players t)),
    ('picks', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.picks t)),
    ('contracts', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.contracts t)),
    ('negotiations', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.negotiations t)),
    ('fa_offers', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.fa_offers t)),
    ('player_attributes', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.player_attributes t)),
    ('player_potential', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.player_potential t)),
    ('player_traits', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.player_traits t)),
    ('scout_reports', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.scout_reports t)),
    ('league_events', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.league_events t)),
    ('league_snapshots', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.league_snapshots t)),
    ('draft_room', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.draft_room t)),
    ('draft_selections', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.draft_selections t)),
    ('draft_flags', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.draft_flags t)),
    ('league_schedule', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.league_schedule t)),
    ('trades', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.trades t)),
    ('trade_items', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.trade_items t)),
    ('untouchables', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.untouchables t)),
    ('trade_block', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.trade_block t)),
    ('inbox', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.inbox t)),
    ('coaches', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.coaches t)),
    ('player_morale', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.player_morale t)),
    ('trade_requests', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.trade_requests t)),
    ('player_moves', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.player_moves t)),
    ('games', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.games t)),
    ('number_requests', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.number_requests t)),
    -- new: everything a played game leaves behind, the season records, and what a player loses when his row is replaced
    ('game_results', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.game_results t)),
    ('player_game_stats', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.player_game_stats t)),
    ('game_state', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.game_state t)),
    ('game_replays', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.game_replays t)),
    ('game_uniforms', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.game_uniforms t)),
    ('player_injuries', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.player_injuries t)),
    ('player_injury_ratings', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.player_injury_ratings t)),
    ('player_drip', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.player_drip t)),
    ('drip_requests', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.drip_requests t)),
    ('team_seasons', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.team_seasons t)),
    ('craft_bowls', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.craft_bowls t)),
    ('craft_bowl_plans', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.craft_bowl_plans t)),
    ('draft_order', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.draft_order t)),
    ('coach_tenures', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.coach_tenures t));
  update public.league_settings set value = 'true' where key = 'sandbox';
  perform public.log_event('sandbox', null, null, 'TEST mode is on. Nothing that happens now is real.');
  return jsonb_build_object('sandbox', true);
end $$;

create or replace function public.sandbox_exit() returns jsonb
language plpgsql security definer set search_path to '' as $$
declare b jsonb; real_season int; moved text[];
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.sandbox_backup where name = 'players') then raise exception 'TEST mode is not on'; end if;
  real_season := (select (x ->> 'value')::int from public.sandbox_backup s, jsonb_array_elements(s.rows) x where s.name = 'league_settings' and x ->> 'key' = 'current_season');
  drop table if exists _pos; create temp table _pos on commit drop as select id, position from public.players;
  alter table public.players disable trigger players_make_traits;
  alter table public.players disable trigger players_make_attributes;
  alter table public.player_potential disable trigger potential_make_ceilings;

  delete from public.player_morale where true;
  delete from public.trade_requests where true;
  delete from public.player_moves where true;
  delete from public.number_requests where true;
  delete from public.trade_items where true;
  delete from public.trades where true;
  delete from public.untouchables where true;
  delete from public.trade_block where true;
  delete from public.inbox where true;
  delete from public.draft_selections where true;
  delete from public.draft_room where true;
  delete from public.scout_reports where true;
  delete from public.fa_offers where true;
  delete from public.negotiations where true;
  delete from public.contracts where true;
  delete from public.player_attributes where true;
  delete from public.player_potential where true;
  delete from public.player_traits where true;
  delete from public.league_events where true;
  delete from public.league_snapshots where true;
  delete from public.picks where true;
  delete from public.players where true;

  select rows into b from public.sandbox_backup where name = 'players';
  insert into public.players select * from jsonb_populate_recordset(null::public.players, b);
  select coalesce((select rows from public.sandbox_backup where name = 'player_moves'), '[]') into b;
  insert into public.player_moves overriding system value select * from jsonb_populate_recordset(null::public.player_moves, b);
  select coalesce((select rows from public.sandbox_backup where name = 'player_morale'), '[]') into b;
  insert into public.player_morale select * from jsonb_populate_recordset(null::public.player_morale, b);
  select coalesce((select rows from public.sandbox_backup where name = 'trade_requests'), '[]') into b;
  insert into public.trade_requests select * from jsonb_populate_recordset(null::public.trade_requests, b);

  -- Games: the ones TEST mode made or changed go (with everything they left behind); untouched real games stay as they are
  select coalesce((select rows from public.sandbox_backup where name = 'games'), '[]') into b;
  drop table if exists _games; create temp table _games on commit drop as select * from jsonb_populate_recordset(null::public.games, b);
  delete from public.games g where not exists (select 1 from _games x where x.id = g.id and to_jsonb(x) = to_jsonb(g));
  insert into public.games overriding system value select * from _games x where not exists (select 1 from public.games g where g.id = x.id);
  -- what those games had before TEST mode (only in backups made from now on)
  if exists (select 1 from public.sandbox_backup where name = 'player_game_stats') then
    select rows into b from public.sandbox_backup where name = 'game_results';
    drop table if exists _res; create temp table _res on commit drop as select * from jsonb_populate_recordset(null::public.game_results, b);
    delete from public.game_results r where not exists (select 1 from _res x where x.game_id = r.game_id);
    alter table public.game_results disable trigger game_results_history;        -- putting results back is not a new record
    alter table public.game_results disable trigger game_results_history_team;
    insert into public.game_results select * from _res x where not exists (select 1 from public.game_results r where r.game_id = x.game_id);
    alter table public.game_results enable trigger game_results_history;
    alter table public.game_results enable trigger game_results_history_team;
    select rows into b from public.sandbox_backup where name = 'player_game_stats';
    drop table if exists _pgs; create temp table _pgs on commit drop as select * from jsonb_populate_recordset(null::public.player_game_stats, b);
    delete from public.player_game_stats s where not exists (select 1 from _pgs x where x.game_id = s.game_id and x.player_id = s.player_id);
    insert into public.player_game_stats select * from _pgs x where not exists (select 1 from public.player_game_stats s where s.game_id = x.game_id and s.player_id = x.player_id);
    delete from public.game_state where true;
    insert into public.game_state select * from jsonb_populate_recordset(null::public.game_state, (select rows from public.sandbox_backup where name = 'game_state'));
    delete from public.game_replays where true;
    insert into public.game_replays select * from jsonb_populate_recordset(null::public.game_replays, (select rows from public.sandbox_backup where name = 'game_replays'));
    delete from public.game_uniforms where true;
    insert into public.game_uniforms select * from jsonb_populate_recordset(null::public.game_uniforms, (select rows from public.sandbox_backup where name = 'game_uniforms'));
    delete from public.player_injuries where true;
    insert into public.player_injuries overriding system value select * from jsonb_populate_recordset(null::public.player_injuries, (select rows from public.sandbox_backup where name = 'player_injuries'));
    delete from public.player_injury_ratings where true;
    insert into public.player_injury_ratings select * from jsonb_populate_recordset(null::public.player_injury_ratings, (select rows from public.sandbox_backup where name = 'player_injury_ratings'));
    delete from public.player_drip where true;
    insert into public.player_drip select * from jsonb_populate_recordset(null::public.player_drip, (select rows from public.sandbox_backup where name = 'player_drip'));
    delete from public.drip_requests where true;
    insert into public.drip_requests overriding system value select * from jsonb_populate_recordset(null::public.drip_requests, (select rows from public.sandbox_backup where name = 'drip_requests'));
    delete from public.team_seasons where true;
    insert into public.team_seasons select * from jsonb_populate_recordset(null::public.team_seasons, (select rows from public.sandbox_backup where name = 'team_seasons'));
    delete from public.craft_bowls where true;
    insert into public.craft_bowls overriding system value select * from jsonb_populate_recordset(null::public.craft_bowls, (select rows from public.sandbox_backup where name = 'craft_bowls'));
    delete from public.craft_bowl_plans where true;
    insert into public.craft_bowl_plans select * from jsonb_populate_recordset(null::public.craft_bowl_plans, (select rows from public.sandbox_backup where name = 'craft_bowl_plans'));
    delete from public.draft_order where true;
    insert into public.draft_order select * from jsonb_populate_recordset(null::public.draft_order, (select rows from public.sandbox_backup where name = 'draft_order'));
    delete from public.coach_tenures where true;
    insert into public.coach_tenures overriding system value select * from jsonb_populate_recordset(null::public.coach_tenures, (select rows from public.sandbox_backup where name = 'coach_tenures'));
  else
    -- an older backup (TEST mode turned on before this fix): drop the TEST season records and TEST champions
    delete from public.team_seasons where season >= real_season;
    perform public.refresh_team_records(real_season);
    delete from public.craft_bowls c where c.season >= real_season
      and not exists (select 1 from public.games g where g.season = c.season and g.kind = 'craft_bowl' and g.status = 'final');
  end if;

  select rows into b from public.sandbox_backup where name = 'picks';
  insert into public.picks overriding system value select * from jsonb_populate_recordset(null::public.picks, b);
  select rows into b from public.sandbox_backup where name = 'contracts';
  insert into public.contracts overriding system value select * from jsonb_populate_recordset(null::public.contracts, b);
  select rows into b from public.sandbox_backup where name = 'negotiations';
  insert into public.negotiations overriding system value select * from jsonb_populate_recordset(null::public.negotiations, b);
  select rows into b from public.sandbox_backup where name = 'fa_offers';
  insert into public.fa_offers overriding system value select * from jsonb_populate_recordset(null::public.fa_offers, b);
  select rows into b from public.sandbox_backup where name = 'player_attributes';
  insert into public.player_attributes select * from jsonb_populate_recordset(null::public.player_attributes, b);
  select rows into b from public.sandbox_backup where name = 'player_potential';
  insert into public.player_potential select * from jsonb_populate_recordset(null::public.player_potential, b);
  select rows into b from public.sandbox_backup where name = 'player_traits';
  insert into public.player_traits select * from jsonb_populate_recordset(null::public.player_traits, b);
  select rows into b from public.sandbox_backup where name = 'scout_reports';
  insert into public.scout_reports overriding system value select * from jsonb_populate_recordset(null::public.scout_reports, b);
  select rows into b from public.sandbox_backup where name = 'league_events';
  insert into public.league_events overriding system value select * from jsonb_populate_recordset(null::public.league_events, b);
  select rows into b from public.sandbox_backup where name = 'league_snapshots';
  insert into public.league_snapshots overriding system value select * from jsonb_populate_recordset(null::public.league_snapshots, b);

  select rows into b from public.sandbox_backup where name = 'draft_room';
  insert into public.draft_room select * from jsonb_populate_recordset(null::public.draft_room, coalesce(b, '[]'));
  select rows into b from public.sandbox_backup where name = 'draft_selections';
  insert into public.draft_selections overriding system value select * from jsonb_populate_recordset(null::public.draft_selections, coalesce(b, '[]'));
  select rows into b from public.sandbox_backup where name = 'draft_flags';
  insert into public.draft_flags select * from jsonb_populate_recordset(null::public.draft_flags, coalesce(b, '[]'));
  select rows into b from public.sandbox_backup where name = 'trades';
  insert into public.trades overriding system value select * from jsonb_populate_recordset(null::public.trades, coalesce(b, '[]'));
  select rows into b from public.sandbox_backup where name = 'trade_items';
  insert into public.trade_items overriding system value select * from jsonb_populate_recordset(null::public.trade_items, coalesce(b, '[]'));
  select rows into b from public.sandbox_backup where name = 'untouchables';
  insert into public.untouchables select * from jsonb_populate_recordset(null::public.untouchables, coalesce(b, '[]'));
  select rows into b from public.sandbox_backup where name = 'trade_block';
  insert into public.trade_block select * from jsonb_populate_recordset(null::public.trade_block, coalesce(b, '[]'));
  select rows into b from public.sandbox_backup where name = 'inbox';
  insert into public.inbox overriding system value select * from jsonb_populate_recordset(null::public.inbox, coalesce(b, '[]'));
  select rows into b from public.sandbox_backup where name = 'coaches';
  if b is not null then delete from public.coaches where true; insert into public.coaches select * from jsonb_populate_recordset(null::public.coaches, b); end if;
  select rows into b from public.sandbox_backup where name = 'number_requests';
  insert into public.number_requests overriding system value select * from jsonb_populate_recordset(null::public.number_requests, coalesce(b, '[]'));
  delete from public.league_schedule where true;
  select rows into b from public.sandbox_backup where name = 'league_schedule';
  insert into public.league_schedule select * from jsonb_populate_recordset(null::public.league_schedule, coalesce(b, '[]'));
  select rows into b from public.sandbox_backup where name = 'teams';
  update public.teams t set gm_style = x.gm_style, offense_stars = x.offense_stars, offense_rank = x.offense_rank,
    defense_stars = x.defense_stars, defense_rank = x.defense_rank, overall_stars = x.overall_stars, overall_rank = x.overall_rank,
    cap_used_reported = x.cap_used_reported, is_bot = x.is_bot, reserved = x.reserved
  from jsonb_populate_recordset(null::public.teams, b) x where t.id = x.id;

  select rows into b from public.sandbox_backup where name = 'league_settings';
  delete from public.league_settings where key in (select x->>'key' from jsonb_array_elements(b) x);
  insert into public.league_settings select * from jsonb_populate_recordset(null::public.league_settings, b);
  update public.league_settings set value = 'false' where key = 'sandbox';

  alter table public.players enable trigger players_make_traits;
  alter table public.players enable trigger players_make_attributes;
  alter table public.player_potential enable trigger potential_make_ceilings;

  -- players whose position TEST mode changed: their history goes back to the real position
  moved := array(select p.id from public.players p join _pos o on o.id = p.id where o.position is distinct from p.position
                 and exists (select 1 from public.player_game_stats s where s.player_id = p.id));
  if cardinality(moved) > 0 then perform public.history_ledger_touch(null, moved, null); end if;
  delete from public.history_cache where true;
  delete from public.history_team_cache where true;
  delete from public.sandbox_backup where true;
  return jsonb_build_object('sandbox', false);
end $$;

revoke execute on function public.sandbox_enter(), public.sandbox_exit() from public, anon;
grant execute on function public.sandbox_enter(), public.sandbox_exit() to authenticated;
