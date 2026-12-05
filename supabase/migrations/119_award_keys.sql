-- 119: the season awards table only accepted the old award keys (mvp, opoy, dpoy, roy, coy, goty), so Offensive and
-- Defensive Rookie of the Year and Comeback Player of the Year could never be saved, and confirming finalists always failed
-- with "Open the Awards tab first". Allow every award (roy stays for old seasons).
alter table public.season_awards drop constraint if exists season_awards_award_check;
alter table public.season_awards add constraint season_awards_award_check
  check (award = any (array['mvp', 'opoy', 'dpoy', 'roy', 'oroy', 'droy', 'cpoy', 'coy', 'goty']));
