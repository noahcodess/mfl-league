// Official results. Watched or quick-simmed, a game is the same engine run: the server's kickoff seed, the real coin flip and
// the rivalry flag go into playGame, and the finished game (score plus every player's stats) is saved as final.
import { db } from './supabase.js';
import { catchUpToGame } from './weeks.js';
import { loadCrowd } from './gameCrowd.js';
import { startGame } from './gameState.js';
import { loadLineups } from './gameLineups.js';
import { rivalPairs } from './games.js';
import { playGame } from '../lib/simGame.js';
import { packGame, unpackGame } from '../lib/filmPack.js';
import { leagueSetting } from './teams.js';
import { recordInjuries } from './injuries.js';
import { withSnaps } from '../lib/gameSnaps.js';
import { gradeKeyPlays } from '../lib/keyPlayGrade.js';

const clean = (msg = '') => (msg.includes('not allowed') ? 'Only the commissioner can do this.' : msg.replace(/^.*?ERROR:\s*/, ''));
async function rpc(fn, args) {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(clean(error.message));
  return data;
}
export const gamesChanged = () => window.dispatchEvent(new CustomEvent('mfl-games-changed'));

let rivals = null;
export async function isRivalGame(homeId, awayId) {
  rivals ||= rivalPairs().then((pairs) => new Set(pairs.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`])));
  return (await rivals).has(`${homeId}|${awayId}`);
}

// The rules a game is played by: what the server wrote down at kickoff (so changing a league rule never touches a game that already started), or today's for a sample game.
const rulesOf = (r) => { const n = (k, d) => Number(r ? r[k] ?? d : leagueSetting(k, d) ?? d); return { quarterSeconds: n('quarter_minutes', 6) * 60, otStart: n('ot_start', 30), injuryRate: n('injury_rate', 1), kickInjuries: n('special_teams_injuries', 0) === 1, penaltyRate: n('penalty_rate', 1), crowdRate: n('crowd_rate', 1) }; };

// The one way a game is played. kick: { receiving, seed, rules } from game_start. inputs: what people did live (timeouts, a coach's call).
export function playOfficial(lineups, homeId, awayId, kick, rivalry, inputs = [], crowd = null) {
  const receiver = kick?.receiving === homeId ? 'home' : kick?.receiving === awayId ? 'away' : undefined;
  return playGame(lineups.home, lineups.away, Number(kick?.seed) || 1, { receiver, rivalry: !!rivalry, inputs, crowd, ...rulesOf(kick && 'rules' in kick ? kick.rules || {} : null) });
}
// Saves one live input with the game (commissioner). { n, kind, side?, ... }: see simInputs.
export const addGameInput = (gameId, input) => rpc('game_add_input', { p_game: Number(gameId), p_input: input });

// Which team every player in the game played for (starters, backups and the kick teams).
function teamOf(lineups) {
  const out = {};
  for (const side of ['home', 'away']) {
    const l = lineups[side], tid = l.team?.id || l.teamId;
    (l.all || []).forEach((p) => { out[p.id] = tid || p.teamId; });
    Object.values(l.kickTeams || {}).forEach((u) => (u.players || []).forEach((p) => { out[p.id] ||= tid || p.teamId; }));
  }
  return out;
}

// Saves a finished game. Safe to call twice: a final game never changes.
export async function finalizeGame(gameId, result, lineups, kick, method) {
  const teams = teamOf(lineups);
  const stats = Object.entries(withSnaps(result.players, lineups, result.teams)).filter(([id]) => teams[id]).map(([id, s]) => ({ player_id: id, team_id: teams[id], stats: s }));
  const out = await rpc('game_finalize', { p_game: Number(gameId), p_home: result.score.home, p_away: result.score.away, p_ot: result.overtimes || 0,
    p_seed: Number(kick.seed), p_receiver: kick.receiving, p_method: method, p_teams: result.teams, p_scoring: result.scoring.map((x) => ({ ...x, text: result.plays[x.n - 1]?.text })), p_stats: stats });
  const graded = out?.already ? [] : gradeKeyPlays(result); if (graded.length) await rpc('key_plays_save', { p_game: Number(gameId), p_rows: graded }).catch(() => null);   // how the coaches' own calls worked out
  if (!out?.already) await recordInjuries(gameId, result.injuries).catch(() => null);   // who got hurt, and for how long
  if (!out?.already) await catchUpToGame(gameId).catch(() => null);   // a game from a later week moves the league there (bots move each week)
  gamesChanged();
  return out;
}

// Pause and resume: the whole engine run is kept the first time a game is shown (commissioner only), then the broadcast saves
// which play it's on, the score and the clock as it goes. A resumed game is that saved run, so it can't change.
export async function loadReplay(gameId, seed) {
  const { data } = await db.from('game_replays').select('seed, result').eq('game_id', Number(gameId)).maybeSingle();
  const run = data && Number(data.seed) === Number(seed) ? data.result : null;
  const shown = run?.plays?.some((p) => p.film) && run.plays.every((p) => p.film || p.onside || !['kickoff', 'punt'].includes(p.kind));   // a run saved before plays (and kicks) were filmed can't be shown: the game is played again
  return shown ? unpackGame(run) : null;
}
export const saveReplay = (gameId, seed, result) => rpc('game_save_replay', { p_game: Number(gameId), p_seed: Number(seed), p_result: packGame(result) }).catch(() => null);
export function saveProgress(gameId, i, play) {
  const b = play?.before; if (!b) return null;
  return rpc('game_progress', { p_game: Number(gameId), p_play: i, p_home: b.score.home, p_away: b.score.away, p_quarter: b.quarter, p_clock: Math.round(b.clock ?? 0), p_to_home: b.to?.home ?? null, p_to_away: b.to?.away ?? null }).catch(() => null);
}

// Quick sim: kickoff (coin flip + seed), the full engine run (or the saved one, if the game was paused), saved as final.
export async function simGameNow(gameId, homeId, awayId, method = 'quick', game = null) {
  const kick = await startGame(gameId);
  const [[home, away], rivalry, kept, crowd] = await Promise.all([loadLineups([homeId, awayId]), isRivalGame(homeId, awayId), kick.already ? loadReplay(gameId, kick.seed) : null,
    loadCrowd(game || { id: gameId, home: homeId, away: awayId })]);   // the same crowd a watched game gets
  const lineups = { home, away }, result = kept || playOfficial(lineups, homeId, awayId, kick, rivalry, kick.inputs || [], crowd);
  const saved = await finalizeGame(gameId, result, lineups, kick, method);
  return { result, lineups, saved };
}

export const unfinalizeGame = async (gameId) => { const out = await rpc('game_unfinalize', { p_game: Number(gameId) }); gamesChanged(); return out; };
