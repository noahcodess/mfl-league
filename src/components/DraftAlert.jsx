import React, { useEffect, useState } from 'react';
import { useMyDraftTurn } from '../data/draftTurn.js';
import { currentSeason } from '../data/teams.js';
import { links } from '../lib/router.js';
import { clockText } from '../lib/draftClock.js';
import { useSchedule, useLeagueNumbers, untilText } from '../data/schedule.js';

// The whole notice is one link to the draft room.
const Bar = ({ say, more, num, low, go }) => (
  <a className="tn draft-alert" href={links.draft}><span className="tn-say"><b>{say}</b><span>{more}</span></span>{num && <b className={`tn-num${low ? ' low' : ''}`}>{num}</b>}<span className="tn-do">{go}</span></a>
);

// A notice on every page around the draft: "The draft room is open" (from 15 minutes before), then "You pick in 2" and
// "You're on the clock" with the time left. Taps through to the draft room.
export default function DraftAlert({ teamId, page }) {
  const turn = useMyDraftTurn(teamId, currentSeason());
  const schedule = useSchedule(currentSeason());
  const opens = useLeagueNumbers(['draft_room_opens_minutes']);
  const draftAt = schedule?.find((r) => r.kind === 'draft')?.at;
  const [now, setNow] = useState(Date.now()), there = page === 'draft' || page === 'live';   // already looking at it
  useEffect(() => {
    if (!turn?.onClock && !draftAt) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [turn?.onClock, draftAt]);
  useEffect(() => {
    if (!turn?.onClock) return undefined;
    const old = document.title; let flip = false;
    const t = setInterval(() => { flip = !flip; document.title = flip ? '⏰ YOUR PICK!' : old; }, 1000);
    return () => { clearInterval(t); document.title = old; };
  }, [turn?.onClock]);
  if (!turn && draftAt && !there) {
    const start = Date.parse(draftAt);
    const doors = start - (opens?.draft_room_opens_minutes ?? 15) * 60000;
    if (now >= doors && now < start + 3600e3) {
      return <Bar say="The draft room is open" more={now < start ? `Starts in ${untilText(start - now)}` : 'Starting any minute'} go="Go in" />;
    }
  }
  if (!turn || there || turn.picksAway > 3 || (turn.picksAway === 0 && !turn.onClock)) return null;
  if (turn.onClock) {
    const left = turn.endsAt ? Math.max(0, Math.ceil((Date.parse(turn.endsAt) - now) / 1000)) : 0;
    return <Bar say="You're on the clock" more={`Pick #${turn.pickNo}`} num={clockText(left)} low={left <= 30} go="Make your pick" />;
  }
  return <Bar say={`You pick in ${turn.picksAway}`} more={`#${turn.pickNo} in the Season ${currentSeason()} draft`} go="Go in" />;
}
