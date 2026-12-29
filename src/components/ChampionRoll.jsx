// League History → Teams: every Craft Bowl champion, newest first, with who they beat and who coached them.
import React from 'react';
import { useCraftBowls } from '../data/craftBowls.js';
import { roman } from '../data/craftBowlPlans.js';
import { getTeam } from '../data/teams.js';
import { links } from '../lib/router.js';

export default function ChampionRoll() {
  const bowls = (useCraftBowls() || []).filter((b) => getTeam(b.champion)); if (!bowls.length) return null;
  return (
    <ol className="roll" aria-label="Craft Bowl champions">
      {bowls.map((b) => {
        const t = getTeam(b.champion), beat = getTeam(b.runnerUp);
        return (
          <li key={b.id} style={{ '--c': t.color }}>
            <a href={links.team(t.id)}><small>{b.season ? `🏆 Craft Bowl ${roman(b.season)}` : '🏆 Craft Bowl'}</small><img src={t.logo} alt="" /><b>{t.name}</b><span>{[beat && `beat the ${beat.name}${b.score ? `, ${b.score}` : ''}`, b.coach && `Coach ${b.coach}`].filter(Boolean).join('. ')}</span></a>
          </li>
        );
      })}
    </ol>
  );
}
