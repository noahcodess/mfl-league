// TEST mode's "Sim to": moves the league forward to any later spot, this season or up to two seasons on, using the same moves the commissioner has (every offseason step, free agency round, the draft,
// the schedule, every game, the award show and the playoffs), so whatever you land on is what really would've happened. Turns TEST mode on first, always: the real league can't be simmed.
import { db } from './supabase.js';
import { store } from './store.js';
import { loadLeague } from './loadLeague.js';
import { enterSandbox } from './sandbox.js';
import { advanceOffseason } from './leagueEngine.js';
import { finishFarewell } from './farewellCeremony.js';
import { runFaRound } from './freeAgency.js';
import { reviewDeal } from './negotiations.js';
import { startDraft, simDraft } from './draftActions.js';
import { generateSeasonSchedule, bestGamesToPrimetime } from './scheduleMaker.js';
import { seasonGamesNow } from './games.js';
import { simGameNow } from './gameResults.js';
import { advanceWeek, advancePlayoffs } from './weeks.js';
import { computeAwards, savedAwards, saveAward } from './awards.js';
import { ceremonyState, lockFinalists, showStep } from './ceremony.js';
import { fromGames } from './liveSeason.js';
import { seedField } from './playoffField.js';
import { endSeason } from './trophyCase.js';
import { AWARDS } from '../lib/awardRank.js';
import { OFFSEASON_STEPS } from '../lib/offseasonSteps.js';
import { rank, spotOf, spotName } from '../lib/simTimeline.js';

export function leagueSpot() {
  const m = store.league.meta;
  return spotOf({ phase: m.phase, step: m.offseasonStep, week: m.currentWeek, season: m.currentSeason, faRound: Number(m.faRound), faRounds: Number(m.faRounds) });
}
const fresh = async () => { if (!await loadLeague()) throw new Error('Lost the connection to the league. Try again.'); return store.league.meta; };

async function playAll(games, name, say, stop) {
  for (const [i, g] of games.entries()) { if (stop()) return; say(`${name}, game ${i + 1} of ${games.length}`); await simGameNow(g.id, g.home, g.away, 'auto', g); }
}
async function schedule(season, say) {
  if ((await seasonGamesNow(season)).some((g) => g.kind === 'regular')) return;
  say(`Making the Season ${season} schedule`); await generateSeasonSchedule(season); await bestGamesToPrimetime(season);
}
// Deals waiting on the commissioner would stop the league from moving on: they're approved, or turned down if they can't go through.
async function signDeals() {
  const { data } = await db.from('negotiations').select('id').eq('status', 'agreed');
  for (const d of data || []) await reviewDeal(d.id, true).catch(() => reviewDeal(d.id, false, 'Test sim'));
}
async function finalists(season, say) {
  if ((await ceremonyState(season)).locked) return;
  say('Picking the award finalists');
  const [calc, saved] = await Promise.all([computeAwards(season), savedAwards(season)]);
  for (const a of AWARDS) if (!saved[a.key]?.edited) { const l = calc?.lists[a.key] || []; await saveAward(season, a.key, l.length >= 3 ? l : [], false); }   // fewer than 3 names: not given this season
  await lockFinalists(season);
}

// One move forward from wherever the league is.
async function move(m, say, stop) {
  const s = m.currentSeason, wk = m.currentWeek || 1;
  if (m.phase === 'offseason') {
    const step = m.offseasonStep;
    if (step === 1) await finishFarewell();
    if (step === 2 || step === 3) await signDeals();
    if (step === 3) {
      if (Number(m.faRound) < Number(m.faRounds)) { say(`Free agency, round ${Number(m.faRound) + 1} of ${m.faRounds}`); await runFaRound(); return; }
      const { data: room } = await db.from('draft_room').select('status').eq('season', s).maybeSingle();
      if (room?.status !== 'done') { say(`The Season ${s} draft`); if (!room) await startDraft(); await simDraft(); return; }
    }
    if (step === 4) await schedule(s, say);
    say(step === -1 ? `Starting Season ${s + 1}` : OFFSEASON_STEPS[step][0]); await advanceOffseason(step); return;
  }
  const games = await seasonGamesNow(s), left = (f) => games.filter((g) => f(g) && g.status !== 'final');
  if (wk <= 12) {
    await playAll(left((g) => g.kind === 'regular' && g.week <= wk), `Week ${wk}`, say, stop); if (stop()) return;
    if (wk === 12) await finalists(s, say);
    if ((await fresh()).currentWeek === wk) await advanceWeek();
    return;
  }
  if (wk === 13) {
    say('The award show'); const c = await ceremonyState(s); if (!c.started) await showStep(s, 'start'); if (!c.finished) await showStep(s, 'finish');
    say('Setting the playoffs'); const seeds = seedField(fromGames(games).weeks); await db.rpc('set_playoff_field', { p_seeds: seeds }); await advancePlayoffs(seeds); return;
  }
  await playAll(left((g) => g.kind !== 'regular' && g.kind !== 'preseason' && g.week === wk), spotName(`w${wk}`), say, stop); if (stop()) return;
  if (wk >= 16) { say(`Finishing Season ${s}`); await endSeason(); } else await advancePlayoffs();
}

// goal: { season, key }. say(text): what's happening now, and a 0 to 1 for how far along. stop(): true once he pressed Stop. Returns the spot it ended on.
export async function simTo(goal, say, stop = () => false) {
  if (!store.league.meta.sandbox) { say('Saving the real league and turning on TEST mode', 0); await enterSandbox(); }
  await fresh();
  if (!store.league.meta.sandbox) throw new Error('TEST mode didn\'t turn on, so nothing was simmed.');
  const from = leagueSpot(), end = rank(goal.season, goal.key), len = (r) => Math.floor(r / 100) * 22 + (r % 100), a = len(rank(from.season, from.key));
  for (let n = 0; n < 140 && !stop(); n += 1) {
    const now = leagueSpot(), r = rank(now.season, now.key); if (r >= end) break;
    await move(store.league.meta, (t) => say(t, (len(r) - a) / Math.max(1, len(end) - a)), stop);
    await fresh();
    if (!store.league.meta.sandbox) throw new Error('TEST mode was turned off in another window, so the sim stopped.');
  }
  return leagueSpot();
}
