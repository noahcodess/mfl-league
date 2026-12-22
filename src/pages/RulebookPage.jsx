// The Rulebook (League → Rulebook): every rule coded into the game and the league, by tab, with a search box.
// Game rules, penalties, the season (calendar, playoffs, awards, injuries), team building (cap, contracts, free agency,
// the draft, trades) and players (growth, morale, every injury). Numbers like the cap come from the live league settings.
import React, { useState } from 'react';
import Tabs from '../components/Tabs.jsx';
import RuleSections from '../components/RuleSections.jsx';
import PenaltyTable from '../components/PenaltyTable.jsx';
import { gameRules } from '../lib/rulesGame.js';
import { seasonRules } from '../lib/rulesSeason.js';
import { teamRules } from '../lib/rulesTeams.js';
import { playerRules } from '../lib/rulesPlayers.js';
import { leagueSetting } from '../data/teams.js';
import { links } from '../lib/router.js';

export default function RulebookPage() {
  const [query, setQuery] = useState('');
  const S = leagueSetting;
  const tab = (key, label, sections) => ({ key, label, render: () => <RuleSections sections={sections} query={query} /> });
  return (
    <div className="rb">
      <div className="page-head rb-head">
        <a className="btn small ghost" href={links.league}>← League</a>
        <div><h1>📖 MFL Rulebook</h1><p className="dim">Every rule in the game and the league, straight from how the site works.</p></div>
      </div>
      <input className="rb-search" type="search" placeholder="🔍 Search the rules (timeout, overtime, cap...)" value={query} onChange={(e) => setQuery(e.target.value)} />
      <Tabs tabs={[
        tab('game', '🏈 Game Rules', gameRules(S)),
        { key: 'pen', label: '🚩 Penalties', render: () => <PenaltyTable query={query} /> },
        tab('season', '📅 Season', seasonRules(S)),
        tab('teams', '💰 Contracts & Trades', teamRules(S)),
        tab('players', '🧑 Players', playerRules(S)),
      ]} />
    </div>
  );
}
