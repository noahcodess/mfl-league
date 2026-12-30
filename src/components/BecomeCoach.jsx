// Home, top right: "Want to become a coach?". It only opens a note on how to get a team; the commissioner is the one who hands them out.
import React, { useState } from 'react';
import Modal from './Modal.jsx';
import { leagueLogo } from '../data/logos.js';
import { useOpenTeams } from '../data/openTeams.js';
import { getTeam } from '../data/teams.js';

export default function BecomeCoach() {
  const [open, setOpen] = useState(false), ids = useOpenTeams(), teams = (ids || []).map(getTeam).filter((t) => t && !t.reserved);
  return (
    <>
      <button type="button" className="hm-coach" onClick={() => setOpen(true)}>Want to become a coach?</button>
      {open && (
        <Modal onClose={() => setOpen(false)} className="hm-pop">
          <button className="modal-x" onClick={() => setOpen(false)} aria-label="Close">×</button>
          <img className="hm-pop-logo" src={leagueLogo.light} alt="" />
          <h2>Want to become a coach?</h2>
          <p>There's no sign-up. The commissioner picks every coach himself, so you need to know him in real life, or find a way to reach him and ask to join.</p>
          <ol>
            <li><b>Ask the commissioner</b><span>Tell him you want in, and which team you'd like.</span></li>
            <li><b>Get your passcode</b><span>If he says yes, he sends you one. It works once, and you make your own login with it.</span></li>
            <li><b>Run your team</b><span>Sign players, make trades, draft, and call the big plays on game day.</span></li>
          </ol>
          {teams.length > 0 && <div className="hm-open"><b>{teams.length === 1 ? '1 team needs a coach' : `${teams.length} teams need a coach`}</b><div>{teams.map((t) => <img key={t.id} src={t.logo} alt={t.name} title={t.name} />)}</div></div>}
          <button type="button" className="mt-go" onClick={() => setOpen(false)}>Got it</button>
        </Modal>
      )}
    </>
  );
}
