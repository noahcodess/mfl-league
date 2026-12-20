import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import { useTrophyCase } from '../data/trophyCase.js';
import { getTeam, currentSeason } from '../data/teams.js';
import { links } from '../lib/router.js';

// Live during History updates (the offseason's first step, right after the Craft Bowl): the season that just ended is
// official. Its champion, Commissioner's Cup and conference winners, then every team whose trophy case grew, highlighted,
// with a button to League History. Birthday & Farewell (the next season) comes next.
const Tm = ({ id, size = 'md' }) => { const t = getTeam(id); return t ? <span className="lh-tm"><TeamBadge team={t} size={size} /><b>{t.name}</b></span> : null; };
const GAINS = [['titles', '🏆 Craft Bowl champion'], ['cups', "🥇 Commissioner's Cup"], ['conf', '👑 Conference title'], ['bowls', '🎖️ Craft Bowl trip'], ['playoffs', '🏅 Playoff trip']];

export default function LiveHistoryView() {
  const data = useTrophyCase();
  const s = data?.seasons?.find((x) => x.season === currentSeason()) || data?.seasons?.[0];
  if (!data) return <p className="dim">Opening the trophy case...</p>;
  if (data.error || !s) return <section className="card"><p className="dim">The season's results are being saved to League History.</p></section>;
  const grew = data.teams.filter((r) => r.new && GAINS.some(([k]) => r.new[k] > 0))
    .sort((a, b) => b.new.titles - a.new.titles || b.new.cups - a.new.cups || b.new.conf - a.new.conf || b.new.bowls - a.new.bowls);
  return (
    <div className="lh">
      <section className="card lh-champ">
        <small className="dim">Season {s.season} is official</small>
        <h2>🏆 Craft Bowl champion</h2>
        <Tm id={s.champion} size="lg" />
        <p className="dim">Beat <Tm id={s.runner_up} size="sm" /> {s.score}</p>
      </section>
      <div className="lh-row">
        <section className="card"><h3>🥇 Commissioner's Cup</h3><p className="dim">Best record in the whole league</p><Tm id={s.cup} /></section>
        {Object.entries(s.conf || {}).map(([c, t]) => <section key={c} className="card"><h3>👑 {c} champion</h3><p className="dim">Best record in the conference</p><Tm id={t} /></section>)}
      </div>
      <section className="card">
        <h3>✨ Updated in League History</h3>
        <ul className="lh-list">{grew.map((r) => (
          <li key={r.t}><Tm id={r.t} size="sm" /> {GAINS.filter(([k]) => r.new[k] > 0).map(([k, label]) => <span key={k} className="htr-new">{label}</span>)}</li>
        ))}</ul>
        <p className="dim">Every team's all-time record, playoff trips and Craft Bowl trips are updated too, and so are the coaches' records.</p>
        <a className="btn" href={links.history}>📜 See it in League History</a>
      </section>
    </div>
  );
}
