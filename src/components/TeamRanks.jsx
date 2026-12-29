// Every team's offense, best first (points and yards a game), or defense (fewest points and yards allowed, sacks, takeaways) this season.
import React, { useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';
import { topOffenses, topDefenses } from '../lib/teamRanks.js';
import { links } from '../lib/router.js';

const f1 = (n) => n.toFixed(1);

export default function TeamRanks({ stats, teamId }) {
  const [kind, setKind] = useState('offense'), off = kind === 'offense', list = off ? topOffenses(stats, 16) : topDefenses(stats, 16), val = (x) => (off ? x.ppg : -x.papg), best = val(list[0]), worst = val(list.at(-1)), bar = (x) => 22 + 78 * (best > worst ? (val(x) - worst) / (best - worst) : 1);   // the best team's bar is the longest either way
  return (
    <section className="mt-sec">
      <header><h2>🔥 Best teams</h2><div className="swt">{[['offense', 'Offense'], ['defense', 'Defense']].map(([k, l]) => <button key={k} className={k === kind ? 'on' : ''} onClick={() => setKind(k)}>{l}</button>)}</div></header>
      <ol className="ldr bars">
        {list.map((x, i) => {
          const t = getTeam(x.id);
          return (
            <li key={x.id} className={x.id === teamId ? 'mine' : ''} style={{ '--c': t?.color, '--p': `${bar(x).toFixed(1)}%` }}>
              <a href={links.team(x.id)}>
                <i>{i + 1}</i><TeamBadge team={t} size="sm" />
                <span><b>{t?.name}</b><small>{off ? `${f1(x.ypg)} yards a game` : `${f1(x.yapg)} yards allowed, ${x.sacks} sacks, ${x.take} takeaways`}</small></span>
                <em>{f1(off ? x.ppg : x.papg)}<small>{off ? 'points' : 'allowed'}</small></em>
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
