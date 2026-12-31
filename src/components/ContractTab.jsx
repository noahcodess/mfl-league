// Player card → Contract & mood: what he makes and until when, what he'd want next, what he cares about, then his mood. Everyone sees the deal and what he's worth;
// insider (his own team, the commissioner, his scouts) also sees his price and what he cares about.
import React from 'react';
import MoraleBox from './MoraleBox.jsx';
import CutPlayer from './CutPlayer.jsx';
import { contractOf, yearsLeft, isExpiring } from '../data/contracts.js';
import { maxAge } from '../data/players.js';
import { currentSeason, resignOpen } from '../data/teams.js';
import { marketValue, askingPrice, preferredYears } from '../lib/marketValue.js';
import { traitsFor } from '../lib/playerTraits.js';
import { money, plural } from '../lib/format.js';

function Deal({ player }) {
  const c = contractOf(player), left = yearsLeft(player), now = currentSeason();
  if (!c || (!player.teamId && !left)) return <p className="ct-none">{player.teamId ? 'No contract. He can be re-signed when re-signing opens.' : 'Free agent, no contract.'}</p>;
  const seasons = Array.from({ length: c.lastSeason - c.firstSeason + 1 }, (_, i) => c.firstSeason + i);
  const [tone, text] = left === 0 ? ['bad', 'His deal is up. Re-sign him or he hits free agency.'] : player.age >= maxAge() ? ['warn', 'He retires at his next birthday, so this is his last deal.'] : left === 1 ? ['warn', `Last season of his deal. He's up after Season ${c.lastSeason}.`] : ['', `${left} seasons left, through Season ${c.lastSeason}.`];
  return (
    <section className="ct-deal">
      <div className="ct-pay"><b>{money(c.perYear)}</b><span>a year</span><small>{money(c.total)} total</small></div>
      <ol className="ct-years" aria-label="Seasons on his deal">{seasons.map((s) => <li key={s} className={s < now ? 'done' : s === now ? 'now' : ''}>Season {s}</li>)}</ol>
      <p className={tone}>{text}</p>
    </section>
  );
}

// His next deal: what he's worth to anyone, and (insiders) what he'd ask for.
function Next({ player, potential, insider, traits }) {
  const value = marketValue(player), ask = askingPrice(player, potential, traits), talks = resignOpen() && isExpiring(player);
  return (
    <section>
      <h3>His next deal</h3>
      <div className="ct-next">
        <div><span>He's worth</span><b>{money(value)}</b><small>a year</small></div>
        {insider && !talks && <div className="hl"><span>He'd ask for</span><b>{money(ask)}</b><small>a year, for {plural(preferredYears(player, potential, maxAge()), 'season')}</small></div>}
      </div>
      {insider && talks && <p className="ct-note">Re-signing is open, so his real price is in his contract talks.</p>}
    </section>
  );
}

// What matters to him, most to least, and how hard he bargains.
function Cares({ player, traits }) {
  const t = traits || traitsFor(player), list = [['Money', t.money], ['Playing time', t.playingTime], ['Winning', t.legacy]].sort((a, b) => b[1] - a[1]);
  const deal = t.greed >= 1.1 ? 'Wants every dollar.' : t.greed <= 0.95 ? 'Will take a little less.' : 'Asks for a fair price.';
  return (
    <section>
      <h3>What he cares about</h3>
      <ol className="ct-cares">{list.map(([name, v], i) => <li key={name}><span><b>{name}</b><small>{['Most', 'Second', 'Least'][i]}</small></span><i><u style={{ width: `${Math.round((v / list[0][1]) * 100)}%` }} /></i></li>)}</ol>
      <p className="ct-note">{deal}{t.loyalty != null && t.loyalty >= 0.7 ? ' Loyal to his team.' : ''}</p>
    </section>
  );
}

export default function ContractTab({ player, potential, insider, traits, onDone }) {
  const next = marketValue(player) != null && !(player.age >= maxAge() && yearsLeft(player) > 0);   // a last-season player has no next deal
  return (
    <div className="ct">
      <Deal player={player} />
      {next && <Next {...{ player, potential, insider, traits }} />}
      {next && insider && <Cares player={player} traits={traits} />}
      {player.notes.length > 0 && <ul className="pcard-flags">{player.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
      <MoraleBox player={player} />
      <CutPlayer player={player} onDone={onDone} />
    </div>
  );
}
