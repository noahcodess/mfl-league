// The Commissioner's Desk: what's in the way of moving the league on, and the button that takes him to it.
import React from 'react';
import { links } from '../lib/router.js';

const GO = {
  awards: ['Go to the award ceremony', () => links.live], farewell: ['Go to the ceremony', () => links.live], deals: ['See the deals', () => links.deals],
  schedule: ['Make the schedule', () => links.deskSchedule], game: ['Open the game', (b) => links.game(b.game)],
};

// block: from useNextStep. main: this is the thing to do next, so it gets the big button.
export default function StepLock({ block, main }) {
  const [text, to] = GO[block.key] || [];
  return <div className="dk-lock"><p>🔒 {block.why}</p>{text && <a className={main ? 'ofc-main' : 'ofc-btn'} href={to(block)}>{text}</a>}</div>;
}
