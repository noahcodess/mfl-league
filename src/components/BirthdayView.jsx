import React, { useState } from 'react';
import PlayerModal from './PlayerModal.jsx';
import BirthdaySoon from './BirthdaySoon.jsx';
import BirthdayWrap from './BirthdayWrap.jsx';
import { getTeam } from '../data/teams.js';
import { farewellNow } from '../data/farewellCeremony.js';

const NOBODY = { name: 'Free agent', color: '#6b4a66', accent: '#ffffff' };   // he retired without a team

// Birthday & Farewell on the Live tab: counting down to the ceremony (and while it's on), then the page it leaves behind once
// the commissioner's show is over. done: the birthday itself has happened.
export default function BirthdayView({ done, canControl, reload }) {
  const [open, setOpen] = useState(null), over = done && !farewellNow().secret;
  return (
    <>
      {over ? <BirthdayWrap canControl={canControl} onOpen={setOpen} /> : <BirthdaySoon ran={done} canControl={canControl} reload={reload} onOpen={setOpen} />}
      {open && <PlayerModal player={open} team={getTeam(open.teamId || open.lastTeamId) || NOBODY} onClose={() => setOpen(null)} />}
    </>
  );
}
