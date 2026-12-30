// The standings: the whole league in one table, or one conference (its logo on either side of League). Ranked by the league's
// tiebreakers (tiebreak.js). The line under 4th is the playoff line. full (League → Standings): also the conference record,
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
      <thead><tr><th colSpan={2}>{line ? <><ConfLogo conf={title} size={full ? 34 : 26} />{title}</> : null}</th><Head>W-L</Head>{full && <><Head wide>Conf</Head><Head wide>Scored</Head><Head wide>Allowed</Head></>}<Head>Diff</Head><Head wide>Streak</Head>{full && <Head wide>Last 5</Head>}</tr></thead>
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

export default function ConfStandings({ rec, teamId, full = false }) {
  const [left, right] = getConferences(), [view, setView] = useState('all'), { by, all } = ranked(rec);
  const Side = ({ conf }) => <button type="button" className={view === conf ? 'on' : ''} aria-pressed={view === conf} title={conf} onClick={() => setView(conf)}><ConfLogo conf={conf} size={34} /></button>;
  return (
    <section className="mt-sec">
      <header><h2>🏆 Standings</h2></header>
      <div className="swt stand-pick"><Side conf={left} /><button type="button" className={view === 'all' ? 'on' : ''} aria-pressed={view === 'all'} onClick={() => setView('all')}>League</button><Side conf={right} /></div>
      {view === 'all' ? <StandTable rows={all} title="all" teamId={teamId} full={full} /> : <StandTable rows={by[view] || []} title={view} line teamId={teamId} full={full} />}
    </section>
  );
}
