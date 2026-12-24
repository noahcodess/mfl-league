import React, { useEffect, useState } from 'react';
import { useSchedule, untilText, whenText } from '../data/schedule.js';
import { currentSeason } from '../data/teams.js';
import { plural } from '../lib/format.js';

// How long is left in this round of free agency, from the commissioner's calendar. With no date set, it just says who ends it. A late bid
// keeps that player open 10 more minutes, so the clock can run past the end.
export default function FaClock({ market }) {
  const rows = useSchedule(currentSeason()), [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const kind = market.over ? 'draft' : `fa_round_${market.round + 1}`, row = (rows || []).find((r) => r.kind === kind), end = Date.parse(market.ends_at || row?.at) || null, left = end ? end - now : null;
  const open = Object.values(market.overtime || {}).map((t) => Date.parse(t) - now).filter((ms) => ms > 0);
  if (!rows) return null;
  if (left != null && left <= 0 && open.length && !market.over) return <p className="fclock"><b className="soon">{untilText(Math.max(...open))}</b><span>overtime, {plural(open.length, 'player')} still open</span></p>;
  if (left == null || left <= 0) return market.over ? null : <p className="fclock"><span>{left == null ? 'The commissioner ends the round' : 'The round is ending'}</span></p>;
  return <p className="fclock" title={whenText(end)}><b className={left < 3600e3 ? 'soon' : ''}>{untilText(left)}</b><span>{market.over ? 'until draft night' : `left in round ${market.round + 1}${market.last_call ? '. Bids can only go up now' : ''}`}</span></p>;
}
