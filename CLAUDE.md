# MFL League: rules for working in this repo

Noah's rules. Follow them on every change.

- Screens go in `src/pages/`. Shared pieces go in `src/components/`. Saving and loading goes in `src/data/`.
- `src/lib/` is for small helpers, `src/styles/` for the theme. Nothing else under `src/`.
- One job per file, with a one-line comment at the top saying what that job is.
- No file over 200 lines. Run `npm run check` before every commit; it fails on a long or misplaced file.
- Before writing anything new, search the repo for it first. Extend what exists instead of making a second version.
- STAY ORGANIZED.

## Working notes

- The live database is the league's source of truth. NEVER run `npm run import` or anything in `supabase/seed/` against it: that would wipe real changes.
- Database changes are numbered files in `supabase/migrations/`, applied one at a time with the Supabase tool. Test them on the practice leagues first (`tools/lab/README.md`).
- This repo is public. Never commit potentials, exports, emails, passcodes or keys.
- Anything rulebook-worthy goes in `src/lib/rules*.js` in the same round.
- Teams are listed A to Z unless it's a ranking.
- Try the site without logging in (dev server only, `npx vite --port 5199 --strictPort`): `?demo=coach`, `?demo=commish`, `?demo=owner` or `?demo=visitor`, plus `&step=2` or `&step=3` for the offseason.
- Deploy: check, build, commit, push main, then copy `dist/` onto the `gh-pages` branch.
- Noah wants progress updates with screenshots during long builds, short plain summaries, and no time estimates.
