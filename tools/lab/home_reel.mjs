// Picks the plays that loop on the Home screen: invents two teams, plays a few hundred games between them on the real engine, scores every play for each of the 7 kinds of clip,
// and writes the winners to src/data/homePlays.json. node tools/lab/home_reel.mjs [games] [list]. list: print the best few of each kind instead of saving.
// Run it again only if the engine changes enough that the saved plays look old. PICK below chooses which of the best few is used.
import { writeFileSync } from 'node:fs';
const L = new URL('../../src/lib/', import.meta.url), at = (f) => import(new URL(f, L));
const { playGame } = await at('simGame.js'), { buildLineup, OFFENSE_SLOTS, DEFENSE_SLOTS } = await at('simLineup.js'), { buildKickTeams } = await at('simKickTeams.js'), { ATTRIBUTES } = await at('attributeDefs.js');
const { packGame } = await at('filmPack.js'), { seeded } = await at('seed.js'), { buildScene, seek } = await at('sceneBuild.js'), { pathOf, cutOf, actsOf } = await at('replayFilm.js');

const BODY = { QB: [75, 215], RB: [70, 212], WR: [73, 198], TE: [77, 250], OT: [78, 312], OG: [76, 314], C: [75, 304], DE: [76, 268], DT: [75, 305], DL: [75, 310], LB: [74, 238], CB: [71, 192], SS: [72, 206], K: [71, 190] };
const STAR = { QB: { deep_acc: 95, throw_power: 98, throw_on_run: 94, speed: 84 }, RB: { speed: 96, elusiveness: 97, break_tackle: 95 }, WR: { speed: 96, spectacular_catch: 98, catching: 93 }, CB: { speed: 95, ball_skills: 96 }, SS: { ball_skills: 92, speed: 90 }, DE: { speed_rush: 95 } };
const roll = seeded('home-reel-1'), slots = [...OFFENSE_SLOTS, ...DEFENSE_SLOTS, ['K', 1]];
const cast = Object.fromEntries(['home', 'away'].map((side) => [side, ['starter', 'backup'].flatMap((depth) => slots.map(([pos, slot]) => [pos, slot, depth])).map(([pos, slot, depth], i) => {
  const [h, w] = BODY[pos], base = depth === 'starter' ? 74 : 60, r = Object.fromEntries((ATTRIBUTES[pos] || []).map(([k]) => [k, base + roll(19)])); if (depth === 'starter' && slot === 1) Object.assign(r, STAR[pos] || {});
  return [`${side}@${i}`, pos, depth, slot, h - 1 + roll(4), w - 8 + roll(17), depth === 'starter' ? 4 : 2.5, r];
})]));
const lineup = (side) => { const attrs = {}, ps = cast[side].map(([id, position, depth, slot, height, weight, stars, ratings]) => { attrs[id] = { ratings }; return { id, name: `P ${id}`, position, depth, slot, height, weight, stars, number: 1, age: 24, status: 'active' }; }), l = buildLineup({ id: side }, ps, attrs); return { ...l, kickTeams: buildKickTeams(l), coach: {} }; };
const lu = { home: lineup('home'), away: lineup('away') }, ev = (p, t) => p.events.find((e) => e.type === t), all = (p, t) => p.events.filter((e) => e.type === t);
const clean = (p) => p.film && !p.events.some((e) => ['flag', 'injury', 'fumble'].includes(e.type)) && !p.flagged && !p.foul;
const wide = (p, id) => { const F = p.film, i = F.who.findIndex(([w]) => w === id), N = F.who.length; let m = 0; for (let k = 0; k < F.xy.length / (2 * N); k++) m = Math.max(m, Math.abs(F.xy[(k * N + i) * 2 + 1])); return m; };   // how close to the sideline he got

// Each kind of clip: what counts, and how good it is. S is built only for plays that already qualify.
const caught = (p) => p.kind === 'pass' && ev(p, 'catch')?.result === 'catch' && !p.result.turnover, broke = (p, id) => all(p, 'tackle').filter((e) => e.result === 'broken' && e.carrier === id).length;
const long = (p) => Math.max(0, p.film.end - 7.6) * 10;   // a clip shouldn't drag
const KINDS = {
  deep: { celeb: 'griddy', is: (p) => caught(p) && p.result.td && ev(p, 'throw').air >= 42 && ev(p, 'catch').sep >= 1 && ev(p, 'catch').sep < 4, score: (p) => ev(p, 'throw').air + (ev(p, 'catch').catchType === 'over the shoulder' ? 15 : 0) - wide(p, p.target) - long(p) },
  int: { is: (p) => ev(p, 'catch')?.result === 'int' && !ev(p, 'catch').line, score: (p) => (p.result.td ? 40 : 0) + Math.min(40, ev(p, 'throw')?.air || 0) * 1.2 + p.film.end * 2 - wide(p, ev(p, 'catch').def) - long(p) },
  run: { celeb: 'backflip', is: (p) => p.kind === 'run' && !p.scramble && p.result.td && p.result.gain >= 38 && /inside|middle/.test(ev(p, 'handoff')?.gap || ''),
    score: (p, S) => { const R = pathOf(S, p.carrier), c = R && cutOf(R, S.T0 + 1, S.tEnd - 1); return (c ? Math.min(75, c.turn) : 0) + broke(p, p.carrier) * 14 + p.result.gain / 3 - Math.max(0, wide(p, p.carrier) - 15) * 2 - long(p); } },
  snag: { is: (p) => caught(p) && ['one-handed', 'diving'].includes(ev(p, 'catch').catchType) && ev(p, 'throw').air >= 14, score: (p) => ev(p, 'throw').air + (ev(p, 'catch').catchType === 'one-handed' ? 25 : 0) + (ev(p, 'catch').contested ? 12 : 0) - (p.result.td ? 12 : 0) - wide(p, p.target) - long(p) },
  sack: { is: (p) => p.kind === 'sack', score: (p, S) => (S.hot ? 25 : 0) + (S.play.film.acts.find((a) => a.kind === 'tackle')?.hard ? 20 : 0) - Math.abs(p.film.end - 3) * 8 - p.result.gain },
  weave: { celeb: 'moonwalk', is: (p) => caught(p) && p.result.td && ev(p, 'throw').air < 16 && p.result.gain >= 35 && broke(p, p.target) >= 2, score: (p) => broke(p, p.target) * 20 + p.result.gain / 2 - Math.max(0, wide(p, p.target) - 16) * 2 - long(p) },
  dive: { celeb: 'teamPhoto', is: (p) => p.result.td && ['run', 'pass'].includes(p.kind) && p.film.acts.some((a) => a.kind === 'dive' && a.id === p.carrier) && p.result.gain >= 8 && p.result.gain <= 30, score: (p) => (p.scramble ? 40 : 0) + p.result.gain + broke(p, p.carrier) * 12 - Math.max(0, wide(p, p.carrier) - 17) * 3 },
};
const PICK = { deep: 0, int: 0, run: 0, snag: 0, sack: 0, weave: 0, dive: 0 }, ORDER = ['deep', 'run', 'int', 'snag', 'weave', 'sack', 'dive'];
const best = Object.fromEntries(ORDER.map((k) => [k, []])), games = Number(process.argv[2]) || 300;
for (let g = 0; g < games; g++) {
  const G = playGame(lu.home, lu.away, 1000 + g * 7919);
  for (const p of G.plays) if (clean(p)) for (const k of ORDER) if (KINDS[k].is(p)) { const S = buildScene(p, lu, { T0: 1.5 }, 7), v = KINDS[k].score(p, S); best[k].push([v, p]); }
}
for (const k of ORDER) best[k].sort((a, b) => b[0] - a[0]);
if (process.argv[3] === 'list') for (const k of ORDER) { console.log(k, best[k].length); for (const [v, p] of best[k].slice(0, 6)) console.log('  ', v.toFixed(0), p.text, JSON.stringify({ gain: p.result.gain, air: ev(p, 'throw')?.air, type: ev(p, 'catch')?.catchType, sep: ev(p, 'catch')?.sep, broke: broke(p, p.carrier || p.target), secs: p.film.end.toFixed(1), call: p.call?.name })); }
const plays = ORDER.map((k, i) => { const { stats, text, headline, defCall, stakes, big, call, ...p } = best[k][PICK[k]][1]; return { ...p, n: i + 1, call: { type: call?.type, form: call?.form, name: call?.name }, clip: k, celeb: KINDS[k].celeb }; });
const slim = (p) => ({ ...p, film: { ...p.film, start: p.film.start.map((v) => Math.round(v * 1000) / 1000) } });
const out = JSON.stringify({ cast, plays: packGame({ plays: plays.map(slim) }).plays }); writeFileSync(new URL('../../src/data/homePlays.json', import.meta.url), out); console.log('saved', out.length, 'bytes');
