import React, { useState } from 'react';
import HallClass from '../components/HallClass.jsx';
import HallOpen from '../components/HallOpen.jsx';
import { useHall } from '../data/hallOfFame.js';
import { getTeam } from '../data/teams.js';
import { nick } from '../lib/boothTips.js';
import { hallCrest } from '../lib/hallArt.js';
import { links } from '../lib/router.js';

// The header's numbers: how many are in, how many teams they played for, and the team with the most of them (only when one team really has the most).
function numbers(list) {
  const by = {}; for (const p of list) for (const id of new Set(p.hall.teams)) by[id] = (by[id] || 0) + 1;
  const top = Object.entries(by).sort((a, b) => b[1] - a[1]), one = top[0] && top[0][1] > (top[1]?.[1] || 0) && getTeam(top[0][0]);
  return [[list.length, list.length === 1 ? 'player in' : 'players in'], [top.length, top.length === 1 ? 'team represented' : 'teams represented'], one && [top[0][1], `from the ${nick(one)}`]].filter(Boolean);
}

// The Hall of Fame (League → Hall of Fame, and from Birthday & Farewell): every class on the wall, newest first, and how players get in.
export default function HallPage() {
  const hall = useHall(), [open, setOpen] = useState(null), list = Array.isArray(hall) ? hall : [], classes = [...new Set(list.map((p) => p.class))];
  return (
    <div className="hall">
      <a className="back" href={links.league}>← League</a>
      <header className="hall-hero">
        <img src={hallCrest()} width="128" height="128" alt="" />
        <div><h1>Hall of Fame</h1>{list.length > 0 && <dl>{numbers(list).map(([n, label]) => <div key={label}><dd>{n}</dd><dt>{label}</dt></div>)}</dl>}</div>
      </header>
      {!hall && <p className="hall-none">Opening the doors...</p>}
      {hall && !hall.error && !list.length && <p className="hall-none">Nobody is in yet. The first class goes in at the next Birthday & Farewell.</p>}
      {hall?.error && <p className="hall-none">Couldn't load the Hall of Fame: {hall.error}</p>}
      {classes.map((s) => <HallClass key={s} season={s} players={list.filter((p) => p.class === s)} onOpen={setOpen} />)}
      <section className="hall-how">
        <h2>How players get in</h2>
        <ul>
          <li><b>He has to be retired</b>The vote happens at Birthday & Farewell, right after he retires. There's no waiting period.</li>
          <li><b>He has to be great for years</b>Every season is graded against everyone at his position. He needs at least 3 great ones. One huge season isn't enough.</li>
          <li><b>Awards and Craft Bowls help</b>MVPs and titles make a great career a sure thing.</li>
          <li><b>Up to 6 a year</b>There's no minimum, and most years it's one or two. If more than 6 deserve it, the rest wait for the next class.</li>
        </ul>
      </section>
      <HallOpen player={open} onClose={() => setOpen(null)} />
    </div>
  );
}
