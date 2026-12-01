-- 114: street free agents (the players top_up_free_agents makes when rosters need bodies) were getting draft-class potential:
-- a 21-year-old got +1 to +2 stars of potential, so a 3-star became a 5-star prospect (Season 8 test: 216 made, 29 at 4.5+,
-- 13 at 5). They're undrafted-level players: potential is at most a step or two over his stars, capped at 3.5, with a rare
-- hidden gem (about 1 in 30) reaching 4. Never 4.5 or 5. Kickers keep their own potential rules.
create or replace function public.generate_free_agents(p_count integer, p_position text default null::text)
returns integer language plpgsql security definer set search_path to '' as $function$
declare
  season int := public.setting_int('current_season');
  intl_now numeric := (select count(*) filter (where nationality <> 'USA')::numeric / greatest(count(*), 1) from public.players where status <> 'retired');
  intl_chance numeric := least(0.35, greatest(0.10, (0.18 - intl_now) * 3 + 0.10));
  countries text[] := '{Nigeria,Nigeria,Ghana,Jamaica,Samoa,Samoa,Tonga,Canada,Canada,England,Australia,Germany,Mexico,Mexico,Brazil,France}';
  pos text; country text; nm text; age int; stars numeric; pot numeric; i int; tries int; pid text; made int := 0;
begin
  for i in 1 .. p_count loop
    pos := p_position;
    if pos is null then
      select rt.position into pos from public.roster_template rt
        order by ((case when rt.position = 'K' then 20 else 16 * (rt.starters + rt.backups) end)
                  - (select count(*) from public.players x where x.position = rt.position and x.status = 'active' and x.team_id is not null)
                  - (select count(*) from public.players x where x.position = rt.position and x.status = 'free_agent')) + random() * 3 desc limit 1;
    end if;
    country := case when random() < intl_chance then countries[1 + floor(random() * array_length(countries, 1))::int] else 'USA' end;
    tries := 0;
    loop
      nm := public.random_name(country);
      exit when not exists (select 1 from public.players where name = nm) or tries > 20;
      tries := tries + 1;
    end loop;
    age := 21 + floor(random() * 6)::int;
    if pos = 'K' then
      pot := public.kicker_potential(false);
      stars := case when age <= 22 then greatest(2.5, pot - 0.5) else pot end;
    else
      stars := (array[1.5, 2, 2, 2, 2.5, 2.5, 2.5, 2.5, 3, 3, 3, 3.5])[1 + floor(random() * 12)::int];
      pot := stars + case when age <= 22 then (array[0, 0, 0.5, 0.5, 1])[1 + floor(random() * 5)::int]
                          when age <= 24 then (array[0, 0, 0, 0.5])[1 + floor(random() * 4)::int] else 0 end;
      pot := least(pot, case when random() < 0.033 then 4 else 3.5 end);   -- a rare hidden gem can reach 4; nobody more
      if random() < 0.033 and age <= 23 and stars <= 3 then pot := greatest(pot, 4); end if;
      pot := greatest(pot, stars);
    end if;
    pid := format('fa%s-%s', season, substr(md5(random()::text), 1, 6));
    insert into public.players (id, team_id, name, position, depth, slot, stars, elite, age, mood, nationality, notes, status)
    values (pid, null, nm, pos, null, null, stars, false, age, 'normal', country, '{}', 'free_agent');
    insert into public.player_potential (player_id, potential) values (pid, pot);
    made := made + 1;
  end loop;
  return made;
end $function$;
