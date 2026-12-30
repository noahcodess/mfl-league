# Practice leagues (the "lab")

A private Postgres copy of the league that runs the site's REAL database functions and the REAL game engine (`src/lib`). Never a separate test engine. Use it for anything that changes balance (prices, re-signing, bots, morale, growth), then compare with the NFL.

**Never commit `lab.sql` or the two exports.** They hold hidden potentials, and this repo is public. Keep them in `/tmp/lab`.

1. Run `schema.sql`, then `data.sql`, on the live DB with `execute_sql` and `_save_result_to_file: true` (read-only).
2. `python3 tools/lab/load.py <schema file> <data file> /tmp/lab/lab.sql`
3. `bash tools/lab/setup.sh /tmp/lab/lab.sql [new migration files...]` makes the template database `newbase`.
4. `bash tools/lab/batch.sh n 4 20` plays 4 leagues of 20 seasons (databases n1 to n4). Don't run setup.sh while a batch is going.
5. `python3 tools/lab/cmp.py n1 n2 n3 n4` (MFL next to the NFL) and `python3 tools/lab/tal.py n1 n2 n3 n4` (who gets kept, draft results). cmp.py needs nflverse's games.csv in `/tmp/nfl/`.

Checks on a throwaway copy (`create database tk template newbase`): `test_open_window.sql` first (opens re-signing, acts as the team in `lab.team`), then `test_talks.sql`, `test_free_agency.sql`, `test_playing_time.sql`. `test_returner.mjs` checks returners and special teams injuries. `human.sql` + `runh.sh` play a "perfect coach" to hunt for exploits.

The game engine on its own: `node tools/lab/engine.mjs 480` plays that many games between the real teams and prints completion %, yards a carry, sacks and so on. Run it after any change to `live*.js` or `sim*.js`. Needs `/tmp/lab/league.json` (players with ratings, coaches, teams; read-only query, never commit it). NFL targets: about 62% completions, 7.2 yards a pass, 4.4 a carry, 2.3% picks, 4 to 6% sacks, the better team winning about 69%.

Tackling and time to throw: `node tools/lab/contact.mjs 160`. Targets: 2.5 to 2.9 seconds to throw and nothing past 6, 11 to 16% of tackles missed or broken, about 0.8 pass interference and 0.7 defensive holding a game (NFL rates for our shorter games).

The coaches on their own: `node tools/lab/brain.mjs` puts a coach in dozens of situations and prints what he does and why.

Screenshots: `npx vite --port 5199 --strictPort`, then `NODE_PATH=$(npm root -g) node tools/lab/shots_my_team.cjs '?demo=coach&step=2' 1200 o` or `shots_talks.cjs`.

The Home screen's 7 plays: `node tools/lab/home_reel.mjs 450 list` invents two teams, plays 450 games and saves the best clip of each kind to `src/data/homePlays.json`. Only needed again if the engine changes a lot.
