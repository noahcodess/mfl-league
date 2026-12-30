// The Rulebook (League → Rulebook): every rule coded into the game and the league, by tab, with a search box that looks through the whole book at once.
// Game rules, penalties, the season (calendar, playoffs, awards, injuries), team building (cap, contracts, free agency,
// the draft, trades) and players (growth, morale, every injury). Numbers like the cap come from the live league settings.
import React, { useState } from 'react';
import Tabs from '../components/Tabs.jsx';
import RuleSections from '../components/RuleSections.jsx';
import { gameRules } from '../lib/rulesGame.js';
import { PENALTIES, PENALTY_BASICS } from '../lib/rulesPenalties.js';
import { seasonRules } from '../lib/rulesSeason.js';
import { teamRules } from '../lib/rulesTeams.js';
import { playerRules } from '../lib/rulesPlayers.js';
import { leagueSetting as S } from '../data/teams.js';
import { links } from '../lib/router.js';

const BOOK = () => [
  { key: 'game', label: 'Game', sections: gameRules(S) },
  { key: 'pen', label: 'Penalties', sections: [{ icon: '🚩', title: 'How flags work', rules: PENALTY_BASICS }, { icon: '📋', title: 'Every penalty', table: PENALTIES }] },
  { key: 'season', label: 'Season', sections: seasonRules(S) },
  { key: 'teams', label: 'Contracts & trades', sections: teamRules(S) },
  { key: 'players', label: 'Players', sections: playerRules(S) },
];

export default function RulebookPage() {
  const [query, setQuery] = useState(''), book = BOOK();
  return (
    <div className="rb mt">
      <a className="back" href={links.league}>← League</a>
      <header className="rb-head">
        <h1>📖 Rulebook</h1>
        <input type="search" placeholder="Search every rule" aria-label="Search every rule" value={query} onChange={(e) => setQuery(e.target.value)} />
      </header>
      {query.trim() ? <RuleSections groups={book} query={query} /> : <Tabs look="line" tabs={book.map((g) => ({ key: g.key, label: g.label, render: () => <RuleSections groups={[g]} /> }))} />}
    </div>
  );
}
