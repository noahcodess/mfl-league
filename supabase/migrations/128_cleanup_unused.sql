-- Cleanup: database functions nothing calls anymore, each replaced by a newer system.
-- history_lines, history_extra, history_val: the old record book (replaced by the history ledger, 121-123).
-- set_schedule: the old one-at-a-time calendar setter (replaced by set_schedule_for). draft_next: an old draft wrapper
-- (the draft clock uses draft_tick). fa_interest: the old free-agent interest formula (replaced by fa_quote / fa_board).
-- game_test_score: the old test-mode score button (replaced by the test tools fed into the engine). coach_stars and
-- college_for: helpers nothing uses. Kept on purpose: reroll_draft_class and seed_injury_ratings (tools we may want).
drop function if exists public.history_lines(bigint);
drop function if exists public.history_extra(jsonb, public.history_categories);
drop function if exists public.history_val(jsonb, public.history_categories, numeric, numeric);
drop function if exists public.set_schedule(text, text, timestamptz);
drop function if exists public.draft_next(integer);
drop function if exists public.fa_interest(public.players, text, integer, integer, text);
drop function if exists public.game_test_score(bigint, text, integer);
drop function if exists public.coach_stars(jsonb);
drop function if exists public.college_for(text);
