import React, { useMemo } from 'react';
import TeamBadge from './TeamBadge.jsx';
import { useTrophyCase } from '../data/trophyCase.js';
import { trophyImg } from '../data/craftBowls.js';
import { useHistory } from '../data/history.js';
import { getTeam, currentSeason } from '../data/teams.js';
import { seasonTiles } from '../lib/seasonTiles.js';
import { links } from '../lib/router.js';

// Live during History updates (the offseason's first step, right after the Craft Bowl). The same for everyone: the season's
// champion (its logo and the Craft Bowl trophy bouncing, confetti falling in the tile), then 3 to 10 tiles of what the season left behind (the
// Commissioner's Cup, conference champions, records broken, the best offense and defense), and a way into League History.
const COLORS = ['#ffd23f', '#ff5d5d', '#5dd0ff', '#8dff7a', '#ffffff', '#ff9a3d'];

function Confetti() {
  const bits = useMemo(() => Array.from({ length: 34 }, (_, i) => ({ left: Math.random() * 100, delay: -Math.random() * 6, dur: 3.8 + Math.random() * 3,
    color: COLORS[i % COLORS.length], size: 5 + Math.random() * 6, spin: Math.random() < 0.5 ? -1 : 1 })), []);
  return <div className="lh-confetti" aria-hidden="true">{bits.map((b, i) => (
    <i key={i} style={{ left: `${b.left}%`, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, background: b.color, width: b.size, height: b.size * 0.45, '--spin': b.spin }} />
  ))}</div>;
}

export default function LiveHistoryView() {
  const tc = useTrophyCase(), board = useHistory();
  const s = tc?.seasons?.find((x) => x.season === currentSeason()) || tc?.seasons?.[0];
  if (!tc) return <p className="dim">Opening the trophy case...</p>;
  if (tc.error || !s) return <section className="card"><p className="dim">The season's results are being saved to League History.</p></section>;
  const champ = getTeam(s.champion), ru = getTeam(s.runner_up), tiles = seasonTiles(s, tc, board && !board.error ? board : null);
  return (
    <div className="lh">
      <section className="lh-champ" style={{ '--team': champ?.color || '#ffd23f' }}>
        <Confetti />
        <small>Season {s.season} champion</small>
        {champ && <div className="lh-logo"><TeamBadge team={champ} size="lg" /><img className="lh-cup" src={trophyImg()} alt="Craft Bowl trophy" /></div>}
        <h2>{champ?.name || s.champion}</h2>
        {ru && <p>Won the Craft Bowl {s.score} over {ru.name}</p>}
      </section>
      <div className="lh-tiles">{tiles.map((t, i) => {
        const team = getTeam(t.team);
        return (
          <div key={i} className="lh-tile" style={{ '--team': team?.color || '#ffd23f' }}>
            <span className="lh-ic" aria-hidden="true">{t.icon}</span>
            <div>
              <small>{t.title}</small>
              <b>{team && <TeamBadge team={team} size="sm" />}{t.player || team?.name}</b>
              <em>{t.sub}</em>
            </div>
          </div>
        );
      })}</div>
      <a className="lws-more lh-go" href={links.history}><b>📜 See it all in League History</b></a>
    </div>
  );
}
