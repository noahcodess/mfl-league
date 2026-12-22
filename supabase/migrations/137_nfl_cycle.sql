-- The good-team, bad-team cycle, matched to how NFL teams really rose and fell from 1999 to 2025: teams can't keep everyone,
-- the draft has real busts and late steals, and a coach's Recruiting finally does what his page says.

-- Paying the core: every 4 star he'd join costs a little, every 4.5+ star costs double. A team can lock up a few stars at normal
-- prices, and each one after that costs more. 0 to 0.35. Ring chasers mind less.
create or replace function public.crowd_raise(p public.players, p_team text) returns numeric language sql stable security definer set search_path to '' as $$
  select case when p.stars < 4 then 0 else least(0.35, 0.035 * greatest(0, load - 4)) * (case when p.stars >= 4.5 then 1 else 0.7 end)
      * (case when (select archetype from public.player_traits where player_id = p.id) = 'ring_chaser' then 0.5 else 1 end) end
  from (select coalesce(sum(case when x.stars >= 4.5 then 2 else 1 end), 0) load from public.players x join public.contracts c on c.player_id = x.id and c.status = 'active' and c.source <> 'draft'
        where x.team_id = p_team and x.status = 'active' and x.stars >= 4 and x.id <> p.id) q $$;

-- Won't talk before he sees the market: angry or holding out, money-first stars with no loyalty, and a share of good players
-- coming off a rookie deal (the less loyal, the more likely). Never someone who loves the team he's on.
create or replace function public.wants_to_test_market(p public.players) returns boolean language sql stable security definer set search_path to '' as $$
  select p.mood = 'angry' or public.is_holdout(p.id) or exists (select 1 from public.player_traits t where t.player_id = p.id and p.stars >= 3.5 and coalesce(t.favorite_team, '') <> p.team_id
    and ((p.stars >= 4 and t.loyalty < 0.25 and t.money > 0.45)
      or abs(hashtext(p.id || 'market' || public.setting_int('current_season'))) % 100 < (case when p.stars >= 4 then 34 else 22 end) * (1.5 - t.loyalty)
         * (case when p.mood in ('happy', 'excited') then 0.6 else 1 end)
         * (case when (select c.source from public.contracts c where c.player_id = p.id order by c.last_season desc, c.id desc limit 1) = 'draft' then 1.3 else 0.8 end))) $$;

-- What a player is worth to this bot team per year: a little over the market for stars, never a blank check.
create or replace function public.bot_worth(p public.players, p_team text, p_pot numeric) returns numeric language sql stable security definer set search_path to '' as $$
  select public.market_value(p) * public.market_heat(p.position) * (1 + 0.15 * greatest(0, case when p.age <= 24 then p_pot - p.stars else 0 end))
    * (case public.bot_style(p_team) when 'contender' then case when p.stars >= 4 then 1.38 else 1.15 end
        when 'rebuilding' then case when p.age <= 24 and p.stars >= 3 then 1.25 when p.age >= 26 then 0.75 else 1 end
        else case when p.stars >= 4 then 1.28 else 1.12 end end)
    * least(1.1, public.bot_fit(p_team, p.position)) $$;

-- A good recruiter gets a small discount (up to about 7%), a bad one pays a little more. 66 is average.
create or replace function public.recruit_pull(p_team text) returns numeric language sql stable security definer set search_path to '' as $$
  select 1 - greatest(-0.07, least(0.07, (coalesce((select (ratings ->> 'recruiting')::numeric from public.coaches where team_id = p_team), 66) - 66) * 0.005)) $$;

-- What everyone thinks a prospect can be, from his college grade. The draft room's grades use this, so a pick never gives away a bust or a steal.
create or replace function public.seen_potential(p public.players) returns numeric language sql stable set search_path to '' as $$
  select greatest(p.stars, least(5, round((1 + 4 * (p.college_stats ->> 'grade')::numeric / case when p.position = 'K' then 80 else 100 end) * 2) / 2)) $$;

-- The draft fools people: some prospects who look great never get there, and some who look ordinary turn out to be stars.
create or replace function public.hide_draft_gems(p_season integer) returns integer language plpgsql security definer set search_path to '' as $$
declare r record; shown numeric; pl public.players; n int := 0;
begin
  for r in (select pr.id, 'gem' k, pp.potential pot from public.players pr join public.player_potential pp on pp.player_id = pr.id
      where pr.status = 'prospect' and pr.draft_season = p_season and pr.position <> 'K' and pp.potential >= 4 order by random() * (case when pp.potential >= 4.5 then 0.6 else 1 end) limit 3 + floor(random() * 3)::int)
    union all (select pr.id, 'bust', pp.potential from public.players pr join public.player_potential pp on pp.player_id = pr.id
      where pr.status = 'prospect' and pr.draft_season = p_season and pr.position <> 'K' and pp.potential between 3 and 3.5 order by random() limit 2 + floor(random() * 2)::int) loop
    shown := case r.k when 'gem' then 3 + floor(random() * 2) * 0.5 else 4.5 + floor(random() * 2) * 0.5 end;
    update public.players set stars = least(3.5, r.pot, greatest(1, shown - 2 + (array[-0.5, 0, 0, 0.5])[1 + floor(random() * 4)::int])) where id = r.id;
    select * into pl from public.players where id = r.id;
    update public.players set college_stats = public.college_profile(pl, shown) where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Small changes to functions that already exist: [function, what's there now, what it becomes]. Stops if anything isn't exactly as expected.
do $do$
declare r record; d text;
begin
  for r in select * from (values
    (0, 'required_price(public.players,text,integer,text)', $q$public.ask_price(p) * mult * grudge$q$, $q$public.ask_price(p) * mult * grudge * public.recruit_pull(p_team)$q$),
    (1, 'college_profile(public.players,numeric)', $q$sd numeric := 0.04 + 0.02 * (5 - pot);$q$, $q$sd numeric := 0.075 + 0.015 * (5 - pot);   -- how far off his college numbers can be$q$),
    (2, 'draft_grade(bigint)', $q$select coalesce(max(potential), pl.stars + 1.5) into pot from public.player_potential where player_id = pl.id;$q$, $q$pot := coalesce(public.seen_potential(pl), pl.stars + 1.5);$q$),
    (3, 'draft_grade(bigint)', $q$from public.players o left join public.player_potential op on op.player_id = o.id
$q$, $q$from public.players o
$q$),
    (4, 'draft_grade(bigint)', $q$coalesce(op.potential, o.stars + 1.5)$q$, $q$coalesce(public.seen_potential(o), o.stars + 1.5)$q$),
    (5, 'resign_board()', $q$'angle', public.resign_angle(p)$q$, $q$'angle', public.resign_angle(p), 'testing', public.wants_to_test_market(p)$q$)) v(i, f, a, b) order by i loop
    d := pg_get_functiondef(('public.' || r.f)::regprocedure);
    if (length(d) - length(replace(d, r.a, ''))) / length(r.a) <> 1 then raise exception 'marker % not found once in %', r.i, r.f; end if;
    execute replace(d, r.a, r.b);
  end loop;
end $do$;

revoke execute on function public.recruit_pull(text), public.seen_potential(public.players), public.hide_draft_gems(int), public.crowd_raise(public.players, text), public.wants_to_test_market(public.players), public.bot_worth(public.players, text, numeric) from public, anon, authenticated;
