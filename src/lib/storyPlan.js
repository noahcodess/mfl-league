// The history producer: decides which history graphics a game gets and on which snap, before it plays.
//  - big banner (side): a record falling or a big career rung. At most 2 a game, on the snap after it happened. A franchise
//    record ("most touchdowns ever by a Creeper") gets the same banner in his team's colors, up to 2 more a game.
//  - scorebug milestone: a small career rung or a one-season mark, in the player's spot on the bug. At most 1 a game, about
//    half the eligible ones, skipped in a blowout (records and big rungs always show), and a rung stops showing once 5
//    players in league history have it.
//  - leaderboard (side, top 5, "PLAYING TODAY"): 0 to 4 a game for players in this game sitting top 5 on a board (this
//    season's leaders, all-time careers, all-time single seasons, his own team's all-time and best seasons). Never the same
//    board twice; the first one usually
//    comes on that player's team's opening drive, the rest spread out, never close to another side graphic.
import { storyEvents, gameTotalsThrough, GATES } from './storyEvents.js';
import { catValue } from './milestones.js';
import { seeded } from './seed.js';
import { paceFor } from './pacing.js';

const KICKS = new Set(['kickoff', 'xp', 'two', 'fg', 'punt', 'kneel', 'spike', 'penalty']);
const SNAP = new Set(['run', 'pass', 'sack']);
const OFFENSE = new Set(['QB', 'RB', 'WR', 'TE', 'OT', 'OG', 'C']);
export const STORY_ODDS = { boards: [15, 30, 30, 17, 8], gap: 15, bigMax: 2, teamMax: 2, smallMax: 1, smallShow: 55 };   // smallShow: % of eligible small milestones shown   // % chance of 0,1,2,3,4 boards; plays apart

// The board rows a leaderboard shows at play n: the top 5 coming in, with this game's players' numbers live.
function boardRows(rows, cat, ctx, live, inGame, scope) {
  const out = rows.map((r) => ({ ...r }));
  if (ctx.kind === 'regular' && cat.kind === 'sum') {
    out.forEach((r) => { if (inGame.has(r.p) && (scope !== 'single' || r.s === ctx.season)) r.v = Number(r.v) + catValue(cat, live[r.p]); });
    out.sort((a, b) => b.v - a.v);
  }
  return out.slice(0, 5);
}

// plays: the game's play reports. ctx: from gameStory. sideOf / posOf: player id -> 'home'|'away' / position.
// blocked(n): a snap something else owns (a cutscene, the SNF showcase). Returns one entry per play: { side, card }.
export function storyPlan(plays, ctx, sideOf, posOf, blocked = () => false, seed = 1) {
  const out = plays.map(() => ({ side: null, card: null }));
  if (!ctx?.cats || !plays.length) return out;
  const roll = seeded(`story${seed}`), inGame = new Set(Object.keys(sideOf)), sideTaken = [];
  // a side graphic needs a normal or cinematic pace (time to read it), and nothing else on the side near it. A record or
  // big milestone in a blowout still gets its banner on the quick pace (it stays up through the play: about 6.5 seconds)
  const free = (m, must) => m < plays.length && !blocked(m) && !plays[m].rush && !out[m].side && (paceFor(plays[m]).T0 >= 5 || (must && paceFor(plays[m]).mode === 'fast')) && sideTaken.every((t) => Math.abs(t - m) >= 4);
  const put = (from, test) => { for (let m = from; m < Math.min(plays.length, from + 5); m++) if (test(m)) return m; return -1; };
  // 1) records and milestones, as they happen
  let bigs = 0, teams = 0, smalls = 0; const shown = new Set();
  const club = (e) => (ctx.board?.career?.[e.cat.key] || []).filter((r) => r.p !== e.id && Number(r.v) >= e.rung).length;   // others who got there (top 5)
  storyEvents(plays, ctx).forEach((e) => {
    const who = `${e.id}${e.cat.key}`, sc = plays[e.n].after?.score || plays[e.n].before.score;
    if (shown.has(who)) return;   // one graphic per player per stat (the biggest one wins: they come in that order)
    if (!e.big && Math.abs(sc.home - sc.away) >= 21) return;   // a small milestone in garbage time isn't a moment; records and big ones still show
    // a milestone stops being news once it's common: small ones once 5 players in league history have it, big ones once 4 do
    if (e.type === 'career' && club(e) >= (e.big ? 4 : 5)) return;
    if (!e.big && roll(100) >= STORY_ODDS.smallShow) return;   // and the producer doesn't run every small one
    const fr = e.type === 'team';
    if (e.big && (fr ? teams < STORY_ODDS.teamMax : bigs < STORY_ODDS.bigMax)) {
      const m = put(e.n + 1, (k) => free(k, true)); if (m < 0) return;
      out[m].side = { type: 'banner', ...e, club: e.type === 'career' ? club(e) : 0, side: sideOf[e.id] }; sideTaken.push(m); if (fr) teams += 1; else bigs += 1; shown.add(who);
    } else if (!e.big && smalls < STORY_ODDS.smallMax) {
      const m = put(e.n + 1, (k) => !blocked(k) && !plays[k].rush && !KICKS.has(plays[k].kind) && !out[k].card); if (m < 0) return;
      out[m].card = { type: 'card', milestone: true, side: sideOf[e.id], id: e.id, lines: [`${e.rung.toLocaleString()} ${e.noun.replace(/ THIS SEASON$/, '')}`, e.type === 'season' ? 'SEASON MILESTONE' : 'CAREER MILESTONE'] };
      smalls += 1; shown.add(who);
    }
  });
  // 2) leaderboards: who in this game is top 5 on a board coming in
  const cats = ctx.cats.filter((c) => c.notify && !c.bad && c.kind === 'sum'), b = ctx.board || {}, cand = [];
  const scopes = [['season', b.leaders?.[ctx.season], 1], ...(ctx.seasons >= GATES.careers ? [['career', b.career, 2], ['single', b.season, 1.6]] : [])];
  if (ctx.seasons >= GATES.careers) Object.entries(ctx.franchise || {}).forEach(([team, f]) => scopes.push([`career:${team}`, f.career, 1.5], [`single:${team}`, f.season, 1.1]));
  scopes.forEach(([key, lists, w]) => cats.forEach((c) => (lists?.[c.key] || []).forEach((r, k) => {
    const [scope, team] = key.split(':');   // a team's own boards only for its own players
    if (inGame.has(r.p) && (!team || ctx.teamof?.[r.p] === team) && (scope !== 'single' || r.s === ctx.season)) cand.push({ scope: key, lists, cat: c, id: r.p, rank: k + 1, w: w * (6 - k) });
  })));
  // his team's own boards are many (every player is near the top of his own team's book): together they weigh no more
  // than the league's boards, so about half the leaderboards are the team's and half the league's
  const tw = cand.filter((c) => c.scope.includes(':')).reduce((x, c) => x + c.w, 0), lw = cand.reduce((x, c) => x + c.w, 0) - tw;
  if (tw > lw && lw > 0) cand.forEach((c) => { if (c.scope.includes(':')) c.w *= lw / tw; });
  const want = (() => { let x = roll(100); for (let k = 0; k < 5; k++) { x -= STORY_ODDS.boards[k]; if (x < 0) return k; } return 0; })();
  const picks = [], per = {};
  while (picks.length < want && cand.length) {
    const tot = cand.reduce((a, c) => a + c.w, 0); let x = roll(Math.max(1, Math.round(tot * 100))) / 100, k = 0;
    while (k < cand.length - 1 && x >= cand[k].w) { x -= cand[k].w; k += 1; }
    const c = cand.splice(k, 1)[0];
    if ((per[c.id] || 0) >= 2 || picks.some((p) => p.scope === c.scope && p.cat.key === c.cat.key)) continue;
    per[c.id] = (per[c.id] || 0) + 1; picks.push(c);
  }
  const onField = (c, m) => { const p = plays[m], s = sideOf[c.id]; return SNAP.has(p.kind) && (OFFENSE.has(posOf[c.id]) || posOf[c.id] === 'K' ? p.off === s : p.def === s) && p.before.quarter <= 4; };
  picks.forEach((c, k) => {
    let m = -1;
    if (k === 0) { const f = plays.findIndex((p, j) => j > 0 && onField(c, j)); if (f >= 0) m = put(f + 1, (j) => free(j) && onField(c, j)); }   // his opening drive
    for (let tries = 0; m < 0 && tries < 40; tries++) {
      const j = 12 + roll(Math.max(1, plays.length - 24));
      if (free(j) && onField(c, j) && sideTaken.every((t) => Math.abs(t - j) >= STORY_ODDS.gap)) m = j;
    }
    if (m < 0) return;
    const live = gameTotalsThrough(plays, m - 1), [scope, team] = c.scope.split(':');
    out[m].side = { type: 'board', scope, team: team || null, cat: c.cat, id: c.id, side: sideOf[c.id], rank: c.rank, season: ctx.season, live: ctx.kind === 'regular', rows: boardRows(c.lists[c.cat.key], c.cat, ctx, live, inGame, scope) };
    sideTaken.push(m);
  });
  return out;
}

// Puts each scorebug milestone into the planned graphics (it beats a stat card or the "ball on" tag on its snap).
export function withStory(plan, story) {
  if (!story) return plan;
  return plan.map((g, m) => (story[m]?.card && (!g.pre || g.pre.type === 'card' || g.pre.type === 'ballOn') ? { ...g, pre: story[m].card } : g));
}
