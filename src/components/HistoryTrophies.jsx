import React, { useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import HistoryCoaches from './HistoryCoaches.jsx';
import { useTrophyCase } from '../data/trophyCase.js';
import { getTeam, currentPhase } from '../data/teams.js';
import { links } from '../lib/router.js';

// League History, Team history: the trophy case. Every team's Craft Bowl titles, Commissioner's Cups (best record in the
// whole league), conference titles, Craft Bowl and playoff trips and all-time record (tap a column to sort). Sergio's
// totals through Season 7 plus every official season since. During the offseason, what the season just finished added
// is highlighted (+1). Then coach records and the official seasons.
const pct = (w, l) => (w + l ? (w / (w + l)).toFixed(3).replace(/^0/, '') : '.000');
const COLS = [
  ['titles', '🏆 Champions', (r) => r.titles * 1000 + r.bowls], ['cups', "🥇 Commish's Cup", (r) => r.cups], ['conf', '👑 Conference', (r) => r.conf],
  ['bowls', '🎖️ Craft Bowls', (r) => r.bowls], ['playoffs', '🏅 Playoffs', (r) => r.playoffs], ['rec', '📊 All-time', (r) => (r.w + r.l ? r.w / (r.w + r.l) : 0)],
];

export default function HistoryTrophies() {
  const data = useTrophyCase(), [sort, setSort] = useState('titles');
  if (!data) return <p className="dim">Opening the trophy case...</p>;
  if (data.error) return <div className="notice bad">Couldn't load team history: {data.error}</div>;
  const glow = currentPhase() === 'offseason' && data.latest;   // the season that just ended, highlighted until the next one starts
  const by = COLS.find((c) => c[0] === sort)[2];
  const rows = [...data.teams].sort((a, b) => by(b) - by(a) || b.w - b.l - (a.w - a.l));
  const plus = (r, k) => (glow && r.new?.[k] > 0 ? <em className="htr-new">+{r.new[k]}</em> : null);
  return (
    <section className="hist-sec">
      <h2 className="hist-h">🏆 Team history</h2>
      <p className="dim">Totals through Season {data.base_thru} come from the MFL History posts; every season since is added when it ends. {glow ? `✨ Highlighted: what Season ${data.latest} added.` : ''}</p>
      <div className="hft-wrap">
        <table className="hft htr">
          <thead><tr><th>Team</th>{COLS.map(([k, label]) => <th key={k} className={k === sort ? 'on' : ''} onClick={() => setSort(k)}>{label}{k === sort ? ' ▾' : ''}</th>)}</tr></thead>
          <tbody>
            {rows.map((r, i) => {
              const t = getTeam(r.t);
              if (!t) return null;
              const hot = glow && r.new && (r.new.titles || r.new.cups || r.new.conf || r.new.bowls || r.new.playoffs);
              return (
                <tr key={r.t} className={hot ? 'htr-hot' : ''} style={{ '--team': t.color }}>
                  <td className="hft-team"><span className="hft-rank">{i + 1}</span><a href={links.team(t.id)}><TeamBadge team={t} size="sm" /><b>{t.name}</b></a></td>
                  <td><b>{r.titles}</b>{plus(r, 'titles')}</td><td>{r.cups}{plus(r, 'cups')}</td><td>{r.conf}{plus(r, 'conf')}</td>
                  <td>{r.bowls}{plus(r, 'bowls')}</td><td>{r.playoffs}{plus(r, 'playoffs')}</td>
                  <td><b>{r.w}-{r.l}</b> <small className="dim">({pct(r.w, r.l)})</small>{glow && r.new ? <em className="htr-new soft">+{r.new.w}-{r.new.l}</em> : null}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="dim htr-key">🏆 Craft Bowl champions · 🥇 Commissioner's Cup: best record in the whole league · 👑 best record in the conference · 🎖️ Craft Bowl appearances · 🏅 playoff appearances · 📊 every game counted (regular season and playoffs, plus the Cup Classic before Season 8).</p>
      <HistoryCoaches coaches={data.coaches} seasons={data.seasons} latest={glow ? data.latest : null} />
    </section>
  );
}
