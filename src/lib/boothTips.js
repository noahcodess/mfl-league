// The booth's tips: little technical facts the commissioner can read out loud. Each one is only true because of plays that are already over (gameFacts).
// tips(...) writes every one that's true right now with how good it is (w), and nextTip picks what to show, keeping it fresh.
import { teamTips } from './tipsTeam.js';
import { playerTips } from './tipsPlayer.js';
import { openingTips } from './tipsOpening.js';
import { seasonTips } from './tipsSeason.js';
import { nerdTips } from './tipsNerd.js';
import { gameFacts } from './gameFacts.js';

export const nick = (t) => t?.name?.split(' ').pop() || t?.code || '';
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 1000) / 1000; };

// plays: the finished ones. ctx: { teams: { home, away }, people (id -> player), sideOf (id -> side), lineups, season (the season so far and the coaches, data/boothFacts), before (the next snap's situation) }.
export function tips(plays, ctx) {
  const F = gameFacts(plays, ctx.before), list = [], add = (k, w, text, side = null) => { if (text) list.push({ k, w, text, side }); };
  const X = { ...ctx, plays, F, add, T: (s) => nick(ctx.teams[s]), other: (s) => (s === 'home' ? 'away' : 'home') };
  teamTips(X); playerTips(X); openingTips(X); nerdTips(X); seasonTips(X); return list;
}

const HOLD = 3;   // plays a tip stays up
// state: { cur, extra, used: { key: play }, i }. Give it every play once and it hands back the next state: the same tip (with fresh numbers) for a few plays, then a new one.
export function nextTip(state, i, list) {
  const used = { ...(state?.used || {}) }, by = Object.fromEntries(list.map((x) => [x.k, x])), near = (k) => k.split(':')[0];
  const worth = (x) => x.w + hash(x.k + i) * 14 - (used[x.k] != null ? Math.max(0, 80 - (i - used[x.k]) * 2) : 0) - (Object.entries(used).some(([k, n]) => near(k) === near(x.k) && i - n < 9) ? 22 : 0);
  const keep = state?.cur && by[state.cur.k] && i - state.cur.at < HOLD && i >= state.cur.at ? { ...by[state.cur.k], at: state.cur.at } : null, ranked = [...list].sort((a, b) => worth(b) - worth(a));
  const cur = keep || (ranked[0] ? { ...ranked[0], at: i } : null); if (!keep && cur) used[cur.k] = i;
  let extra = keep ? (state.extra || []).map((x) => by[x.k]).filter(Boolean) : []; const kinds = new Set([cur, ...extra].filter(Boolean).map((x) => near(x.k)));
  for (const x of ranked) { if (extra.length >= 2) break; if (kinds.has(near(x.k)) || used[x.k] === i) continue; kinds.add(near(x.k)); used[x.k] = i; extra.push(x); }
  return { cur, extra, used, i };
}
