// Tips for before there's much to count: who to watch, matchups, size and age. Star ratings and sizes are public. Potential never is, so it's never here.
const feet = (h) => `${Math.floor(h / 12)}-foot-${h % 12}`, OFF = ['RB', 'WR', 'TE'], DEF = ['DE', 'DL', 'DT', 'LB', 'CB', 'SS', 'FS'];
const starters = (L) => [...(L?.offense || []), ...(L?.defense || [])].map((x) => x.player && { ...x.player, slot: x.key }).filter(Boolean);

export function openingTips({ F, add, lineups, T, other }) {
  const fade = Math.max(-30, 14 - F.n);   // they matter less and less as the real numbers come in
  for (const s of ['home', 'away']) {
    const men = starters(lineups?.[s]), foes = starters(lineups?.[other(s)]); if (!men.length) continue; const tip = (k, w, text) => add(`${k}:${s}`, w + fade, text, s), top = (list) => men.filter((p) => list.includes(p.pos)).sort((a, b) => b.stars - a.stars)[0];
    const qb = men.find((p) => p.pos === 'QB'), o = top(OFF), d = top(DEF), big = [...men].sort((a, b) => (b.weight || 0) - (a.weight || 0))[0], tall = men.filter((p) => ['WR', 'TE'].includes(p.pos)).sort((a, b) => (b.height || 0) - (a.height || 0))[0], old = [...men].sort((a, b) => b.age - a.age)[0], kid = [...men].filter((p) => p.age <= 23).sort((a, b) => b.stars - a.stars)[0];
    if (qb) tip('qb', 32, `${qb.name} is a ${qb.stars}-star quarterback, ${qb.age} years old${qb.style ? `, and more of a ${qb.style.replace('_', ' ')}` : ''}.`); if (o) tip('watch', 34, `Keep an eye on ${o.name}. He's the ${T(s)}'${/s$/.test(T(s)) ? '' : 's'} best playmaker at ${o.stars} stars.`); if (d) tip('dwatch', 33, `The man to watch on the ${T(s)} defense: ${d.name}, ${d.stars} stars.`);
    if (big?.weight >= 300) tip('biggest', 38, `${big.name} is the biggest man on the ${T(s)}: ${big.weight} pounds.`); if (tall?.height >= 76) tip('tallest', 38, `${tall.name} is a tough one to cover at ${feet(tall.height)}.`); if (old?.age >= 32) tip('oldest', 37, `${old.name} is still going at ${old.age} years old.`); if (kid?.stars >= 3.5) tip('kid', 39, `${kid.name} is only ${kid.age}, and he's already ${kid.stars} stars.`);
    const wr = men.find((p) => p.slot === 'WR1'), cb = foes.find((p) => p.slot === 'CB1'); if (wr && cb && Math.abs(wr.stars - cb.stars) >= 0.5) tip('duel', 45, wr.stars > cb.stars ? `Matchup to watch: ${wr.name} at ${wr.stars} stars against ${cb.name} at ${cb.stars}.` : `${wr.name} has his hands full today. ${cb.name} is a ${cb.stars}-star corner.`); else if (wr && cb) tip('duel', 42, `${wr.name} against ${cb.name} is as even as it gets: both ${wr.stars} stars.`);
  }
}
