// Player card → Contract: cutting your own player, with exactly what it does to your cap this season and next, asked twice. Nothing to show for anybody else's player.
import React from 'react';
import ConfirmButton from './ConfirmButton.jsx';
import { viewerTeam } from '../data/viewer.js';
import { cutPlayer, deadMoney } from '../data/cuts.js';
import { contractOf, yearsLeft } from '../data/contracts.js';
import { currentSeason } from '../data/teams.js';
import { money } from '../lib/format.js';

export default function CutPlayer({ player, onDone }) {
  if (!player.teamId || viewerTeam() !== player.teamId || (player.status ?? 'active') !== 'active') return null;
  const left = yearsLeft(player), pay = left ? contractOf(player).perYear : 0, [now, next] = deadMoney(pay, left), s = currentSeason();
  const cost = !left ? 'His deal is already up, so it costs nothing.' : !now ? 'His deal is small enough that it costs nothing.' : `${money(now)} stays on your cap in Season ${s}${next ? ` and ${money(next)} in Season ${s + 1}` : ''}.`;
  return (
    <section className="ct-cut">
      <div><h3>Cutting him</h3><p className="ct-note">{cost}{pay > now && ` You save ${money(pay - now)} this season.`}</p></div>
      <ConfirmButton className="btn ghost ct-cutbtn" label="Cut him" title={`Cut ${player.name}?`} yes="Cut him" no="Keep him" tone="bad" onConfirm={async () => { await cutPlayer(player.id); onDone?.(); }}
        text={['He becomes a free agent right away, and any team can sign him. You can\'t undo this.', cost]} />
    </section>
  );
}
