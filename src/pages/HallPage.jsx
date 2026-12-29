import React, { useState } from 'react';
import HallClass from '../components/HallClass.jsx';
import HallOpen from '../components/HallOpen.jsx';
import { useHall } from '../data/hallOfFame.js';
import { hallCrest } from '../lib/hallArt.js';
import { links } from '../lib/router.js';

// The Hall of Fame (League → Hall of Fame, and from Birthday & Farewell): every class on the wall, newest first, and how players get in.
export default function HallPage() {
  const hall = useHall(), [open, setOpen] = useState(null), list = Array.isArray(hall) ? hall : [], classes = [...new Set(list.map((p) => p.class))];
  return (
    <div className="hall">
      <a className="back" href={links.league}>← League</a>
      <header className="hall-hero">
        <img src={hallCrest()} width="128" height="128" alt="" />
        <div><h1>Hall of Fame</h1><p>{hall && !hall.error ? (list.length ? `${list.length} player${list.length === 1 ? '' : 's'} ${list.length === 1 ? 'has' : 'have'} made it. Most careers never come close.` : 'Nobody is in yet. The first class goes in at the next Birthday & Farewell.') : ' '}</p></div>
      </header>
      {!hall && <p className="hall-none">Opening the doors...</p>}
      {hall?.error && <p className="hall-none">Couldn't load the Hall of Fame: {hall.error}</p>}
      {classes.map((s) => { const cls = list.filter((p) => p.class === s), old = cls.filter((p) => p.hall.founder).length; return <HallClass key={s} season={s} players={cls} onOpen={setOpen} note={old === cls.length ? 'The founders. They played before the site kept stats.' : null} />; })}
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
