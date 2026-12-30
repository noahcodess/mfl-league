// The made-up players in the Home screen's plays. The plays are saved (src/data/homePlays.json, picked by tools/lab/home_reel.mjs), but the people in them are invented again
// every time one runs: a new name, number, face and gear each time, on the same body. Nobody in them is a real player in the league.
import { buildLineup } from './simLineup.js';
import { buildKickTeams } from './simKickTeams.js';
import { unpackGame } from './filmPack.js';

const FIRST = 'Aaron Andre Blake Bo Brock Caleb Cam Chase Cole Corey Dante Darius Deion Devin Drew Eli Emmett Ezra Finn Gage Grant Hank Isaiah Jace Jalen Jett Jonah Kade Khalil Knox Landon Levi Malachi Marcus Micah Nate Omar Quinn Rashad Reggie Rocco Silas Tavon Theo Trey Tyrell Wade Xavier Zane Zeke'.split(' ');
const LAST = 'Abbott Banks Barlow Bishop Blackwood Boone Briggs Calloway Cannon Cross Dalton Daniels Diggs Drummond Easton Ellis Falk Flint Fontaine Frost Gaines Graves Hale Hollis Hooks Ivory Jett Kane Kingsley Lark Locke Maddix Mercer Moss Nash Oakes Pierce Quarles Ransom Rhodes Sharpe Slade Stone Storm Tate Thorne Vance Voss West Wilder Wolfe Yates'.split(' ');
const NUMBERS = { QB: [1, 19], RB: [20, 39], WR: [80, 89], TE: [81, 88], OT: [70, 79], OG: [60, 69], C: [50, 59], DE: [90, 99], DT: [91, 99], DL: [90, 98], LB: [40, 59], CB: [21, 39], SS: [20, 49], K: [2, 9] };
const from = (list) => list[Math.floor(Math.random() * list.length)];

// saved: homePlays.json. n: which clip (they go around forever). Returns { lineups, play }, with new people in it every time. Everyone's id is 'home@12' in the file; the @ gets something random, and his face and gear come from his id.
export function castHome(saved, n = 0) {
  const salt = Math.random().toString(36).slice(2, 7), data = JSON.parse(JSON.stringify({ cast: saved.cast, plays: [saved.plays[n % saved.plays.length]] }).replaceAll('@', `-${salt}-`)), lineups = {}, names = new Set();
  for (const side of ['home', 'away']) {
    const taken = new Set(), attrs = {};
    const players = data.cast[side].map(([id, position, depth, slot, height, weight, stars, ratings]) => {
      const [a, b] = NUMBERS[position] || [1, 99]; let number = a + Math.floor(Math.random() * (b - a + 1)), name; for (let k = 0; k < 99 && taken.has(number); k++) number = k < 20 ? a + Math.floor(Math.random() * (b - a + 1)) : ((number + 1) % 99) + 1; taken.add(number);
      do { name = `${from(FIRST)} ${from(LAST)}`; } while (names.has(name)); names.add(name); attrs[id] = { ratings };
      return { id, name, position, depth, slot, height, weight, stars, number, age: 24, status: 'active' };
    });
    const L = buildLineup({ id: side }, players, attrs); lineups[side] = { ...L, kickTeams: buildKickTeams(L), coach: {} };
  }
  return { lineups, play: unpackGame({ plays: data.plays }).plays[0] };
}
