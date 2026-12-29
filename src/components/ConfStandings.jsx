// The standings: both conferences side by side in their own colors (one at a time on a phone), or the whole league in one table. Ranked by the league's
// tiebreakers (tiebreak.js). The line under 4th is the playoff line. full (League → Standings): one conference under the other, with conference record,
// points and the last 5 games.
import React, { useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import ConfLogo from './ConfLogo.jsx';
import { getTeams, getTeam, getConferences, currentSeason } from '../data/teams.js';
import { standings } from '../lib/seasonStats.js';
import { links } from '../lib/router.js';

export const confClass = (c) => (c ? `conf-${String(c).toLowerCase().replace(/[^a-z]/g, '')}` : '');
const confRecord = (r) => { const mine = getTeam(r.id)?.conference, g = (r.games || []).filter((x) => getTeam(x.opp)?.conference === mine), w = g.filter((x) => x.won).length; return `${w}-${g.length - w}`; };

export function StandTable({ rows, title, line, teamId, full }) {
  const Head = ({ children, wide }) => <th className={wide ? 'hide-sm' : ''}>{children}</th>;
  return (
    <table className={`stand ${confClass(title)}${full ? ' full' : ''}`}>
      <colgroup><col className="n" /><col /><col className="w" />{full && <><col className="w hide-sm" /><col className="w hide-sm" /><col className="w hide-sm" /></>}<col className="w" /><col className="w hide-sm" />{full && <col className="last hide-sm" />}</colgroup>
      <thead><tr><th colSpan={2}>{line ? <><ConfLogo conf={title} size={full ? 34 : 26} />{title}</> : 'Whole league'}</th><Head>W-L</Head>{full && <><Head wide>Conf</Head><Head wide>Scored</Head><Head wide>Allowed</Head></>}<Head>Diff</Head><Head wide>Streak</Head>{full && <Head wide>Last 5</Head>}</tr></thead>
      <tbody>
        {rows.map((r, i) => {
          const t = getTeam(r.id), diff = r.pf - r.pa, hot = /^W([3-9]|\d\d)/.test(r.streak || '');
          return (
            <tr key={r.id} className={`${line && i === 3 ? 'cut' : ''}${line && i > 3 ? ' out' : ''}${r.id === teamId ? ' mine' : ''}`} style={{ '--c': t?.color }}>
              <td>{i + 1}</td>
              <td><a href={links.team(r.id)}><TeamBadge team={t} size="sm" /><span>{t?.name}</span></a></td>
              <td><b>{r.w}-{r.l}</b></td>
              {full && <><td className="hide-sm">{confRecord(r)}</td><td className="hide-sm">{r.pf}</td><td className="hide-sm">{r.pa}</td></>}
              <td className={diff > 0 ? 'good' : diff < 0 ? 'bad' : ''}>{diff > 0 ? `+${diff}` : diff}</td><td className="hide-sm run">{hot && '🔥 '}{r.streak}</td>
              {full && <td className="hide-sm"><span className="l5">{(r.last || []).slice(-5).map((x, k) => <i key={k} className={x === 'W' ? 'won' : 'lost'} title={x === 'W' ? 'Win' : 'Loss'}>{x}</i>)}</span></td>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// Every conference's order, or with nobody at 1 game yet, A to Z (the tiebreakers would be flipping coins).
export function ranked(rec) {
  const played = Object.values(rec).some((r) => r.w + r.l > 0), by = standings(getTeams(), rec, null, currentSeason());
  if (!played) Object.values(by).forEach((rows) => rows.sort((a, b) => getTeam(a.id).name.localeCompare(getTeam(b.id).name)));
  const all = standings(getTeams().map((t) => ({ ...t, conference: 'all' })), rec, Object.fromEntries(getTeams().map((t) => [t.id, t.conference])), currentSeason()).all;
  if (!played) all.sort((a, b) => getTeam(a.id).name.localeCompare(getTeam(b.id).name));
  return { by, all, played };
}

export default function ConfStandings({ rec, through, teamId, full = false }) {
  const confs = getConferences(), [view, setView] = useState(getTeam(teamId)?.conference || confs[0]), league = view === 'all', { by, all, played } = ranked(rec);
  return (
    <section className="mt-sec">
      <header>
        <h2>🏆 Standings</h2><p>{!played ? 'Nobody has played yet. ' : through ? `Through Week ${through}. ` : ''}Top 4 in each conference make the playoffs</p>
      </header>
      <div className="swt stand-pick">{confs.map((c) => <button key={c} className={`${view === c ? 'on' : ''} each`} onClick={() => setView(c)}>{c}</button>)}<button className={`${league ? '' : 'on '}both`} onClick={() => setView(confs[0])}>Conferences</button><button className={league ? 'on' : ''} onClick={() => setView('all')}>Whole league</button></div>
      {league ? <StandTable rows={all} title="all" teamId={teamId} full={full} /> : <div className={`stands${full ? ' full' : ''}`}>{confs.map((c) => <div key={c} className={c === view ? 'on' : ''}><StandTable rows={by[c] || []} title={c} line teamId={teamId} full={full} /></div>)}</div>}
    </section>
  );
}
