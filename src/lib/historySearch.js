// League History's search: one list of everything in there (every stat as a career, season and game record, who's on each
// top 5, team records, each team's book, teams, coaches, seasons), matched by words. Capitals don't matter, short forms
// work (td, yds, int, qb) and so do small typos. Every result says where to go: { tab, scope, cat, team, season, view }.
import { SCOPES, catsFor, histValue, histPerson } from './historyFormat.js';
import { TEAM_GAME, TEAM_SEASON, teamRecordValue } from './teamRecords.js';

const SHORT = { td: 'touchdown', tds: 'touchdown', yds: 'yard', yd: 'yard', yardage: 'yard', int: 'interception', ints: 'interception', pick: 'interception', picks: 'interception', qb: 'passing',
  throwing: 'passing', rb: 'rushing', running: 'rushing', run: 'rush', wr: 'receiving', catches: 'reception', catch: 'reception', fg: 'field', fgs: 'field', fumbles: 'fumble', tackle: 'tackle', wins: 'win',
  alltime: 'career', lifetime: 'career', trophy: 'champion', trophies: 'champion', championship: 'champion', championships: 'champion', titles: 'champion' };
const SKIP = new Set(['the', 'a', 'of', 'in', 'for', 'most', 'by', 'and', 'who', 'has', 'all', 'time', 'record', 'records', 'ever']);
const EXTRA = { career: 'career all time', season: 'single season', game: 'single game' };
const clean = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// One letter wrong, missing or extra (long words only).
function near(a, b) {
  if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, off = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i += 1; j += 1; } else { off += 1; if (off > 1) return false; if (a.length >= b.length) i += 1; if (b.length >= a.length) j += 1; }
  }
  return off + (a.length - i) + (b.length - j) <= 1;
}
const hit = (w, words) => (words.some((x) => x === w) ? 3 : words.some((x) => x.startsWith(w)) ? 2 : words.some((x) => near(w, x.slice(0, Math.max(w.length, x.length)))) ? 1 : 0);

// board: League History. tc: team history (or null while it loads). teams: every team.
export function historyIndex(board, tc, teams) {
  const out = [], P = board.players || {}, add = (e) => out.push({ ...e, words: clean(e.hay).split(' '), main: clean(e.title).split(' ') });
  const team = (id) => teams.find((t) => t.id === id);
  SCOPES.forEach((s) => catsFor(board.cats, s.key).forEach((c) => {
    const rows = P[s.key]?.[c.key] || [], top = rows[0], who = top && histPerson(top.p, board.people).player;
    add({ kind: 'Players', icon: s.icon, title: c.label, tag: s.label, note: top ? `${who.name} · ${histValue(top, c)}` : 'No one yet', team: top?.t, go: { tab: 'players', scope: s.key, cat: c.key }, hay: `${c.label} ${c.grp} ${EXTRA[s.key]}`, rank: top ? 2 : 0 });
    rows.slice(0, 5).forEach((r, i) => { const p = histPerson(r.p, board.people).player; add({ kind: 'On the board', icon: s.icon, title: p.name, tag: `#${i + 1} ${s.label.toLowerCase()}`, note: `${c.label} · ${histValue(r, c)}`, team: r.t, go: { tab: 'players', scope: s.key, cat: c.key }, hay: `${p.name} ${c.label}`, need: clean(p.name).split(' '), rank: 1 - i * 0.1 }); });
  }));
  [['season', TEAM_SEASON], ['game', TEAM_GAME]].forEach(([scope, list]) => list.forEach(([k, label]) => {
    const r = board.teams?.[scope]?.[k]?.[0];
    add({ kind: 'Teams', icon: '🏟️', title: label, tag: 'Team record', note: r ? `${team(r.t)?.name} · ${teamRecordValue(k, r, scope)}` : 'No one yet', team: r?.t, go: { tab: 'teams', view: 'records', cat: `${scope}-${k}` }, hay: `team ${label}`, rank: 1.5 });
  }));
  teams.forEach((t) => {
    const r = tc?.teams?.find((x) => x.t === t.id), name = `${t.name} ${t.code}`, need = clean(name).split(' ');
    add({ kind: 'Teams', icon: '🏆', title: t.name, tag: 'Team', note: r ? `${r.w}-${r.l} · ${r.titles} title${r.titles === 1 ? '' : 's'}` : 'Record book', team: t.id, go: { tab: 'teams', view: 'books', team: t.id }, hay: `${name} team champion win`, need, rank: 4 });
    SCOPES.forEach((s) => catsFor(board.cats, s.key).forEach((c) => add({ kind: 'Team record books', icon: '📕', title: c.label, tag: `${t.code} ${s.label.toLowerCase()}`, note: `${t.name} record book`, team: t.id, go: { tab: 'teams', view: 'books', team: t.id, scope: s.key, cat: c.key }, hay: `${name} ${c.label} ${c.grp} ${EXTRA[s.key]}`, need, both: true, rank: 1 })));
  });
  (tc?.coaches || []).forEach((c) => add({ kind: 'Coaches', icon: '🧢', title: c.coach, tag: 'Coach', note: `${c.w}-${c.l}`, team: c.teams?.[0], go: { tab: 'coaches', coach: c.coach }, hay: `${c.coach} coach`, rank: 3 }));
  const seasons = new Set([...(board.teams?.champions || []).map((c) => c.s), ...Object.keys(P.leaders || {}).map(Number)]);
  seasons.forEach((s) => { const c = board.teams?.champions?.find((x) => x.s === s && x.r === 'champion'); add({ kind: 'Seasons', icon: '📅', title: `Season ${s}`, tag: 'Season', note: c ? `${team(c.t)?.name} won it all` : 'In progress', team: c?.t, go: { tab: 'seasons', season: s }, hay: `season ${s} s${s} champion ${team(c?.t)?.name || ''}`, rank: 3 }); });
  return out;
}

// The best matches, at most max. need: words (a name) at least one of which has to be in the search, both: and something else too.
export function searchHistory(index, text, max = 40) {
  const typed = clean(text).split(' ').filter(Boolean), kept = typed.filter((w) => !SKIP.has(w)), q = (kept.length ? kept : typed).map((w) => SHORT[w] || w);
  if (!q.length) return [];
  const phrase = typed.join(' ');
  return index.map((e) => {
    let score = e.rank || 0, named = 0;
    for (const w of q) {
      const s = hit(w, e.words);
      if (!s) return null;
      if (e.need && hit(w, e.need) >= 2) named += 1;
      score += s * 2 + hit(w, e.main) * 2;
    }
    if (e.need && !named) return null;
    if (e.both && named === q.length) return null;
    return { ...e, score: score + (e.main.join(' ').startsWith(phrase) ? 4 : 0) - Math.max(0, e.main.length - q.length) * 0.4 };
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, max);
}
