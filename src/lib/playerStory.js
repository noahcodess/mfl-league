// Turns everything the league has logged about a player into his story, in chapters: college, the draft, then every team he's been on, oldest first. No data loading in here.
import { byKey } from './awardRank.js';
import { money } from './format.js';

const yrs = (n) => `${n} year${n === 1 ? '' : 's'}`, dealOf = (d) => `${yrs(d.lastSeason - d.firstSeason + 1)}, ${money(d.perYear)} a year`;
const starsIn = (text = '') => /([\d.]+) to ([\d.]+) stars/.exec(text), n1 = (x) => String(Number(x));
const SIGNED = { import: 'On the team when the site started', draft: 'Signed his rookie deal', free_agency: 'Signed as a free agent', resign: 'Re-signed', data_fix: 'New contract' };

// h: { deals, moves, log, awards, hurt } (playerHistory). nick(teamId): a team's short name. Returns [{ kind: 'college' | 'draft' | 'team' | 'end', team, from, to, now, lines: [{ s, text, sub, big }] }].
export function playerStory(player, h, season, nick) {
  const out = [], at = (x) => Date.parse(x) || 0, trades = [...h.moves].sort((a, b) => at(a.at) - at(b.at)), deals = [...h.deals].sort((a, b) => at(a.at) - at(b.at)), items = [];
  if (player.college) out.push({ kind: 'college', lines: [] });
  if (player.draftSeason) {
    const lines = [{ s: player.draftSeason, text: `Entered the Season ${player.draftSeason} draft class` }];
    if (player.draftPick) lines.push({ s: player.draftSeason, big: true, text: `Drafted No. ${player.draftPick} by the ${nick(player.draftedBy)}`, sub: `Round ${player.draftRound}` });
    else if (player.status !== 'prospect') lines.push({ s: player.draftSeason, text: 'Went undrafted', sub: 'He became a free agent' });
    out.push({ kind: 'draft', from: player.draftSeason, to: player.draftSeason, lines });
  }
  deals.forEach((d, i) => {   // a deal follows him in a trade, so the team that signed him is wherever he was before his next trade
    const until = deals[i + 1] ? at(deals[i + 1].at) : Infinity, next = trades.find((m) => at(m.at) > at(d.at) && at(m.at) < until);
    if (d.source === 'import' && (player.draftPick || trades.some((m) => at(m.at) <= at(d.at)))) return;   // we already know how he got here
    items.push({ t: at(d.at), s: d.firstSeason, team: next?.from || d.teamId, text: SIGNED[d.source] || 'Signed', sub: dealOf(d), big: d.source !== 'data_fix' });
  });
  trades.forEach((m) => items.push({ t: at(m.at), s: m.season, trade: m }));
  h.log.forEach((e) => {
    const g = starsIn(e.summary), add = (text, sub, more) => items.push({ t: at(e.at), s: e.season, text, sub, ...more });
    if (e.kind === 'developed' && g) add(`Grew from ${n1(g[1])} to ${n1(g[2])} stars`); else if (e.kind === 'regressed' && g) add(`Slowed down from ${n1(g[1])} to ${n1(g[2])} stars`);
    else if (e.kind === 'free_agent') add('Became a free agent', null, { left: true }); else if (e.kind === 'talks_ended') add('Couldn\'t agree on a new deal');
    else if (e.kind === 'trade_request') add('Asked for a trade'); else if (e.kind === 'holdout') add('Held out');
    else if (e.kind === 'record') add('Set a league record', (e.summary || '').replace(/^.*? broke the MFL /, '').replace(/^./, (c) => c.toUpperCase()));
    else if (e.kind === 'retired') add('Retired', e.data?.age ? `At age ${e.data.age}` : null, { end: true, big: true }); else if (e.kind === 'hall_of_fame') add('Made the Hall of Fame', null, { end: true, big: true });
  });
  h.awards.forEach((a) => items.push({ t: a.t, s: a.season, text: `Won ${byKey[a.award]?.name || 'an award'}`, big: true }));
  h.hurt.forEach((r) => items.push({ t: at(r.at), s: r.season, text: r.weeks >= 99 ? 'Out for the season' : `Missed ${r.weeks} weeks`, sub: r.label }));
  items.sort((a, b) => a.t - b.t);
  let cur = null, closed = false;
  const open = (team, s) => { if (!closed && cur?.team === team) return; cur = { kind: 'team', team, from: s, to: s, lines: [] }; closed = false; out.push(cur); };
  const put = ({ s, text, sub, big }) => { if (cur) { cur.lines.push({ s, text, sub, big }); cur.to = Math.max(cur.to ?? s, s ?? 0); cur.from ??= s; } };
  items.forEach((x) => {
    if (x.trade) { const m = x.trade; open(m.from, x.s); put({ s: x.s, text: `Traded to the ${nick(m.to)}` }); open(m.to, x.s); put({ s: x.s, text: `Traded from the ${nick(m.from)}`, sub: (m.note || '').replace(/^Traded /, '').replace(/^./, (c) => c.toUpperCase()), big: true }); return; }
    if (x.team) { open(x.team, x.s); put(x); return; }
    if (x.end) { const last = out[out.length - 1]; if (last?.kind === 'end') last.lines.push(x); else out.push({ kind: 'end', from: x.s, to: x.s, lines: [x] }); return; }
    if (cur) { put(x); if (x.left) closed = true; }
  });
  if (player.teamId) { if (closed || cur?.team !== player.teamId) open(player.teamId, season); cur.now = true; cur.to = Math.max(cur.from ?? season, season); }
  return out;
}
