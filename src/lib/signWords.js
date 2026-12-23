// The few words on the signing screens. why: [{ text, good }] from the server, the strongest first. value: his interest, 0 to 100.
import { money } from './format.js';

// The one thing to know about him: the strongest reason that agrees with the meter, so the words never argue with the bar.
export function mainReason(why = [], value = 50) {
  const good = value >= 50, hit = why.find((w) => !!w.good === good);
  return hit?.text || (value >= 70 ? 'Likes what he sees' : value >= 42 ? 'Hasn\'t made up his mind' : 'Not sold on your team');
}
// Why his price isn't the usual one, in one line: how far off it is and the biggest reason. Null when it's close to fair.
export function priceLine(ask, fair, prices = []) {
  const off = (ask || 0) - (fair || 0); if (!fair || Math.abs(off) < Math.max(5000, fair * 0.05)) return null;
  const why = prices.find((x) => (x.pct > 0) === (off > 0));
  return `He costs ${money(Math.abs(off))} a year ${off > 0 ? 'more' : 'less'} than usual.${why ? ` ${why.text}.` : ''}`;
}
// What he wants, left out when a reason on screen already says it (a ring, money, his favorite team) or when it says he's cheaper and he isn't.
export function wantLine(want, said = [], ask, fair) {
  if (!want || (/^(Takes|Will take) .*less/.test(want) && fair && ask > fair)) return null;
  const topic = [[/winner/, /ring/], [/money/, /about money/], [/grew up/, /fan of this team|rather play/]].find(([w]) => w.test(want));
  return topic && said.some((t) => topic[1].test(t)) ? null : want;
}
