// The commissioner's look at how a coach does when he calls a key play himself: his success rate, season by season and by kind of play, and his latest calls with their grades.
import React from 'react';
import { Loading } from './LoadingScreen.jsx';
import { getTeam } from '../data/teams.js';
import { useKeyPlayLog } from '../data/keyPlayLog.js';
import { downLine } from '../lib/keyPlays.js';

const pct = (x) => (x?.n ? `${Math.round((x.ok / x.n) * 100)}%` : '-'), KIND = [['run', 'Runs'], ['pass', 'Passes'], ['kick', 'Kicks'], ['def', 'Defense']], time = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function CoachKeyPlays({ coachId }) {
  const v = useKeyPlayLog(coachId); if (!v) return <Loading />;
  if (v.error) return <p className="dim">These didn't load. Close the card and try again.</p>;
  if (!v.seasons.length) return <p className="dim">He hasn't called a key play in a finished game yet.</p>;
  const all = v.seasons.reduce((a, s) => ({ n: a.n + s.n, ok: a.ok + s.ok }), { n: 0, ok: 0 }), facts = [['Success rate', pct(all)], ['Good calls', `${all.ok} of ${all.n}`], ...KIND.map(([k, name]) => [name, pct(v.types[k])])];
  return (
    <div className="ccar ckp">
      <p className="ckp-note">🔒 Only you can see this</p>
      <dl>{facts.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
      <ul className="ckp-years">{v.seasons.map((s) => <li key={s.season}><b>Season {s.season}</b><i><u style={{ width: pct(s) }} /></i><em>{pct(s)}</em><small>{s.n} called</small></li>)}</ul>
      <ul className="ckp-last">{v.recent.map((r) => (
        <li key={`${r.season}-${r.week}-${r.n}-${r.foe}`}><span className={r.ok ? 'good' : 'bad'} title={`Graded ${r.grade} out of 100`}>{r.grade}</span><b>{r.play}</b>
          <small>{downLine({ down: r.down, togo: r.togo, ballOn: r.spot })}, {r.quarter > 4 ? 'overtime' : `Q${r.quarter} ${time(r.clock)}`} · Week {r.week} against the {getTeam(r.foe)?.nickname || getTeam(r.foe)?.name}</small></li>))}</ul>
    </div>
  );
}
