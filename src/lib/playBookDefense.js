// Play art for a defensive key play, on the same card as the offense's (playBook): the offense as gray dots, the defense in team colors, a red arrow for everybody rushing, a line to his man
// for everybody in man, and a shaded patch for every zone. The spots and the jobs are the ones they really line up in (fieldSpots).
import { lineUp } from './fieldSpots.js';
import { defCallByKey } from './keyPlaysDefense.js';
import { X, Y } from './playBook.js';

const at = ([al, lat]) => [X(lat), al < 0 ? Y(al) : Y(al * 1.15)], cache = new Map();
export function defArtOf(key) {
  if (cache.has(key)) return cache.get(key);
  const { off, def, jobs } = lineUp({}, defCallByKey(key)), paths = [], zones = [];
  for (const [k, j] of Object.entries(jobs)) {
    const from = at(def[k]);
    if (j.rush) { const q = at(off.QB), d = Math.hypot(q[0] - from[0], q[1] - from[1]) || 1, far = /^D/.test(k) ? 6 : d - 4; paths.push({ pts: [from, [from[0] + ((q[0] - from[0]) / d) * far, from[1] + ((q[1] - from[1]) / d) * far]], kind: 'rush', main: !/^D/.test(k) }); }
    else if (j.man) paths.push({ pts: [from, at(off[j.man])], kind: 'man' });
    else { const z = at(j.zone); zones.push({ x: z[0], y: z[1], r: j.zone[0] >= 12 ? 13 : 9 }); if (Math.hypot(z[0] - from[0], z[1] - from[1]) > 4) paths.push({ pts: [from, z], kind: 'drop' }); }
  }
  const art = { foes: Object.values(off).map(at), spots: Object.values(def).map(at), paths, zones }; cache.set(key, art); return art;
}
