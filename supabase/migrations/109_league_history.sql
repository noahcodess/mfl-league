-- 109: League History, part 1: the stat categories (raw stats, rates with minimums, and the one formula: fewest sacks allowed per snap
-- for linemen, pulled toward the league rate so more snaps with few sacks ranks higher) and the engine that ranks every
-- single game, season and career, plus the top 3 of every season. Regular season only for seasons and careers.

create table if not exists public.history_categories (
  key text primary key, label text not null, grp text not null, kind text not null check (kind in ('sum','max','ratio','rating','line')),
  num text[] not null, den text[], mult numeric not null default 1, lower boolean not null default false,
  min_g numeric, min_s numeric, min_c numeric, fmt text not null default 'int', sort int not null default 0,
  game_ok boolean not null default true, notify boolean not null default true, pos text[]);
alter table public.history_categories enable row level security;
drop policy if exists history_categories_read on public.history_categories;
create policy history_categories_read on public.history_categories for select using (true);

insert into public.history_categories values
('pass_yds','Passing yards','Passing','sum','{pyds}',null,1,false,null,null,null,'int',10,true,true,null),
('pass_td','Passing touchdowns','Passing','sum','{ptd}',null,1,false,null,null,null,'int',11,true,true,null),
('pass_cmp','Completions','Passing','sum','{cmp}',null,1,false,null,null,null,'int',12,true,true,null),
('pass_att','Pass attempts','Passing','sum','{att}',null,1,false,null,null,null,'int',13,true,false,null),
('pass_pct','Completion percentage','Passing','ratio','{cmp}','{att}',100,false,15,100,250,'pct',14,true,true,null),
('pass_rating','Passer rating','Passing','rating','{cmp,pyds,ptd,int}','{att}',1,false,15,100,250,'dec1',15,true,true,null),
('pass_ypa','Yards per attempt','Passing','ratio','{pyds}','{att}',1,false,15,100,250,'dec1',16,true,false,null),
('pass_long','Longest pass','Passing','max','{plong}',null,1,false,null,null,null,'yds',17,true,true,null),
('pass_int','Interceptions thrown','Passing','sum','{int}',null,1,false,null,null,null,'int',18,true,false,null),
('rush_yds','Rushing yards','Rushing','sum','{ryds}',null,1,false,null,null,null,'int',20,true,true,null),
('rush_td','Rushing touchdowns','Rushing','sum','{rtd}',null,1,false,null,null,null,'int',21,true,true,null),
('rush_car','Carries','Rushing','sum','{car}',null,1,false,null,null,null,'int',22,true,false,null),
('rush_ypc','Yards per carry','Rushing','ratio','{ryds}','{car}',1,false,8,60,150,'dec1',23,true,true,null),
('rush_long','Longest run','Rushing','max','{rlong}',null,1,false,null,null,null,'yds',24,true,true,null),
('rush_brk','Broken tackles','Rushing','sum','{brk}',null,1,false,null,null,null,'int',25,true,false,null),
('rec','Receptions','Receiving','sum','{rec}',null,1,false,null,null,null,'int',30,true,true,null),
('rec_yds','Receiving yards','Receiving','sum','{recyds}',null,1,false,null,null,null,'int',31,true,true,null),
('rec_td','Receiving touchdowns','Receiving','sum','{rectd}',null,1,false,null,null,null,'int',32,true,true,null),
('rec_ypc','Yards per catch','Receiving','ratio','{recyds}','{rec}',1,false,4,25,60,'dec1',33,true,false,null),
('rec_long','Longest catch','Receiving','max','{reclong}',null,1,false,null,null,null,'yds',34,true,true,null),
('rec_yac','Yards after catch','Receiving','sum','{yac}',null,1,false,null,null,null,'int',35,true,false,null),
('rec_tgt','Targets','Receiving','sum','{tgt}',null,1,false,null,null,null,'int',36,true,false,null),
('def_tkl','Tackles','Defense','sum','{tkl}',null,1,false,null,null,null,'int',40,true,true,null),
('def_sacks','Sacks','Defense','sum','{sacks}',null,1,false,null,null,null,'int',41,true,true,null),
('def_int','Interceptions','Defense','sum','{dint}',null,1,false,null,null,null,'int',42,true,true,null),
('def_pd','Passes defended','Defense','sum','{pd}',null,1,false,null,null,null,'int',43,true,false,null),
('def_ff','Forced fumbles','Defense','sum','{ff}',null,1,false,null,null,null,'int',44,true,true,null),
('def_fr','Fumble recoveries','Defense','sum','{fr}',null,1,false,null,null,null,'int',45,true,false,null),
('def_td','Defensive touchdowns','Defense','sum','{dtd}',null,1,false,null,null,null,'int',46,true,true,null),
('def_pres','Pressures','Defense','sum','{pres}',null,1,false,null,null,null,'int',47,true,false,null),
('def_intyds','Interception return yards','Defense','sum','{intyds}',null,1,false,null,null,null,'int',48,true,false,null),
('line_sack','Fewest sacks allowed per snap','Line','line','{sa}','{snaps}',100,true,null,100,200,'line',50,false,true,'{OT,OG,C}'),
('kick_fgm','Field goals made','Kicking','sum','{fgm}',null,1,false,null,null,null,'int',60,true,true,null),
('kick_fgpct','Field goal percentage','Kicking','ratio','{fgm}','{fga}',100,false,3,10,25,'pct',61,true,false,null),
('kick_long','Longest field goal','Kicking','max','{fglong}',null,1,false,null,null,null,'yds',62,true,true,null),
('kick_xpm','Extra points made','Kicking','sum','{xpm}',null,1,false,null,null,null,'int',63,true,false,null),
('punt_avg','Punting average','Kicking','ratio','{puntyds}','{punts}',1,false,3,15,40,'dec1',64,true,false,null),
('punt_in20','Punts inside the 20','Kicking','sum','{in20}',null,1,false,null,null,null,'int',65,true,false,null),
('ret_kr','Kick return yards','Returns','sum','{kryds}',null,1,false,null,null,null,'int',70,true,false,null),
('ret_pr','Punt return yards','Returns','sum','{pryds}',null,1,false,null,null,null,'int',71,true,false,null),
('ret_td','Return touchdowns','Returns','sum','{krtd,prtd}',null,1,false,null,null,null,'int',72,true,true,null),
('all_td','Touchdowns scored','Overall','sum','{rtd,rectd,dtd,krtd,prtd}',null,1,false,null,null,null,'int',80,true,true,null),
('all_scrim','Scrimmage yards','Overall','sum','{ryds,recyds}',null,1,false,null,null,null,'int',81,true,true,null),
('all_purpose','All-purpose yards','Overall','sum','{ryds,recyds,kryds,pryds}',null,1,false,null,null,null,'int',82,true,false,null),
('all_gp','Games played','Overall','sum','{gp}',null,1,false,null,null,null,'int',83,false,false,null)
on conflict (key) do update set label = excluded.label, grp = excluded.grp, kind = excluded.kind, num = excluded.num, den = excluded.den, mult = excluded.mult, lower = excluded.lower, min_g = excluded.min_g, min_s = excluded.min_s, min_c = excluded.min_c, fmt = excluded.fmt, sort = excluded.sort, game_ok = excluded.game_ok, notify = excluded.notify, pos = excluded.pos;

-- every final game's stat line with games played (gp) and snaps filled in (older lines without snaps use the team's plays)
create or replace function public.history_lines(p_exclude bigint default null)
returns table (player_id text, team_id text, game_id bigint, season int, week int, kind text, ppos text, stats jsonb)
language sql stable security definer set search_path to '' as $$
  select s.player_id, s.team_id, s.game_id, g.season, g.week, g.kind, p.position,
    s.stats || jsonb_build_object('gp', 1, 'snaps', coalesce((s.stats->>'snaps')::numeric,
      case when p.position in ('QB','RB','WR','TE','OT','OG','C') then (r.teams -> (case when s.team_id = g.home_team then 'home' else 'away' end) ->> 'plays')::numeric
           when p.position in ('DE','DL','DT','LB','CB','SS') then (r.teams -> (case when s.team_id = g.home_team then 'away' else 'home' end) ->> 'plays')::numeric
           else 0 end, 0))
  from public.player_game_stats s
  join public.games g on g.id = s.game_id and g.status = 'final'
  join public.players p on p.id = s.player_id
  left join public.game_results r on r.game_id = s.game_id
  where p_exclude is null or s.game_id <> p_exclude
$$;

-- one category's number from added-up stats (null when it doesn't qualify). Plain math, so it runs fast over every line.
-- r0: the league's sacks-allowed-per-snap rate for the line formula.
create or replace function public.history_score(kind text, num numeric, den numeric, mx numeric, cmp numeric, pyds numeric, ptd numeric, ints numeric,
  mult numeric, p_min numeric, r0 numeric) returns numeric language sql immutable set search_path to '' as $$
  select case kind
    when 'sum' then nullif(num, 0)
    when 'max' then nullif(mx, 0)
    when 'ratio' then case when den > 0 and den >= coalesce(p_min, 1) then round(num / den * mult, 3) end
    when 'rating' then case when den > 0 and den >= coalesce(p_min, 1) then round((
        least(greatest((coalesce(cmp, 0) / den - .3) * 5, 0), 2.375) + least(greatest((coalesce(pyds, 0) / den - 3) * .25, 0), 2.375)
      + least(greatest(coalesce(ptd, 0) / den * 20, 0), 2.375) + least(greatest(2.375 - coalesce(ints, 0) / den * 25, 0), 2.375)) / 6 * 100, 1) end
    -- the line formula: sacks allowed per snap, pulled toward the league rate by 150 snaps, so more snaps with few sacks ranks higher
    when 'line' then case when den > 0 and den >= coalesce(p_min, 1) then round((coalesce(num, 0) + 150 * r0) / (den + 150) * mult, 4) end
  end
$$;

-- Every list in League History at once: the top 5 single games, seasons and careers in every category, and the top 3 of
-- every season. Seasons and careers count the regular season; single games count every game. p_exclude leaves one game out.
create or replace function public.history_build(p_exclude bigint default null) returns jsonb
language plpgsql stable security definer set search_path to '' as $f$
declare out jsonb;
begin
  with kv as materialized (
    select h.player_id, h.team_id, h.game_id, h.season, h.week, h.kind, h.ppos, e.key k, (e.value #>> '{}')::numeric v
    from public.history_lines(p_exclude) h, jsonb_each(h.stats) e where jsonb_typeof(e.value) = 'number'
  ), cats as materialized (select * from public.history_categories),
  ck as (select key cat, unnest(num) k, 'n' r from cats union all select key, unnest(den), 'd' from cats where den is not null),
  lr as (select coalesce(sum(v) filter (where k = 'sa') / nullif(sum(v) filter (where k = 'snaps'), 0), .02) r0 from kv where ppos in ('OT','OG','C')),
  sl as materialized (   -- season totals, one row per player, season and stat
    select player_id, season, k, case when k in ('rlong','plong','reclong','fglong') then max(v) else sum(v) end v from kv where kind = 'regular' group by 1, 2, 3
  ), lastteam as (select distinct on (player_id, season) player_id, season, team_id from kv order by player_id, season, week desc),
  pp as (select id, position from public.players),
  ga as (
    select ck.cat, kv.player_id, kv.team_id, kv.game_id, kv.season, kv.week, kv.kind, kv.ppos,
      sum(v) filter (where r = 'n') num, sum(v) filter (where r = 'd') den, max(v) filter (where r = 'n') mx,
      sum(v) filter (where r = 'n' and k = 'cmp') cmp, sum(v) filter (where r = 'n' and k = 'pyds') pyds, sum(v) filter (where r = 'n' and k = 'ptd') ptd, sum(v) filter (where r = 'n' and k = 'int') ints
    from kv join ck using (k) group by 1, 2, 3, 4, 5, 6, 7, 8
  ), gv as (
    select ga.*, c.lower, public.history_score(c.kind, ga.num, ga.den, ga.mx, ga.cmp, ga.pyds, ga.ptd, ga.ints, c.mult, c.min_g, lr.r0) val
    from ga join cats c on c.key = ga.cat and c.game_ok cross join lr where c.pos is null or ga.ppos = any(c.pos)
  ), gr as (
    select *, row_number() over (partition by cat order by case when lower then val end, case when not lower then val end desc, game_id, player_id) rk from gv where val is not null
  ), sa as (
    select ck.cat, sl.player_id, sl.season,
      sum(v) filter (where r = 'n') num, sum(v) filter (where r = 'd') den, max(v) filter (where r = 'n') mx,
      sum(v) filter (where r = 'n' and k = 'cmp') cmp, sum(v) filter (where r = 'n' and k = 'pyds') pyds, sum(v) filter (where r = 'n' and k = 'ptd') ptd, sum(v) filter (where r = 'n' and k = 'int') ints
    from sl join ck using (k) group by 1, 2, 3
  ), sv as (
    select sa.*, t.team_id, c.lower, c.kind, public.history_score(c.kind, sa.num, sa.den, sa.mx, sa.cmp, sa.pyds, sa.ptd, sa.ints, c.mult, c.min_s, lr.r0) val
    from sa join cats c on c.key = sa.cat cross join lr join pp on pp.id = sa.player_id left join lastteam t on t.player_id = sa.player_id and t.season = sa.season
    where c.pos is null or pp.position = any(c.pos)
  ), sr as (
    select *, row_number() over (partition by cat order by case when lower then val end, case when not lower then val end desc, season, player_id) rk,
      row_number() over (partition by cat, season order by case when lower then val end, case when not lower then val end desc, player_id) srk
    from sv where val is not null
  ), cl as (
    select player_id, k, case when k in ('rlong','plong','reclong','fglong') then max(v) else sum(v) end v, count(distinct season) yrs from sl group by 1, 2
  ), ca as (
    select ck.cat, cl.player_id, max(yrs) yrs,
      sum(v) filter (where r = 'n') num, sum(v) filter (where r = 'd') den, max(v) filter (where r = 'n') mx,
      sum(v) filter (where r = 'n' and k = 'cmp') cmp, sum(v) filter (where r = 'n' and k = 'pyds') pyds, sum(v) filter (where r = 'n' and k = 'ptd') ptd, sum(v) filter (where r = 'n' and k = 'int') ints
    from cl join ck using (k) group by 1, 2
  ), cv as (
    select ca.*, c.lower, c.kind, public.history_score(c.kind, ca.num, ca.den, ca.mx, ca.cmp, ca.pyds, ca.ptd, ca.ints, c.mult, c.min_c, lr.r0) val
    from ca join cats c on c.key = ca.cat cross join lr join pp on pp.id = ca.player_id where c.pos is null or pp.position = any(c.pos)
  ), cr as (
    select *, row_number() over (partition by cat order by case when lower then val end, case when not lower then val end desc, player_id) rk from cv where val is not null
  )
  select jsonb_build_object(
    'game', (select coalesce(jsonb_object_agg(cat, l), '{}') from (select cat, jsonb_agg(jsonb_build_object('p', player_id, 't', team_id, 'g', game_id, 's', season, 'w', week, 'k', kind, 'v', val, 'd', den) order by rk) l from gr where rk <= 5 group by cat) x),
    'season', (select coalesce(jsonb_object_agg(cat, l), '{}') from (select cat, jsonb_agg(jsonb_build_object('p', player_id, 't', team_id, 's', season, 'v', val, 'd', den, 'n', case when kind = 'line' then coalesce(num, 0) end) order by rk) l from sr where rk <= 5 group by cat) x),
    'leaders', (select coalesce(jsonb_object_agg(season, l), '{}') from (select season, jsonb_object_agg(cat, l) l from (
                 select season, cat, jsonb_agg(jsonb_build_object('p', player_id, 't', team_id, 'v', val, 'd', den, 'n', case when kind = 'line' then coalesce(num, 0) end) order by srk) l from sr where srk <= 3 group by season, cat) y group by season) x),
    'career', (select coalesce(jsonb_object_agg(cat, l), '{}') from (select cat, jsonb_agg(jsonb_build_object('p', player_id, 'v', val, 'y', yrs, 'd', den, 'n', case when kind = 'line' then coalesce(num, 0) end) order by rk) l from cr where rk <= 5 group by cat) x)
  ) into out;
  return out;
end $f$;
