// The Rulebook (League → Rulebook): every rule coded into the game and the league, by tab, with a search box that understands what you mean (lib/ruleSearch).
// Game rules, penalties, the season (calendar, playoffs, awards, injuries), team building (cap, contracts, free agency, the draft, trades), players (growth, morale, every injury)
// and the people (coaches, fans, TV, the commissioner). Numbers like the cap come from the live league settings.
import React, { useMemo, useState } from 'react';
import Tabs from '../components/Tabs.jsx';
import RuleSections from '../components/RuleSections.jsx';
import RuleResults from '../components/RuleResults.jsx';
import { gameRules } from '../lib/rulesGame.js';
import { PENALTIES, penaltyBasics } from '../lib/rulesPenalties.js';
import { seasonRules } from '../lib/rulesSeason.js';
import { teamRules } from '../lib/rulesTeams.js';
import { playerRules } from '../lib/rulesPlayers.js';
import { leagueRules } from '../lib/rulesLeague.js';
import { searchRules } from '../lib/ruleSearch.js';
import { leagueSetting as S } from '../data/teams.js';
import { links } from '../lib/router.js';

const BOOK = () => [
  { key: 'game', label: 'Game', sections: gameRules(S) },
  { key: 'pen', label: 'Penalties', sections: [{ icon: '🚩', title: 'How flags work', rules: penaltyBasics(S) }, { icon: '📋', title: 'Every penalty', table: PENALTIES }] },
  { key: 'season', label: 'Season', sections: seasonRules(S) },
  { key: 'teams', label: 'Contracts & trades', sections: teamRules(S) },
  { key: 'players', label: 'Players', sections: playerRules(S) },
  { key: 'people', label: 'Coaches & fans', sections: leagueRules(S) },
];

export default function RulebookPage() {
  const [query, setQuery] = useState(''), [spot, setSpot] = useState(null), book = useMemo(BOOK, []), found = useMemo(() => (query.trim().length > 1 ? searchRules(book, query) : null), [book, query]);
  return (
    <div className="rb mt">
      <a className="back" href={links.league}>← League</a>
      <header className="rb-head">
        <h1>📖 Rulebook</h1>
        <input type="search" placeholder="Search the rules, like age" aria-label="Search the rules" value={query} onChange={(e) => { setQuery(e.target.value); setSpot(null); }} />
      </header>
      {found ? <RuleResults key={query} found={found} query={query} onOpen={(tab, sec) => { setSpot({ tab, sec }); setQuery(''); }} />
        : <Tabs key={spot ? `${spot.tab}-${spot.sec}` : 'book'} initial={spot?.tab} look="line" tabs={book.map((g) => ({ key: g.key, label: g.label, render: () => <RuleSections key={g.key} sections={g.sections} at={spot?.tab === g.key ? spot.sec : null} /> }))} />}
    </div>
  );
}
