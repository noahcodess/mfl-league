import React, { useState } from 'react';
import HistoryGrid from './HistoryGrid.jsx';
import TeamBadge from './TeamBadge.jsx';
import { catsFor } from '../lib/historyFormat.js';
import { getTeam } from '../data/teams.js';

// League History, Seasons: pick a season (its champion's logo is on the button) for its champion, Craft Bowl score,
// Commissioner's Cup and conference winners, then its top 3 in every category. spot: a season a search opened.
const Tile = ({ icon, label, id }) => { const t = getTeam(id); return t && <div className="hsn-tile" style={{ '--team': t.color }}><span aria-hidden="true">{icon}</span><small>{label}</small><b><TeamBadge team={t} size="sm" />{t.name}</b></div>; };

export default function HistorySeasons({ board, tc, spot }) {
  const champs = board.teams?.champions || [], leaders = board.players?.leaders || {};
  const seasons = [...new Set([...champs.map((c) => c.s), ...Object.keys(leaders).map(Number)])].sort((a, b) => b - a);
  const [season, setSeason] = useState(spot?.season || seasons[0]);
  if (!seasons.length) return <p className="dim">No seasons played yet.</p>;
  const won = (s) => champs.find((c) => c.s === s && c.r === 'champion')?.t || tc?.seasons?.find((x) => x.season === s)?.champion, champ = getTeam(won(season));
  const off = tc?.seasons?.find((x) => x.season === season), ru = getTeam(off?.runner_up || champs.find((c) => c.s === season && c.r === 'craft_bowl_loss')?.t);
  return (
    <section>
      <div className="hsn-pick">{seasons.map((s) => { const t = getTeam(won(s)); return (
        <button key={s} className={s === season ? 'on' : ''} style={{ '--team': t?.color || '#7a6a5e' }} onClick={() => setSeason(s)}>{t ? <TeamBadge team={t} size="sm" /> : <span aria-hidden="true">🏈</span>}Season {s}</button>
      ); })}</div>
      <div className="hsn-top">
        <div className="hsn-champ" style={{ '--team': champ?.color || '#7a6a5e' }}>
          {champ ? <TeamBadge team={champ} size="lg" /> : <span aria-hidden="true">🏈</span>}
          <div><small>{champ ? 'Craft Bowl champion' : 'Being played'}</small><b>{champ?.name || 'No champion yet'}</b>{ru && <em>beat {ru.name}{off?.score ? ` ${off.score}` : ''}</em>}</div>
          {champ && <i aria-hidden="true">🏆</i>}
        </div>
        <Tile icon="🥇" label="Commissioner's Cup" id={off?.cup} />
        {Object.entries(off?.conf || {}).map(([c, t]) => <Tile key={c} icon="👑" label={`${c} champion`} id={t} />)}
      </div>
      {leaders[season] ? <HistoryGrid key={season} cats={catsFor(board.cats, 'leaders')} rowsOf={(c) => leaders[season][c.key]} scope="leaders" people={board.people} limit={3} />
        : <p className="dim">Player stats weren't kept in Season {season}.</p>}
    </section>
  );
}
