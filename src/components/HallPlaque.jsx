import React from 'react';
import Modal from './Modal.jsx';
import HallPortrait from './HallPortrait.jsx';
import TeamBadge from './TeamBadge.jsx';
import { awardLabel } from './AwardTags.jsx';
import { lastTeam } from './HallCard.jsx';
import { getTeam } from '../data/teams.js';
import { POSITION_NAMES } from '../data/positions.js';
import { careerTiles, showTile } from '../lib/farewellStory.js';

const span = (a, b) => (a === b ? `Season ${a}` : `Seasons ${a} to ${b}`), list = (a) => (a.length < 2 ? a[0] : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

// A Hall of Famer's own page: his portrait, what he did (or that he played before the site kept stats), his honors and his teams.
// onCard: opens his regular player card.
export default function HallPlaque({ player: p, onClose, onCard }) {
  const h = p.hall, teams = h.teams.map(getTeam).filter(Boolean), tiles = h.seasons ? careerTiles(h.stats || {}, p.position, h.games) : [], pos = POSITION_NAMES[p.position] || p.position;
  const honors = [...h.awards.map((w) => [awardLabel(w), 'Award']), h.rings.length > 0 && [`Craft Bowl champion${h.rings.length > 1 ? ` ${h.rings.length} times` : ''}`, `Season${h.rings.length > 1 ? 's' : ''} ${list(h.rings.map((r) => r.season))}`],
    h.best && h.best.place <= 10 && [`No. ${h.best.place} at his position`, `Season ${h.best.season}, his best`], h.top3 > 1 && [`Top 3 at his position ${h.top3} times`, 'By season']].filter(Boolean);
  return (
    <Modal onClose={onClose} className="hall-plaque">
      <button className="modal-x" onClick={onClose} aria-label="Close">×</button>
      <div className="hp-top">
        <HallPortrait player={p} team={lastTeam(p)} size={224} />
        <div>
          <h2>{p.name}</h2>
          <p>{pos}{h.number != null ? ` · #${h.number}` : ''}</p>
          <p className="hp-class">Hall of Fame, Class of Season {p.class}</p>
          <button className="hp-card" onClick={() => onCard(p)}>Open player card</button>
        </div>
      </div>
      {h.founder ? <p className="hp-note"><b>Before site player</b>His career ended before the site kept stats. He's one of the 10 founders, picked as the best rated players of that time.</p> : (
        <>
          {tiles.length > 0 && <dl className="hp-tiles">{tiles.map((t) => <div key={t.label}><dd>{showTile(t)}</dd><dt>{t.label}</dt></div>)}</dl>}
          <p className="hp-when">{span(h.from, h.to)}, {h.games} games. Retired at {h.age}.</p>
          {h.before > h.seasons && <p className="hp-note"><b>Most of his career was before the site</b>These numbers are only from {span(h.from, h.to).toLowerCase()}.</p>}
        </>
      )}
      {honors.length > 0 && <section><h3>Honors</h3><ul className="hp-honors">{honors.map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}</ul></section>}
      {teams.length > 0 && <section><h3>{teams.length > 1 ? 'His teams' : 'His team'}</h3><ul className="hp-teams">{teams.map((t) => <li key={t.id}><TeamBadge team={t} size="sm" /><span>{t.name}</span></li>)}</ul></section>}
    </Modal>
  );
}
