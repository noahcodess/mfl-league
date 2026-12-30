// Home, top right: "Want to become a coach?". It opens a note on how to get a team (the commissioner hands them out) and, for somebody who already has a passcode, the way to use it.
import React, { useState } from 'react';
import Modal from './Modal.jsx';
import { leagueLogo } from '../data/logos.js';
import { useOpenTeams } from '../data/openTeams.js';
import { getTeam } from '../data/teams.js';
import { links } from '../lib/router.js';

export default function BecomeCoach() {
  const [open, setOpen] = useState(false), ids = useOpenTeams(), teams = (ids || []).map(getTeam).filter((t) => t && !t.reserved);
  return (
    <>
      <button type="button" className="hm-coach" onClick={() => setOpen(true)}>Want to become a coach?</button>
      {open && (
        <Modal onClose={() => setOpen(false)} className="ask hm-pop" labelledBy="hm-pop-t">
          <div className="ask-say">
            <img className="hm-pop-logo" src={leagueLogo.light} alt="" />
            <h2 id="hm-pop-t">Want to become a coach?</h2>
            <p>There's no sign-up. The commissioner picks every coach himself, so you need to know him in real life, or find a way to reach him and ask.</p>
            <ol>
              <li><b>Ask the commissioner</b><span>Tell him you want in, and which team you'd like.</span></li>
              <li><b>Get your passcode</b><span>If he says yes, he sends you one. It works once.</span></li>
              <li><b>Run your team</b><span>Sign players, make trades, draft, and call the big plays on game day.</span></li>
            </ol>
            {teams.length > 0 && <div className="hm-open"><b>{teams.length === 1 ? '1 team needs a coach' : `${teams.length} teams need a coach`}</b><div>{teams.map((t) => <img key={t.id} src={t.logo} alt={t.name} title={t.name} />)}</div></div>}
          </div>
          <div className="ask-bar down">
            <button type="button" className="ask-yes" onClick={() => setOpen(false)}>Got it</button>
            <button type="button" onClick={() => { setOpen(false); window.location.hash = links.join.slice(1); }}>Already got an invite?</button>
          </div>
        </Modal>
      )}
    </>
  );
}
